/* HoverLab · workshop.js
 * Atölye altyapısı: modül kaydı, sayfa geçişi, ana sayfadaki modül kartları ve modüllerin ortak araçları
 * (çizgi grafik, kaydırıcı, kontrol listesi, risk puanı). Yeni modül eklemek için MODULES'e bir kayıt,
 * src/index.html'e <div class="page" id="page…"> ve menüye data-page="…" bağlantıları eklenir.
 * © 2026 HoverLab. Tüm hakları saklıdır. */
'use strict';

/* ================= modül kaydı ================= */
// hash: bu modüle ait bölüm adresleri (ilki modülün ana adresi). show: sayfa açılınca çağrılır.
const MODULES = [
  {id:'home', el:'pageHome', hash:['atolye'], tr:'Atölye', en:'Workshop'},
  {id:'drone', el:'pageDrone', hash:['ust','sahne','tasarim','gorev','pid','model'], tr:'Drone', en:'Drone', icon:'drone',
    dtr:'Parçalarını seç; itki, hover gazı ve uçuş süresi anında hesaplanır. 3B sahnede uçur, görev planla, PID ayarla.',
    den:'Pick your parts; thrust, hover throttle and flight time are calculated instantly. Fly it in 3D, plan a mission, tune the PID.',
    tags:[['İtki hesabı','Thrust calc'],['3B uçuş','3D flight'],['Akıllı tasarımcı','Smart designer'],['Risk puanı','Risk score'],['PID','PID']],
    show(){ setTimeout(()=>{ if (typeof drawChart==='function') drawChart(); if (typeof drawMission==='function') drawMission(); if (typeof drawPid==='function') drawPid(); },30); }},
  {id:'plane', el:'pagePlane', hash:['ucus','ucak'], tr:'Uçak & VTOL', en:'Plane & VTOL', icon:'plane',
    dtr:'Sabit kanat ya da dikey kalkışlı İHA: stall hızı, seyir, menzil ve süzülme. Uçağın Boğaz üstünde aynı fizikle uçar.',
    den:'Fixed wing or vertical take-off UAV: stall speed, cruise, range and glide. Your plane flies over the Bosphorus with the same physics.',
    tags:[['Stall ve menzil','Stall & range'],['VTOL geçişi','VTOL transition'],['3B uçuş','3D flight']],
    show(){ if (typeof planeUpdate==='function') planeUpdate(); if (typeof pvSyncType==='function'){ pvSyncType(); pvHud(true); } setTimeout(()=>{ if (typeof drawPlane==='function') drawPlane(); },30); }},
  {id:'control', el:'pageControl', hash:['kontrol','kalman','bode','kontrol-rehber'], tr:'Kontrol laboratuvarı', en:'Control lab', short:['Kontrol','Control'], icon:'control',
    dtr:'PID, LQR, MPC, bulanık mantık ve kayan kip aynı sistemde yarışır. Kalman filtresi ve Bode grafiği de burada.',
    den:'PID, LQR, MPC, fuzzy logic and sliding mode race on the same system. Kalman filter and Bode plot live here too.',
    tags:[['5 algoritma','5 algorithms'],['Kalman filtresi','Kalman filter'],['Bode ve paylar','Bode & margins'],['Arduino kodu','Arduino code']],
    show(){ if (typeof ctlShow==='function') ctlShow(); }, lang(){ if (typeof ctlLang==='function') ctlLang(); }},
  {id:'car', el:'pageCar', hash:['araba','araba-tasarimci'], tr:'Arduino / ESP32 araba', en:'Arduino / ESP32 car', short:['Araba','Car'], icon:'car',
    dtr:'Motor, sürücü, batarya ve tekerlek seç: hız, tırmanma, çekiş ve çalışma süresi. Sürücü yanar mı, kart resetlenir mi, önceden gör.',
    den:'Pick motors, driver, battery and wheels: speed, climbing, traction and runtime. See beforehand whether the driver burns or the board resets.',
    tags:[['Hız ve tork','Speed & torque'],['3B sürüş','3D drive'],['Akıllı tasarımcı','Smart designer'],['Arduino kodu','Arduino code']],
    show(){ carShow(); }, lang(){ carLang(); }, frame(dt){ carFrame(dt); }},
  {id:'glider', el:'pageGlider', hash:['planor','planor-tasarimci'], tr:'Planör', en:'Glider', icon:'glider',
    dtr:'Motorsuz uçuş: süzülme oranı, en az alçalma, kutupsal eğri, havada kalış süresi ve termikte tırmanma.',
    den:'Unpowered flight: glide ratio, minimum sink, the polar curve, time aloft and climbing in thermals.',
    tags:[['Kutupsal eğri','Polar curve'],['3B süzülüş','3D glide'],['Akıllı tasarımcı','Smart designer'],['Termik','Thermals']],
    show(){ glShow(); if (!GLD.dz) glRunDesigner(); }, lang(){ glLang(); }, frame(dt){ glFrame(dt); }},
  {id:'arm', el:'pageArm', hash:['robotkol','robotkol-tasarimci'], tr:'Robot kol', en:'Robot arm', icon:'arm',
    dtr:'Eklem torkları, servo seçimi, güvenlik payı, erişim alanı ve ters kinematik. Hedefi sürükle, kol peşinden gelsin.',
    den:'Joint torques, servo selection, safety margin, reach envelope and inverse kinematics. Drag the target and the arm follows.',
    tags:[['Eklem torku','Joint torque'],['3B görünüm','3D view'],['Akıllı tasarımcı','Smart designer'],['Arduino kodu','Arduino code']],
    show(){ armShow(); }, lang(){ armLang(); }, frame(dt){ armFrame(dt); }},
  {id:'theory', el:'pageTheory', hash:['teori'], tr:'Teorik öğrenme', en:'Theory', short:['Teori','Theory'], icon:'book',
    dtr:'Her modülün arkasındaki fizik, kısa ve formülleriyle: itki, taşıma, geri besleme, tork, süzülme. Oku, sonra modülde dene.',
    den:'The physics behind every module, short and with its formulas: thrust, lift, feedback, torque, glide. Read, then try it in the module.',
    tags:[['6 konu','6 topics'],['Formüller','Formulas'],['Modülde dene','Try in the module']],
    show(){ thShow(); }, lang(){ thLang(); }},
  {id:'lessons', el:'pageLessons', hash:['dersler'], tr:'Dersler', en:'Lessons', icon:'sigma', isNew:true,
    dtr:'Temel mühendislik dersleri: Calculus 1-2, Fizik 1-2, diferansiyel denklemler, lineer cebir ve MATLAB / Simulink yardımcısı. Her derste çözümlü örnek ve etkileşimli araç.',
    den:'Core engineering courses: Calculus 1-2, Physics 1-2, differential equations, linear algebra and a MATLAB / Simulink helper. Worked examples and an interactive tool in every course.',
    tags:[['7 ders','7 courses'],['Çözümlü örnekler','Worked examples'],['Etkileşimli araçlar','Interactive tools'],['MATLAB betiği','MATLAB script']],
    show(){ lsShow(); }, lang(){ lsLang(); }},
];
const MODULES_SOON = [];   // yol haritasındaki modüller buraya eklenir: ana sayfada "yakında" olarak görünür
const WS_ICONS = {
  drone:'<g stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M14 14l20 20M34 14L14 34"/></g><g fill="none" stroke="var(--accent)" stroke-width="2.4"><circle cx="11" cy="11" r="7"/><circle cx="37" cy="11" r="7"/><circle cx="11" cy="37" r="7"/><circle cx="37" cy="37" r="7"/></g><rect x="18" y="18" width="12" height="12" rx="3" fill="currentColor"/>',
  plane:'<path d="M24 5c2 0 3 2 3 5v9l16 9v4l-16-4v8l5 4v3l-8-2-8 2v-3l5-4v-8L5 32v-4l16-9v-9c0-3 1-5 3-5z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M21 19h6" stroke="var(--accent)" stroke-width="2.4" stroke-linecap="round"/>',
  control:'<path d="M5 38h38M5 38V8" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/><path d="M6 36c5 0 6-26 12-26s5 17 10 17 4-9 8-9 4 3 7 3" fill="none" stroke="var(--accent)" stroke-width="2.6" stroke-linecap="round"/><path d="M6 19h37" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 4" opacity=".55"/>',
  car:'<rect x="6" y="16" width="36" height="16" rx="4" fill="none" stroke="currentColor" stroke-width="2.4"/><g fill="var(--accent)"><rect x="9" y="9" width="10" height="6" rx="2"/><rect x="29" y="9" width="10" height="6" rx="2"/><rect x="9" y="33" width="10" height="6" rx="2"/><rect x="29" y="33" width="10" height="6" rx="2"/></g><rect x="18" y="20" width="12" height="8" rx="1.5" fill="currentColor"/>',
  glider:'<path d="M4 22l40-5-40 9z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M22 13c1.5 0 2 1 2 3v22l-2 5-2-5V16c0-2 .5-3 2-3z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M15 39h14" stroke="var(--accent)" stroke-width="2.6" stroke-linecap="round"/>',
  sigma:'<path d="M34 12H13l11 12-11 12h21" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M36 30l6 6M42 30l-6 6" stroke="var(--accent)" stroke-width="2.4" stroke-linecap="round"/>',
  book:'<path d="M24 12c-4-3-9-4-16-4v26c7 0 12 1 16 4 4-3 9-4 16-4V8c-7 0-12 1-16 4z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M24 12v26" stroke="currentColor" stroke-width="2.4"/><path d="M29 17c2-1 4-1.4 7-1.5M29 23c2-1 4-1.4 7-1.5" stroke="var(--accent)" stroke-width="2.2" stroke-linecap="round" fill="none"/>',
  arm:'<path d="M10 42h16M18 42V30l12-12 8 5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><g fill="var(--accent)"><circle cx="18" cy="30" r="4"/><circle cx="30" cy="18" r="4"/></g><path d="M38 23l5-1M38 23l3 4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
};
// Ana sayfa ve modül menüsündeki gruplar
const WS_GROUPS = [
  {tr:'Araçlar', en:'Vehicles', str:'Tasarla, hesapla, 3B sahnede dene.', sen:'Design, calculate, try it in 3D.', ids:['drone','plane','glider','car','arm']},
  {tr:'Laboratuvar ve öğrenme', en:'Lab and learning', str:'Algoritmaları karşılaştır, işin teorisini ve temel dersleri çalış.', sen:'Compare algorithms, study the theory and the core courses.', ids:['control','theory','lessons']},
];
const wsL = () => (typeof LANG!=='undefined' && LANG==='en') ? 'en' : 'tr';
const wsT = (tr, en) => wsL()==='en' ? en : tr;
const wsModule = id => MODULES.find(m=>m.id===id) || null;

/* ================= sayfa geçişi ================= */
function showPage(p, scroll){
  const m = wsModule(p) || wsModule('home'); PAGE = m.id;
  MODULES.forEach(x=>{ const el=$(x.el); if (el) el.hidden = x.id!==PAGE; });
  document.body.className = document.body.className.replace(/\bpage-\w+\b/g,'').trim(); document.body.classList.add('page-'+PAGE);
  document.querySelectorAll('nav.bar [data-page]').forEach(a=>{ a.hidden = a.dataset.page!==PAGE; });
  document.querySelectorAll('[data-go]').forEach(b=>b.setAttribute('aria-current', b.dataset.go===PAGE?'page':'false'));
  wsNavLabel(); wsRenderMenu(); wsPageHead(m);
  if (m.show) try{ m.show(); }catch(e){ console.error(e); }
  if (scroll) window.scrollTo({top:0});
}
function pageFromHash(){
  const h=location.hash.slice(1); if (!h) return 'home'; if (h.startsWith('d-')) return 'drone';
  const m=MODULES.find(x=>x.hash.includes(h)); return m ? m.id : null;
}
function wsGo(id, hash){
  const m=wsModule(id); if (!m) return; wsMenu(false); showPage(id, !hash || hash===m.hash[0]);
  try{ history.pushState(null,'','#'+(hash||m.hash[0])); }catch(e){}
  if (hash && hash!==m.hash[0]){ const el=document.getElementById(hash); if (el) el.scrollIntoView(); }
}
function wsNavLabel(){ const b=$('modBtnTxt'), m=wsModule(PAGE); if (b && m) b.textContent = m.short ? m.short[wsL()==='en'?1:0] : m[wsL()]; }
function wsMenu(open){ const mn=$('modMenu'), b=$('modBtn'); if (!mn) return; mn.hidden=!open; b.setAttribute('aria-expanded', !!open); }
function wsRenderMenu(){
  const mn=$('modMenu'); if (!mn) return;
  const item=m=>`<a href="#${m.hash[0]}" data-go="${m.id}" role="menuitem" aria-current="${m.id===PAGE?'page':'false'}">${m.icon?`<svg viewBox="0 0 48 48" aria-hidden="true">${WS_ICONS[m.icon]}</svg>`:'<svg viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"><rect x="7" y="7" width="14" height="14" rx="3"/><rect x="27" y="7" width="14" height="14" rx="3"/><rect x="7" y="27" width="14" height="14" rx="3"/><rect x="27" y="27" width="14" height="14" rx="3" stroke="var(--accent)"/></g></svg>'}<span>${esc(m[wsL()])}</span>${m.isNew?`<i>${esc(wsT('yeni','new'))}</i>`:''}</a>`;
  mn.innerHTML = item(wsModule('home')) + WS_GROUPS.map(g=>`<span class="modgrp">${esc(g[wsL()])}</span>`+g.ids.map(id=>item(wsModule(id))).join('')).join('');
}
/* ---- ana sayfa: gruplanmış modül kartları ---- */
function wsRenderHome(){
  const el=$('wsGrid'); if (!el) return; const L=wsL();
  const card=m=>`<a class="ws-card" href="#${m.hash[0]}" data-go="${m.id}">
      <span class="ws-top"><svg class="ws-ic" viewBox="0 0 48 48" aria-hidden="true">${WS_ICONS[m.icon]}</svg><span class="ws-arrow" aria-hidden="true">→</span></span>
      <h3>${esc(m[L])}${m.isNew?` <i>${esc(wsT('yeni','new'))}</i>`:''}</h3>
      <p>${esc(L==='en'?m.den:m.dtr)}</p>
      ${m.tags?`<span class="ws-tags">${m.tags.slice(0,3).map(t=>esc(t[L==='en'?1:0])).join(' · ')}</span>`:''}
    </a>`;
  el.innerHTML = WS_GROUPS.map(g=>`<div class="ws-sec"><h2>${esc(g[L])}</h2><p>${esc(L==='en'?g.sen:g.str)}</p></div><div class="ws-grid">${g.ids.map(id=>card(wsModule(id))).join('')}</div>`).join('');
}
// Her modül sayfasının başı: "Atölye › Modül" yolu; kendi tanıtım bölümü olmayan sayfalarda başlık ve tek satırlık açıklama
function wsPageHead(m){
  const el=$(m.el); if (!el || m.id==='home') return; let h=el.querySelector(':scope > .ws-head');
  if (!h){ h=document.createElement('div'); h.className='ws-head'; h.setAttribute('data-i18n-skip',''); el.insertBefore(h, el.firstChild); }
  const L=wsL(), plain=!el.querySelector(':scope > .hero');
  h.classList.toggle('plain',plain);
  h.innerHTML=`<nav class="ws-crumb" aria-label="${esc(wsT('Konum','Breadcrumb'))}"><a href="#atolye" data-go="home">${esc(wsT('Atölye','Workshop'))}</a><span aria-hidden="true">›</span><span aria-current="page">${esc(m[L])}</span></nav>`
    + (plain?`<h1>${esc(m[L])}</h1>`:'');
}
function wsLang(){ wsRenderMenu(); wsRenderHome(); wsNavLabel(); MODULES.forEach(wsPageHead); }
if (typeof document!=='undefined' && document.getElementById('pageHome')){
  window.addEventListener('hashchange',()=>{ const p=pageFromHash(); if (!p) return; const m=wsModule(p), h=location.hash.slice(1), main=!h || h===m.hash[0]; if (p!==PAGE) showPage(p, main); const el=document.getElementById(h); if (el && !main) el.scrollIntoView(); else if (main) window.scrollTo({top:0}); });
  document.addEventListener('click',e=>{
    const a=e.target.closest('[data-go]');
    if (a){ e.preventDefault(); if (a.dataset.thOpen && typeof TH!=='undefined') TH.topic=a.dataset.thOpen; wsGo(a.dataset.go, a.dataset.hash); return; }
    if (e.target.closest('#modBtn')){ wsMenu($('modMenu').hidden); return; }
    if (!e.target.closest('#modMenu')) wsMenu(false);
  });
  document.addEventListener('keydown',e=>{ if (e.key==='Escape' && !$('modMenu').hidden){ wsMenu(false); $('modBtn').focus(); } });
}

/* ================= ortak araçlar ================= */
// Seri renkleri: sabit sırayla atanır (1 mavi, 2 turuncu, 3 su yeşili, 4 sarı, 5 macenta); açık ve koyu temada ayrı adımlar (style.css --s1…--s5).
const wsSeries = i => cssVar('--s'+(i+1));
// Tohumlu rastgele sayı üreteci: aynı ayarda grafik her çizimde aynı kalır.
function wsRng(seed){ let a=seed>>>0; const u=()=>{ a=(a+0x6D2B79F5)>>>0; let t=a; t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; };
  return {u, g:()=>Math.sqrt(-2*Math.log(u()+1e-12))*Math.cos(6.283185307*u())}; }
// Kontrol listesi (l: bd kritik, wn uyarı, ok, i bilgi) → HTML ve 0–100 risk puanı
function wsChecksHtml(checks){ const ic={bd:'×',wn:'!',ok:'✓',i:'i'};
  return `<ul class="checks">${checks.map(x=>`<li><span class="ic ${x.l}">${ic[x.l]}</span><div><b>${esc(x.t)}</b><span>${esc(x.m)}</span></div></li>`).join('')}</ul>`; }
function wsRisk(checks){ const nb=checks.filter(x=>x.l==='bd').length, nw=checks.filter(x=>x.l==='wn').length;
  return {nb, nw, score:Math.min(100, nb*35+nw*12), cls:nb?'bd':nw?'wn':'ok'}; }
// Kaydırıcı satırı. log: üstel ölçek (min>0). Değer data-ws-k ile okunur.
function wsSlider(k, label, v, min, max, o={}){
  const pos = o.log ? Math.log(Math.max(v,min)/min)/Math.log(max/min)*1000 : (v-min)/(max-min)*1000;
  return `<label class="ws-sl"><span class="lbl">${esc(label)}</span><input type="range" min="0" max="1000" step="1" value="${Math.round(Math.max(0,Math.min(1000,pos)))}" data-ws-k="${k}" data-min="${min}" data-max="${max}" ${o.log?'data-log="1"':''} ${o.int?'data-int="1"':''} style="--p:${Math.max(0,Math.min(100,pos/10))}%"><output>${wsNumTxt(v,o.unit)}</output></label>`;
}
function wsSliderVal(inp){ const min=+inp.dataset.min, max=+inp.dataset.max, p=+inp.value/1000;
  let v = inp.dataset.log ? min*Math.pow(max/min,p) : min+(max-min)*p; if (inp.dataset.int) v=Math.round(v);
  inp.style.setProperty('--p',(p*100)+'%'); return v; }
function wsNumTxt(v, unit){ const a=Math.abs(v), d = a===0?0 : a>=100?0 : a>=10?1 : a>=1?2 : a>=0.1?3 : 4;
  return fmt(v, Number.isInteger(v)?0:d)+(unit?' '+unit:''); }

/* ---- çizgi grafik ----
 * cfg: {series:[{x:[],y:[],color,label,width,dash,step}], xMin,xMax,yMin,yMax, xUnit,yUnit, logX, yTicks, xTicks:[...],
 *       ref:[{x:[],y:[]}] (kesikli hedef çizgisi), vlines:[{x,label}], hlines:[{y,label}], endLabels, yFmt, xFmt }
 * İmleç: en yakın x'teki değerleri kutuda gösterir (dokunmada da çalışır). */
function wsPlot(cv, cfg){
  if (!cv) return; if (cfg) cv._ws=cfg; else cfg=cv._ws; if (!cfg) return;
  const {ctx,w,h}=setupCanvas(cv); if (w<10) return; ctx.clearRect(0,0,w,h);
  const ink=cssVar('--ink'), muted=cssVar('--muted'), line=cssVar('--line'), surf=cssVar('--surface');
  const all=cfg.series.filter(s=>s.x.length);
  const xs=all.flatMap(s=>[s.x[0],s.x[s.x.length-1]]);
  const xMin=cfg.xMin??Math.min(...xs,0), xMax=cfg.xMax??Math.max(...xs,1);
  let yMin=cfg.yMin, yMax=cfg.yMax;
  if (yMin==null||yMax==null){ let lo=Infinity, hi=-Infinity; all.concat(cfg.ref||[]).forEach(s=>s.y.forEach(v=>{ if(isFinite(v)){ if(v<lo) lo=v; if(v>hi) hi=v; } }));
    if (!isFinite(lo)){ lo=0; hi=1; } if (hi-lo<1e-9){ hi+=1; lo-=1; } const pad=(hi-lo)*0.08; if (yMin==null) yMin=lo-pad; if (yMax==null) yMax=hi+pad;
    const st=niceMax((yMax-yMin)/4); yMin=Math.floor(yMin/st)*st; yMax=Math.ceil(yMax/st)*st; }
  let nt=cfg.yTicks||4;
  if (cfg.nice){ const st=niceMax((yMax-yMin)/nt); yMin=Math.floor(yMin/st+1e-9)*st; nt=Math.max(1,Math.ceil((yMax-yMin)/st-1e-9)); yMax=yMin+nt*st; }
  ctx.font='600 11px "Source Sans 3", sans-serif';
  const L=cfg.yUnit&&cfg.yUnit.length>2?58:46, Rr=cfg.endLabels?Math.max(40,...all.filter(q=>q.label).map(q=>ctx.measureText(q.label).width+22)):14, T=12, B=26, pw=w-L-Rr, ph=h-T-B;
  const fx=cfg.logX ? v=>Math.log(v/xMin)/Math.log(xMax/xMin) : v=>(v-xMin)/(xMax-xMin);
  const X=v=>L+fx(v)*pw, Y=v=>T+ph-(Math.max(yMin,Math.min(yMax,v))-yMin)/(yMax-yMin)*ph;
  const tk=v=>(Math.abs(v)<1e-9?0:+v.toPrecision(4)).toLocaleString(typeof locale==='function'?locale():'tr-TR',{maximumFractionDigits:3});
  const yf=cfg.yFmt||tk, xf=cfg.xFmt||tk;
  ctx.font='11px "JetBrains Mono", monospace'; ctx.lineWidth=1;
  for (let k=0;k<=nt;k++){ const v=yMin+(yMax-yMin)*k/nt, y=Y(v); ctx.strokeStyle=line; ctx.beginPath(); ctx.moveTo(L,y); ctx.lineTo(L+pw,y); ctx.stroke();
    ctx.fillStyle=muted; ctx.textAlign='right'; ctx.textBaseline='middle'; ctx.fillText(yf(v)+(k===nt&&cfg.yUnit?' '+cfg.yUnit:''),L-6,y); }
  if (yMin<0 && yMax>0){ ctx.strokeStyle=muted; ctx.globalAlpha=.5; ctx.beginPath(); ctx.moveTo(L,Y(0)); ctx.lineTo(L+pw,Y(0)); ctx.stroke(); ctx.globalAlpha=1; }
  const xt = cfg.xTicks || (cfg.logX ? (()=>{ const a=[]; for (let p=Math.ceil(Math.log10(xMin)-1e-9); p<=Math.log10(xMax)+1e-9; p++) a.push(Math.pow(10,p)); return a; })() : [0,1,2,3,4,5].map(k=>xMin+(xMax-xMin)*k/5));
  ctx.textAlign='center'; ctx.textBaseline='top'; ctx.fillStyle=muted;
  xt.forEach((v,i)=>{ if (cfg.logX){ ctx.strokeStyle=line; ctx.beginPath(); ctx.moveTo(X(v),T); ctx.lineTo(X(v),T+ph); ctx.stroke(); } ctx.fillText(xf(v)+(i===xt.length-1&&cfg.xUnit?' '+cfg.xUnit:''),Math.min(X(v),w-22),T+ph+8); });
  (cfg.vlines||[]).forEach((v,vi)=>{ if (v.x<xMin||v.x>xMax) return; ctx.strokeStyle=muted; ctx.globalAlpha=.6; ctx.setLineDash([3,3]); ctx.beginPath(); ctx.moveTo(X(v.x),T); ctx.lineTo(X(v.x),T+ph); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha=1;
    if (v.label){ ctx.fillStyle=muted; ctx.font='600 11px "Source Sans 3", sans-serif'; ctx.textAlign=X(v.x)>L+pw-70?'right':'left'; ctx.textBaseline='top'; ctx.fillText(v.label,X(v.x)+(X(v.x)>L+pw-70?-4:4),T+3+vi*14); } });
  (cfg.hlines||[]).forEach(v=>{ if (v.y<yMin||v.y>yMax) return; ctx.strokeStyle=muted; ctx.globalAlpha=.6; ctx.setLineDash([3,3]); ctx.beginPath(); ctx.moveTo(L,Y(v.y)); ctx.lineTo(L+pw,Y(v.y)); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha=1;
    if (v.label){ ctx.fillStyle=muted; ctx.font='600 11px "Source Sans 3", sans-serif'; ctx.textAlign='left'; ctx.textBaseline='bottom'; ctx.fillText(v.label,L+4,Y(v.y)-2); } });
  ctx.save(); ctx.beginPath(); ctx.rect(L,T-1,pw,ph+2); ctx.clip(); ctx.lineJoin='round';
  (cfg.ref||[]).forEach(s=>{ ctx.strokeStyle=ink; ctx.globalAlpha=.55; ctx.lineWidth=1.4; ctx.setLineDash([5,4]); ctx.beginPath(); s.x.forEach((x,i)=>i?ctx.lineTo(X(x),Y(s.y[i])):ctx.moveTo(X(x),Y(s.y[i]))); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha=1; });
  all.forEach(s=>{ ctx.strokeStyle=s.color; ctx.lineWidth=s.width||2; ctx.setLineDash(s.dash||[]); ctx.globalAlpha=s.alpha||1; ctx.beginPath();
    s.x.forEach((x,i)=>{ if (!isFinite(s.y[i])) return; i?ctx.lineTo(X(x),Y(s.y[i])):ctx.moveTo(X(x),Y(s.y[i])); }); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha=1; });
  ctx.restore();
  if (cfg.endLabels){ // uç etiketleri: üst üste binmesin diye dikeyde aralanır; yazı mürekkep renginde, kimliği yanındaki renkli nokta taşır
    const lab=all.filter(s=>s.label).map(s=>({s, y:Y(s.y[s.y.length-1])})).sort((a,b)=>a.y-b.y);
    for (let i=1;i<lab.length;i++) if (lab[i].y-lab[i-1].y<13) lab[i].y=lab[i-1].y+13;
    const over=lab.length?lab[lab.length-1].y-(T+ph):0; if (over>0) lab.forEach(l=>l.y-=over);
    ctx.font='600 11px "Source Sans 3", sans-serif'; ctx.textAlign='left'; ctx.textBaseline='middle';
    lab.forEach(l=>{ ctx.fillStyle=l.s.color; ctx.beginPath(); ctx.arc(L+pw+8,l.y,3.5,0,6.3); ctx.fill(); ctx.fillStyle=ink; ctx.fillText(l.s.label,L+pw+15,l.y); });
  }
  cv._wsGeo={L,T,pw,ph,xMin,xMax,logX:cfg.logX};
  if (cv._wsHover!=null){ // imleç ve değer kutusu
    const hx=cv._wsHover, rows=[];
    all.forEach(s=>{ let bi=0, bd=Infinity; for (let i=0;i<s.x.length;i++){ const d=Math.abs(fx(s.x[i])-fx(hx)); if (d<bd){ bd=d; bi=i; } } if (isFinite(s.y[bi])) rows.push({s,v:s.y[bi],x:s.x[bi]}); });
    if (rows.length){ const px=X(hx); ctx.strokeStyle=muted; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(px,T); ctx.lineTo(px,T+ph); ctx.stroke();
      rows.forEach(r=>{ ctx.fillStyle=r.s.color; ctx.strokeStyle=surf; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(px,Y(r.v),4,0,6.3); ctx.fill(); ctx.stroke(); });
      ctx.font='11px "JetBrains Mono", monospace'; const head=xf(hx)+(cfg.xUnit?' '+cfg.xUnit:''), txt=rows.map(r=>(r.s.label||'')+'  '+yf(r.v)+(cfg.yUnit?' '+cfg.yUnit:''));
      const bw=Math.max(ctx.measureText(head).width, ...txt.map(t=>ctx.measureText(t).width+14))+16, bh=20+rows.length*15, bx=px+12+bw>w?px-12-bw:px+12, by=T+6;
      ctx.fillStyle=surf; ctx.strokeStyle=line; ctx.lineWidth=1; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx,by,bw,bh,8); else ctx.rect(bx,by,bw,bh); ctx.fill(); ctx.stroke();
      ctx.textAlign='left'; ctx.textBaseline='top'; ctx.fillStyle=muted; ctx.fillText(head,bx+8,by+5);
      rows.forEach((r,i)=>{ const y=by+20+i*15; ctx.fillStyle=r.s.color; ctx.beginPath(); ctx.arc(bx+11,y+5,3.5,0,6.3); ctx.fill(); ctx.fillStyle=ink; ctx.fillText(txt[i],bx+20,y); }); }
  }
  if (!cv._wsBound){ cv._wsBound=true;
    const mv=e=>{ const g=cv._wsGeo; if (!g) return; const r=cv.getBoundingClientRect(), f=((e.touches?e.touches[0].clientX:e.clientX)-r.left-g.L)/g.pw;
      if (f<0||f>1){ if (cv._wsHover!=null){ cv._wsHover=null; wsPlot(cv); } return; }
      cv._wsHover = g.logX ? g.xMin*Math.pow(g.xMax/g.xMin,f) : g.xMin+(g.xMax-g.xMin)*f; wsPlot(cv); };
    cv.addEventListener('pointermove',mv); cv.addEventListener('pointerdown',mv);
    cv.addEventListener('pointerleave',()=>{ cv._wsHover=null; wsPlot(cv); });
  }
}
// Sayı alanı (data-k ile okunur) ve panoya kopyalama
function wsNum(k, label, unit, val, step, min, max){ return `<label class="field"><span class="lbl">${esc(label)}</span><div class="unit"><input type="number" data-k="${k}" step="${step}" min="${min}" max="${max}" value="${val}" inputmode="decimal"><span>${esc(unit)}</span></div></label>`; }
function wsCopy(text, msgEl){ const done=m=>{ if (!msgEl) return; msgEl.textContent=m; setTimeout(()=>msgEl.textContent='',2500); }, bad=wsT('Kopyalanamadı: metni elle seç','Could not copy: select the text manually');
  try{ navigator.clipboard.writeText(text).then(()=>done(wsT('Kopyalandı','Copied')),()=>done(bad)); }catch(e){ done(bad); } }
