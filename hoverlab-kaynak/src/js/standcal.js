/* HoverLab · standcal.js
 * Test standı kalibrasyonu: kullanıcının kendi motorunda ölçtüğü gaz–itki(–akım) verisini alır,
 * pervane katsayılarını (Cₜ, Cₚ) ölçüme uydurur ve hover gazı / uçuş süresine etkisini gösterir.
 * Matematik: devir ve akım yalnızca Cₚ'ye bağlıdır (tork dengesi), itki ise Cₜ ile doğru orantılıdır.
 * Bu yüzden Cₚ akım verisine altın oran aramasıyla, Cₜ itki verisine kapalı formül (en küçük kareler) ile uydurulur.
 * Hesap kısmı DOM kullanmaz; tests/ altındaki testler doğrudan çalıştırır. İki dilde: tl('Türkçe','English').
 * © 2026 HoverLab. Tüm hakları saklıdır. */
'use strict';

/* global S, C, G, operate, hoverAt, derive */
const STAND = {pts:[], skipped:0, fit:null, msg:''};
const STAND_KEY = 'hoverlab-stand';
const STAND_UNITS = {g:1, N:1000/9.80665, kgf:1000};

/* ---- veri ayrıştırma ----
 * Sütunlar: gaz, itki, [akım]. Ayraç ; sekme, boşluk ya da virgül olabilir; ondalık virgül desteklenir.
 * Gaz % (0–100), oran (0–1) ya da ESC sinyali µs (1000–2000) olarak yazılabilir; otomatik tanınır.
 * Sayıyla başlamayan satırlar (başlık, # yorum) atlanır. */
function standParse(text, unit='g'){
  const k = STAND_UNITS[unit] || 1, rows=[]; let skipped=0;
  for (const raw of String(text||'').split(/\r?\n/).slice(0,2000)){
    const line=raw.trim(); if (!line) continue;
    const tok = /[;\t]/.test(line) ? line.split(/[;\t]/) : /\s/.test(line) ? line.split(/\s+/) : line.split(',');
    const v = tok.map(t=>t.trim().replace(/,$/,'').replace(',','.')).filter(t=>t!=='').map(t=>/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t)?Number(t):NaN);
    if (!isFinite(v[0])) continue;                       // başlık ya da yorum
    if (v.length<2 || !isFinite(v[1]) || v[1]<0){ skipped++; continue; }
    rows.push([v[0], v[1], v.length>2 && isFinite(v[2]) && v[2]>=0 ? v[2] : null]);
  }
  const maxA = rows.reduce((a,r)=>Math.max(a,r[0]),0);
  const mode = maxA>100 ? 'us' : maxA<=1 ? 'frac' : 'pct';
  const pts=[];
  for (const [a,t,i] of rows){
    const d = mode==='us' ? (a-1000)/10 : mode==='frac' ? a*100 : a;
    if (!(d>0 && d<=100.0001)){ skipped++; continue; }
    pts.push({d:Math.min(100,d), T:t*k, I:i});
  }
  pts.sort((a,b)=>a.d-b.d);
  return {pts, skipped, mode};
}

/* ---- model ----
 * Standda tek motor çalışır: motor sayısı 1, aviyonik akımı 0 alınır. Batarya ve motor değerleri tasarımdan gelir. */
function standEval(d){
  const n=C.N, a=S.bat.avA; C.N=1; S.bat.avA=0;
  try{ const o=operate(d); return {T:o.Tm/G*1000, I:o.Im*o.d, rpm:o.rpm}; } finally { C.N=n; S.bat.avA=a; }
}
// Cₜ/Cₚ'yi geçici olarak değiştirip fn'i çalıştırır; tasarım her durumda eski haline döner. null = değiştirme.
function standWith(ct, cp, fn){
  const o={ct:S.prop.ct, cp:S.prop.cp};
  if (ct!=null) S.prop.ct=String(ct); if (cp!=null) S.prop.cp=String(cp);
  derive();
  try{ return fn(); } finally { S.prop.ct=o.ct; S.prop.cp=o.cp; derive(); }
}
// Ölçüme göre sapma: RMS hata, ölçülen en büyük değerin yüzdesi olarak.
function standErr(pts, ct, cp){
  return standWith(ct, cp, ()=>{
    let st=0, si=0, ni=0, mT=0, mI=0; const last=pts[pts.length-1];
    for (const p of pts){ const m=standEval(p.d/100); st+=(m.T-p.T)**2; mT=Math.max(mT,p.T);
      if (p.I!=null){ si+=(m.I-p.I)**2; ni++; mI=Math.max(mI,p.I); } }
    return {t: mT>0 ? Math.sqrt(st/pts.length)/mT*100 : 0, i: ni && mI>0 ? Math.sqrt(si/ni)/mI*100 : null,
            lastT: standEval(last.d/100).T, lastI: standEval(last.d/100).I};
  });
}
function standHover(ct, cp){
  return standWith(ct, cp, ()=>{ const h = C.massKg>0 ? hoverAt(C.Voc) : null; if (!h) return null;
    return {d:h.d*100, tmin:(S.bat.cap/1000*S.bat.usable/100)/h.Ib*60, Ib:h.Ib}; });
}
function standFit(pts){
  if (!pts || pts.length<3) return null;
  derive();
  const ct0=C.ct, cp0=C.cp, withI=pts.filter(p=>p.I!=null);
  let cp=cp0, cpFit=false, edge=false;
  if (withI.length>=3){
    const lo=Math.log(cp0*0.2), hi=Math.log(cp0*5), g=(Math.sqrt(5)-1)/2;
    const sse = x => standWith(null, Math.exp(x), ()=>withI.reduce((a,p)=>a+(standEval(p.d/100).I-p.I)**2, 0));
    let a=lo, b=hi, x1=b-g*(b-a), x2=a+g*(b-a), f1=sse(x1), f2=sse(x2);
    for (let k=0;k<44;k++){
      if (f1<f2){ b=x2; x2=x1; f2=f1; x1=b-g*(b-a); f1=sse(x1); }
      else { a=x1; x1=x2; f1=f2; x2=a+g*(b-a); f2=sse(x2); }
    }
    cp=Math.exp((a+b)/2); cpFit=true; edge = (a+b)/2 < lo+0.05 || (a+b)/2 > hi-0.05;
  }
  // İtki Cₜ ile doğru orantılı: en küçük kareler oranı kapalı formülle bulunur.
  const r = standWith(null, cpFit?cp:null, ()=>{ let sxy=0, sxx=0;
    for (const p of pts){ const m=standEval(p.d/100).T; sxy+=m*p.T; sxx+=m*m; } return sxx>0 ? sxy/sxx : null; });
  if (r==null || !(r>0)) return {pts, ct0, cp0, ct:ct0, cp:cp0, cpFit, ratio:1, noSpin:true, before:standErr(pts,ct0,cp0), after:null};
  const ct=ct0*r; if (r<0.33 || r>3) edge=true;
  return {pts, ct0, cp0, ct, cp, cpFit, ratio:r, cpRatio:cp/cp0, edge,
    before:standErr(pts, ct0, cp0), after:standErr(pts, ct, cp),
    hovBefore:standHover(ct0, cp0), hovAfter:standHover(ct, cp),
    maxD:pts[pts.length-1].d, nI:withI.length,
    same: Math.abs(r-1)<0.01 && Math.abs(cp/cp0-1)<0.01};
}
// Örnek (yapay) veri: mevcut tasarımın modelinden, "gerçek motor biraz farklı" varsayımıyla üretilir.
function standSample(){
  derive();
  const w=[0.012,-0.018,0.009,-0.006,0.015,-0.011,0.004,-0.009,0.007];
  const rows = standWith(C.ct*0.84, C.cp*1.18, ()=>[20,30,40,50,60,70,80,90,100].map((d,i)=>{ const m=standEval(d/100); return [d, m.T*(1+w[i]), m.I*(1-w[i]*0.7)]; }));
  const en = typeof LANG!=='undefined' && LANG==='en', n=(v,k)=>en ? v.toFixed(k) : v.toFixed(k).replace('.',',');
  const sep = en ? ', ' : '; ';
  return [en ? '# sample (synthetic) data, replace it with your own stand readings' : '# örnek (yapay) veri, kendi standının ölçümleriyle değiştir',
          en ? 'throttle %, thrust (g), current (A)' : 'gaz %; itki (g); akım (A)',
          ...rows.map(([d,t,i])=>[d, n(t,0), n(i,2)].join(sep))].join('\n');
}

/* ================= arayüz ================= */
function standLoad(){ try{ const x=JSON.parse(localStorage.getItem(STAND_KEY)); if (x && typeof x.txt==='string'){ $('standTxt').value=x.txt.slice(0,100000); if (STAND_UNITS[x.unit]) $('standUnit').value=x.unit; } }catch(e){} }
function standSave(){ try{ localStorage.setItem(STAND_KEY, JSON.stringify({txt:$('standTxt').value, unit:$('standUnit').value})); }catch(e){} }
function standRead(){ const p=standParse($('standTxt').value, $('standUnit').value); STAND.pts=p.pts; STAND.skipped=p.skipped; STAND.mode=p.mode; }

function standUpdate(){
  const res=$('standRes'); if (!res) return;
  const pill=$('standPill'), ap=$('standApply'), leg=$('standLeg');
  const pts=STAND.pts; leg.hidden = !pts.length;
  const custom = !!(String(S.prop.ct||'').trim() || String(S.prop.cp||'').trim()); $('standReset').hidden=!custom;
  STAND.fit=null; ap.disabled=true;
  if (!$('standTxt').value.trim()){ pill.className='pill'; pill.textContent=''; res.innerHTML=''; return; }
  pill.textContent = tl(`${pts.length} nokta`, `${pts.length} point${pts.length===1?'':'s'}`);
  const notes=[];
  if (STAND.skipped) notes.push(tl(`${STAND.skipped} satır okunamadı ve atlandı.`, `${STAND.skipped} line(s) could not be read and were skipped.`));
  if (STAND.mode==='us') notes.push(tl('Gaz değerleri ESC sinyali (1000–2000 µs) olarak okundu.', 'Throttle values were read as ESC signal (1000–2000 µs).'));
  if (pts.length<3){ pill.className='pill wn';
    res.innerHTML=`<p class="stand-v wn">${esc(tl('En az 3 ölçüm noktası gerekli: her satıra gaz ve itki yaz.', 'At least 3 data points are needed: write throttle and thrust on each line.'))}</p>${notes.map(n=>`<p class="hint">${esc(n)}</p>`).join('')}`;
    return; }
  let f=null; try{ f=standFit(pts); }catch(e){ console.error(e); }
  if (!f || f.noSpin || !f.after){ pill.className='pill bd';
    res.innerHTML=`<p class="stand-v bd">${esc(tl('Model bu gaz değerlerinde motoru döndüremiyor. KV, Rm, I₀ ve hücre sayısını kontrol et.', 'The model cannot spin the motor at these throttle values. Check KV, Rm, I₀ and the cell count.'))}</p>`;
    return; }
  STAND.fit=f; ap.disabled=f.same;
  const e=f.after.t, lvl = f.edge || e>12 ? 'bd' : e>5 ? 'wn' : 'ok';
  pill.className='pill '+lvl;
  const verdict = f.edge
      ? tl('Katsayılar çok fazla değişmek zorunda kaldı. İtki birimini (g / N / kgf), pervane ölçüsünü ve hücre sayısını kontrol et.',
           'The coefficients had to change a lot. Check the thrust unit (g / N / kgf), the prop size and the cell count.')
    : e>12 ? tl('Model ölçümüne iyi uymuyor. Eğrinin şekli farklı: KV, sargı direnci (Rm) ve boşta akımı (I₀) kontrol et.',
                'The model does not fit your data well. The curve shape differs: check KV, winding resistance (Rm) and no-load current (I₀).')
    : e>5 ? tl('Kabul edilebilir uyum. Kalan sapma büyük olasılıkla motor değerlerinden ya da ölçüm gürültüsünden geliyor.',
               'Acceptable fit. The remaining error most likely comes from the motor values or measurement noise.')
    : f.same ? tl('Model zaten ölçümüne uyuyor; kalibrasyon uygulanmış.', 'The model already matches your data; the calibration is applied.')
    : tl('Model ölçümüne iyi uyuyor. Kalibrasyonu uygulayınca bütün hesaplar bu katsayılarla yapılır.',
         'The model fits your data well. Apply the calibration and every calculation uses these coefficients.');
  if (!f.cpFit) notes.push(tl('Akım sütunu yok: yalnız Cₜ uyduruldu. Akımı da yazarsan Cₚ uydurulur ve uçuş süresi tahmini belirgin şekilde iyileşir.',
                              'No current column: only Cₜ was fitted. Add current and Cₚ is fitted too, which noticeably improves the flight-time estimate.'));
  else if (f.nI<pts.length) notes.push(tl(`Akım ${f.nI} noktada var; Cₚ bu noktalarla uyduruldu.`, `Current is given at ${f.nI} points; Cₚ was fitted with those.`));
  if (f.maxD<80) notes.push(tl(`Ölçüm %${fmt(f.maxD)} gaza kadar; tam gaz değerleri bunun ötesine uzatılarak tahmin ediliyor.`, `Data goes up to ${fmt(f.maxD)}% throttle; full-throttle values are extrapolated beyond it.`));
  const p = v => LANG==='en' ? `${fmt(v,1)}%` : `%${fmt(v,1)}`, d0 = v => LANG==='en' ? `${fmt(v)}%` : `%${fmt(v)}`;
  const row = (k,a,b,cls='') => `<tr${cls?` class="${cls}"`:''}><td>${esc(k)}</td><td>${a}</td><td><b>${b}</b></td></tr>`;
  const hb=f.hovBefore, ha=f.hovAfter, last=pts[pts.length-1];
  res.innerHTML = `<p class="stand-v ${lvl}">${esc(verdict)}</p>
  <div class="tablewrap" tabindex="0" role="region" aria-label="${esc(tl('Kalibrasyon sonucu','Calibration result'))}"><table class="stand-tbl">
    <thead><tr><th><span class="sr">${esc(tl('Değer','Value'))}</span></th><th>${esc(tl('Şimdiki model','Current model'))}</th><th>${esc(tl('Kalibre','Calibrated'))}</th></tr></thead><tbody>
    ${row(tl('İtki katsayısı Cₜ','Thrust coefficient Cₜ'), fmt(f.ct0,4), `${fmt(f.ct,4)} <small>×${fmt(f.ratio,2)}</small>`)}
    ${row(tl('Güç katsayısı Cₚ','Power coefficient Cₚ'), fmt(f.cp0,4), f.cpFit?`${fmt(f.cp,4)} <small>×${fmt(f.cpRatio,2)}</small>`:'—')}
    ${row(tl('İtki sapması (RMS)','Thrust error (RMS)'), p(f.before.t), p(f.after.t))}
    ${f.after.i!=null?row(tl('Akım sapması (RMS)','Current error (RMS)'), p(f.before.i), p(f.after.i)):''}
    ${row(tl(`İtki @ ${d0(last.d)} (ölçülen ${fmt(last.T)} g)`,`Thrust @ ${d0(last.d)} (measured ${fmt(last.T)} g)`), `${fmt(f.before.lastT)} g`, `${fmt(f.after.lastT)} g`)}
    ${hb||ha?row(tl('Hover gazı','Hover throttle'), hb?d0(hb.d):'—', ha?d0(ha.d):tl('kalkamaz','cannot lift')):''}
    ${hb||ha?row(tl('Hover uçuş süresi','Hover flight time'), hb?`${fmt(hb.tmin,1)} ${tl('dk','min')}`:'—', ha?`${fmt(ha.tmin,1)} ${tl('dk','min')}`:'—'):''}
  </tbody></table></div>
  ${notes.map(n=>`<p class="hint">${esc(n)}</p>`).join('')}
  ${STAND.msg?`<p class="hint stand-msg">${esc(STAND.msg)}</p>`:''}`;
  STAND.msg='';
}
let standT=null;
function standInput(){ clearTimeout(standT); standT=setTimeout(()=>{ standRead(); standSave(); standUpdate(); drawChart(); },250); }
function standApplyFit(){
  const f=STAND.fit; if (!f) return;
  $('ct').value=String(+f.ct.toFixed(4)); if (f.cpFit) $('cp').value=String(+f.cp.toFixed(4));
  STAND.msg=tl('Uygulandı. Değerler Tasarım → Pervane → Gelişmiş değerler bölümünde; tasarımla birlikte kaydedilir ve paylaşılır.',
               'Applied. The values are under Design → Propeller → Advanced values and are saved and shared with the design.');
  markCustom(); recompute();
}
function standResetFit(){ $('ct').value=''; $('cp').value=''; STAND.msg=tl('Katsayılar yeniden pervane ölçüsünden tahmin ediliyor.','The coefficients are estimated from the prop size again.'); markCustom(); recompute(); }
function standLang(){ standUpdate(); }
// Grafik: ölçüm noktaları (itki = daire, akım = kare). drawChart() çağırır.
function standDraw(ctx, X, YT, YI){
  if (!STAND.pts.length) return;
  const acc=cssVar('--accent'), acc2=cssVar('--accent2'), surf=cssVar('--surface');
  ctx.lineWidth=2;
  for (const p of STAND.pts){
    if (p.I!=null){ const x=X(p.d), y=YI(p.I); ctx.fillStyle=surf; ctx.strokeStyle=acc2; ctx.beginPath(); ctx.rect(x-3.5,y-3.5,7,7); ctx.fill(); ctx.stroke(); }
    const x=X(p.d), y=YT(p.T); ctx.fillStyle=surf; ctx.strokeStyle=acc; ctx.beginPath(); ctx.arc(x,y,4.5,0,7); ctx.fill(); ctx.stroke();
    ctx.fillStyle=acc; ctx.beginPath(); ctx.arc(x,y,1.8,0,7); ctx.fill();
  }
}

if (typeof document!=='undefined' && document.getElementById('standTxt')){
  standLoad(); standRead();
  $('standTxt').addEventListener('input', standInput);
  $('standUnit').addEventListener('change', ()=>{ standRead(); standSave(); standUpdate(); drawChart(); });
  $('standApply').addEventListener('click', standApplyFit);
  $('standReset').addEventListener('click', standResetFit);
  $('standSample').addEventListener('click', ()=>{ $('standTxt').value=standSample(); $('standUnit').value='g'; standRead(); standSave(); standUpdate(); drawChart(); });
  $('standClear').addEventListener('click', ()=>{ $('standTxt').value=''; standRead(); standSave(); standUpdate(); drawChart(); $('standTxt').focus(); });
  $('standFile').addEventListener('change', e=>{
    const f=e.target.files && e.target.files[0]; e.target.value=''; if (!f) return;
    if (f.size>500000){ STAND.msg=tl('Dosya çok büyük (en fazla 500 KB).','File is too large (500 KB max).'); standUpdate(); return; }
    const r=new FileReader(); r.onload=()=>{ $('standTxt').value=String(r.result).replace(/^﻿/,''); standRead(); standSave(); standUpdate(); drawChart(); };
    r.readAsText(f);
  });
}
