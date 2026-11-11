/* HoverLab · plane.js
 * Sabit kanat ve VTOL (quadplane) hesaplayıcı. Motor–pervane–batarya modeli (physics.js) aynen kullanılır;
 * üstüne kanat taşıması, sürükleme kutupsalı ve ileri hızda pervane itkisi eklenir.
 *   Taşıma:     L = ½·ρ·V²·S·CL                 Stall:  Vs = √(2W / (ρ·S·CLmax))
 *   Sürükleme:  CD = CD0 + CL² / (π·e·AR)        Pervane: T(V) ≈ T0·(1 − V / Vp), Vp = devir·hatve
 * plEval() DOM kullanmaz; tests/ altında doğrudan çalıştırılır. © 2026 HoverLab. Tüm hakları saklıdır. */
'use strict';

const PL_AIRFOILS = {
  clarky:  {name:'Clark Y',         clmax:1.20, cdp:0.012, tr:'genel / eğitim',          en:'general / trainer'},
  naca2412:{name:'NACA 2412',       clmax:1.30, cdp:0.011, tr:'sportif',                 en:'sport'},
  s3021:   {name:'S3021',           clmax:1.10, cdp:0.009, tr:'planör, düşük sürükleme', en:'glider, low drag'},
  mh45:    {name:'MH 45 (refleks)', clmax:0.95, cdp:0.012, tr:'uçan kanat',              en:'flying wing'},
  naca0012:{name:'NACA 0012',       clmax:1.00, cdp:0.010, tr:'simetrik, akrobasi',      en:'symmetric, aerobatic'},
  naca4412:{name:'NACA 4412',       clmax:1.40, cdp:0.012, tr:'yüksek taşıma',           en:'high lift'},
  naca6412:{name:'NACA 6412',       clmax:1.50, cdp:0.014, tr:'yavaş uçuş, ağır yük',    en:'slow flight, heavy lift'},
  sd7037:  {name:'SD7037',          clmax:1.20, cdp:0.009, tr:'termik planör',           en:'thermal glider'},
  ag35:    {name:'AG35',            clmax:1.10, cdp:0.008, tr:'DLG, hafif planör',       en:'DLG, light glider'},
  e387:    {name:'Eppler 387',      clmax:1.25, cdp:0.010, tr:'düşük Reynolds, genel',   en:'low Reynolds, general'},
  mh32:    {name:'MH 32',           clmax:1.15, cdp:0.008, tr:'yarış planörü (F3B)',     en:'racing glider (F3B)'},
  rg15:    {name:'RG 15',           clmax:1.00, cdp:0.008, tr:'yamaç, hız',              en:'slope, speed'},
  e423:    {name:'Eppler 423',      clmax:1.80, cdp:0.016, tr:'çok yüksek taşıma',       en:'very high lift'},
  s1223:   {name:'Selig S1223',     clmax:2.00, cdp:0.020, tr:'ağır yük yarışması',      en:'heavy-lift contest'},
  kfm2:    {name:'KFm-2 (basamaklı)', clmax:0.90, cdp:0.020, tr:'köpük, kolay yapım',    en:'foam, easy build', nameEn:'KFm-2 (stepped)'},
  flat:    {name:'Düz plaka',       clmax:0.70, cdp:0.025, tr:'köpük levha',             en:'foam board', nameEn:'Flat plate'},
};
const PL_PRESETS = {
  trainer:{tr:'Eğitim uçağı',      en:'Trainer',          sub:['1,4 m · 3S','1.4 m · 3S'], type:'plane', span:1.4, chord:0.24, af:'clarky',   cd0b:0.025, frame:700, payload:0,
    motor:'2216 fırçasız 880KV', prop:'10×5 2 kanat', bat:'3S 2200 mAh LiPo', n:1},
  wing:   {tr:'FPV uçan kanat',    en:'FPV flying wing',  sub:['1,0 m · 4S','1.0 m · 4S'], type:'plane', span:1.0, chord:0.26, af:'mh45',     cd0b:0.016, frame:520, payload:0,
    motor:'2207 fırçasız 1750KV', prop:'6×4 3 kanat', bat:'4S 1800 mAh LiPo', n:1},
  glider: {tr:'Motorlu planör',    en:'Powered glider',   sub:['2,0 m · 3S','2.0 m · 3S'], type:'plane', span:2.0, chord:0.17, af:'s3021',    cd0b:0.012, frame:650, payload:0,
    motor:'2212 fırçasız 920KV', prop:'10×4,5 2 kanat (1045)', bat:'3S 1300 mAh LiPo', n:1},
  lr:     {tr:'Uzun menzil İHA',   en:'Long-range UAV',   sub:['1,8 m · 4S Li-ion','1.8 m · 4S Li-ion'], type:'plane', span:1.8, chord:0.25, af:'naca2412', cd0b:0.02, frame:1200, payload:200,
    motor:'2812 fırçasız 900KV', prop:'9×4,7 2 kanat', bat:'4S2P Li-ion 6000 mAh (18650)', n:1},
  vtol:   {tr:'VTOL (quadplane)',  en:'VTOL (quadplane)', sub:['1,8 m · 4+1 motor','1.8 m · 4+1 motors'], type:'vtol', span:1.8, chord:0.25, af:'naca2412', cd0b:0.02, frame:1200, payload:0,
    motor:'2812 fırçasız 900KV', prop:'9×4,7 2 kanat', bat:'4S 5000 mAh LiPo', n:1,
    lmotor:'3508 fırçasız 700KV', lprop:'12×4,5 2 kanat (1245)', ln:4, boom:260, dcd0:0.012, dist:5000, h:40},
};
const PL_DEF = {type:'plane', span:1.4, chord:0.24, af:'clarky', e:0.8, cd0b:0.025, frame:700, payload:0, motor:'2216 fırçasız 880KV', prop:'10×5 2 kanat', bat:'3S 2200 mAh LiPo', n:1,
  usable:80, avA:0.5, lmotor:'3508 fırçasız 700KV', lprop:'12×4,5 2 kanat (1245)', ln:4, boom:260, dcd0:0.012, dist:5000, h:40, preset:'trainer'};
const plItem = (cat,name) => CATALOG.find(i=>i.cat===cat && i.name===name) || null;
function plSanitize(x){
  const n=(v,d,lo,hi)=>{ v=parseFloat(v); return isFinite(v)?Math.min(hi,Math.max(lo,v)):d; };
  x = x && typeof x==='object' ? x : {};
  const pick=(cat,v,d)=>plItem(cat,v)?v:d;
  return {type:x.type==='vtol'?'vtol':'plane', span:n(x.span,PL_DEF.span,0.2,8), chord:n(x.chord,PL_DEF.chord,0.03,1.5), af:PL_AIRFOILS[x.af]?x.af:PL_DEF.af,
    e:n(x.e,PL_DEF.e,0.5,1), cd0b:n(x.cd0b,PL_DEF.cd0b,0,0.2), frame:n(x.frame,PL_DEF.frame,10,50000), payload:n(x.payload,0,0,50000),
    motor:pick('motor',x.motor,PL_DEF.motor), prop:pick('prop',x.prop,PL_DEF.prop), bat:pick('battery',x.bat,PL_DEF.bat), n:[1,2].includes(+x.n)?+x.n:1,
    usable:n(x.usable,80,10,100), avA:n(x.avA,0.5,0,20), lmotor:pick('motor',x.lmotor,PL_DEF.lmotor), lprop:pick('prop',x.lprop,PL_DEF.lprop),
    ln:[4,6,8].includes(+x.ln)?+x.ln:4, boom:n(x.boom,PL_DEF.boom,0,20000), dcd0:n(x.dcd0,PL_DEF.dcd0,0,0.2), dist:n(x.dist,PL_DEF.dist,0,500000), h:n(x.h,PL_DEF.h,0,1000),
    preset:PL_PRESETS[x.preset]?x.preset:null};
}
// physics.js global S/C kullanır: geçici bir itki sistemi kurup fonksiyonu çalıştırır, sonra kullanıcının tasarımını geri yükler.
function plWith(cfg, fn){
  const saved=S;
  try{ S=cfg; derive(); return fn(); } finally { S=saved; if (S) derive(); }
}
function plProp(mo, pr, bt, N, massG, avA, env){
  return {motorCount:N, components:[{name:'m',w:massG,qty:1,pm:false,cat:'other'}], motor:{...mo.spec}, prop:{d:pr.spec.d,p:pr.spec.p,b:pr.spec.b,ct:'',cp:''},
    bat:{chem:bt.spec.chem,cells:bt.spec.cells,cap:bt.spec.cap,crate:bt.spec.crate,rint:bt.spec.rint,esc:999,avA,usable:80}, env};
}
const PL_D=[0,.1,.2,.3,.4,.5,.6,.7,.8,.9,1];
function plEval(x, env){
  const P=plSanitize(x); env = env || (S&&S.env) || {alt:0,temp:20,cda:0.02};
  const af=PL_AIRFOILS[P.af], mo=plItem('motor',P.motor), pr=plItem('prop',P.prop), bt=plItem('battery',P.bat), vt=P.type==='vtol';
  const lm=vt?plItem('motor',P.lmotor):null, lp=vt?plItem('prop',P.lprop):null;
  const liftG = vt ? (lm.w+lp.w)*P.ln + P.boom : 0;
  const massG = P.frame + P.payload + (mo.w+pr.w)*P.n + bt.w + liftG, mKg=massG/1000, W=mKg*G;
  const Sw=P.span*P.chord, AR=P.span*P.span/Sw, k=1/(Math.PI*P.e*AR), CD0=af.cdp+P.cd0b+(vt?P.dcd0:0);
  const pitchM=pr.spec.p*0.0254;
  // İtki tablosu: her gaz düzeyinde statik itki, pervane "hatve hızı" ve batarya akımı (nominal gerilimde)
  const T=plWith(plProp(mo,pr,bt,P.n,massG,P.avA,env), ()=>({rho:C.rho, Voc:C.Voc, pts:PL_D.map(d=>{ const o=operate(d); return {d, T0:o.Ttot, Vp:o.rpm/60*pitchM, I:o.Ib, P:o.Pbat, Im:o.Im*o.d, rpm:o.rpm}; })}));
  const rho=T.rho, q=V=>0.5*rho*V*V;
  const CLof = V => V>0 ? W/(q(V)*Sw) : Infinity;
  const drag = V => V>0 ? q(V)*Sw*(CD0 + k*Math.pow(CLof(V),2)) : Infinity;
  const tav = (p,V) => p.T0*Math.max(0, 1 - V/Math.max(1e-6,p.Vp));
  // V hızında D kadar itki için gereken gaz ve akım (tablodan ara değer); itki yetmiyorsa null
  const need = (V, Dn) => { const pts=T.pts; let prev=pts[0];
    for (let i=1;i<pts.length;i++){ const p=pts[i], a=tav(prev,V), b=tav(p,V);
      if (b>=Dn){ const u=b>a?Math.max(0,(Dn-a)/(b-a)):1; return {d:prev.d+u*(p.d-prev.d), I:prev.I+u*(p.I-prev.I), P:prev.P+u*(p.P-prev.P)}; } prev=p; }
    return null; };
  const Vs=Math.sqrt(2*W/(rho*Sw*af.clmax));
  const CLr=Math.sqrt(CD0/k), CLe=Math.sqrt(3*CD0/k), LDmax=0.5/Math.sqrt(CD0*k);
  const VrA=Math.sqrt(2*W/(rho*Sw*CLr)), VeA=Math.sqrt(2*W/(rho*Sw*CLe));
  const full=T.pts[T.pts.length-1], Ah=bt.spec.cap/1000*P.usable/100;
  let Vmax=0, roc=0, rocV=0, best=null, endu=null; const curve=[];
  for (let V=Math.max(1,Vs*0.9); V<=80; V+=0.25){
    const Dn=drag(V), Ta=tav(full,V);
    if (V>=Vs) curve.push({V, D:Dn, Ta});
    if (V<Vs) continue;
    if (Ta>=Dn){ Vmax=V; const c=(Ta-Dn)*V/W; if (c>roc){ roc=c; rocV=V; } }
    else if (Vmax>0 && Ta<Dn*0.6) break;
    const nd=need(V,Dn); if (!nd) continue;
    if (V>=1.2*Vs && (!endu || nd.I<endu.I)) endu={V, I:nd.I, d:nd.d, P:nd.P};
    if (V>=1.3*Vs && (!best || V/nd.I>best.V/best.I)) best={V, I:nd.I, d:nd.d, P:nd.P};
  }
  const out={P, af, massG, Sw, AR, CD0, k, LDmax, Vs, VrA, VeA, rho, Vmax, roc, rocV, best, endu, curve, liftG,
    wl: massG/(Sw*100), Ts:full.T0, tw:full.T0/W, Ifull:full.I, ImFull:full.Im, motor:mo, prop:pr, bat:bt, Ah,
    tmin: endu ? Ah/endu.I*60 : 0, range: best ? best.V*Ah/best.I*3600 : 0, sink: VeA*0.5*rho*VeA*VeA*Sw*(CD0+k*CLe*CLe)/W,
    flies: Vmax>=1.2*Vs && !!best, mach: full.rpm/60*Math.PI*pr.spec.d*0.0254/343};
  // Kalkış: elle atış ya da pist. Kopma hızı 1,2·Vs; ortalama ivme 0,7·VLOF'taki itki ve %5 yuvarlanma direnciyle.
  const Vlof=1.2*Vs, aAvg=(tav(full,0.7*Vlof) - drag(0.7*Vlof)*0.5 - 0.05*W)/mKg;
  out.Vlof=Vlof; out.roll = aAvg>0 ? Vlof*Vlof/(2*aAvg) : Infinity; out.hand = out.tw>=0.45 && Vs<=10;
  if (vt){
    const H=plWith(plProp(lm,lp,bt,P.ln,massG,P.avA,env), ()=>{ const h=hoverAt(C.Voc), f=operate(1); return {h, f, TW:f.Ttot/W}; });
    out.vtol={hov:H.h, full:H.f, tw:H.TW};
    if (H.h && best){
      const Ih=H.h.Ib, up=P.h/2, down=P.h/1.5, tr=2*12, cruise=P.dist/best.V;
      const legs=[[tl('Dikey kalkış','Vertical take-off'), up, Ih*1.05],[tl('Geçiş (hover → uçuş)','Transition (hover → flight)'), tr/2, Ih*1.1],
        [tl('Seyir','Cruise'), cruise, best.I],[tl('Geçiş (uçuş → hover)','Transition (flight → hover)'), tr/2, Ih*1.1],[tl('Dikey iniş','Vertical landing'), down, Ih*0.9]];
      const mAh=legs.reduce((a,[,t,I])=>a+I*t/3.6,0), capmAh=bt.spec.cap;
      out.mission={legs:legs.map(([n,t,I])=>({n,t,I,mAh:I*t/3.6})), mAh, left:1-mAh/capmAh, floor:1-P.usable/100, time:legs.reduce((a,l)=>a+l[1],0),
        // aynı mesafeyi yalnız hover gücüyle (drone gibi, 10 m/s) uçmak ne kadar harcardı?
        mrMAh: Ih*1.15*(P.dist/10)/3.6, ratio: Ih/best.I};
    }
    // Aynı uçak, kaldırma düzeneği (motorlar, kollar, ek sürükleme) olmadan
    out.plain = plEval({...P, type:'plane'}, env);
  }
  return out;
}
function plChecks(r){
  const L=[], add=(l,t,m)=>L.push({l,t,m}), P=r.P;
  if (!r.flies) add('bd',tl('Uçamaz','Cannot fly'),tl(`Tam gazdaki itki, stall hızının 1,2 katında bile sürüklemeyi karşılamıyor. Daha güçlü motor/pervane, daha büyük kanat ya da daha hafif gövde gerekir.`,
    `Full-throttle thrust can't overcome drag even at 1.2× stall speed. Needs a stronger motor/prop, a bigger wing or a lighter airframe.`));
  const wl=r.wl;
  add(wl>90?'wn':'ok', tl('Kanat yüklemesi','Wing loading'), tl(`${fmt(wl,1)} g/dm² · ${wl<30?'çok hafif (planör sınıfı)':wl<50?'hafif (eğitim uçağı sınıfı)':wl<80?'orta (sportif)':'yüksek (hızlı, iniş zor)'}`,
    `${fmt(wl,1)} g/dm² · ${wl<30?'very light (glider class)':wl<50?'light (trainer class)':wl<80?'medium (sport)':'high (fast, hard to land)'}`));
  if (r.Vs>14) add('wn',tl('Stall hızı yüksek','High stall speed'),tl(`${fmt(r.Vs,1)} m/s (${fmt(r.Vs*3.6)} km/sa). Elle atış zor; iniş hızlı olur. Kanadı büyüt ya da hafiflet.`,`${fmt(r.Vs,1)} m/s (${fmt(r.Vs*3.6)} km/h). Hard to hand-launch; landings are fast. Enlarge the wing or lighten the plane.`));
  if (r.tw<0.3) add('bd',tl('İtki çok düşük','Thrust too low'),tl(`Statik itki/ağırlık ${fmt(r.tw,2)}. En az 0,4–0,5 hedefle; tırmanma ve kalkış çok zor olur.`,`Static thrust/weight ${fmt(r.tw,2)}. Aim for at least 0.4–0.5; climbing and take-off will be very hard.`));
  else if (r.tw>1.2) add('ok',tl('Bol itki','Plenty of thrust'),tl(`Statik itki/ağırlık ${fmt(r.tw,2)}: dikine tırmanabilir (akrobasi sınıfı).`,`Static thrust/weight ${fmt(r.tw,2)}: can climb vertically (aerobatic class).`));
  else add('ok',tl('İtki payı','Thrust margin'),tl(`Statik itki/ağırlık ${fmt(r.tw,2)}.`,`Static thrust/weight ${fmt(r.tw,2)}.`));
  if (!r.vtol) add(r.hand?'ok':'i', r.hand?tl('Elle atılabilir','Hand-launchable'):tl('Pist gerekir','Needs a runway'),
    r.hand?tl(`Kopma hızı ~${fmt(r.Vlof,1)} m/s; sert bir atışla havalanır.`,`Lift-off speed ~${fmt(r.Vlof,1)} m/s; a firm throw gets it airborne.`)
          :tl(`Kopma hızı ~${fmt(r.Vlof,1)} m/s, kalkış mesafesi ~${isFinite(r.roll)?fmt(r.roll)+' m':'—'}.`,`Lift-off speed ~${fmt(r.Vlof,1)} m/s, take-off roll ~${isFinite(r.roll)?fmt(r.roll)+' m':'—'}.`));
  if (r.ImFull>r.motor.spec.imax) add('wn',tl('Motor akımı yüksek','High motor current'),tl(`Tam gazda ${fmt(r.ImFull,1)} A, motorun sürekli değeri ${fmt(r.motor.spec.imax)} A.`,`${fmt(r.ImFull,1)} A at full throttle; the motor's continuous rating is ${fmt(r.motor.spec.imax)} A.`));
  const bm=r.bat.spec.cap/1000*r.bat.spec.crate; if (r.Ifull>bm) add('bd',tl('Batarya zorlanıyor','Battery overloaded'),tl(`Tam gaz ${fmt(r.Ifull,1)} A, deşarj sınırı ${fmt(bm,1)} A.`,`Full throttle ${fmt(r.Ifull,1)} A, discharge limit ${fmt(bm,1)} A.`));
  if (r.mach>0.7) add('wn',tl('Pervane ucu hızlı','Fast prop tips'),tl(`Mach ${fmt(r.mach,2)}.`,`Mach ${fmt(r.mach,2)}.`));
  if (r.AR<3) add('wn',tl('Kısa kanat (düşük en-boy oranı)','Stubby wing (low aspect ratio)'),tl(`En-boy oranı ${fmt(r.AR,1)}: indüklenmiş sürükleme yüksek, süzülme kısa.`,`Aspect ratio ${fmt(r.AR,1)}: high induced drag, short glide.`));
  if (r.vtol){ const v=r.vtol;
    if (!v.hov) add('bd',tl('VTOL kalkamaz','VTOL cannot lift off'),tl(`Kaldırma motorlarının toplam itkisi ${fmt(v.full.Ttot/G*1000)} g, kütle ${fmt(r.massG)} g.`,`Lift motors' total thrust ${fmt(v.full.Ttot/G*1000)} g, mass ${fmt(r.massG)} g.`));
    else { const tw=v.tw; add(tw<1.5?'bd':tw<1.8?'wn':'ok', tl('Hover itki payı','Hover thrust margin'), tl(`Kaldırma sistemi itki/ağırlık ${fmt(tw,2)}, hover gazı %${fmt(v.hov.d*100)}. Geçişte ve rüzgârda pay gerekir; en az 1,8 hedefle.`,`Lift system thrust/weight ${fmt(tw,2)}, hover throttle ${fmt(v.hov.d*100)}%. Transition and wind need margin; aim for at least 1.8.`)); }
    if (r.mission){ const m=r.mission; if (m.left<m.floor) add(m.left<0?'bd':'wn', tl('Görev bataryayı aşıyor','Mission exceeds the battery'), tl(`Görev ${fmt(m.mAh)} mAh harcıyor; kalan %${fmt(Math.max(0,m.left)*100)}.`,`The mission uses ${fmt(m.mAh)} mAh; ${fmt(Math.max(0,m.left)*100)}% left.`)); }
  }
  const o={bd:0,wn:1,i:2,ok:3}; L.sort((a,b)=>o[a.l]-o[b.l]); return L;
}

/* ---- Tarayıcı tarafı ---- */
const PL_KEY='hoverlab-plane';
const PL = {p:null, r:null, lastFocus:null};
function plLoad(){ let x=null; try{ x=JSON.parse(localStorage.getItem(PL_KEY)); }catch(e){} PL.p = plSanitize(x && typeof x==='object' ? x : {...PL_DEF, ...PL_PRESETS.trainer, preset:'trainer'}); }
function plSave(){ try{ localStorage.setItem(PL_KEY, JSON.stringify(PL.p)); }catch(e){} }
const plNm = s => LANG==='en' ? trName(s).replace(/(\d),(\d)/g,'$1.$2') : s;
function plOpts(cat, cur, filter){
  return CATALOG.filter(i=>i.cat===cat && (!filter||filter(i))).map(i=>`<option value="${esc(i.name)}" ${i.name===cur?'selected':''}>${esc(plNm(i.name))} · ${esc(tt(specText(i)))}</option>`).join('');
}
function plRenderCtl(){
  const P=PL.p, L=LANG==='en'?'en':'tr', vt=P.type==='vtol';
  $('plTitle').textContent=tl('Uçak ve VTOL','Plane & VTOL');
  $('plSub').textContent=tl('Sabit kanatlı uçağını ya da dikey kalkışlı (VTOL) İHA\'nı tasarla: stall hızı, seyir hızı, uçuş süresi, menzil ve süzülme hesaplanır.',
    'Design a fixed-wing plane or a vertical take-off (VTOL) UAV: stall speed, cruise speed, flight time, range and glide are calculated.');
  $('plDocBtnTxt').textContent=tl('Nasıl çalışır?','How does it work?');
  const num=(id,label,unit,val,step,min,max)=>`<label class="field"><span class="lbl">${esc(label)}</span><div class="unit"><input type="number" id="${id}" data-k="${id.slice(2)}" step="${step}" min="${min}" max="${max}" value="${val}"><span>${unit}</span></div></label>`;
  const brushless = i=>!/fırçalı/.test(i.name)||/fırçasız/.test(i.name);
  $('plCtl').innerHTML = `
    <div class="seg pl-type" role="group" aria-label="${esc(tl('Araç tipi','Vehicle type'))}"><button type="button" data-type="plane" aria-pressed="${!vt}">${esc(tl('Sabit kanat','Fixed wing'))}</button><button type="button" data-type="vtol" aria-pressed="${vt}">VTOL</button></div>
    <span class="lbl">${esc(tl('Hazır tasarımlar','Presets'))}</span>
    <div class="dz-chips" id="plPresets">${Object.entries(PL_PRESETS).map(([k,v])=>`<button type="button" data-p="${k}" aria-pressed="${P.preset===k}">${esc(v[L])} <small>${esc(v.sub[L==='en'?1:0])}</small></button>`).join('')}</div>
    <h3 class="pl-h">${esc(tl('Kanat','Wing'))}</h3>
    <div class="fields three">
      ${num('plspan',tl('Açıklık','Span'),'m',P.span,0.05,0.2,8)}
      ${num('plchord',tl('Ortalama kiriş','Mean chord'),'m',P.chord,0.01,0.03,1.5)}
      <label class="field"><span class="lbl">${esc(tl('Profil','Airfoil'))}</span><select id="plaf" data-k="af">${Object.entries(PL_AIRFOILS).map(([k,a])=>`<option value="${k}" ${P.af===k?'selected':''}>${esc(LANG==='en'&&a.nameEn?a.nameEn:a.name)} · ${esc(a[L])}</option>`).join('')}</select></label>
    </div>
    <h3 class="pl-h">${esc(tl('Kütle','Mass'))}</h3>
    <div class="fields">
      ${num('plframe',tl('Gövde, kanat, servolar, ESC, alıcı','Airframe, wing, servos, ESC, receiver'),'g',P.frame,10,10,50000)}
      ${num('plpayload',tl('Faydalı yük','Payload'),'g',P.payload,10,0,50000)}
    </div>
    <h3 class="pl-h">${esc(vt?tl('İleri itki (itici motor)','Forward thrust (pusher)'):tl('İtki sistemi','Propulsion'))}</h3>
    <div class="fields">
      <label class="field"><span class="lbl">${esc(tl('Motor','Motor'))}</span><select id="plmotor" data-k="motor">${plOpts('motor',P.motor,brushless)}</select></label>
      <label class="field"><span class="lbl">${esc(tl('Pervane','Propeller'))}</span><select id="plprop" data-k="prop">${plOpts('prop',P.prop,i=>i.spec.d>=4)}</select></label>
      <label class="field"><span class="lbl">${esc(tl('Batarya','Battery'))}</span><select id="plbat" data-k="bat">${plOpts('battery',P.bat,i=>i.spec.cells>=2)}</select></label>
      <label class="field"><span class="lbl">${esc(tl('Motor sayısı','Motor count'))}</span><select id="pln" data-k="n"><option value="1" ${P.n===1?'selected':''}>1</option><option value="2" ${P.n===2?'selected':''}>2</option></select></label>
    </div>
    ${vt?`<h3 class="pl-h">${esc(tl('Dikey kalkış (kaldırma motorları)','Vertical lift (lift motors)'))}</h3>
    <div class="fields">
      <label class="field"><span class="lbl">${esc(tl('Kaldırma motoru','Lift motor'))}</span><select id="pllmotor" data-k="lmotor">${plOpts('motor',P.lmotor,brushless)}</select></label>
      <label class="field"><span class="lbl">${esc(tl('Kaldırma pervanesi','Lift propeller'))}</span><select id="pllprop" data-k="lprop">${plOpts('prop',P.lprop,i=>i.spec.d>=4)}</select></label>
      <label class="field"><span class="lbl">${esc(tl('Kaldırma motoru sayısı','Lift motor count'))}</span><select id="plln" data-k="ln">${[4,6,8].map(v=>`<option value="${v}" ${P.ln===v?'selected':''}>${v}</option>`).join('')}</select></label>
      ${num('plboom',tl('Kollar, ESC\'ler, kablolar','Booms, ESCs, wiring'),'g',P.boom,10,0,20000)}
      ${num('pldist',tl('Görev mesafesi (seyir)','Mission distance (cruise)'),'m',P.dist,100,0,500000)}
      ${num('plh',tl('Kalkış yüksekliği','Take-off height'),'m',P.h,5,0,1000)}
    </div>`:''}
    <details class="adv"><summary>${esc(tl('Gelişmiş değerler','Advanced values'))}</summary><div class="fields">
      ${num('ple',tl('Oswald verim katsayısı e','Oswald efficiency e'),'',P.e,0.01,0.5,1)}
      ${num('plcd0b',tl('Gövde ve kuyruk sürüklemesi ΔCD0','Fuselage & tail drag ΔCD0'),'',P.cd0b,0.001,0,0.2)}
      ${vt?num('pldcd0',tl('Kaldırma düzeneği ek sürüklemesi','Lift system extra drag'),'',P.dcd0,0.001,0,0.2):''}
      ${num('plusable',tl('Kullanılabilir kapasite','Usable capacity'),'%',P.usable,5,10,100)}
      ${num('plavA',tl('Elektronik tüketimi','Electronics draw'),'A',P.avA,0.1,0,20)}
    </div><p class="hint">${esc(tl('Hava yoğunluğu, tasarımın "Ortam" sekmesindeki rakım ve sıcaklıktan alınır.','Air density comes from the altitude and temperature in the design\'s "Environment" tab.'))}</p></details>`;
  const box=$('plCtl');
  box.querySelectorAll('[data-type]').forEach(b=>b.addEventListener('click',()=>{ const t=b.dataset.type; if (t===PL.p.type) return;
    PL.p = t==='vtol' ? plSanitize({...PL_DEF, ...PL_PRESETS.vtol, preset:'vtol'}) : plSanitize({...PL.p, type:'plane', preset:null});
    plSave(); plRenderCtl(); planeUpdate(); box.querySelector(`[data-type="${t}"]`).focus(); }));
  $('plPresets').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; const k=b.dataset.p;
    PL.p=plSanitize({...PL_DEF, ...PL_PRESETS[k], preset:k}); plSave(); plRenderCtl(); planeUpdate(); const nb=$('plPresets').querySelector(`[data-p="${k}"]`); if (nb) nb.focus(); });
  box.querySelectorAll('[data-k]').forEach(el=>el.addEventListener(el.tagName==='SELECT'?'change':'input',()=>{
    const k=el.dataset.k; PL.p[k] = el.tagName==='SELECT' && !['n','ln'].includes(k) ? el.value : parseFloat(el.value);
    const s=plSanitize(PL.p); s.preset=null; PL.p=s; plSave(); $('plPresets').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed','false')); planeUpdate(); }));
}
const plSpd = v => `${fmt(v,1)} m/s`, plKmh = v => tl(`${fmt(v*3.6)} km/sa`,`${fmt(v*3.6)} km/h`);
const plDist = m => m>=1000 ? `${fmt(m/1000,1)} km` : `${fmt(m)} m`;
function planeUpdate(){
  if (typeof document==='undefined' || !document.getElementById('ucak') || !S) return;
  if (!PL.p){ plLoad(); plRenderCtl(); }
  const key=JSON.stringify([PL.p,S.env,LANG]); if (key===PL.key) return; PL.key=key;   // yalnız uçak ya da ortam değişince
  let r; try{ r=PL.r=plEval(PL.p, S.env); }catch(e){ console.error(e); return; }
  const vt=PL.p.type==='vtol', ic={bd:'×',wn:'!',ok:'✓',i:'i'}, checks=plChecks(r), nb=checks.filter(x=>x.l==='bd').length, nw=checks.filter(x=>x.l==='wn').length;
  const vd=$('plVerdict'); vd.className='pill '+(nb?'bd':nw?'wn':'ok'); vd.textContent=nb?tl(`${nb} kritik`,`${nb} critical`):nw?tl(`${nw} uyarı`,`${nw} warning(s)`):tl('Uçuşa uygun','Airworthy');
  const k=(lbl,val,sub,cls='')=>`<div class="${cls}"><span class="lbl">${esc(lbl)}</span><b>${val}</b>${sub?`<small>${esc(sub)}</small>`:''}</div>`;
  const pct=v=>LANG==='en'?`${fmt(v*100)}%`:`%${fmt(v*100)}`;
  let html = `<div class="ms-kpi pl-kpi">
      ${k(tl('Stall hızı','Stall speed'), plSpd(r.Vs), plKmh(r.Vs))}
      ${k(tl('Seyir (en uzun menzil)','Cruise (max range)'), r.best?plSpd(r.best.V):'—', r.best?`${plKmh(r.best.V)} · ${fmt(r.best.I,1)} A`:'')}
      ${k(tl('Maks. hız','Top speed'), r.Vmax?plSpd(r.Vmax):'—', r.Vmax?plKmh(r.Vmax):'')}
      ${k(tl('Süzülme oranı','Glide ratio'), `${fmt(r.LDmax,1)}<small>: 1</small>`, tl(`min. alçalma ${fmt(r.sink,2)} m/s`,`min. sink ${fmt(r.sink,2)} m/s`))}
      ${k(tl('Uçuş süresi','Flight time'), r.endu?`${fmt(r.tmin,1)}<small>${esc(tl('dk','min'))}</small>`:'—', r.endu?tl(`${plSpd(r.endu.V)} hızda`,`at ${plSpd(r.endu.V)}`):'', r.flies?'ok':'bd')}
      ${k(tl('Menzil','Range'), r.best?plDist(r.range):'—', tl('düz uçuş, rüzgârsız','level flight, no wind'), r.flies?'ok':'bd')}
    </div>
    <dl class="pl-facts">
      <div><dt>${esc(tl('Kalkış kütlesi','Take-off mass'))}</dt><dd>${fmt(r.massG)} g</dd></div>
      <div><dt>${esc(tl('Kanat alanı','Wing area'))}</dt><dd>${fmt(r.Sw*100,1)} dm²</dd></div>
      <div><dt>${esc(tl('En-boy oranı','Aspect ratio'))}</dt><dd>${fmt(r.AR,1)}</dd></div>
      <div><dt>${esc(tl('Kanat yüklemesi','Wing loading'))}</dt><dd>${fmt(r.wl,1)} g/dm²</dd></div>
      <div><dt>CD0</dt><dd>${fmt(r.CD0,3)}</dd></div>
      <div><dt>${esc(tl('Statik itki','Static thrust'))}</dt><dd>${fmt(r.Ts/G*1000)} g · ${fmt(r.tw,2)}×</dd></div>
      <div><dt>${esc(tl('Maks. tırmanma','Max climb'))}</dt><dd>${r.roc?`${fmt(r.roc,1)} m/s`:'—'}</dd></div>
      <div><dt>${esc(tl('Tam gaz akımı','Full-throttle current'))}</dt><dd>${fmt(r.Ifull,1)} A</dd></div>
    </dl>`;
  if (vt && r.vtol){ const v=r.vtol, m=r.mission, pl=r.plain;
    html += `<h3 class="pl-h">VTOL</h3><div class="ms-kpi pl-kpi">
      ${k(tl('Hover gazı','Hover throttle'), v.hov?pct(v.hov.d):'—', v.hov?`${fmt(v.hov.Ib,1)} A`:tl('kalkamaz','cannot lift'), v.hov?(v.hov.d>0.7?'wn':''):'bd')}
      ${k(tl('Seyir akımı','Cruise current'), r.best?`${fmt(r.best.I,1)} A`:'—', m?tl(`hover'ın ${fmt(m.ratio,1)} katı verimli`,`${fmt(m.ratio,1)}× more efficient than hover`):'')}
      ${k(tl('Kaldırma düzeneği','Lift system'), `${fmt(r.liftG)} g`, tl(`kütlenin %${fmt(r.liftG/r.massG*100)} kadarı`,`${fmt(r.liftG/r.massG*100)}% of mass`))}
    </div>`;
    if (m) html += `<div class="tablewrap" tabindex="0" role="region" aria-label="${esc(tl('VTOL görevi','VTOL mission'))}"><table class="ms-table"><thead><tr><th>${esc(tl('Görev adımı','Mission step'))}</th><th class="n">${esc(tl('Süre','Time'))}</th><th class="n">${esc(tl('Akım','Current'))}</th><th class="n">mAh</th></tr></thead><tbody>
      ${m.legs.map(l=>`<tr><td>${esc(l.n)}</td><td class="n">${msTime(l.t)}</td><td class="n">${fmt(l.I,1)} A</td><td class="n">${fmt(l.mAh)}</td></tr>`).join('')}
      </tbody><tfoot><tr><td>${esc(tl('Toplam','Total'))}</td><td class="n">${msTime(m.time)}</td><td></td><td class="n">${fmt(m.mAh)}</td></tr></tfoot></table></div>
      <p class="ms-msg ${m.left<0?'bd':m.left<m.floor?'wn':'ok'}">${esc(m.left<0
        ? tl(`Batarya bu görevi tamamlayamaz (${fmt(m.mAh)} mAh gerekiyor, batarya ${fmt(r.bat.spec.cap)} mAh).`,`The battery can't complete this mission (${fmt(m.mAh)} mAh needed, battery ${fmt(r.bat.spec.cap)} mAh).`)
        : tl(`${plDist(PL.p.dist)} görev sonunda batarya ${pct(m.left)} kalır. Aynı mesafeyi çok pervaneli drone gibi (10 m/s, hover gücüyle) uçmak ~${fmt(m.mrMAh)} mAh harcardı; kanat bunun ${fmt(m.mrMAh/Math.max(1,m.mAh),1)} katı tasarruf sağlıyor.`,
             `After the ${plDist(PL.p.dist)} mission the battery has ${pct(m.left)} left. Flying the same distance like a multirotor (10 m/s on hover power) would take ~${fmt(m.mrMAh)} mAh; the wing saves ${fmt(m.mrMAh/Math.max(1,m.mAh),1)}× that.`))}</p>
      ${pl&&pl.endu?`<p class="hint">${esc(tl(`Kaldırma düzeneği olmasa aynı uçak ${fmt(pl.tmin,1)} dk uçardı (VTOL ile ${fmt(r.tmin,1)} dk): dikey kalkışın bedeli %${fmt((1-r.tmin/pl.tmin)*100)} daha kısa uçuş.`,
        `Without the lift system the same plane would fly ${fmt(pl.tmin,1)} min (${fmt(r.tmin,1)} min as VTOL): vertical take-off costs ${fmt((1-r.tmin/pl.tmin)*100)}% of flight time.`))}</p>`:''}`;
  }
  html += `<ul class="checks pl-checks">${checks.map(x=>`<li><span class="ic ${x.l}">${ic[x.l]}</span><div><b>${esc(x.t)}</b><span>${esc(x.m)}</span></div></li>`).join('')}</ul>`;
  $('plRes').innerHTML=html;
  $('plFine').textContent=tl('Tahmin: ileri uçuşta pervane itkisi T0·(1 − V/Vp) ile azaltılır, akım statik değerinden alınır (biraz kötümser). Denge, kuyruk boyutu, ağırlık merkezi ve düşük Reynolds etkileri hesaba katılmaz; ilk uçuşu sakin havada, ağırlık merkezini kontrol ederek yap.',
    'Estimate: propeller thrust in forward flight is reduced by T0·(1 − V/Vp) and current is taken from the static value (slightly pessimistic). Stability, tail sizing, centre of gravity and low-Reynolds effects are not modelled; make the first flight in calm air with the CG checked.');
  $('plChart').setAttribute('aria-label',tl('Hıza göre gereken ve mevcut itki','Required and available thrust vs speed'));
  drawPlane();
}
function drawPlane(){
  const cv=$('plChart'); if (!cv) return; const {ctx,w,h}=setupCanvas(cv); if (w<10) return; ctx.clearRect(0,0,w,h);
  const r=PL.r; if (!r || !r.curve.length) return;
  const ink=cssVar('--ink'), muted=cssVar('--muted'), line=cssVar('--line'), acc=cssVar('--accent'), acc2=cssVar('--accent2'), warn=cssVar('--warn'), surf2=cssVar('--surface2');
  const pts=r.curve.filter(p=>p.V<=Math.max(r.Vmax*1.25, r.Vs*2.5));
  const vMax=niceMax(pts[pts.length-1].V), taTop=Math.max(...pts.map(p=>p.Ta)), tMax=niceMax(Math.max(taTop, ...pts.map(p=>Math.min(p.D, taTop*1.3)))/G*1000*1.08);
  const L=48,Rr=34,T=14,B=28,pw=w-L-Rr,ph=h-T-B, X=v=>L+v/vMax*pw, Y=g=>T+ph-Math.min(g,tMax)/tMax*ph, g=n=>n/G*1000;
  ctx.fillStyle=surf2; ctx.fillRect(L,T,X(r.Vs)-L,ph);
  ctx.fillStyle=muted; ctx.font='600 11px "Source Sans 3", sans-serif'; ctx.textAlign='center'; ctx.textBaseline='top';
  if (X(r.Vs)-L>40) ctx.fillText('stall',(L+X(r.Vs))/2,T+6);
  ctx.font='11px "JetBrains Mono", monospace'; ctx.lineWidth=1;
  for (let k=0;k<=4;k++){ const y=T+ph*k/4; ctx.strokeStyle=line; ctx.beginPath(); ctx.moveTo(L,y); ctx.lineTo(L+pw,y); ctx.stroke();
    ctx.fillStyle=muted; ctx.textAlign='right'; ctx.textBaseline='middle'; ctx.fillText(fmt(tMax*(1-k/4)),L-6,y); }
  ctx.textAlign='center'; ctx.textBaseline='top'; for (let k=0;k<=5;k++){ const v=vMax*k/5; ctx.fillText(fmt(v)+(k===5?' m/s':''),X(v),T+ph+8); }
  const plot=(key,col,wd,dash)=>{ ctx.strokeStyle=col; ctx.lineWidth=wd; ctx.setLineDash(dash||[]); ctx.beginPath(); pts.forEach((p,i)=>i?ctx.lineTo(X(p.V),Y(g(p[key]))):ctx.moveTo(X(p.V),Y(g(p[key])))); ctx.stroke(); ctx.setLineDash([]); };
  plot('Ta',acc2,2.2); plot('D',acc,2.6);
  const mark=(v,lbl,col)=>{ if (!v) return; ctx.strokeStyle=col; ctx.globalAlpha=.55; ctx.setLineDash([3,3]); ctx.beginPath(); ctx.moveTo(X(v),T); ctx.lineTo(X(v),T+ph); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha=1;
    ctx.fillStyle=col; ctx.font='700 11px "Source Sans 3", sans-serif'; ctx.textAlign='left'; ctx.textBaseline='top'; ctx.fillText(lbl,X(v)+4,T+20+(lbl.length%3)*14); };
  if (r.endu) mark(r.endu.V,tl('süre','endur.'),ink); if (r.best) mark(r.best.V,tl('menzil','range'),warn); if (r.Vmax) mark(r.Vmax,tl('maks.','max'),acc2);
}
// "Nasıl çalışır?" paneli
function plDocOpen(){ PL.lastFocus=document.activeElement; $('plDoc').hidden=false; $('plDocBack').hidden=false; document.body.classList.add('noscroll');
  requestAnimationFrame(()=>{ $('plDoc').classList.add('open'); $('plDocBack').classList.add('open'); $('plDocClose').focus(); }); }
function plDocClose(){ $('plDoc').classList.remove('open'); $('plDocBack').classList.remove('open'); document.body.classList.remove('noscroll');
  setTimeout(()=>{ $('plDoc').hidden=true; $('plDocBack').hidden=true; },220); if (PL.lastFocus) PL.lastFocus.focus(); }
if (typeof document!=='undefined' && document.getElementById('ucak')){
  $('plDocBtn').addEventListener('click',plDocOpen); $('plDocClose').addEventListener('click',plDocClose); $('plDocBack').addEventListener('click',plDocClose);
  document.addEventListener('keydown',e=>{ if(e.key==='Escape' && !$('plDoc').hidden) plDocClose(); });
  window.addEventListener('resize',()=>{ clearTimeout(PL.rt); PL.rt=setTimeout(drawPlane,80); });
}
function planeLang(){ if (!PL.p) return; plRenderCtl(); planeUpdate(); }
