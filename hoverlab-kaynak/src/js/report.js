/* HoverLab · report.js
 * Dışa aktarma: yazdırılabilir rapor (tarayıcının "PDF olarak kaydet" seçeneğiyle PDF olur) ve CSV parça listesi.
 * Proje raporlarına (okul, TEKNOFEST vb.) doğrudan eklenebilecek biçimde hazırlanır. İki dilde: tl('Türkçe','English').
 * © 2026 HoverLab. Tüm hakları saklıdır. */
'use strict';

const pct = v => LANG==='en' ? `${fmt(v)}%` : `%${fmt(v)}`;
const enNum = s => LANG==='en' ? String(s).replace(/(\d),(\d)/g,'$1.$2') : s;
const rpName = c => LANG==='en' ? enNum(trName(c.name)) : c.name;
const rpNum = (v,d=0) => (isFinite(v)?v:0).toLocaleString(locale(),{minimumFractionDigits:d,maximumFractionDigits:d,useGrouping:false});
function rpRows(){
  return S.components.map(c=>{ const q=compQty(c);
    return {cat:tt(CAT[c.cat]||'Diğer'), name:rpName(c), qty:q, w:c.w||0, tot:(c.w||0)*q}; });
}
function rpSummary(){
  const {full,hov,TW,mG}=R, items=[
    [tl('Kalkış ağırlığı','Takeoff weight'), `${fmt(mG)} g`],
    [tl('Motor sayısı','Motor count'), String(S.motorCount)],
    [tl('Maks. itki','Max thrust'), `${fmt(full.Ttot/G*1000)} g`],
    [tl('İtki/ağırlık','Thrust-to-weight'), mG>0?fmt(TW,2):'—'],
    [tl('Hover gazı','Hover throttle'), hov?pct(hov.d*100):'—'],
    [tl('Hover uçuş süresi','Hover flight time'), hov&&R.tmin?`${fmt(R.tmin,1)} ${tl('dk','min')}`:'—'],
    [tl('Hover akımı','Hover current'), hov?`${fmt(hov.Ib,1)} A`:'—'],
    [tl('Tam gaz akımı','Full-throttle current'), `${fmt(full.Ib,1)} A`],
    [tl('Motor','Motor'), `${fmt(S.motor.kv)} KV · Rm ${fmt(S.motor.rm,3)} Ω · I₀ ${fmt(S.motor.i0,2)} A · ${fmt(S.motor.imax)} A`],
    [tl('Pervane','Propeller'), `${fmt(S.prop.d,1)}×${fmt(S.prop.p,1)}″ · ${S.prop.b} ${tl('kanat','blades')}`],
    [tl('Batarya','Battery'), `${S.bat.cells}S ${S.bat.chem==='liion'?'Li-ion':'LiPo'} · ${fmt(S.bat.cap)} mAh · ${fmt(S.bat.crate)}C`],
    [tl('ESC sınırı','ESC limit'), `${fmt(S.bat.esc,1)} A`],
    [tl('Ortam','Environment'), `${fmt(S.env.alt)} m · ${fmt(S.env.temp)} °C · ρ ${fmt(C.rho,3)} kg/m³`],
  ];
  return items;
}

/* ---- CSV ---- */
function exportCsv(){
  const sep = LANG==='en' ? ',' : ';';
  const q = v => { v=String(v); return /[",;\n]/.test(v) ? '"'+v.replace(/"/g,'""')+'"' : v; };
  const lines=[[tl('Kategori','Category'),tl('Parça','Part'),tl('Adet','Qty'),tl('Birim ağırlık (g)','Unit weight (g)'),tl('Toplam (g)','Total (g)')].map(q).join(sep)];
  const rows=rpRows(); rows.forEach(r=>lines.push([r.cat,r.name,r.qty,rpNum(r.w,1),rpNum(r.tot,1)].map(q).join(sep)));
  lines.push(['',tl('Toplam','Total'),'','',rpNum(R.mG,1)].map(q).join(sep), '');
  rpSummary().forEach(([k,v])=>lines.push([q(k),q(v)].join(sep)));
  const blob=new Blob(['﻿'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'});
  rpDownload(blob, rpFile('csv'));
  rpMsg(tl('CSV indirildi. Excel ya da Google E-Tablolar ile açabilirsin.','CSV downloaded. Open it with Excel or Google Sheets.'));
}
function rpFile(ext){ const d=new Date(), p=n=>String(n).padStart(2,'0'); return `hoverlab-${tl('tasarim','design')}-${d.getFullYear()}${p(d.getMonth()+1)}${p(d.getDate())}.${ext}`; }
function rpDownload(blob, name){ const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); },1000); }
let rpT=null; function rpMsg(m){ const e=$('rpMsg'); if(!e) return; e.textContent=m; clearTimeout(rpT); rpT=setTimeout(()=>e.textContent='',5000); }

/* ---- Yazdırılabilir rapor (PDF) ---- */
function reportHtml(){
  const ce = typeof compatEval==='function' ? compatEval(S,{full:R.full, checks:R.checks}) : null;
  const lvl = ce && !ce.empty ? LEVEL_TXT[ce.level]() : null;
  let chart=''; try{ chart=$('chart').toDataURL('image/png'); }catch(e){}
  const rows=rpRows(), d=new Date().toLocaleDateString(locale(),{day:'numeric',month:'long',year:'numeric'});
  const checks=(R.checks||[]).map(x=>({l:x.l,t:tt(x.t),m:tt(x.m)}));
  const ic={bd:'×',wn:'!',ok:'✓',i:'i'};
  const opRows=[[tl('Gaz','Throttle'),o=>pct(o.d*100)],[tl('Devir','RPM'),o=>`${fmt(o.rpm)} rpm`],[tl('İtki / motor','Thrust / motor'),o=>`${fmt(o.Tm/G*1000)} g`],
    [tl('Toplam itki','Total thrust'),o=>`${fmt(o.Ttot/G*1000)} g`],[tl('Batarya akımı','Battery current'),o=>`${fmt(o.Ib,1)} A`],[tl('Güç','Power'),o=>`${fmt(o.Pbat)} W`]];
  const cols=[R.hov,R.half,R.full];
  const ms = typeof MS!=='undefined' && MS.res && !MS.res.empty && MS.m && MS.m.segs.length ? MS.res : null;
  return `<!doctype html><html lang="${LANG}"><head><meta charset="utf-8"><title>HoverLab · ${esc(tl('Tasarım raporu','Design report'))}</title>
<style>
  @page{size:A4;margin:16mm 14mm}
  *{box-sizing:border-box} body{font:11pt/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#0f2a30;margin:0;padding:18px}
  h1{font-size:20pt;margin:0} h2{font-size:12.5pt;margin:18px 0 6px;padding-bottom:4px;border-bottom:2px solid #0369A1;break-after:avoid}
  .top{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:1px solid #ddd;padding-bottom:8px}
  .brand{color:#0369A1;font-weight:800} .muted{color:#4f6e74;font-size:9.5pt}
  table{width:100%;border-collapse:collapse;font-size:10pt;break-inside:avoid} th,td{padding:5px 6px;border-bottom:1px solid #d3ecee;text-align:left;vertical-align:top}
  th{background:#eef9f9;font-weight:700} td.n,th.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap} tfoot td{font-weight:700;border-top:2px solid #0f2a30}
  .kpi{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px} .kpi div{border:1px solid #d3ecee;border-radius:8px;padding:8px}
  .kpi b{display:block;font-size:15pt} .kpi small{color:#4f6e74}
  ul.ck{list-style:none;padding:0;margin:0} ul.ck li{display:flex;gap:8px;padding:5px 0;border-bottom:1px solid #eee;break-inside:avoid}
  .ic{flex:none;width:18px;height:18px;border-radius:50%;display:inline-grid;place-items:center;font-size:9pt;font-weight:800;color:#fff}
  .ic.ok{background:#2B9348}.ic.wn{background:#C27C0E}.ic.bd{background:#B42318}.ic.i{background:#11A39A}
  .chart{width:100%;border:1px solid #d3ecee;border-radius:8px} .note{font-size:9pt;color:#4f6e74;margin-top:16px}
  .grid2{display:grid;grid-template-columns:1fr 1fr;gap:14px}
  @media print{body{padding:0} .noprint{display:none}}
  .noprint{position:sticky;top:0;background:#fff;padding:8px 0;margin-bottom:8px;border-bottom:1px solid #eee}
  .noprint button{font:inherit;padding:7px 14px;border-radius:999px;border:0;background:#0369A1;color:#fff;font-weight:700;cursor:pointer}
</style></head><body>
<div class="noprint"><button onclick="print()">${esc(tl('Yazdır / PDF olarak kaydet','Print / save as PDF'))}</button> <span class="muted">${esc(tl('Yazdırma penceresinde hedef olarak "PDF olarak kaydet"i seç.','In the print dialog choose "Save as PDF" as the destination.'))}</span></div>
<div class="top"><div><div class="brand">HoverLab</div><h1>${esc(tl('Drone tasarım raporu','Drone design report'))}</h1></div><div class="muted">${esc(d)}</div></div>
<div class="kpi">
  <div><b>${fmt(R.mG)} g</b><small>${esc(tl('kalkış ağırlığı','takeoff weight'))}</small></div>
  <div><b>${R.mG>0?fmt(R.TW,2):'—'}</b><small>${esc(tl('itki/ağırlık','thrust/weight'))}</small></div>
  <div><b>${R.hov?pct(R.hov.d*100):'—'}</b><small>${esc(tl('hover gazı','hover throttle'))}</small></div>
  <div><b>${R.hov&&R.tmin?fmt(R.tmin,1)+' '+tl('dk','min'):'—'}</b><small>${esc(tl('hover uçuş süresi','hover flight time'))}</small></div>
</div>
<h2>${esc(tl('Parça listesi','Parts list'))}</h2>
<table><thead><tr><th>${esc(tl('Kategori','Category'))}</th><th>${esc(tl('Parça','Part'))}</th><th class="n">${esc(tl('Adet','Qty'))}</th><th class="n">${esc(tl('Birim (g)','Unit (g)'))}</th><th class="n">${esc(tl('Toplam (g)','Total (g)'))}</th></tr></thead>
<tbody>${rows.map(r=>`<tr><td>${esc(r.cat)}</td><td>${esc(r.name)}</td><td class="n">${r.qty}</td><td class="n">${fmt(r.w,r.w%1?1:0)}</td><td class="n">${fmt(r.tot,r.tot%1?1:0)}</td></tr>`).join('')}</tbody>
<tfoot><tr><td></td><td>${esc(tl('Toplam','Total'))}</td><td></td><td></td><td class="n">${fmt(R.mG)} g</td></tr></tfoot></table>

<div class="grid2">
<div><h2>${esc(tl('Teknik değerler','Specifications'))}</h2><table><tbody>${rpSummary().map(([k,v])=>`<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table></div>
<div><h2>${esc(tl('Çalışma noktaları','Operating points'))}</h2><table><thead><tr><th></th><th class="n">Hover</th><th class="n">${pct(50)}</th><th class="n">${esc(tl('Tam gaz','Full'))}</th></tr></thead>
<tbody>${opRows.map(([k,f])=>`<tr><th>${esc(k)}</th>${cols.map(o=>`<td class="n">${o?esc(f(o)):'—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
</div>
${chart?`<h2>${esc(tl('Gaz – itki ve akım eğrisi','Throttle – thrust and current curve'))}</h2><img class="chart" src="${chart}" alt="">`:''}
${ms?`<h2>${esc(tl('Görev planı','Mission plan'))}</h2>
<p><b>${esc(ms.fail?tl('Tamamlanamaz','Cannot complete'):ms.level==='wn'?tl('Yedeğe giriyor','Dips into reserve'):tl('Tamamlanır','Completes'))}</b> · ${esc(tl('süre','time'))} ${msTime(ms.t)} · ${esc(tl('mesafe','distance'))} ${esc(msDist(ms.dist))} · ${fmt(ms.mAh)} mAh · ${esc(tl('kalan batarya','battery left'))} ${esc(msPct(ms.soc))}${MS.m.wind?` · ${esc(tl('rüzgâr','wind'))} ${fmt(MS.m.wind,1)} m/s`:''}</p>
<table><thead><tr><th>#</th><th>${esc(tl('Adım','Step'))}</th><th class="n">${esc(tl('Süre','Time'))}</th><th class="n">${esc(tl('Akım','Current'))}</th><th class="n">mAh</th><th class="n">${esc(tl('Kalan','Left'))}</th></tr></thead>
<tbody>${ms.segs.map(x=>`<tr><td>${x.i+1}</td><td>${esc(MS_TYPES[x.t][LANG==='en'?'en':'tr'])}</td><td class="n">${x.t==='drop'||x.status==='skip'?'—':msTime(x.dur)}</td><td class="n">${x.I?fmt(x.I,1)+' A':'—'}</td><td class="n">${x.mAh?fmt(x.mAh):'—'}</td><td class="n">${x.status==='skip'?'—':esc(msPct(x.soc1))}</td></tr>`).join('')}</tbody></table>`:''}
<h2>${esc(tl('Kontroller','Checks'))}</h2>
<ul class="ck">${checks.map(x=>`<li><span class="ic ${x.l}">${ic[x.l]}</span><div><b>${esc(x.t)}</b><br><span class="muted">${esc(x.m)}</span></div></li>`).join('')}</ul>
${ce&&!ce.empty?`<h2>${esc(tl('Uygunluk ve uçuş riski','Compatibility & flight risk'))}</h2>
<p><b>${esc(lvl[0])}</b>${ce.level==='missing'?'':` · ${esc(tl('Risk puanı','Risk score'))} ${ce.score}/100`} — ${esc(lvl[1])}</p>
<ul class="ck">${ce.items.map(x=>`<li><span class="ic ${x.l}">${ic[x.l]}</span><div>${x.pair?`<span class="muted">${esc(x.pair)}</span><br>`:''}<b>${esc(x.t)}</b><br><span class="muted">${esc(x.m)}</span></div></li>`).join('')}</ul>`:''}
<p class="note">${esc(tl('Bu rapor HoverLab ile oluşturuldu. Değerler fiziksel modele dayalı tahminlerdir (statik itki, sabit hover); katalog ağırlıkları tipik değerlerdir. Parça seçmeden önce üretici verileriyle doğrulayın.',
  'Generated with HoverLab. Values are estimates from a physical model (static thrust, steady hover); catalog weights are typical values. Verify with manufacturer data before choosing parts.'))}</p>
</body></html>`;
}
function exportPdf(){
  if (!S.components.length) return rpMsg(tl('Önce tasarıma parça ekle.','Add parts to the design first.'));
  const html=reportHtml(), w=window.open('','_blank');
  if (w && w.document){ w.document.open(); w.document.write(html); w.document.close(); w.focus(); setTimeout(()=>{ try{ w.print(); }catch(e){} },500);
    rpMsg(tl('Rapor yeni sekmede açıldı; yazdırma penceresinde "PDF olarak kaydet"i seç.','The report opened in a new tab; choose "Save as PDF" in the print dialog.')); }
  else { rpDownload(new Blob([html],{type:'text/html;charset=utf-8'}), rpFile('html'));
    rpMsg(tl('Açılır pencere engellendi; rapor HTML olarak indirildi. Açıp yazdırarak PDF yapabilirsin.','Pop-up blocked; the report was downloaded as HTML. Open and print it to make a PDF.')); }
}
if (typeof document!=='undefined' && document.getElementById('rpPdf')){
  $('rpPdf').addEventListener('click',exportPdf);
  $('rpCsv').addEventListener('click',()=>{ if (!S.components.length) return rpMsg(tl('Önce tasarıma parça ekle.','Add parts to the design first.')); exportCsv(); });
}
