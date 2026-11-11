/* HoverLab · ui.js
 * Tasarım arayüzü: şablonlar, girdiler, bileşen listesi, katalog araması, sonuçlar ve grafik.
 * © 2026 HoverLab. Tüm hakları saklıdır. */
'use strict';

/* ================= presets (UI) ================= */
let S = null;
function loadPreset(key){
  const p = PRESETS[key];
  S = JSON.parse(JSON.stringify({preset:key, motorCount:p.motorCount, components:p.components, motor:p.motor, prop:{...p.prop, ct:'', cp:''}, bat:p.bat, env:p.env}));
  writeInputs(); renderComp(); recompute(); resetSim(); renderPresets();
  if (key==='blank'){ setTab('tGovde'); $('q').focus(); openResults(); }
}
function renderPresets(){
  $('presets').innerHTML = Object.entries(PRESETS).map(([k,p])=>
    `<button class="preset" data-k="${k}" aria-pressed="${S&&S.preset===k}"><strong>${esc(tt(p.label))}</strong><span>${esc(tt(p.sub))}</span></button>`).join('');
}
$('presets').addEventListener('click', e=>{ const b=e.target.closest('.preset'); if(b) loadPreset(b.dataset.k); });
// Dışarıdan gelen her durumu (kayıt, içe aktarma, bağlantı) güvenli ve eksiksiz hale getirir.
function sanitizeState(x){
  if (!x || typeof x!=='object' || !Array.isArray(x.components)) return null;
  const n=(v,d,lo=-Infinity,hi=Infinity)=>{ v=parseFloat(v); return isFinite(v)?Math.min(hi,Math.max(lo,v)):d; };
  const b=PRESETS.fpv5, m=x.motor||{}, p=x.prop||{}, t=x.bat||{}, e=x.env||{};
  const coef=v=>(v===''||v==null||!(parseFloat(v)>0))?'':String(n(v,'',0,1));
  const s={v:3, preset:PRESETS[x.preset]?x.preset:null, motorCount:[3,4,6,8].includes(+x.motorCount)?+x.motorCount:4,
    components:x.components.filter(c=>c&&typeof c==='object').slice(0,80).map(c=>({name:String(c.name==null?'Bileşen':c.name).slice(0,80), w:n(c.w,0,0,1e5), qty:Math.round(n(c.qty,1,0,1000)), pm:!!c.pm, cat:CAT[c.cat]?c.cat:'other', ...(+c.chute>0?{chute:n(c.chute,0,0,50)}:{})})),
    motor:{kv:n(m.kv,b.motor.kv,10,1e5), rm:n(m.rm,b.motor.rm,0.001,50), i0:n(m.i0,b.motor.i0,0,50), imax:n(m.imax,b.motor.imax,0.1,500)},
    prop:{d:n(p.d,b.prop.d,0.5,60), p:n(p.p,b.prop.p,0.1,60), b:[2,3,4,5,6].includes(+p.b)?+p.b:2, ct:coef(p.ct), cp:coef(p.cp)},
    bat:{chem:t.chem==='liion'?'liion':'lipo', cells:Math.round(n(t.cells,b.bat.cells,1,14)), cap:n(t.cap,b.bat.cap,50,1e5), crate:n(t.crate,b.bat.crate,1,500),
         rint:n(t.rint,b.bat.rint,0,5), esc:n(t.esc,b.bat.esc,0.1,500), avA:n(t.avA,b.bat.avA,0,50), usable:n(t.usable,80,5,100)},
    env:{alt:n(e.alt,0,0,6000), temp:n(e.temp,20,-30,50), cda:n(e.cda,b.env.cda,0,5)}};
  if (x.pid && typeof x.pid==='object'){ const q=x.pid, r=q.ref&&typeof q.ref==='object'?q.ref:null;
    s.pid={kp:n(q.kp,0,0,1e4), ki:n(q.ki,0,0,1e4), kd:n(q.kd,0,0,1e4), ref:r&&n(r.kp,0)>0?{kp:n(r.kp,1),ki:n(r.ki,1)||1e-3,kd:n(r.kd,1)||1e-3}:null,
      hz:[100,250,500,1000].includes(+q.hz)?+q.hz:250, out:['pwm8','pwm10','esc'].includes(q.out)?q.out:'pwm8', sp:[10,20,30].includes(+q.sp)?+q.sp:20, dist:q.dist!==false, noise:q.noise!==false}; }
  return s;
}
function applyState(x){
  const s=sanitizeState(x); if(!s) return false;
  S=s; writeInputs(); renderComp(); recompute(); resetSim(); renderPresets(); return true;
}
function markCustom(){ if (S.preset){ S.preset=null; renderPresets(); } }

/* ================= inputs ================= */
const FIELDS = ['kv','rm','i0','imax','pd','pp','pb','ct','cp','chem','cells','cap','crate','rint','esc','avA','usable','alt','temp','cda'];
function writeInputs(){
  document.querySelectorAll('#mcSeg button').forEach(b=>b.setAttribute('aria-pressed', +b.dataset.n===S.motorCount));
  $('kv').value=S.motor.kv; $('rm').value=S.motor.rm; $('i0').value=S.motor.i0; $('imax').value=S.motor.imax;
  $('pd').value=S.prop.d; $('pp').value=S.prop.p; $('pb').value=S.prop.b; $('ct').value=S.prop.ct||''; $('cp').value=S.prop.cp||'';
  $('chem').value=S.bat.chem; $('cells').value=S.bat.cells; $('cap').value=S.bat.cap; $('crate').value=S.bat.crate;
  $('rint').value=S.bat.rint; $('esc').value=S.bat.esc; $('avA').value=S.bat.avA; $('usable').value=S.bat.usable;
  $('alt').value=S.env.alt; $('temp').value=S.env.temp; $('cda').value=S.env.cda;
}
const num = (id, def=0) => { const v = parseFloat($(id).value); return isFinite(v) ? v : def; };
function readInputs(){
  S.motor = {kv:Math.max(10,num('kv',1000)), rm:Math.max(0.001,num('rm',0.1)), i0:Math.max(0,num('i0',0.5)), imax:num('imax',30)};
  S.prop = {d:Math.max(0.5,num('pd',5)), p:Math.max(0.1,num('pp',4)), b:parseInt($('pb').value,10)||2, ct:$('ct').value, cp:$('cp').value};
  S.bat = {chem:$('chem').value, cells:Math.max(1,Math.round(num('cells',3))), cap:Math.max(50,num('cap',1000)), crate:Math.max(1,num('crate',30)),
           rint:Math.max(0,num('rint',0.03)), esc:Math.max(0.1,num('esc',30)), avA:Math.max(0,num('avA',0.5)), usable:Math.min(100,Math.max(5,num('usable',80)))};
  S.env = {alt:num('alt',0), temp:num('temp',20), cda:Math.max(0,num('cda',0.02))};
}

/* ================= tabs ================= */
function setTab(id){
  document.querySelectorAll('.tabs [role=tab]').forEach(b=>{ const on=b.dataset.tab===id; b.setAttribute('aria-selected',on); b.tabIndex=on?0:-1; $(b.dataset.tab).hidden=!on; });
}
// Klavye: ←/→ sekmeler arasında gezinir (WAI-ARIA tabs deseni)
document.querySelector('.tabs').addEventListener('keydown',e=>{
  const tabs=[...document.querySelectorAll('.tabs [role=tab]')], i=tabs.indexOf(document.activeElement); if(i<0) return;
  const j = e.key==='ArrowRight'?(i+1)%tabs.length : e.key==='ArrowLeft'?(i-1+tabs.length)%tabs.length : e.key==='Home'?0 : e.key==='End'?tabs.length-1 : null;
  if (j!==null){ e.preventDefault(); tabs[j].focus(); setTab(tabs[j].dataset.tab); }
});
document.querySelectorAll('.tabs [role=tab]').forEach(b=>b.addEventListener('click',()=>setTab(b.dataset.tab)));
document.querySelectorAll('#mcSeg button').forEach(b=>b.addEventListener('click',()=>{ S.motorCount=+b.dataset.n; markCustom(); writeInputs(); renderComp(); recompute(); }));

/* ================= components ================= */
function renderComp(){
  const box=$('comp');
  box.querySelectorAll('.crow:not(.head), .empty-comp').forEach(n=>n.remove());
  if (!S.components.length){
    const e=document.createElement('div'); e.className='empty-comp';
    e.textContent=tt('Henüz bileşen yok. Yukarıdaki aramadan motor, pervane, batarya ve diğer parçaları ekle.');
    box.appendChild(e); return;
  }
  S.components.forEach((c,i)=>{
    const row=document.createElement('div'); row.className='crow';
    row.innerHTML = `
      <div style="min-width:0"><span class="ctag">${esc(tt(CAT[c.cat]||'Diğer'))}</span><input type="text" id="cn${i}" aria-label="${esc(tt('Bileşen adı'))}" value="${esc(LANG==='en'?trName(c.name):c.name)}"></div>
      <input type="number" id="cw${i}" aria-label="${esc(tt('Ağırlık (g)'))}" step="0.1" min="0" value="${c.w}">
      ${c.pm ? `<button class="qty pm" id="cq${i}" title="${esc(tt('Motor sayısını izliyor. Tıkla: elle gir.'))}">×${S.motorCount}</button>`
             : `<input class="qty" type="number" id="cq${i}" aria-label="Adet" step="1" min="0" value="${c.qty}">`}
      <span class="tot" id="ct${i}"></span>
      <button class="del" id="cd${i}" aria-label="${esc(tt(c.name+' satırını sil'))}" title="${esc(tt('Sil'))}">×</button>`;
    box.appendChild(row);
    row.querySelector(`#cn${i}`).addEventListener('input',e=>{ c.name=e.target.value; markCustom(); save(); });
    row.querySelector(`#cw${i}`).addEventListener('input',e=>{ c.w=parseFloat(e.target.value)||0; markCustom(); recompute(); });
    const q=row.querySelector(`#cq${i}`);
    if (c.pm) q.addEventListener('click',()=>{ c.pm=false; c.qty=S.motorCount; renderComp(); const n=$('cq'+i); n&&n.focus(); });
    else q.addEventListener('input',e=>{ c.qty=parseFloat(e.target.value)||0; markCustom(); recompute(); });
    row.querySelector(`#cd${i}`).addEventListener('click',()=>{ S.components.splice(i,1); markCustom(); renderComp(); recompute(); });
  });
}
$('addRow').addEventListener('click',()=>{ addCustom('Yeni bileşen'); });
function addCustom(name){
  S.components.push({name, w:0, qty:1, pm:false, cat:'other'}); markCustom(); renderComp(); recompute();
  const i=S.components.length-1, w=$('cw'+i); if (w){ w.focus(); w.select(); }
  flash(`“${name}” eklendi. Ağırlığını gir.`);
}
let flashT=null;
function flash(msg){ $('addMsg').textContent=tt(msg); clearTimeout(flashT); flashT=setTimeout(()=>$('addMsg').textContent='',3500); }
function addFromCatalog(it){
  const row = {name:it.name, w:it.w, qty:1, pm:!!(PERMOTOR[it.cat] || (it.spec&&it.spec.pm)), cat:it.cat};
  if (it.spec && it.spec.chute) row.chute=it.spec.chute;
  let msg = `“${it.name}” eklendi`;
  if (UNIQUE[it.cat]){
    const j=S.components.findIndex(c=>c.cat===it.cat);
    if (j>=0){ msg = `${CAT[it.cat]} değiştirildi: ${it.name}`; S.components[j]=row; } else S.components.push(row);
  } else S.components.push(row);
  const sp=it.spec;
  if (it.cat==='motor'){ S.motor={...sp}; msg+=' · motor değerleri güncellendi'; }
  else if (it.cat==='prop'){ S.prop={d:sp.d,p:sp.p,b:sp.b,ct:'',cp:''}; msg+=' · pervane ölçüsü güncellendi'; }
  else if (it.cat==='battery'){ Object.assign(S.bat,{chem:sp.chem,cells:sp.cells,cap:sp.cap,crate:sp.crate,rint:sp.rint}); msg+=' · batarya değerleri güncellendi'; }
  else if (sp && sp.esc){ S.bat.esc=sp.esc; msg+=' · sürücü sınırı güncellendi'; }
  markCustom(); writeInputs(); renderComp(); recompute(); flash(msg);
}

/* ================= search ================= */
let qCat='all', qItems=[], qActive=-1;
function renderCats(){ $('cats').innerHTML = [['all','Tümü'],...Object.entries(CAT)].map(([k,v])=>`<button data-c="${k}" aria-pressed="${k===qCat}">${esc(tt(v))}</button>`).join(''); }
renderCats();
$('cats').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; qCat=b.dataset.c;
  $('cats').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b)); openResults(); $('q').focus(); });
function search(){
  const raw=$('q').value.trim(), toks=norm(raw).split(/\s+/).filter(Boolean);
  let list = CATALOG.filter(it=>(qCat==='all'||it.cat===qCat) && toks.every(t=>it.hay.includes(t)));
  if (toks.length) list.sort((a,b)=>(b.hay.startsWith(toks[0])-a.hay.startsWith(toks[0])) || a.w-b.w);
  return {raw, list};
}
function openResults(){
  const {raw, list} = search(); qItems=list; qActive = list.length?0:-1;
  const ul=$('results');
  let html = list.map((it,i)=>`<li role="option" id="r${i}" data-i="${i}" aria-selected="${i===qActive}">
      <div style="min-width:0"><div class="nm">${esc(tt(it.name))}</div><span class="sp"><span class="tag">${esc(tt(CAT[it.cat]))}</span>${esc(tt(specText(it)))}</span></div>
      <span class="wt">~${fmt(it.w, it.w%1?1:0)} g</span><span class="add">Ekle</span></li>`).join('');
  if (raw) html += `<li role="option" data-custom="1" id="rC"><div style="min-width:0"><div class="nm">${esc(LANG==='en'?`Add a custom part named “${raw}”`:`“${raw}” adıyla özel bileşen ekle`)}</div><span class="sp">${esc(tt('Katalogda yoksa kendi ağırlığınla ekle'))}</span></div><span></span><span class="add">Ekle</span></li>`;
  if (!list.length && !raw) html = `<li class="empty">${esc(tt('Bu kategoride sonuç yok.'))}</li>`;
  ul.innerHTML = html; ul.hidden=false; $('q').setAttribute('aria-expanded','true');
  $('qCount').textContent = tt(raw||qCat!=='all' ? `${list.length} sonuç` : `${CATALOG.length} parça`);
}
function closeResults(){ $('results').hidden=true; $('q').setAttribute('aria-expanded','false'); }
function pick(li){
  if (!li) return;
  if (li.dataset.custom){ addCustom($('q').value.trim()); }
  else if (li.dataset.i!=null) addFromCatalog(qItems[+li.dataset.i]);
  $('q').value=''; closeResults();
}
$('q').addEventListener('input', openResults);
$('q').addEventListener('focus', openResults);
$('q').addEventListener('keydown', e=>{
  const lis=[...$('results').querySelectorAll('li[role=option]')];
  if (e.key==='ArrowDown'||e.key==='ArrowUp'){ e.preventDefault(); if(!lis.length) return;
    qActive = (qActive + (e.key==='ArrowDown'?1:-1) + lis.length) % lis.length;
    lis.forEach((l,i)=>l.setAttribute('aria-selected',i===qActive)); lis[qActive].scrollIntoView({block:'nearest'});
    $('q').setAttribute('aria-activedescendant', lis[qActive].id); }
  else if (e.key==='Enter'){ e.preventDefault(); pick(lis[qActive]); }
  else if (e.key==='Escape'){ closeResults(); }
});
$('results').addEventListener('mousedown', e=>e.preventDefault());
$('results').addEventListener('click', e=>pick(e.target.closest('li[role=option]')));
document.addEventListener('pointerdown', e=>{ if(!$('search').contains(e.target)) closeResults(); });

/* ================= recompute + results ================= */
let R = {};
function recompute(){
  readInputs(); derive();
  S.components.forEach((c,i)=>{ const el=$('ct'+i); if(el) el.textContent=fmt((c.w||0)*compQty(c), (c.w*compQty(c))%1?1:0)+' g'; });
  const mG=totalMassG();
  $('massHead').textContent = tt(`${S.components.length} parça · ${fmt(mG)} g`);
  $('ct').placeholder=tt('otomatik '+fmt(C.ctA,3)); $('cp').placeholder=tt('otomatik '+fmt(C.cpA,3));
  $('rhoTxt').textContent=tt(`Hava yoğunluğu ${fmt(C.rho,3)} kg/m³ (deniz seviyesinde 15 °C'de 1,225).`);
  const full=operate(1), half=operate(0.5), hov=hoverAt(C.Voc), W=C.massKg*G, TW=W>0?full.Ttot/W:0;
  R={full,half,hov,W,TW,mG};
  const has = mG>0;
  $('kMass').innerHTML = has?`${fmt(mG)}<small>g</small>`:'—';
  $('kMassD').textContent = tt(has?`motor başına ${fmt(mG/C.N)} g`:'bileşen ekle');
  $('kThrust').innerHTML = `${fmt(full.Ttot/G*1000)}<small>g</small>`;
  $('kThrustD').textContent = tt(`${fmt(full.Tm/G*1000)} g × ${C.N} motor`);
  const lvl = !has?'':TW<1.3?'bd':TW<2?'wn':'ok';
  $('kTW').innerHTML = has?`${fmt(TW,2)}<small>: 1</small>`:'—';
  $('kTWp').className='pill '+lvl; $('kTWp').textContent = tt(!has?'':TW<1?'Kalkamaz':TW<1.3?'Riskli':TW<2?'Sınırda':TW<4?'İyi':TW<8?'Güçlü':'Yarış sınıfı');
  if (hov){
    const hl = hov.d>0.7?'bd':hov.d>0.5?'wn':'ok';
    $('kHover').innerHTML=`${fmt(hov.d*100)}<small>%</small>`; $('kHoverM').style.width=`${hov.d*100}%`; $('kHoverM').style.background=`var(--${hl==='ok'?'good':hl==='wn'?'warn':'bad'})`;
    const tmin=(S.bat.cap/1000*S.bat.usable/100)/hov.Ib*60; R.tmin=tmin;
    $('kTime').innerHTML=`${fmt(tmin,1)}<small>${tt('dk')}</small>`; $('kTimeD').textContent=`${fmt(hov.Ib,1)} A · ${fmt(hov.Pbat)} W`;
  } else {
    $('kHover').innerHTML='—'; $('kHoverM').style.width='0';
    $('kTime').innerHTML='—'; $('kTimeD').textContent= has?tt('hover mümkün değil'):'';
  }
  const rows=[['Gaz',o=>fmt(o.d*100)+' %'],['Devir',o=>fmt(o.rpm)+' rpm'],['İtki / motor',o=>fmt(o.Tm/G*1000)+' g'],['Toplam itki',o=>fmt(o.Ttot/G*1000)+' g'],
    ['Akım / motor',o=>fmt(o.Im*o.d,1)+' A'],['Batarya akımı',o=>fmt(o.Ib,1)+' A'],['Batarya gerilimi',o=>fmt(o.V,2)+' V'],['Güç',o=>fmt(o.Pbat)+' W'],
    ['Verim',o=>fmt(o.Pbat>0?(o.Ttot/G*1000)/o.Pbat:0,2)+' g/W']];
  $('opTable').innerHTML=rows.map(([k,f])=>`<tr><td>${esc(tt(k))}</td><td>${hov?f(hov):'—'}</td><td>${f(half)}</td><td>${f(full)}</td></tr>`).join('');
  renderChecks(); drawChart(); try{ pidUpdate(); }catch(e){ console.error(e); } try{ if (typeof compatUpdate==='function') compatUpdate(); }catch(e){ console.error(e); }
  try{ if (typeof missionUpdate==='function') missionUpdate(); }catch(e){ console.error(e); }
  try{ if (typeof standUpdate==='function') standUpdate(); }catch(e){ console.error(e); }
  try{ if (typeof planeUpdate==='function') planeUpdate(); }catch(e){ console.error(e); } save();
}
// Kontrol listesini üretir (DOM'a dokunmaz; karşılaştırma ekranı da kullanır). R, S ve C güncel olmalı.
function checksList(){
  const {full,hov,TW,mG}=R, L=[];
  const add=(l,t,m)=>L.push({l,t,m});
  if (mG<=0) return L;
  if (TW<1) add('bd','Yerden kalkamaz',`Tam gaz itkisi ${fmt(full.Ttot/G*1000)} g, kütle ${fmt(mG)} g. Daha büyük pervane, yüksek KV/gerilim ya da hafif parça gerekir.`);
  else if (TW<1.6) add('bd','İtki payı çok düşük',`İtki/ağırlık ${fmt(TW,2)}. Kalkar ama manevra ve rüzgâr için pay neredeyse yok; en az 2:1 hedefle.`);
  else if (TW<2) add('wn','İtki payı sınırda',`İtki/ağırlık ${fmt(TW,2)}. Sakin havada yeterli, sert manevrada zayıf.`);
  else add('ok','İtki payı yeterli',`İtki/ağırlık ${fmt(TW,2)}.`);
  if (hov && hov.d>0.7) add('wn','Hover gazı yüksek',`%${fmt(hov.d*100)}. %50'nin altı tercih edilir; motorlar sürekli zorlanır ve ısınır.`);
  const pa=full.Im*full.d;
  if (pa>S.bat.esc) add('bd','ESC / sürücü aşırı yükte',`Tam gazda motor başına ${fmt(pa,1)} A, sınır ${fmt(S.bat.esc,1)} A. Sürücü ısınır ya da yanar.`);
  else add('ok','ESC / sürücü',`Tam gazda ${fmt(pa,1)} A, sınırın %${fmt(pa/S.bat.esc*100)} kadarı.`);
  if (pa>S.motor.imax) add('wn','Motor akımı yüksek',`Tam gaz akımı ${fmt(pa,1)} A, motorun sürekli değeri ${fmt(S.motor.imax,1)} A. Uzun süreli tam gazda ısınır.`);
  const bm=S.bat.cap/1000*S.bat.crate;
  if (full.Ib>bm) add('bd','Batarya zorlanıyor',`Tam gaz ${fmt(full.Ib,1)} A, deşarj sınırı ${fmt(bm,1)} A. Gerilim çöker, batarya ısınır.`);
  else add('ok','Batarya deşarjı',`Tam gaz ${fmt(full.Ib,1)} A, sınırın %${fmt(full.Ib/bm*100)} kadarı.`);
  const sag=(C.Voc-full.V)/C.Voc;
  { const mh=maxHoldTiltDeg();
    if (mh>0) add(mh<20?'wn':'ok', mh<20?'Eğilme payı dar':'Eğilme payı', `Tam gazda irtifa kaybetmeden en fazla ${fmt(mh)}° eğilebilir (cos θ = ağırlık / maks. itki). Daha fazla eğilince itkinin dikey bileşeni ağırlığı taşıyamaz.`); }
  { const tol=tolerance(C.N), area=chuteArea();
    if (tol===0) add(area>0?'ok':'wn', area>0?'Arıza güvenliği: paraşüt':'Pervane arızası toleransı yok',
      area>0?`Tek pervane kaybında kontrol kaybedilir ama paraşüt iniş hızını ~${fmt(chuteSpeed(C.massKg,area,C.rho),1)} m/s'ye düşürür.`
            :`${C.N} motorlu drone tek pervane kaybını dengeleyemez ve düşer. Heksa/okta yapı ya da paraşüt güvenliği artırır.`);
    else { const tw2=full.Ttot*((C.N-2)/C.N)/R.W;
      add(tw2>1.15?'ok':'wn', tw2>1.15?'Pervane arızası toleransı':'Arıza toleransı zayıf',
        tw2>1.15?`${tol} pervane kaybına kadar dengeler; 1 kayıpta kalan itki/ağırlık ${fmt(tw2,2)}, güvenli iniş yapabilir.`
                :`Teorik olarak ${tol} pervane kaybını dengeler ama kalan itki/ağırlık ${fmt(tw2,2)}; inişte zorlanır.`); }
    if (area>0){ const v=chuteSpeed(C.massKg,area,C.rho); if (v>6) add('wn','Paraşüt küçük',`İniş hızı ~${fmt(v,1)} m/s. 5 m/s altı için daha büyük paraşüt seç.`); } }
  if (sag>0.12) add('wn','Gerilim düşümü',`Tam gazda ${fmt(C.Voc,1)} V → ${fmt(full.V,1)} V (%${fmt(sag*100)}). İç direnç yüksek ya da akım fazla.`);
  if (hov){ const gw=(hov.Ttot/G*1000)/hov.Pbat; if (gw<3) add('wn','Hover verimi düşük',`${fmt(gw,2)} g/W. Genelde 4–8 g/W beklenir; büyük ve yavaş dönen pervane verimi artırır.`); }
  const mach=full.rpm/60*Math.PI*C.D/343;
  if (mach>0.75) add('wn','Pervane ucu hızlı',`Mach ${fmt(mach,2)}. 0,7 üstünde verim düşer, gürültü artar.`);
  if (!S.components.some(c=>c.cat==='sensor'&&/mpu|imu|bmi|icm/i.test(c.name)) && !S.components.some(c=>c.cat==='fc'&&/f4|f7|h7|pixhawk|cube|aio|yığın|stack/i.test(c.name)))
    add('wn','IMU yok',`Listede IMU/MPU görünmüyor. Ayrı modül kullanıyorsan ekle.`);
  const ord={bd:0,wn:1,ok:2}; L.sort((a,b)=>ord[a.l]-ord[b.l]);
  return L;
}
function renderChecks(){
  const L=checksList(); R.checks=L;
  if (R.mG<=0){ $('warns').innerHTML=`<li><span class="ic" style="color:var(--muted)">i</span><div><b>${esc(tt('Henüz bileşen yok'))}</b><span>${esc(tt('Bileşen ekledikçe kontroller burada belirir.'))}</span></div></li>`; $('checkSum').textContent=''; return; }
  const ic={bd:'×',wn:'!',ok:'✓'}, cls={bd:'bd',wn:'wn',ok:'ok'};
  $('warns').innerHTML=L.map(x=>`<li><span class="ic ${cls[x.l]}">${ic[x.l]}</span><div><b>${esc(tt(x.t))}</b><span>${esc(tt(x.m))}</span></div></li>`).join('');
  const nb=L.filter(x=>x.l==='bd').length, nw=L.filter(x=>x.l==='wn').length;
  $('checkSum').className='pill '+(nb?'bd':nw?'wn':'ok'); $('checkSum').textContent = tt(nb?`${nb} kritik`:nw?`${nw} uyarı`:'Sorun yok');
}

/* ================= chart ================= */
let chartHover=null, CH=null;
function drawChart(){
  const cv=$('chart'); const {ctx,w,h}=setupCanvas(cv); if (w<10) return;
  const ink=cssVar('--ink'), muted=cssVar('--muted'), line=cssVar('--line'), acc=cssVar('--accent'), acc2=cssVar('--accent2'), surf=cssVar('--surface');
  ctx.clearRect(0,0,w,h);
  const pts=[]; for(let i=0;i<=50;i++){ const o=operate(i/50); pts.push({x:i*2,T:o.Tm/G*1000,I:o.Im*o.d}); }
  const need=R.W/C.N/G*1000;
  const sp = typeof STAND!=='undefined' ? STAND.pts : [];  // test standı ölçümleri (standcal.js)
  const tMax=niceMax(Math.max(pts[50].T,need,...sp.map(p=>p.T))*1.05), iMax=niceMax(Math.max(...pts.map(p=>p.I),...sp.map(p=>p.I||0))*1.05);
  const L=46,Rr=40,T=10,B=28,pw=w-L-Rr,ph=h-T-B, X=x=>L+x/100*pw, YT=v=>T+ph-v/tMax*ph, YI=v=>T+ph-v/iMax*ph;
  ctx.font='11px "JetBrains Mono", monospace'; ctx.lineWidth=1;
  for(let k=0;k<=5;k++){ const y=T+ph*k/5;
    ctx.strokeStyle=line; ctx.beginPath(); ctx.moveTo(L,y); ctx.lineTo(L+pw,y); ctx.stroke();
    ctx.fillStyle=muted; ctx.textAlign='right'; ctx.textBaseline='middle'; ctx.fillText(fmt(tMax*(1-k/5),tMax<10?1:0),L-8,y);
    ctx.textAlign='left'; ctx.fillText(fmt(iMax*(1-k/5),iMax<10?1:0),L+pw+8,y); }
  ctx.fillStyle=muted; ctx.textAlign='center'; ctx.textBaseline='top';
  for(let k=0;k<=100;k+=25) ctx.fillText(k+'%',X(k),T+ph+8);
  if (need>0 && need<=tMax){ ctx.setLineDash([4,4]); ctx.strokeStyle=muted; ctx.beginPath(); ctx.moveTo(L,YT(need)); ctx.lineTo(L+pw,YT(need)); ctx.stroke(); ctx.setLineDash([]); }
  const grd=ctx.createLinearGradient(0,T,0,T+ph); grd.addColorStop(0,acc); grd.addColorStop(1,'rgba(0,0,0,0)');
  ctx.beginPath(); pts.forEach((p,i)=>i?ctx.lineTo(X(p.x),YT(p.T)):ctx.moveTo(X(p.x),YT(p.T))); ctx.lineTo(X(100),T+ph); ctx.lineTo(X(0),T+ph); ctx.closePath();
  ctx.globalAlpha=.16; ctx.fillStyle=grd; ctx.fill(); ctx.globalAlpha=1;
  ctx.lineJoin='round'; ctx.lineWidth=2.5; ctx.strokeStyle=acc; ctx.beginPath(); pts.forEach((p,i)=>i?ctx.lineTo(X(p.x),YT(p.T)):ctx.moveTo(X(p.x),YT(p.T))); ctx.stroke();
  ctx.lineWidth=2; ctx.strokeStyle=acc2; ctx.beginPath(); pts.forEach((p,i)=>i?ctx.lineTo(X(p.x),YI(p.I)):ctx.moveTo(X(p.x),YI(p.I))); ctx.stroke();
  ctx.fillStyle=acc; ctx.beginPath(); ctx.arc(X(100),YT(pts[50].T),4,0,7); ctx.fill();
  if (typeof standDraw==='function') standDraw(ctx,X,YT,YI);
  if (R.hov){ const hx=X(R.hov.d*100), hy=YT(R.hov.Tm/G*1000);
    ctx.strokeStyle=ink; ctx.globalAlpha=.25; ctx.beginPath(); ctx.moveTo(hx,T); ctx.lineTo(hx,T+ph); ctx.stroke(); ctx.globalAlpha=1;
    ctx.fillStyle=surf; ctx.strokeStyle=ink; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(hx,hy,5,0,7); ctx.fill(); ctx.stroke();
    ctx.fillStyle=ink; ctx.font='600 11px "Source Sans 3", sans-serif'; const right=hx>L+pw-100; ctx.textAlign=right?'right':'left'; ctx.textBaseline='top';
    ctx.fillText(tt(`Hover %${fmt(R.hov.d*100)} · ${fmt(R.hov.Tm/G*1000)} g`), hx+(right?-8:8), T+4); }
  CH={L,pw,T,ph};
  if (chartHover!=null){ // fareyle okuma
    const o=operate(chartHover/100), x=X(chartHover), tg=o.Tm/G*1000, ia=o.Im*o.d;
    ctx.strokeStyle=ink; ctx.globalAlpha=.45; ctx.setLineDash([2,3]); ctx.beginPath(); ctx.moveTo(x,T); ctx.lineTo(x,T+ph); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha=1;
    [[YT(tg),acc],[YI(ia),acc2]].forEach(([y,c])=>{ ctx.fillStyle=surf; ctx.strokeStyle=c; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(x,y,4.5,0,7); ctx.fill(); ctx.stroke(); });
    const lines=[`Gaz %${fmt(chartHover)}`,`İtki ${fmt(tg)} g`,`Akım ${fmt(ia,1)} A`,`${fmt(o.rpm)} rpm`].map(tt);
    ctx.font='500 12px "Source Sans 3", sans-serif'; const bw=Math.max(...lines.map(l=>ctx.measureText(l).width))+20, bh=lines.length*17+12;
    const bx = x+12+bw > L+pw ? x-12-bw : x+12, by=T+8;
    ctx.fillStyle=surf; ctx.strokeStyle=line; ctx.lineWidth=1; ctx.beginPath(); ctx.roundRect?ctx.roundRect(bx,by,bw,bh,8):ctx.rect(bx,by,bw,bh); ctx.fill(); ctx.stroke();
    lines.forEach((l,i)=>{ ctx.fillStyle=i===1?acc:i===2?acc2:i===0?ink:muted; ctx.textAlign='left'; ctx.textBaseline='top'; ctx.fillText(l,bx+10,by+8+i*17); });
  }
}

$('chart').addEventListener('pointermove',e=>{ if(!CH) return; const r=e.currentTarget.getBoundingClientRect(), g=(e.clientX-r.left-CH.L)/CH.pw*100; chartHover=g>=0&&g<=100?Math.round(g):null; drawChart(); });
$('chart').addEventListener('pointerleave',()=>{ chartHover=null; drawChart(); });
