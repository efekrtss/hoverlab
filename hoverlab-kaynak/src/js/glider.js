/* HoverLab · glider.js
 * Planör (motorsuz model) hesaplayıcı. Sürükleme kutupsalı: CD = CD0 + CL²/(π·e·AR).
 *   alçalma hızı: w = V·CD/CL        süzülme oranı: L/D = CL/CD        stall: Vs = √(2W / (ρ·S·CLmax))
 *   düşük Reynolds düzeltmesi: Re < 200 bin iken profil sürüklemesi √(200000 / Re) kadar büyür (laminer sürtünme ∝ Re^−½)
 *   yatışta dönüş (φ): hız 1/√cos φ, alçalma 1/cos^1,5 φ kadar artar; yarıçap r = V² / (g·tan φ)
 * gliderEval() DOM kullanmaz; tests/ altında doğrudan çalıştırılır. © 2026 HoverLab. Tüm hakları saklıdır. */
'use strict';

const GL_PRESETS = {
  dlg:    {tr:'DLG (elle fırlatma)', en:'DLG (discus launch)', sub:['1,5 m · 280 g','1.5 m · 280 g'], span:1.5, chord:0.15, af:'s3021', mass:280, cd0b:0.008, h:40},
  thermal:{tr:'2 m termik planör',   en:'2 m thermal glider',  sub:['2,0 m · 750 g','2.0 m · 750 g'], span:2.0, chord:0.19, af:'clarky', mass:750, cd0b:0.010, h:100},
  f5j:    {tr:'F5J / F3J yarış',     en:'F5J / F3J competition', sub:['3,5 m · 1,4 kg','3.5 m · 1.4 kg'], span:3.5, chord:0.21, af:'s3021', mass:1400, cd0b:0.007, h:180},
  slope:  {tr:'Yamaç planörü',       en:'Slope soarer',        sub:['1,5 m · 900 g','1.5 m · 900 g'], span:1.5, chord:0.18, af:'naca2412', mass:900, cd0b:0.010, h:50},
};
const GL_LAUNCH = [[3,'Elle atış','Hand toss'],[40,'DLG fırlatma','DLG launch'],[100,'Lastik (hi-start)','Hi-start bungee'],[180,'Vinç / motorla tırmanış','Winch / motor climb']];
const GL_DEF = {...GL_PRESETS.thermal, e:0.85, wind:0, thermal:1.5, bank:35, alt:0, preset:'thermal'};
function glSanitize(x){
  const n=(v,d,lo,hi)=>{ v=parseFloat(v); return isFinite(v)?Math.min(hi,Math.max(lo,v)):d; };
  x = x && typeof x==='object' ? x : {};
  return {span:n(x.span,2,0.3,10), chord:n(x.chord,0.19,0.03,1), af:PL_AIRFOILS[x.af]?x.af:'clarky', mass:n(x.mass,750,20,50000), cd0b:n(x.cd0b,0.01,0,0.1), e:n(x.e,0.85,0.5,1),
    h:n(x.h,100,1,3000), wind:n(x.wind,0,-20,20), thermal:n(x.thermal,1.5,0,10), bank:n(x.bank,35,5,60), alt:n(x.alt,0,0,5000), preset:GL_PRESETS[x.preset]?x.preset:null};
}
function gliderEval(x){
  const P=glSanitize(x), af=PL_AIRFOILS[P.af], rho=airDensity(P.alt,15), W=P.mass/1000*G;
  const Sw=P.span*P.chord, AR=P.span*P.span/Sw, k=1/(Math.PI*P.e*AR), CD0=af.cdp+P.cd0b;
  const Vs=Math.sqrt(2*W/(rho*Sw*af.clmax)), pt=V=>{ const CL=W/(0.5*rho*V*V*Sw), Re=V*P.chord/1.46e-5, cdp=af.cdp*Math.sqrt(Math.max(1,2e5/Re)), CD=cdp+P.cd0b+k*CL*CL; return {V, CL, CD, sink:V*CD/CL, ld:CL/CD}; };
  const polar=[]; let ms=null, bg=null, pen=null;
  for (let V=Vs; V<=Math.max(3.2*Vs,Vs+12); V+=Vs/80){ const p=pt(V); polar.push(p);
    if (V<1.05*Vs) continue;                                   // stall payı: en yavaş kullanılabilir hız 1,05·Vs
    if (!ms || p.sink<ms.sink) ms=p; if (!bg || p.ld>bg.ld) bg=p;
    if (V>P.wind && (!pen || (V-P.wind)/p.sink>(pen.V-P.wind)/pen.sink)) pen=p; }   // rüzgârda yere göre en uzun süzülme
  const cb=Math.cos(P.bank*Math.PI/180), Vc=ms.V/Math.sqrt(cb), sinkC=ms.sink/Math.pow(cb,1.5), radius=Vc*Vc/(G*Math.tan(P.bank*Math.PI/180)), climb=P.thermal-sinkC;
  return {P, af, rho, W, Sw, AR, k, CD0, Vs, polar, ms, bg, pen, LDmax:bg.ld, wl:P.mass/(Sw*100),
    dist:P.h*bg.ld, distWind:pen?P.h*(pen.V-P.wind)/pen.sink:0, tmin:P.h/ms.sink/60, Re:ms.V*P.chord/1.46e-5,
    circ:{V:Vc, sink:sinkC, radius, climb, t100:climb>0?100/climb:null}, minThermal:sinkC};
}
function gliderChecks(r){
  const L=[], add=(l,t,m)=>L.push({l,t,m}), P=r.P, wl=r.wl;
  add('ok',wsT('Kanat yüklemesi','Wing loading'),wsT(`${fmt(wl,1)} g/dm² · ${wl<15?'çok hafif (zayıf termikte bile yükselir, rüzgârda zorlanır)':wl<30?'hafif (termik planörü)':wl<50?'orta (çok amaçlı)':'ağır (yamaç ve hız)'}`,
    `${fmt(wl,1)} g/dm² · ${wl<15?'very light (climbs in weak lift, struggles in wind)':wl<30?'light (thermal glider)':wl<50?'medium (all-round)':'heavy (slope and speed)'}`));
  if (r.Re<60000) add('wn',wsT('Düşük Reynolds sayısı','Low Reynolds number'),wsT(`Re ≈ ${fmt(r.Re/1000)} bin. 60 binin altında profilin üstünde akış ayrılır: gerçek süzülme hesaplanandan belirgin kötü olur. Kirişi büyüt ya da hızı artır.`,`Re ≈ ${fmt(r.Re/1000)}k. Below 60k the flow separates on the airfoil: real glide is clearly worse than calculated. Increase the chord or the speed.`));
  else add('ok','Reynolds',wsT(`Re ≈ ${fmt(r.Re/1000)} bin (en az alçalma hızında).`,`Re ≈ ${fmt(r.Re/1000)}k (at minimum-sink speed).`));
  if (r.AR<6) add('wn',wsT('En-boy oranı düşük','Low aspect ratio'),wsT(`${fmt(r.AR,1)}: indüklenmiş sürükleme yüksek. Planörlerde 10 ve üstü hedeflenir.`,`${fmt(r.AR,1)}: high induced drag. Gliders aim for 10 and above.`));
  if (P.thermal>0) add(r.circ.climb>0?'ok':'wn', r.circ.climb>0?wsT('Termikte yükselir','Climbs in the thermal'):wsT('Termik yetmez','Thermal too weak'),
    r.circ.climb>0?wsT(`${fmt(P.bank)}° yatışla ${fmt(r.circ.radius)} m yarıçaplı dönüşte ${fmt(r.circ.climb,2)} m/s yükselir; 100 m için ${fmt(r.circ.t100)} s.`,`Circling at ${fmt(P.bank)}° bank and ${fmt(r.circ.radius)} m radius it climbs ${fmt(r.circ.climb,2)} m/s; ${fmt(r.circ.t100)} s per 100 m.`)
      :wsT(`Dönüşte alçalma ${fmt(r.circ.sink,2)} m/s, termik ${fmt(P.thermal,1)} m/s: yükselemez. Yatışı azalt ya da planörü hafiflet.`,`Sink while circling is ${fmt(r.circ.sink,2)} m/s against a ${fmt(P.thermal,1)} m/s thermal: no climb. Reduce the bank or lighten the glider.`));
  if (P.wind>0 && (!r.pen || P.wind>0.7*r.bg.V)) add('wn',wsT('Rüzgâra karşı ilerleyemez','Cannot penetrate the wind'),wsT(`Karşı rüzgâr ${fmt(P.wind,1)} m/s, en iyi süzülme hızı ${fmt(r.bg.V,1)} m/s. Geri dönemeyebilir: balast ekle ya da rüzgâr altına gitme.`,`Headwind ${fmt(P.wind,1)} m/s against a best-glide speed of ${fmt(r.bg.V,1)} m/s. It may not make it back: add ballast or do not fly downwind.`));
  if (r.Vs>11) add('wn',wsT('Stall hızı yüksek','High stall speed'),wsT(`${fmt(r.Vs,1)} m/s: elle atış ve iniş zorlaşır.`,`${fmt(r.Vs,1)} m/s: hand launches and landings get hard.`));
  const o={bd:0,wn:1,i:2,ok:3}; L.sort((a,b)=>o[a.l]-o[b.l]); return L;
}

/* ---- Tarayıcı tarafı ---- */
const GLD = {p:null, r:null};
function glLoad(){ let x=null; try{ x=JSON.parse(localStorage.getItem('hoverlab-glider')); }catch(e){} GLD.p=glSanitize(x && typeof x==='object' ? x : GL_DEF); }
function glRenderCtl(){
  const P=GLD.p, L=wsL();
  $('glTitle').textContent=wsT('Planör hesaplayıcı','Glider calculator');
  $('glSub').textContent=wsT('Kanadı ve kütleyi gir: süzülme oranı, en az alçalma hızı, havada kalış süresi ve termikte tırmanma hesaplanır.','Enter the wing and the mass: glide ratio, minimum sink, time aloft and climb in thermals are calculated.');
  $('glCtl').innerHTML=`<span class="lbl">${esc(wsT('Hazır tasarımlar','Presets'))}</span>
    <div class="dz-chips" id="glPresets">${Object.entries(GL_PRESETS).map(([k,v])=>`<button type="button" data-p="${k}" aria-pressed="${P.preset===k}">${esc(v[L])} <small>${esc(v.sub[L==='en'?1:0])}</small></button>`).join('')}</div>
    <h3 class="pl-h">${esc(wsT('Kanat ve kütle','Wing and mass'))}</h3>
    <div class="fields">
      ${wsNum('span',wsT('Açıklık','Span'),'m',P.span,0.05,0.3,10)}
      ${wsNum('chord',wsT('Ortalama kiriş','Mean chord'),'m',P.chord,0.01,0.03,1)}
      <label class="field"><span class="lbl">${esc(wsT('Profil','Airfoil'))}</span><select data-k="af">${Object.entries(PL_AIRFOILS).map(([k,a])=>`<option value="${k}" ${P.af===k?'selected':''}>${esc(LANG==='en'&&a.nameEn?a.nameEn:a.name)} · ${esc(a[L])}</option>`).join('')}</select></label>
      ${wsNum('mass',wsT('Uçuş kütlesi','Flying mass'),'g',P.mass,10,20,50000)}
    </div>
    <h3 class="pl-h">${esc(wsT('Fırlatma ve hava','Launch and air'))}</h3>
    <div class="dz-chips" id="glLaunch">${GL_LAUNCH.map(([h,tr,en])=>`<button type="button" data-h="${h}" aria-pressed="${P.h===h}">${esc(L==='en'?en:tr)} <small>${h} m</small></button>`).join('')}</div>
    <div class="fields" style="margin-top:8px">
      ${wsNum('h',wsT('Bırakma yüksekliği','Release height'),'m',P.h,5,1,3000)}
      ${wsNum('wind',wsT('Karşı rüzgâr','Headwind'),'m/s',P.wind,0.5,-20,20)}
      ${wsNum('thermal',wsT('Termik gücü','Thermal strength'),'m/s',P.thermal,0.1,0,10)}
      ${wsNum('bank',wsT('Dönüş yatışı','Circling bank'),'°',P.bank,5,5,60)}
    </div>
    <details class="adv"><summary>${esc(wsT('Gelişmiş değerler','Advanced values'))}</summary><div class="fields three" style="margin-top:10px">
      ${wsNum('cd0b',wsT('Gövde + kuyruk CD0','Fuselage + tail CD0'),'',P.cd0b,0.001,0,0.1)}
      ${wsNum('e',wsT('Oswald verimi e','Oswald efficiency e'),'',P.e,0.05,0.5,1)}
      ${wsNum('alt',wsT('Rakım','Altitude'),'m',P.alt,100,0,5000)}
    </div></details>`;
}
function glUpdate(){
  if (!GLD.p) return; const r=GLD.r=gliderEval(GLD.p), ch=gliderChecks(r), rk=wsRisk(ch), P=r.P;
  const vd=$('glVerdict'); vd.className='pill '+rk.cls; vd.textContent=rk.nw?wsT(`${rk.nw} uyarı`,`${rk.nw} warning(s)`):wsT('Süzülmeye hazır','Ready to soar');
  const k=(lbl,val,sub,cls='')=>`<div class="${cls}"><span class="lbl">${esc(lbl)}</span><b>${val}</b>${sub?`<small>${esc(sub)}</small>`:''}</div>`;
  const d=m=>m>=1000?`${fmt(m/1000,2)}<small>km</small>`:`${fmt(m)}<small>m</small>`, kmh=v=>`${fmt(v*3.6)} km/${wsT('sa','h')}`;
  $('glRes').innerHTML=`<div class="ms-kpi pl-kpi">
      ${k(wsT('Süzülme oranı','Glide ratio'),`${fmt(r.LDmax,1)}<small>: 1</small>`,wsT(`${fmt(r.bg.V,1)} m/s hızda`,`at ${fmt(r.bg.V,1)} m/s`))}
      ${k(wsT('En az alçalma','Minimum sink'),`${fmt(r.ms.sink,2)}<small>m/s</small>`,wsT(`${fmt(r.ms.V,1)} m/s hızda`,`at ${fmt(r.ms.V,1)} m/s`))}
      ${k(wsT('Stall hızı','Stall speed'),`${fmt(r.Vs,1)}<small>m/s</small>`,kmh(r.Vs))}
      ${k(wsT('Havada kalış','Time aloft'),`${fmt(r.tmin,1)}<small>${esc(wsT('dk','min'))}</small>`,wsT(`${fmt(P.h)} m'den, termiksiz`,`from ${fmt(P.h)} m, no lift`))}
      ${k(wsT('Süzülme mesafesi','Glide distance'),d(P.wind?r.distWind:r.dist),P.wind?wsT(`${fmt(Math.abs(P.wind),1)} m/s ${P.wind>0?'karşı':'arka'} rüzgârda · ${fmt(r.pen?r.pen.V:0,1)} m/s`,`in ${fmt(Math.abs(P.wind),1)} m/s ${P.wind>0?'head':'tail'}wind · ${fmt(r.pen?r.pen.V:0,1)} m/s`):wsT('durgun havada','in still air'))}
      ${k(wsT('Termikte tırmanma','Climb in thermal'),r.circ.climb>0?`${fmt(r.circ.climb,2)}<small>m/s</small>`:'—',wsT(`dönüş yarıçapı ${fmt(r.circ.radius)} m`,`turn radius ${fmt(r.circ.radius)} m`),r.circ.climb>0?'ok':'wn')}
    </div>
    <dl class="pl-facts">
      <div><dt>${esc(wsT('Kanat alanı','Wing area'))}</dt><dd>${fmt(r.Sw*100,1)} dm²</dd></div>
      <div><dt>${esc(wsT('En-boy oranı','Aspect ratio'))}</dt><dd>${fmt(r.AR,1)}</dd></div>
      <div><dt>${esc(wsT('Kanat yüklemesi','Wing loading'))}</dt><dd>${fmt(r.wl,1)} g/dm²</dd></div>
      <div><dt>${esc(wsT('Gereken en zayıf termik','Weakest usable thermal'))}</dt><dd>${fmt(r.minThermal,2)} m/s</dd></div>
    </dl><div class="risk-bar" role="img" aria-label="${esc(wsT('Risk puanı','Risk score'))} ${rk.score}"><span class="lbl">${esc(wsT('Risk puanı','Risk score'))}</span><div><i class="${rk.cls}" style="width:${Math.max(4,rk.score)}%"></i></div><b class="mono">${rk.score}/100</b></div>${wsChecksHtml(ch)}<p class="fine">${wsT('Bu hesapların arkasındaki fizik: <a href="#teori" data-go="theory" data-hash="teori" data-th-open="glider">Teorik öğrenme</a>.','The physics behind these numbers: <a href="#teori" data-go="theory" data-hash="teori" data-th-open="glider">Theory</a>.')}</p>
    <p class="fine">${esc(wsT('Profil sürüklemesi düşük Reynolds sayısına göre düzeltilir (küçük ve yavaş modellerde hava daha “yapışkan” davranır). Yüzey pürüzü ve kumanda yüzeyi boşlukları dahil değildir: gerçek süzülme biraz daha düşük olabilir.','Profile drag is corrected for low Reynolds number (air behaves “stickier” on small, slow models). Surface roughness and control-surface gaps are not included: real glide can be slightly lower.'))}</p>`;
  glDraw(); gl3dReset();
}
function glDraw(){ const r=GLD.r; if (!r || $('pageGlider').hidden) return; const pts=r.polar.filter(p=>p.V<=Math.max(2.6*r.Vs, r.bg.V*1.6));
  wsPlot($('glChart'),{series:[{x:pts.map(p=>p.V),y:pts.map(p=>-p.sink),color:wsSeries(0),label:wsT('alçalma','sink'),width:2.4}], xMin:Math.floor(r.Vs), xMax:Math.ceil(pts[pts.length-1].V), yMax:0, yMin:-Math.max(...pts.map(p=>p.sink))*1.05, nice:true, xUnit:'m/s', yUnit:'m/s',
    vlines:[{x:r.ms.V,label:wsT('en az alçalma','min sink')},{x:r.bg.V,label:wsT('en iyi süzülme','best glide')}]}); }
function glShow(){ if (!GLD.p){ glLoad(); glRenderCtl(); glUpdate(); } setTimeout(glDraw,30); gl3dInit(); }
function glLang(){ if (!GLD.p) return; if (GL3.v){ GL3.v.theme(); GL3.key=''; } glRenderCtl(); glUpdate(); if (GLD.dz) glRunDesigner(); }
if (typeof document!=='undefined' && document.getElementById('pageGlider')){
  const pg=$('pageGlider'), save=()=>{ try{ localStorage.setItem('hoverlab-glider',JSON.stringify(GLD.p)); }catch(e){} };
  pg.addEventListener('change',e=>{ const k=e.target.dataset.k; if (!k) return; GLD.p=glSanitize({...GLD.p,[k]:e.target.value,preset:null}); pg.querySelectorAll('#glPresets button').forEach(b=>b.setAttribute('aria-pressed','false'));
    pg.querySelectorAll('#glLaunch button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.h===GLD.p.h)); glUpdate(); save(); });
  pg.addEventListener('click',e=>{
    const p=e.target.closest('#glPresets [data-p]'); if (p){ GLD.p=glSanitize({...GLD.p,...GL_PRESETS[p.dataset.p],preset:p.dataset.p}); glRenderCtl(); glUpdate(); save(); return; }
    const h=e.target.closest('#glLaunch [data-h]'); if (h){ GLD.p=glSanitize({...GLD.p,h:+h.dataset.h}); glRenderCtl(); glUpdate(); save(); return; }
    const g=e.target.closest('[data-ggoal]'); if (g){ GLD.goal=g.dataset.ggoal; glRunDesigner(); return; }
    const d=e.target.closest('[data-gdz]'); if (d && GLD.dz){ const o=GLD.dz[+d.dataset.gdz]; GLD.p=glSanitize({...GLD.p, af:o.af, chord:o.chord, preset:null}); glRenderCtl(); glUpdate(); save(); $('planor').scrollIntoView({behavior:'smooth'}); return; }
    if (e.target.id==='gl3dGo'){ gl3dReset(); GL3.s.mode='fly'; gl3dHud(); }
    if (e.target.id==='gl3dTh'){ const s=GL3.s; if (s.mode==='fly'){ s.mode='circle'; const rad=GLD.r.circ.radius; s.cx=s.x-rad*Math.sin(s.psi); s.cz=s.z+rad*Math.cos(s.psi); } else if (s.mode==='circle') s.mode='fly'; gl3dHud(); }
    if (e.target.id==='gl3dSpd'){ GL3.speed=GL3.speed===1?8:GL3.speed===8?30:1; gl3dHud(); } });
  window.addEventListener('resize',()=>{ clearTimeout(GLD.rt); GLD.rt=setTimeout(glDraw,80); });
}

/* ---- Akıllı tasarımcı: aynı açıklık ve kütleyle tüm profilleri ve üç kiriş seçeneğini dener, hedefe göre sıralar ---- */
const GL_GOALS = {time:['En uzun havada kalış','Longest time aloft'], dist:['En uzun mesafe','Longest distance'], wind:['Rüzgâra karşı en iyi','Best into the wind'], thermal:['Termikte en iyi tırmanma','Best thermal climb']};
function gliderDesign(goal, base){
  const P0=glSanitize(base), out=[];
  for (const af in PL_AIRFOILS) for (const f of [0.8,1,1.25]){ const chord=Math.round(P0.chord*f*1000)/1000, r=gliderEval({...P0, af, chord, wind:goal==='wind'?Math.max(P0.wind,4):P0.wind});
    const s = goal==='time' ? r.tmin : goal==='dist' ? r.dist : goal==='wind' ? r.distWind : r.circ.climb;
    out.push({af, chord, score:s*(r.Re<60000?0.85:1), r}); }
  out.sort((a,b)=>b.score-a.score);
  const top=[], seen=new Set(); for (const o of out){ if (seen.has(o.af)) continue; seen.add(o.af); top.push(o); if (top.length===3) break; }
  return top;
}
function glRunDesigner(){
  GLD.goal=GLD.goal||'time'; const top=GLD.dz=gliderDesign(GLD.goal, GLD.p), L=wsL();
  $('glDzTitle').textContent=wsT('Akıllı tasarımcı','Smart designer');
  $('glDzSub').textContent=wsT('Aynı açıklık ve kütleyle katalogdaki tüm profilleri ve üç kiriş seçeneğini dener; hedefine en uygun 3 kanadı önerir.','With the same span and mass it tries every airfoil in the catalog and three chord options, and suggests the 3 wings that fit your goal best.');
  $('glGoals').innerHTML=Object.entries(GL_GOALS).map(([k,v])=>`<button type="button" data-ggoal="${k}" aria-pressed="${GLD.goal===k}">${esc(v[L==='en'?1:0])}</button>`).join('');
  $('glDzOut').innerHTML=top.map((o,i)=>{ const a=PL_AIRFOILS[o.af]; return `<div class="dz-rowx"><div><b>${i+1}. ${esc(L==='en'&&a.nameEn?a.nameEn:a.name)} · ${esc(wsT('kiriş','chord'))} ${fmt(o.chord*100,1)} cm</b>
      <span>${esc(a[L])}</span>
      <span class="mono">L/D ${fmt(o.r.LDmax,1)} · ${fmt(o.r.ms.sink,2)} m/s · ${fmt(o.r.tmin,1)} ${esc(wsT('dk','min'))} · ${fmt(o.r.dist)} m · ${esc(wsT('termik','thermal'))} ${o.r.circ.climb>0?'+':''}${fmt(o.r.circ.climb,2)} m/s</span></div>
      <button class="btn sm primary" type="button" data-gdz="${i}">${esc(wsT('Yükle','Load'))}</button></div>`; }).join('');
}
/* ---- 3B süzülüş: bırakma yüksekliğinden en iyi süzülme hızında uçar; "Termikte dön" ile yatışlı daire çizer ---- */
const GL3 = {v:null, g:null, key:'', speed:8, s:{mode:'idle',x:0,z:0,h:0,psi:0,t:0,cx:0,cz:0}, parts:null, tried:false};
function gl3dInit(){
  if (GL3.tried) return; GL3.tried=true; const host=$('gl3d'); if (!host) return;
  GL3.v=ws3dCreate(host,{ground:8000, div:400, dist:12, yaw:-2.3, pitch:0.22, far:9000, near:0.2, maxDist:600, minDist:2});
  if (!GL3.v){ host.hidden=true; return; }
  GL3.g=new THREE.Group(); GL3.v.scene.add(GL3.g); gl3dReset();
}
function gl3dBuild(){
  const r=GLD.r, V=GL3.v; if (!V || !r) return; const P=r.P, key=JSON.stringify([P.span,P.chord,document.documentElement.dataset.theme||'']); if (key===GL3.key) return; GL3.key=key;
  ws3dClear(GL3.g); const b=P.span, c=P.chord, len=b*0.55, pl=new THREE.Group(), tilt=new THREE.Group();
  const fus=ws3dBox(len,c*0.28,c*0.28,'--ink'); fus.position.x=-len*0.12; tilt.add(fus);
  const wing=ws3dBox(c,c*0.1,b,'--accent'); wing.position.set(len*0.12,c*0.18,0); tilt.add(wing);
  const hs=ws3dBox(c*0.6,c*0.06,b*0.28,'--accent'); hs.position.set(-len*0.58,c*0.1,0); tilt.add(hs);
  const fin=ws3dBox(c*0.7,b*0.11,c*0.06,'--sun'); fin.position.set(-len*0.58,b*0.055,0); tilt.add(fin);
  pl.add(tilt); const sh=new THREE.Mesh(new THREE.CircleGeometry(b*0.5,24), new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0.28})); sh.rotation.x=-Math.PI/2;
  const th=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,32,1,true), new THREE.MeshBasicMaterial({color:new THREE.Color(cssVar('--sun')||'#fa0'),transparent:true,opacity:0.16,side:THREE.DoubleSide})); th.visible=false;
  GL3.g.add(pl,sh,th); GL3.parts={pl,tilt,sh,th}; V.dist=Math.max(6,b*5);
}
function gl3dReset(){ const r=GLD.r; if (!r) return; GL3.s={mode:'idle',x:0,z:0,h:r.P.h,psi:0,t:0,cx:0,cz:0}; if (GL3.v){ gl3dBuild(); gl3dHud(); } }
function gl3dHud(){ const el=$('gl3dHud'); if (!el) return; const s=GL3.s, r=GLD.r, d=Math.hypot(s.x,s.z), m=Math.floor(s.t/60), sec=Math.floor(s.t%60);
  const vz = s.mode==='circle' ? r.circ.climb : s.mode==='fly' ? -r.bg.sink : 0;
  const st = s.mode==='idle'?wsT('Fırlatmaya hazır','Ready to launch'):s.mode==='fly'?wsT('Süzülüyor','Gliding'):s.mode==='circle'?(r.circ.climb>0?wsT('Termikte yükseliyor','Climbing in the thermal'):wsT('Dönüyor: termik yetmiyor','Circling: thermal too weak')):wsT(`İndi: ${fmt(d)} m, ${m}:${String(sec).padStart(2,'0')}`,`Landed: ${fmt(d)} m, ${m}:${String(sec).padStart(2,'0')}`);
  el.innerHTML=`<b>${fmt(s.h)}<small>m</small></b><span>${vz>=0?'+':''}${fmt(vz,2)} m/s · ${fmt(d)} m · ${m}:${String(sec).padStart(2,'0')}</span><span>${esc(st)}</span>`;
  $('gl3dGo').textContent=s.mode==='idle'?wsT('Fırlat','Launch'):wsT('Yeniden fırlat','Launch again');
  const tb=$('gl3dTh'); tb.textContent=wsT('Termikte dön','Circle in thermal'); tb.setAttribute('aria-pressed',s.mode==='circle'); tb.disabled=!(s.mode==='fly'||s.mode==='circle'); $('gl3dSpd').textContent='×'+GL3.speed; }
function glFrame(dt){
  const V=GL3.v, r=GLD.r, p=GL3.parts; if (!V || !r || !p) return; const s=GL3.s, P=r.P, sd=dt*GL3.speed, bank=P.bank*Math.PI/180;
  if (s.mode==='fly'){ const Vv=r.pen&&P.wind>0?r.pen.V:r.bg.V, sink=r.pen&&P.wind>0?r.pen.sink:r.bg.sink; s.x+=(Vv*Math.cos(s.psi)-P.wind)*sd; s.z+=Vv*Math.sin(s.psi)*sd; s.h-=sink*sd; s.t+=sd; }
  else if (s.mode==='circle'){ const c=r.circ; s.psi+=c.V/c.radius*sd; s.cx-=P.wind*sd; s.x=s.cx+c.radius*Math.sin(s.psi); s.z=s.cz-c.radius*Math.cos(s.psi); s.h=Math.min(800,s.h+c.climb*sd); s.t+=sd; }
  if ((s.mode==='fly'||s.mode==='circle') && s.h<=0){ s.h=0; s.mode='landed'; }
  if (s.mode!=='idle') gl3dHud();
  const gam = s.mode==='fly' ? Math.atan(1/r.bg.ld) : 0;
  p.pl.position.set(s.x,s.h+P.chord*0.3,s.z); p.pl.rotation.y=-s.psi; p.tilt.rotation.z=-gam; p.tilt.rotation.x=s.mode==='circle'?bank:0;
  p.sh.position.set(s.x,0.02,s.z); p.th.visible=s.mode==='circle'; if (p.th.visible){ const rad=r.circ.radius+P.span; p.th.scale.set(rad,Math.max(60,s.h+40),rad); p.th.position.set(s.cx,Math.max(60,s.h+40)/2,s.cz); }
  V.target.set(s.x,s.h,s.z); V.render();
}
