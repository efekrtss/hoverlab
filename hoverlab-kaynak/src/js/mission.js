/* HoverLab · mission.js
 * Görev planlayıcı: kalkış, seyir, hover, yük bırakma ve iniş adımlarından oluşan bir görev için
 * batarya tüketimini, kalan kapasiteyi ve görevin tamamlanıp tamamlanamayacağını hesaplar.
 * İleri uçuş: itki hem ağırlığı hem sürüklemeyi karşılar, T = √(W² + D²), D = ½·ρ·1,5·CdA·v² (simülasyondaki yatay sürüklemeyle aynı).
 * Dikey hareket (momentum teorisi): tırmanışta pervaneden geçen hava hızlanır, güç P/P_hover = (vz/2 + √(vz²/4 + vh²)) / vh kadar artar;
 * alçalışta aynı oranla azalır (vh = √(T / (2·ρ·A)) hover'daki indüklenmiş hız, A toplam pervane diski alanı).
 * Rüzgâr hava hızını değiştirir: karşıdan v+w, arkadan |v−w|, yandan √(v²+w²); hover'da drone rüzgâra karşı eğilir.
 * missionRun() / missionBest() DOM kullanmaz; tests/ altında doğrudan çalıştırılır. © 2026 HoverLab. Tüm hakları saklıdır. */
'use strict';

const MS_MAX_TILT = 45*Math.PI/180;   // bu eğimin üstünde hız tutulamaz sayılır
const MS_TYPES = {
  climb:   {tr:'Kalkış / tırmanış', en:'Take-off / climb', f:[['h','m',30,1,2000],['vz','m/s',2.5,0.3,15]]},
  cruise:  {tr:'Seyir',             en:'Cruise',           f:[['dist','m',500,1,200000],['v','m/s',10,0.5,60]]},
  hover:   {tr:'Hover',             en:'Hover',            f:[['time','s',60,1,36000]]},
  drop:    {tr:'Yük bırak',         en:'Drop payload',     f:[['g','g',100,0,50000]]},
  descend: {tr:'Alçalış / iniş',    en:'Descent / landing',f:[['h','m',30,1,2000],['vz','m/s',1.5,0.3,10]]},
};
const MS_DIRS = {head:['rüzgâra karşı','headwind'], tail:['rüzgâr arkadan','tailwind'], cross:['yan rüzgâr','crosswind']};
function msSanitize(x){
  const n=(v,d,lo,hi)=>{ v=parseFloat(v); return isFinite(v)?Math.min(hi,Math.max(lo,v)):d; };
  const m={wind:0, segs:[]};
  if (!x || typeof x!=='object') return null;
  m.wind=n(x.wind,0,0,30);
  (Array.isArray(x.segs)?x.segs:[]).slice(0,24).forEach(s=>{
    if (!s || !MS_TYPES[s.t]) return; const o={t:s.t};
    MS_TYPES[s.t].f.forEach(([k,,d,lo,hi])=>{ o[k]=n(s[k],d,lo,hi); });
    if (s.t==='cruise') o.dir=MS_DIRS[s.dir]?s.dir:'head';
    m.segs.push(o);
  });
  return m;
}
const msSeg=(t,o)=>{ const s={t}; MS_TYPES[t].f.forEach(([k,,d])=>s[k]=d); if (t==='cruise') s.dir='head'; return Object.assign(s,o||{}); };
const MS_TEMPLATES = {
  tour:   {tr:'Kısa tur',   en:'Short loop', make:()=>[msSeg('climb',{h:20,vz:3}),msSeg('cruise',{dist:500,v:10,dir:'head'}),msSeg('hover',{time:30}),msSeg('cruise',{dist:500,v:10,dir:'tail'}),msSeg('descend',{h:20,vz:1.5})]},
  deliver:{tr:'Teslimat',   en:'Delivery',   make:p=>[msSeg('climb',{h:30,vz:2.5}),msSeg('cruise',{dist:1000,v:10,dir:'head'}),msSeg('descend',{h:25,vz:1.5}),msSeg('hover',{time:10}),
            msSeg('drop',{g:p}),msSeg('climb',{h:25,vz:2.5}),msSeg('cruise',{dist:1000,v:10,dir:'tail'}),msSeg('descend',{h:30,vz:1.5})]},
  watch:  {tr:'Gözetleme',  en:'Surveillance',make:()=>[msSeg('climb',{h:50,vz:3}),msSeg('cruise',{dist:800,v:12,dir:'cross'}),msSeg('hover',{time:300}),msSeg('cruise',{dist:800,v:12,dir:'cross'}),msSeg('descend',{h:50,vz:2})]},
  survey: {tr:'Haritalama', en:'Mapping',    make:()=>[msSeg('climb',{h:60,vz:3}),msSeg('cruise',{dist:3000,v:8,dir:'cross'}),msSeg('descend',{h:60,vz:2})]},
};

/* ---- Fizik ----
 * Batarya gerilimi boşaldıkça düşer; aynı itki için gereken gaz ve akım artar. Bu yüzden birkaç doluluk düzeyinde
 * (SOC) gaz–itki–akım eğrisi bir kez hesaplanır, adımlar sırasında bu tablodan ara değerle okunur. */
const MS_SOC=[0,0.05,0.1,0.25,0.4,0.55,0.7,0.85,1], MS_D=[0,.05,.1,.15,.2,.25,.3,.35,.4,.45,.5,.55,.6,.65,.7,.75,.8,.85,.9,.95,1];
// Tablo kütleden bağımsızdır: yalnız motor, pervane, batarya, ortam ya da motor sayısı değişince yeniden hesaplanır.
let msTabCache={key:'', tab:null};
function missionTable(){
  const key=JSON.stringify([S.motor,S.prop,S.bat,S.env,S.motorCount]);
  if (msTabCache.key===key) return msTabCache.tab;
  const tab=MS_SOC.map(soc=>{ const Voc=S.bat.cells*cellVoc(soc);
    return MS_D.map(d=>{ const o=operate(d,Voc); return {d,T:o.Ttot,I:o.Ib,P:o.Pbat}; }); });
  msTabCache={key, tab}; return tab;
}
function msLevel(pts,T){
  if (T>pts[pts.length-1].T) return null;
  if (T<=pts[0].T) return pts[0];
  for (let i=1;i<pts.length;i++) if (pts[i].T>=T){ const a=pts[i-1], b=pts[i], u=(T-a.T)/Math.max(1e-12,b.T-a.T);
    return {d:a.d+u*(b.d-a.d), I:a.I+u*(b.I-a.I), P:a.P+u*(b.P-a.P)}; }
  return null;
}
// Belirli doluluk ve toplam itki için {d gaz, I batarya akımı, P güç}; itki yetmiyorsa null
function msNeed(tab,soc,T){
  soc=Math.max(0,Math.min(1,soc));
  let k=0; while (k<MS_SOC.length-2 && MS_SOC[k+1]<soc) k++;
  const a=msLevel(tab[k],T), b=msLevel(tab[k+1],T); if (!a||!b) return null;
  const u=(soc-MS_SOC[k])/(MS_SOC[k+1]-MS_SOC[k]);
  return {d:a.d+u*(b.d-a.d), I:a.I+u*(b.I-a.I), P:a.P+u*(b.P-a.P)};
}
// Dikey hızın güce etkisi (vz > 0 tırmanış, < 0 alçalış). Hızlı alçalışta (girdap halkası bölgesi) teori geçersizdir: çarpan 0,7'nin altına inmez.
function msClimbFactor(T, vz){
  const A=C.N*Math.PI*C.D*C.D/4; if (!(A>0) || !(T>0)) return 1;
  const vh=Math.sqrt(T/(2*C.rho*A)); return Math.max(0.7, (vz/2+Math.sqrt(vz*vz/4+vh*vh))/vh);
}
// Görevi baştan sona yürütür. Kullanıcının S/C durumunu değiştirmez (derive() çağrılmış olmalı).
function missionRun(ms, tab){
  const out={segs:[], pts:[{t:0,soc:1}], fail:null, reserveAt:null, t:0, dist:0, mAh:0, Wh:0, soc:1, alt:0, floor:1-S.bat.usable/100};
  const m0=C.massKg; if (!(m0>0) || !ms) return {...out, empty:true};
  tab=tab||missionTable();
  const capAh=S.bat.cap/1000, k=0.5*C.rho*S.env.cda, kH=1.5*k, w=ms.wind||0;
  let mass=m0, soc=1, alt=0, t=0;
  for (let i=0;i<ms.segs.length;i++){
    const sg=ms.segs[i], W=mass*G, r={i, t:sg.t, dur:0, T:W, tilt:0, air:0, I:0, d:0, mAh:0, soc0:soc, soc1:soc, status:'ok', mass};
    out.segs.push(r);
    if (out.fail){ r.status='skip'; continue; }
    if (sg.t==='drop'){ const dm=Math.min(sg.g/1000, Math.max(0,mass-0.2*m0)); mass-=dm; r.dropped=dm*1000; if (dm*1000<sg.g-0.5) r.status='clamp'; continue; }
    let dist=0;
    if (sg.t==='climb'){ r.dur=sg.h/sg.vz; r.T=W+k*sg.vz*sg.vz; alt+=sg.h; }
    else if (sg.t==='descend'){ const h=Math.min(sg.h,alt); r.dur=h/sg.vz; r.T=Math.max(0.3*W, W-k*sg.vz*sg.vz); alt-=h; if (h<sg.h-0.01) r.status='clamp'; }
    else if (sg.t==='hover'){ r.dur=sg.time; r.air=w; const D=kH*w*w; r.T=Math.hypot(W,D); r.tilt=Math.atan2(D,W); }
    else if (sg.t==='cruise'){ r.dur=sg.dist/sg.v; dist=sg.dist;
      r.air = sg.dir==='tail' ? Math.abs(sg.v-w) : sg.dir==='cross' ? Math.hypot(sg.v,w) : sg.v+w;
      const D=kH*r.air*r.air; r.T=Math.hypot(W,D); r.tilt=Math.atan2(D,W); }
    if (r.tilt>MS_MAX_TILT){ r.status='tilt'; out.fail={seg:i, why:'tilt', t}; continue; }
    const n=Math.max(1,Math.min(150,Math.ceil(r.dur/2))), dt=r.dur/n; let sumI=0, sumD=0, done=0;
    const pf = sg.t==='climb' ? msClimbFactor(r.T, sg.vz) : sg.t==='descend' ? msClimbFactor(r.T, -sg.vz) : 1;
    for (let j=0;j<n;j++){
      let q=msNeed(tab,soc,r.T);
      if (!q){ r.status='thrust'; out.fail={seg:i, why:'thrust', t}; break; }
      if (pf!==1) q={d:q.d, I:S.bat.avA+(q.I-S.bat.avA)*pf, P:q.P*pf};
      const dA=q.I*dt/3600; soc-=dA/capAh; out.mAh+=dA*1000; out.Wh+=q.P*dt/3600; r.mAh+=dA*1000; sumI+=q.I*dt; sumD+=q.d*dt; t+=dt; done+=dt;
      if (soc<=out.floor && out.reserveAt==null) out.reserveAt={seg:i, t};
      if (soc<=0){ soc=0; r.status='battery'; out.fail={seg:i, why:'battery', t}; out.pts.push({t,soc}); break; }
      out.pts.push({t,soc});
    }
    if (r.dur>0 && done>0){ r.I=sumI/done; r.d=sumD/done; }
    out.dist += r.dur>0 ? dist*done/r.dur : 0;
    r.soc1=soc;
  }
  Object.assign(out,{t, soc, alt, mass});
  out.level = out.fail ? 'bd' : soc<out.floor ? 'wn' : 'ok';
  return out;
}
// Rüzgârsız düz seyirde en uzun menzili veren hız (yarı dolu batarya ile; kullanılabilir kapasitenin tamamı seyirde)
function missionBest(tab){
  const m0=C.massKg; if (!(m0>0) || !(S.env.cda>0)) return null;
  tab=tab||missionTable();
  const W=m0*G, kH=1.5*0.5*C.rho*S.env.cda, Ah=S.bat.cap/1000*S.bat.usable/100;
  let best=null, vmax=0;
  for (let v=1; v<=60; v+=0.5){
    const D=kH*v*v; if (Math.atan2(D,W)>MS_MAX_TILT) break;
    const q=msNeed(tab,0.55,Math.hypot(W,D)); if (!q) break;
    vmax=v; const range=v*Ah/q.I*3600;
    if (!best || range>best.range) best={v, range, I:q.I, tmin:Ah/q.I*60};
  }
  return best ? {...best, vmax} : null;
}

/* ---- Tarayıcı tarafı ---- */
const MS_KEY='hoverlab-mission';
const MS = {m:null, res:null, best:null, add:'cruise'};
function msPayloadGuess(){ const c=S && S.components.find(c=>/faydalı yük|payload/i.test(c.name)); return c ? Math.round(c.w*(c.pm?S.motorCount:c.qty||1)) : 200; }
function msLoad(){ let x=null; try{ x=msSanitize(JSON.parse(localStorage.getItem(MS_KEY))); }catch(e){} MS.m = x && x.segs.length ? x : {wind:0, segs:MS_TEMPLATES.tour.make()}; }
function msSave(){ try{ localStorage.setItem(MS_KEY, JSON.stringify(MS.m)); }catch(e){} }
const msTime = s => { s=Math.max(0,Math.round(s)); const h=Math.floor(s/3600), m=Math.floor(s%3600/60), x=s%60; return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0'); };
const msPct = v => LANG==='en' ? `${fmt(v*100)}%` : `%${fmt(v*100)}`;
const msDist = m => m>=1000 ? `${fmt(m/1000,m>=10000?1:2)} km` : `${fmt(m)} m`;
function msRenderCtl(){
  const M=MS.m, L=LANG==='en'?'en':'tr';
  $('msTitle').textContent=tl('Görev planlayıcı','Mission planner');
  $('msFine').textContent=tl('Model: itki ağırlığı ve sürüklemeyi karşılar (T = √(W² + D²)); ileri uçuştaki ek kaldırma (öteleme kaldırması) hesaba katılmaz, bu yüzden seyir tüketimi biraz kötümser çıkar. Batarya gerilimi boşaldıkça düşer ve aynı itki için daha çok akım çekilir. Sürükleme alanı CdA "Ortam" sekmesinden ayarlanır.',
    'Model: thrust covers weight and drag (T = √(W² + D²)); the extra lift in forward flight (translational lift) is ignored, so cruise consumption comes out slightly pessimistic. Battery voltage sags as it drains, so the same thrust draws more current. The drag area CdA is set in the "Environment" tab.');
  $('msChart').setAttribute('aria-label',tl('Görev boyunca batarya doluluğu','Battery charge over the mission'));
  $('msTable').setAttribute('aria-label',tl('Görev adımları','Mission steps'));
  $('msSub').textContent=tl('Uçuşunu adım adım kur: kalkış, seyir, hover, yük bırakma, iniş. Batarya yeter mi, ne kadar kalır, burada görürsün.',
    'Build your flight step by step: take-off, cruise, hover, payload drop, landing. See whether the battery lasts and how much is left.');
  const fld=(i,k,unit,val,lo,hi)=>`<label class="ms-f"><span>${esc(tl({h:'yükseklik',vz:'hız',dist:'mesafe',v:'hız',time:'süre',g:'kütle'}[k],{h:'height',vz:'speed',dist:'distance',v:'speed',time:'time',g:'mass'}[k]))}</span><span class="unit"><input type="number" data-i="${i}" data-k="${k}" min="${lo}" max="${hi}" step="any" value="${val}"><span>${unit}</span></span></label>`;
  $('msCtl').innerHTML = `
    <span class="lbl">${esc(tl('Hazır görevler','Mission templates'))}</span>
    <div class="dz-chips" id="msTpl">${Object.entries(MS_TEMPLATES).map(([k,v])=>`<button type="button" data-t="${k}">${esc(v[L])}</button>`).join('')}</div>
    <label class="ms-wind"><span class="lbl">${esc(tl('Rüzgâr hızı','Wind speed'))}</span><span class="unit"><input type="number" id="msWind" min="0" max="30" step="0.5" value="${M.wind}"><span>m/s</span></span></label>
    <ol class="ms-list">${M.segs.map((s,i)=>`<li class="ms-seg" data-t="${s.t}">
      <span class="ms-n">${i+1}</span>
      <div class="ms-body"><b>${esc(MS_TYPES[s.t][L])}</b><div class="ms-fs">
        ${MS_TYPES[s.t].f.map(([k,u,,lo,hi])=>fld(i,k,u,s[k],lo,hi)).join('')}
        ${s.t==='cruise'?`<label class="ms-f"><span>${esc(tl('rüzgâr','wind'))}</span><select data-i="${i}" data-k="dir">${Object.entries(MS_DIRS).map(([k,v])=>`<option value="${k}" ${s.dir===k?'selected':''}>${esc(tl(v[0],v[1]))}</option>`).join('')}</select></label>`:''}
      </div></div>
      <div class="ms-acts"><button type="button" class="ms-mv" data-up="${i}" ${i?'':'disabled'} aria-label="${esc(tl(`${i+1}. adımı yukarı taşı`,`Move step ${i+1} up`))}">↑</button><button type="button" class="del" data-del="${i}" aria-label="${esc(tl(`${i+1}. adımı sil`,`Delete step ${i+1}`))}">×</button></div>
    </li>`).join('')}</ol>
    <div class="row ms-add"><label class="sr" for="msAddT">${esc(tl('Eklenecek adım','Step to add'))}</label><select id="msAddT">${Object.entries(MS_TYPES).map(([k,v])=>`<option value="${k}" ${k===MS.add?'selected':''}>${esc(v[L])}</option>`).join('')}</select>
      <button class="btn" type="button" id="msAddB">${esc(tl('+ Adım ekle','+ Add step'))}</button></div>`;
  $('msTpl').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; MS.m.segs=MS_TEMPLATES[b.dataset.t].make(msPayloadGuess()); msSave(); msRenderCtl(); missionUpdate(); });
  $('msWind').addEventListener('input',e=>{ MS.m.wind=Math.min(30,Math.max(0,parseFloat(e.target.value)||0)); msSave(); missionUpdate(); });
  $('msCtl').querySelectorAll('.ms-seg [data-k]').forEach(inp=>inp.addEventListener(inp.tagName==='SELECT'?'change':'input',()=>{
    const s=MS.m.segs[+inp.dataset.i], k=inp.dataset.k; if (!s) return;
    if (k==='dir') s[k]=inp.value; else { const f=MS_TYPES[s.t].f.find(x=>x[0]===k), v=parseFloat(inp.value); if (isFinite(v)) s[k]=Math.min(f[4],Math.max(f[3],v)); }
    msSave(); missionUpdate(); }));
  $('msCtl').querySelectorAll('[data-del]').forEach(b=>b.addEventListener('click',()=>{ MS.m.segs.splice(+b.dataset.del,1); msSave(); msRenderCtl(); missionUpdate();
    const n=$('msCtl').querySelectorAll('[data-del]'); (n[Math.min(+b.dataset.del,n.length-1)]||$('msAddB')).focus(); }));
  $('msCtl').querySelectorAll('[data-up]').forEach(b=>b.addEventListener('click',()=>{ const i=+b.dataset.up, a=MS.m.segs; [a[i-1],a[i]]=[a[i],a[i-1]]; msSave(); msRenderCtl(); missionUpdate();
    const u=$('msCtl').querySelector(`[data-up="${i-1}"]`); (u&&!u.disabled?u:$('msCtl').querySelector(`[data-up="${i}"]`)).focus(); }));
  $('msAddT').addEventListener('change',e=>{ MS.add=e.target.value; });
  $('msAddB').addEventListener('click',()=>{ if (MS.m.segs.length>=24) return; MS.m.segs.push(msSeg(MS.add, MS.add==='drop'?{g:msPayloadGuess()}:null)); msSave(); msRenderCtl(); missionUpdate();
    const l=$('msCtl').querySelectorAll('.ms-seg input, .ms-seg select'); if (l.length) l[l.length-1].closest('.ms-seg').querySelector('input').focus(); });
}
const MS_WHY = {
  tilt:   ()=>tl('Bu hava hızında gereken eğim 45°\'yi geçiyor; drone bu hıza çıkamaz. Hızı ya da rüzgârı azalt.','The tilt needed at this airspeed exceeds 45°; the drone cannot reach this speed. Lower the speed or the wind.'),
  thrust: ()=>tl('Motorlar bu adım için gereken itkiyi veremiyor (batarya gerilimi düştükçe itki azalır).','The motors cannot deliver the thrust this step needs (thrust drops as battery voltage sags).'),
  battery:()=>tl('Batarya bu adımda tamamen bitiyor.','The battery runs completely flat during this step.'),
};
function missionUpdate(){
  if (typeof document==='undefined' || !document.getElementById('gorev') || !S) return;
  if (!MS.m){ msLoad(); msRenderCtl(); }
  const tab = C.massKg>0 ? missionTable() : null;
  const r = MS.res = missionRun(MS.m, tab), best = MS.best = tab ? missionBest(tab) : null, L=LANG==='en'?'en':'tr';
  const vd=$('msVerdict');
  if (r.empty){ vd.className='pill'; vd.textContent=''; $('msRes').innerHTML=`<div class="dz-none"><b>${esc(tl('Henüz bileşen yok.','No parts yet.'))}</b><p>${esc(tl('Tasarıma parça ekleyince görev burada hesaplanır.','The mission is calculated here once your design has parts.'))}</p></div>`; $('msTable').innerHTML=''; drawMission(); return; }
  if (!MS.m.segs.length){ vd.className='pill'; vd.textContent=''; $('msRes').innerHTML=`<div class="dz-none"><b>${esc(tl('Görevde adım yok.','The mission has no steps.'))}</b><p>${esc(tl('Hazır bir görev seç ya da adım ekle.','Pick a template or add a step.'))}</p></div>`; $('msTable').innerHTML=''; drawMission(); return; }
  vd.className='pill '+r.level;
  vd.textContent = r.fail ? tl('Tamamlanamaz','Cannot complete') : r.level==='wn' ? tl('Yedeğe giriyor','Dips into reserve') : tl('Tamamlanır','Completes');
  const failSeg = r.fail ? r.fail.seg : -1;
  let msg;
  if (r.fail) msg = tl(`${failSeg+1}. adımda (${MS_TYPES[MS.m.segs[failSeg].t].tr.toLocaleLowerCase('tr')}) ${msTime(r.fail.t)} anında duruyor. `,`Stops at ${msTime(r.fail.t)} in step ${failSeg+1} (${MS_TYPES[MS.m.segs[failSeg].t].en.toLowerCase()}). `)+MS_WHY[r.fail.why]();
  else if (r.level==='wn') msg = tl(`Görev biter ama batarya %${fmt(r.soc*100)}'e iner; kullanılabilir sınır %${fmt(r.floor*100)}. LiPo'yu bu kadar boşaltmak ömrünü kısaltır, yedek payın kalmaz.`,
    `The mission finishes but the battery drops to ${fmt(r.soc*100)}%; the usable limit is ${fmt(r.floor*100)}%. Draining a LiPo this far shortens its life and leaves no reserve.`);
  else msg = tl(`Görev biter, batarya %${fmt(r.soc*100)} kalır. Kullanılabilir sınıra (%${fmt(r.floor*100)}) kadar ${msTime((r.soc-r.floor)/Math.max(1e-9,1-r.soc)*r.t)} kadar daha benzer uçuş payın var.`,
    `The mission finishes with ${fmt(r.soc*100)}% left. Down to the usable limit (${fmt(r.floor*100)}%) you have about ${msTime((r.soc-r.floor)/Math.max(1e-9,1-r.soc)*r.t)} more of similar flying.`);
  const anyCruise=MS.m.segs.some(s=>s.t==='cruise');
  $('msRes').innerHTML = `
    <div class="ms-kpi">
      <div><span class="lbl">${esc(tl('Görev süresi','Mission time'))}</span><b>${msTime(r.t)}</b></div>
      <div><span class="lbl">${esc(tl('Mesafe','Distance'))}</span><b>${msDist(r.dist)}</b></div>
      <div><span class="lbl">${esc(tl('Harcanan','Used'))}</span><b>${fmt(r.mAh)}<small>mAh</small></b><small>${fmt(r.Wh,1)} Wh</small></div>
      <div class="${r.level}"><span class="lbl">${esc(tl('Kalan batarya','Battery left'))}</span><b>${msPct(r.soc)}</b><div class="meter"><i style="width:${r.soc*100}%;background:var(--${r.level==='ok'?'good':r.level==='wn'?'warn':'bad'})"></i></div></div>
    </div>
    <p class="ms-msg ${r.level}">${esc(msg)}</p>
    ${best?`<p class="hint ms-best">${esc(tl(`En verimli seyir hızı ~${fmt(best.v,1)} m/s: bu hızda düz uçuşta menzil ~${msDist(best.range)} (${fmt(best.tmin,1)} dk, rüzgârsız). 45° eğim sınırında en yüksek hız ~${fmt(best.vmax)} m/s.`,
      `Most efficient cruise speed ~${fmt(best.v,1)} m/s: level-flight range at that speed ~${msDist(best.range)} (${fmt(best.tmin,1)} min, no wind). Top speed at the 45° tilt limit ~${fmt(best.vmax)} m/s.`))}
      ${anyCruise?` <button class="linkbtn" type="button" id="msUseBest">${esc(tl('Seyir adımlarına uygula','Apply to cruise steps'))}</button>`:''}</p>`:''}`;
  const ub=$('msUseBest'); if (ub) ub.addEventListener('click',()=>{ MS.m.segs.forEach(s=>{ if (s.t==='cruise') s.v=Math.round(best.v*2)/2; }); msSave(); msRenderCtl(); missionUpdate(); $('msTitle').scrollIntoView({block:'nearest'}); });
  const st = s => s==='ok'?'':s==='skip'?tl('yapılamadı','not reached'):s==='clamp'?tl('kırpıldı','clamped'):s==='tilt'?tl('eğim yetmez','too steep'):s==='thrust'?tl('itki yetmez','no thrust'):tl('batarya bitti','battery flat');
  $('msTable').innerHTML = `<table class="ms-table"><thead><tr><th>#</th><th>${esc(tl('Adım','Step'))}</th><th class="n">${esc(tl('Süre','Time'))}</th><th class="n">${esc(tl('Gaz','Throttle'))}</th><th class="n">${esc(tl('Akım','Current'))}</th><th class="n">${esc(tl('Eğim','Tilt'))}</th><th class="n">mAh</th><th class="n">${esc(tl('Kalan','Left'))}</th></tr></thead><tbody>
    ${r.segs.map(x=>`<tr class="${x.status==='ok'?'':x.status==='clamp'?'wn':x.status==='skip'?'skip':'bd'}"><td>${x.i+1}</td><td>${esc(MS_TYPES[x.t][L])}${x.t==='drop'&&x.dropped!=null?` <small>−${fmt(x.dropped)} g</small>`:''}${st(x.status)?` <small class="st">${esc(st(x.status))}</small>`:''}</td>
      <td class="n">${x.t==='drop'||x.status==='skip'?'—':msTime(x.dur)}</td><td class="n">${x.d?msPct(x.d):'—'}</td><td class="n">${x.I?fmt(x.I,1)+' A':'—'}</td>
      <td class="n">${x.tilt?fmt(x.tilt*180/Math.PI)+'°':'—'}</td><td class="n">${x.mAh?fmt(x.mAh):'—'}</td><td class="n">${x.status==='skip'?'—':msPct(x.soc1)}</td></tr>`).join('')}
  </tbody></table>`;
  drawMission();
}
function drawMission(){
  const cv=$('msChart'); if (!cv) return; const {ctx,w,h}=setupCanvas(cv); if (w<10) return;
  ctx.clearRect(0,0,w,h);
  const r=MS.res; if (!r || r.empty || !r.pts.length || r.t<=0) return;
  const ink=cssVar('--ink'), muted=cssVar('--muted'), line=cssVar('--line'), acc=cssVar('--accent'), surf2=cssVar('--surface2'), bad=cssVar('--bad'), warn=cssVar('--warn');
  const L=40,Rr=10,T=22,B=24,pw=w-L-Rr,ph=h-T-B, tMax=r.t*1.02, X=t=>L+t/tMax*pw, Y=s=>T+ph-s*ph;
  // adım bantları
  let t0=0; r.segs.forEach((x,i)=>{ if (x.status==='skip'||!x.dur) return; const t1=Math.min(r.t,t0+x.dur);
    if (i%2){ ctx.fillStyle=surf2; ctx.fillRect(X(t0),T,X(t1)-X(t0),ph); }
    ctx.fillStyle=muted; ctx.font='600 10.5px "JetBrains Mono", monospace'; ctx.textAlign='center'; ctx.textBaseline='bottom';
    if (X(t1)-X(t0)>14) ctx.fillText(String(i+1),(X(t0)+X(t1))/2,T-4); t0=t1; });
  ctx.font='11px "JetBrains Mono", monospace'; ctx.lineWidth=1;
  for (let k=0;k<=4;k++){ const y=T+ph*k/4; ctx.strokeStyle=line; ctx.beginPath(); ctx.moveTo(L,y); ctx.lineTo(L+pw,y); ctx.stroke();
    ctx.fillStyle=muted; ctx.textAlign='right'; ctx.textBaseline='middle'; ctx.fillText((100-k*25)+'%',L-6,y); }
  ctx.textAlign='center'; ctx.textBaseline='top'; for (let k=0;k<=4;k++) ctx.fillText(msTime(tMax*k/4),X(tMax*k/4),T+ph+6);
  // kullanılabilir sınır
  ctx.setLineDash([5,4]); ctx.strokeStyle=warn; ctx.lineWidth=1.5; ctx.beginPath(); ctx.moveTo(L,Y(r.floor)); ctx.lineTo(L+pw,Y(r.floor)); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle=warn; ctx.textAlign='right'; ctx.textBaseline='bottom'; ctx.font='600 11px "Source Sans 3", sans-serif'; ctx.fillText(tl('kullanılabilir sınır','usable limit'),L+pw-4,Y(r.floor)-3);
  // batarya eğrisi
  const grd=ctx.createLinearGradient(0,T,0,T+ph); grd.addColorStop(0,acc); grd.addColorStop(1,'rgba(0,0,0,0)');
  ctx.beginPath(); r.pts.forEach((p,i)=>i?ctx.lineTo(X(p.t),Y(p.soc)):ctx.moveTo(X(p.t),Y(p.soc))); ctx.lineTo(X(r.pts[r.pts.length-1].t),T+ph); ctx.lineTo(X(0),T+ph); ctx.closePath();
  ctx.globalAlpha=.14; ctx.fillStyle=grd; ctx.fill(); ctx.globalAlpha=1;
  ctx.strokeStyle=acc; ctx.lineWidth=2.5; ctx.lineJoin='round'; ctx.beginPath(); r.pts.forEach((p,i)=>i?ctx.lineTo(X(p.t),Y(p.soc)):ctx.moveTo(X(p.t),Y(p.soc))); ctx.stroke();
  const last=r.pts[r.pts.length-1];
  ctx.fillStyle=r.fail?bad:ink; ctx.beginPath(); ctx.arc(X(last.t),Y(last.soc),4.5,0,7); ctx.fill();
  if (r.fail){ ctx.fillStyle=bad; ctx.font='800 13px "Source Sans 3", sans-serif'; ctx.textAlign=X(last.t)>L+pw-30?'right':'center'; ctx.textBaseline='bottom'; ctx.fillText('×',X(last.t),Y(last.soc)-6); }
}
if (typeof document!=='undefined' && document.getElementById('gorev')){
  window.addEventListener('resize',()=>{ clearTimeout(MS.rt); MS.rt=setTimeout(drawMission,80); });
}
function missionLang(){ if (!MS.m) return; msRenderCtl(); missionUpdate(); }
