/* HoverLab · plane3d.js
 * Uçak ve VTOL sayfası: ayrı 3B uçuş animasyonu (İstanbul sahnesinde), uçuş fiziği ve sayfa geçişi.
 * Model ve fizik, "Uçak ve VTOL" hesaplayıcısındaki tasarımdan (PL.p) gelir:
 *   Uçak:  L = ½ρV²S·CL, D = ½ρV²S·(CD0 + k·CL²); CL, istenen tırmanma açısını izleyecek şekilde seçilir (fly-by-wire).
 *          CL > CLmax olursa stall: taşıma düşer, burun aşağı iner.
 *   VTOL:  hover modunda kaldırma motorları irtifayı tutar; hız arttıkça kanat yükü devralır, motorlar azalır.
 * Sahne nesneleri drone sayfasıyla paylaşılır (V3.scene); bu sayfanın kendi kamerası ve çizicisi vardır.
 * © 2026 HoverLab. Tüm hakları saklıdır. */
'use strict';

const PV = {ok:false, r:null, cam:null, g:null, sig:'', tabKey:'', T:null, props:[], keys:{w:0,a:0,s:0,d:0,up:0,down:0}, camMode:'chase', camYaw:0, camPitch:0.18, zoom:1,
  visible:false, s:null, note:'', start:{x:62, z:-12}, hudT:0, lastFocus:null};
let PAGE='drone';

/* ---- Fizik tabloları: itici ve kaldırma sistemleri için doluluk × gaz ---- */
const PV_SOC=[0,0.1,0.3,0.6,1], PV_D=[0,.1,.2,.3,.4,.5,.6,.7,.8,.9,1];
function pvTables(){
  const P=PL.p, r=PL.r, env=S.env, key=JSON.stringify([P,env]);
  if (PV.tabKey===key && PV.T) return PV.T;
  const mo=plItem('motor',P.motor), pr=plItem('prop',P.prop), bt=plItem('battery',P.bat), pitch=pr.spec.p*0.0254;
  const grid=(cfg,fn)=>plWith(cfg,()=>PV_SOC.map(soc=>{ const Voc=S.bat.cells*cellVoc(soc); return PV_D.map(d=>fn(operate(d,Voc),d)); }));
  const T={push:grid(plProp(mo,pr,bt,P.n,r.massG,P.avA,env),(o,d)=>({d,T0:o.Ttot,Vp:o.rpm/60*pitch,I:o.Ib})), lift:null, capAh:bt.spec.cap/1000};
  if (P.type==='vtol'){ const lm=plItem('motor',P.lmotor), lp=plItem('prop',P.lprop);
    T.lift=grid(plProp(lm,lp,bt,P.ln,r.massG,0,env),(o,d)=>({d,T:o.Ttot,I:o.Ib})); }
  PV.tabKey=key; PV.T=T; return T;
}
// doluluk düzeyleri arasında doğrusal karışım
function pvSoc(soc, fn){ soc=Math.max(0,Math.min(1,soc)); let k=0; while (k<PV_SOC.length-2 && PV_SOC[k+1]<soc) k++;
  const u=(soc-PV_SOC[k])/(PV_SOC[k+1]-PV_SOC[k]); return fn(k)*(1-u)+fn(k+1)*u; }
function pvLerpD(row, d, key){ d=Math.max(0,Math.min(1,d)); const i=Math.min(row.length-2,Math.floor(d*10)), u=d*10-i; return row[i][key]*(1-u)+row[i+1][key]*u; }
const pvPushT=(d,V,soc)=>pvSoc(soc,k=>{ const row=PV.T.push[k]; const T0=pvLerpD(row,d,'T0'), Vp=pvLerpD(row,d,'Vp'); return T0*Math.max(0,1-V/Math.max(0.1,Vp)); });
const pvPushI=(d,soc)=>pvSoc(soc,k=>pvLerpD(PV.T.push[k],d,'I'));
const pvLiftMax=soc=>pvSoc(soc,k=>PV.T.lift[k][PV_D.length-1].T);
function pvLiftI(Tn, soc){ return pvSoc(soc,k=>{ const row=PV.T.lift[k]; if (Tn<=0) return 0;
  for (let i=1;i<row.length;i++) if (row[i].T>=Tn){ const a=row[i-1], b=row[i], u=(Tn-a.T)/Math.max(1e-9,b.T-a.T); return a.I+u*(b.I-a.I); }
  return row[row.length-1].I; }); }
const pvGround=(x,z)=> z<IST_FAR ? istHill(x,z) : 0;

/* ---- Uçuş durumu ---- */
function pvReset(){
  const vt=PL.p && PL.p.type==='vtol';
  PV.s={x:PV.start.x, z:PV.start.z, h:0, V:0, gam:0, psi:0, phi:0, vz:0, alpha:0.05, thr:0, soc:1, t:0, I:0, mode:'ground', lift:vt, stall:false, crashed:false, at:0, Tl:0, landing:null, roll:0};
  pvSetThr(0); PV.camYaw=0; pvNote('');
}
function pvSetThr(p){ const s=PV.s; if (!s) return; s.thr=Math.max(0,Math.min(1,p)); const el=typeof document!=='undefined'&&$('pvThr'); if (el){ el.value=Math.round(s.thr*100); el.style.setProperty('--p',s.thr*100+'%'); $('pvThrOut').textContent=fmt(s.thr*100)+'%'; } }
let pvNoteT=null;
function pvNote(m){ PV.note=m||''; const n=typeof document!=='undefined'&&$('pvNote'); if (!n) return; if (!m){ n.hidden=true; return; } n.textContent=m; n.hidden=false; clearTimeout(pvNoteT); pvNoteT=setTimeout(()=>n.hidden=true,5000); }
function pvTouch(s, r){
  const vs=-(s.lift ? s.vz : s.V*Math.sin(s.gam)), water=s.z<IST_SHORE && s.z>IST_FAR, hill=s.z<=IST_FAR;
  s.h=pvGround(s.x,s.z); s.vz=0; s.gam=0;
  const fast = !s.lift && s.V>2.2*r.Vs, steep=vs>(s.lift?1.8:2.2), banked=Math.abs(s.phi)>0.4;
  if (hill || steep || fast || banked){ s.crashed=true; s.mode='crash'; s.V=0; s.landing={kind:'crash', v:vs};
    pvNote(hill?tl('Karşı kıyıdaki tepeye çarptı.','Crashed into the hill on the far shore.'):water?tl(`Suya çakıldı (${fmt(vs,1)} m/s).`,`Crashed into the water (${fmt(vs,1)} m/s).`):tl(`Sert çarpma: ${fmt(vs,1)} m/s dikey hız${banked?', yatışlı':''}.`,`Hard crash: ${fmt(vs,1)} m/s vertical speed${banked?', banked':''}.`)); return; }
  s.mode='ground'; s.phi=0; s.landing={kind:vs<1?'soft':'hard', v:vs};
  pvNote(water?tl('Suya indi! Gerçekte elektronik büyük olasılıkla zarar görürdü.','Landed on the water! In reality the electronics would likely be damaged.')
    : vs<1?tl(`Yumuşak iniş: ${fmt(vs,1)} m/s.`,`Soft landing: ${fmt(vs,1)} m/s.`):tl(`Sert iniş: ${fmt(vs,1)} m/s.`,`Hard landing: ${fmt(vs,1)} m/s.`));
}
function pvStep(dt){
  const s=PV.s, r=PL.r; if (!s || !r || s.crashed) return;
  const P=PL.p, vt=P.type==='vtol', m=r.massG/1000, W=m*G, rho=r.rho, Sw=r.Sw, k=r.k, CD0=r.CD0, clmax=r.af.clmax, K=PV.keys;
  const soc=s.soc, alive=soc>0, dP=alive?s.thr:0;
  if (s.at>0 && !s.lift){ s.thr=Math.max(0,Math.min(1,s.thr+0.12*(s.at-s.V)*dt)); }
  const q=0.5*rho*s.V*s.V, Tp=alive?pvPushT(dP,s.V,soc):0;
  let I=alive?pvPushI(dP,soc):0;
  if (s.lift && vt){
    // Hover / geçiş: kaldırma motorları irtifayı tutar; kanat hızla birlikte yükü devralır
    const gnd0=pvGround(s.x,s.z), agl=s.h-gnd0;
    let vzCmd=(K.up-K.down)*2.5; if (vzCmd<0) vzCmd=Math.max(vzCmd,-(0.35+agl*0.45));      // yere yaklaşınca yavaşla
    const Lw=Math.min(q*Sw*Math.min(0.45,clmax), W), parked=s.mode==='ground' && vzCmd<=0;
    const Tneed=parked?0:m*(G+2.2*(vzCmd-s.vz))-Lw, Tmax=alive?pvLiftMax(soc):0, Tl=Math.max(0,Math.min(Tmax,Tneed));
    s.Tl=Tl; I+=alive?pvLiftI(Tl,soc):0;
    const az=(Tl+Lw-W)/m - 0.4*s.vz*Math.abs(s.vz)/Math.max(1,m);
    s.vz+=az*dt; s.h+=s.vz*dt;
    const D=q*Sw*(CD0+k*Math.pow(Lw/Math.max(1e-6,q*Sw),2)*(q>0?1:0)) + 0.25*m*s.V;
    s.V=Math.max(0, s.V+((Tp-D)/m)*dt);
    s.psi-=(K.d-K.a)*0.7*dt; s.phi+=(0-s.phi)*Math.min(1,dt/0.3); s.gam=0; s.stall=false;
    s.alpha+=(0.02-s.alpha)*Math.min(1,dt/0.5);
    const gnd=pvGround(s.x,s.z);
    if (s.h<=gnd){ if (s.vz<-0.6 && s.mode!=='ground') pvTouch(s,r);
      else { if (s.mode==='hover') pvNote(tl(`Dikey iniş tamam: ${fmt(-s.vz,1)} m/s.`,`Vertical landing done: ${fmt(-s.vz,1)} m/s.`)); s.h=gnd; s.vz=Math.max(0,s.vz); } }
    if (s.crashed) return;
    s.mode = s.h<=gnd+1e-6 && s.vz<=0.01 ? 'ground' : 'hover'; if (s.mode==='hover') s.landing=null;
    const hv=s.V; s.x+=-hv*Math.sin(s.psi)*dt; s.z+=-hv*Math.cos(s.psi)*dt;
  } else if (s.mode==='ground'){
    // Kalkış koşusu ya da iniş sonrası yuvarlanma
    const CLg=0.3, L=q*Sw*CLg, D=q*Sw*(CD0+k*CLg*CLg), fr=(dP<0.02?0.3:0.05)*Math.max(0,W-L);
    s.V=Math.max(0, s.V+((Tp-D-(s.V>0.05?fr:0))/m)*dt);
    s.psi-=(K.d-K.a)*0.5*Math.min(1,s.V/3)*dt; s.gam=0; s.phi=0; s.stall=false; s.roll+=s.V*dt;
    s.alpha+=(0.04-s.alpha)*Math.min(1,dt/0.3);
    if (s.V>=1.15*r.Vs && K.w===0){ s.mode='air'; s.gam=0.06; s.climbT=4; s.h+=0.02; s.landing=null; pvNote(tl(`Havalandı: ${fmt(s.V,1)} m/s, ${fmt(s.roll)} m koşu.`,`Airborne: ${fmt(s.V,1)} m/s after a ${fmt(s.roll)} m roll.`)); }
    s.x+=-s.V*Math.sin(s.psi)*dt; s.z+=-s.V*Math.cos(s.psi)*dt; s.h=pvGround(s.x,s.z);
  } else {
    // Sabit kanat uçuşu (fly-by-wire: tuşlar tırmanma açısı ve yatış ister)
    s.climbT=Math.max(0,(s.climbT||0)-dt);
    const gCmd=(K.s-K.w)!==0 ? (K.s-K.w)*14*Math.PI/180 : (s.climbT>0 ? 8*Math.PI/180 : 0), pCmd=(K.d-K.a)*35*Math.PI/180;
    s.phi+=(pCmd-s.phi)*Math.min(1,dt/0.45);
    const V=Math.max(0.6,s.V), qq=0.5*rho*V*V;
    let CL=(m*V*1.6*(gCmd-s.gam)+W*Math.cos(s.gam))/Math.max(0.3,Math.cos(s.phi))/(qq*Sw);
    s.stall = CL>clmax; if (s.stall) CL=clmax*0.62; CL=Math.max(-0.5,CL);
    const L=qq*Sw*CL, D=qq*Sw*(CD0+k*CL*CL);
    s.V=Math.max(0.3, s.V+((Tp-D)/m - G*Math.sin(s.gam))*dt);
    s.gam+=((L*Math.cos(s.phi)-W*Math.cos(s.gam))/(m*V))*dt; s.gam=Math.max(-1.4,Math.min(1.3,s.gam));
    s.psi-=(L*Math.sin(s.phi)/(m*V*Math.max(0.2,Math.cos(s.gam))))*dt;
    s.alpha+=((s.stall?0.3:CL*(r.AR+2)/(2*Math.PI*r.AR))-s.alpha)*Math.min(1,dt/0.15);
    s.h+=V*Math.sin(s.gam)*dt; s.x+=-V*Math.cos(s.gam)*Math.sin(s.psi)*dt; s.z+=-V*Math.cos(s.gam)*Math.cos(s.psi)*dt;
    s.mode='air';
    if (s.h<=pvGround(s.x,s.z)) pvTouch(s,r);
  }
  s.I=I; s.soc=Math.max(0, s.soc - I*dt/3600/PV.T.capAh); s.t+=dt;
  if (soc>0 && s.soc<=0) pvNote(tl('Batarya bitti: motorlar durdu. Süzülerek in!','Battery flat: motors stopped. Glide down!'));
}
function pvTransition(){
  const s=PV.s, r=PL.r; if (!s || PL.p.type!=='vtol' || s.crashed) return;
  if (s.lift){
    if (s.h<3){ pvNote(tl('Önce en az 3 m yüksel.','Climb at least 3 m first.')); return; }
    if (s.V<1.2*r.Vs){ pvNote(tl(`Uçak moduna geçmek için en az ${fmt(1.2*r.Vs,1)} m/s hız gerekli (şu an ${fmt(s.V,1)}). İtici motorun gazını aç.`,`Need at least ${fmt(1.2*r.Vs,1)} m/s to switch to plane mode (now ${fmt(s.V,1)}). Open the pusher throttle.`)); return; }
    s.lift=false; s.mode='air'; s.gam=Math.atan2(s.vz,s.V); s.Tl=0; pvNote(tl('Uçak modu: kaldırma motorları durdu, kanat taşıyor.','Plane mode: lift motors stopped, the wing carries the weight.'));
  } else { s.lift=true; s.vz=s.V*Math.sin(s.gam); s.gam=0; pvNote(tl('Hover modu: kaldırma motorları devrede; ↑ ↓ ile yüksel / alçal.','Hover mode: lift motors on; use ↑ ↓ to climb / descend.')); }
  pvHud(true);
}
function pvLaunch(){
  const s=PV.s, r=PL.r; if (!s || s.crashed || s.mode!=='ground' || s.lift) return;
  s.mode='air'; s.V=Math.max(s.V,1.3*r.Vs); s.h=pvGround(s.x,s.z)+1.8; s.gam=0.08; s.climbT=4; s.landing=null; pvSetThr(Math.max(s.thr,0.75)); pvNote(tl('Elle atıldı!','Hand-launched!'));
}

/* ---- 3B model ---- */
function pvBuild(){
  if (PV.g){ V3.scene.remove(PV.g); PV.g.traverse(o=>{ if(o.geometry) o.geometry.dispose(); }); }
  const P=PL.p, vt=P.type==='vtol', fw=P.af==='mh45' && !vt, span=P.span, c=P.chord, g=new THREE.Group(); g.rotation.order='YXZ';
  const M=(col,o={})=>new THREE.MeshStandardMaterial({color:col,roughness:.55,metalness:0,...o});
  const acc=new THREE.Color(cssVar('--accent')||'#0369A1'), body=M(0xf4f7f8), accM=M(acc), dark=M(0x22282e,{roughness:.6}), glass=M(0x24414d,{roughness:.15,metalness:.4}), propM=M(0x15191d,{roughness:.5});
  const add=(geo,mat,x=0,y=0,z=0,p=g)=>{ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true; p.add(m); return m; };
  const Lf=Math.max(0.55,Math.min(2.2,0.72*span)), rf=Math.max(0.035,0.055*Lf), t=Math.max(0.012,0.012*span);
  PV.props=[];
  const prop=(D,x,y,z,axis,dir)=>{ const pg=new THREE.Group(), R=D/2; pg.position.set(x,y,z);
    if (axis==='z') pg.rotation.x=Math.PI/2;
    const blades=new THREE.Group(); [0,1].forEach(i=>{ const b=add(new THREE.BoxGeometry(D*0.98,R*0.03,R*0.14),propM,0,0,0,blades); b.rotation.y=i*Math.PI; }); pg.add(blades);
    const disc=new THREE.Mesh(new THREE.CircleGeometry(R,40),new THREE.MeshBasicMaterial({color:0x9aa8b2,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide})); disc.rotation.x=-Math.PI/2; pg.add(disc);
    add(new THREE.CylinderGeometry(R*0.09,R*0.11,R*0.12,12),dark,0,0,0,pg); g.add(pg); PV.props.push({blades,disc,dir,lift:axis==='y'}); return pg; };
  if (!fw){
    const fus=add(new THREE.CylinderGeometry(rf*0.55,rf,Lf*0.78,18),body,0,0,0.04*Lf); fus.rotation.x=Math.PI/2;
    const nose=add(new THREE.SphereGeometry(rf,18,12),body,0,0,-0.35*Lf); nose.scale.z=1.6;
    add(new THREE.CylinderGeometry(rf*0.15,rf*0.55,Lf*0.2,12),body,0,rf*0.1,0.52*Lf).rotation.x=Math.PI/2;
    const can=add(new THREE.SphereGeometry(rf*0.75,16,10,0,Math.PI*2,0,Math.PI/2),glass,0,rf*0.55,-0.2*Lf); can.scale.set(0.8,0.9,2.2);
    add(new THREE.BoxGeometry(span,t,c),body,0,rf*0.75,-0.08*Lf);
    [-1,1].forEach(sx=>{ add(new THREE.BoxGeometry(span*0.06,t*1.05,c*1.0),accM,sx*span*0.47,rf*0.75,-0.08*Lf);   // kanat uçları
      add(new THREE.BoxGeometry(span*0.18,t*1.1,c*0.22),dark,sx*span*0.3,rf*0.75,-0.08*Lf+c*0.39); });            // kanatçıklar
    add(new THREE.BoxGeometry(span*0.34,t*0.8,c*0.62),body,0,rf*0.3,0.56*Lf);
    add(new THREE.BoxGeometry(span*0.34,t*0.85,c*0.18),accM,0,rf*0.3,0.56*Lf+c*0.24);
    const fin=add(new THREE.BoxGeometry(t*0.8,c*0.8,c*0.62),accM,0,rf*0.3+c*0.4,0.58*Lf); fin.rotation.x=-0.25;
    if (!vt){ [-1,1].forEach(sx=>{ const st=add(new THREE.CylinderGeometry(rf*0.12,rf*0.12,rf*2.6,6),dark,sx*rf*1.4,-rf*1.3,-0.18*Lf); st.rotation.z=sx*0.35;
      add(new THREE.CylinderGeometry(rf*0.55,rf*0.55,rf*0.35,16),dark,sx*rf*1.9,-rf*2.4,-0.18*Lf).rotation.z=Math.PI/2; });
      add(new THREE.CylinderGeometry(rf*0.3,rf*0.3,rf*0.25,12),dark,0,-rf*0.9,0.5*Lf).rotation.z=Math.PI/2; }
    const D=plItem('prop',P.prop).spec.d*0.0254;
    if (vt) prop(D,0,0,0.63*Lf,'z',1); else prop(D,0,0,-0.5*Lf-0.02,'z',1);
    PV.gearH = vt ? rf*1.6 : rf*2.9;
  } else {
    // uçan kanat: ok biçimli kanat, ortada gövde, arkada itici pervane
    const sh=new THREE.Shape(), sweep=c*0.9; sh.moveTo(0,-c*0.6); sh.lineTo(span/2,-c*0.6+sweep); sh.lineTo(span/2,-c*0.6+sweep+c*0.55); sh.lineTo(0,c*0.75); sh.lineTo(-span/2,-c*0.6+sweep+c*0.55); sh.lineTo(-span/2,-c*0.6+sweep); sh.closePath();
    const wg=new THREE.ExtrudeGeometry(sh,{depth:t*1.5,bevelEnabled:true,bevelThickness:t*0.4,bevelSize:t*0.4,bevelSegments:1}); wg.rotateX(Math.PI/2);
    add(wg,body,0,t*0.75,0);
    [-1,1].forEach(sx=>add(new THREE.BoxGeometry(t,c*0.45,c*0.5),accM,sx*span*0.49,c*0.2,-c*0.6+sweep+c*0.3));
    const pod=add(new THREE.SphereGeometry(c*0.22,16,10),body,0,c*0.05,-c*0.1); pod.scale.set(0.9,0.7,2.4);
    add(new THREE.SphereGeometry(c*0.12,12,8),glass,0,c*0.12,-c*0.45).scale.set(1,0.8,1.6);
    prop(plItem('prop',P.prop).spec.d*0.0254,0,t,c*0.85,'z',1);
    PV.gearH=t*2;
  }
  if (vt){
    const lp=plItem('prop',P.lprop).spec.d*0.0254, bx=Math.max(lp*0.62, span*0.26), bl=Math.max(Lf*0.95, lp*2.3), yb=rf*0.75-t;
    const per=P.ln/2;
    [-1,1].forEach(sx=>{ const boom=add(new THREE.CylinderGeometry(rf*0.22,rf*0.22,bl,10),dark,sx*bx,yb,-0.08*Lf); boom.rotation.x=Math.PI/2;
      for (let i=0;i<per;i++){ const z=-0.08*Lf + (per===1?0:(-bl/2+0.02+i*(bl-0.04)/(per-1)));
        add(new THREE.CylinderGeometry(rf*0.4,rf*0.4,rf*0.6,14),accM,sx*bx,yb+rf*0.35,z);
        prop(lp,sx*bx,yb+rf*0.75,z,'y',(i+(sx>0?1:0))%2?1:-1); } });
    [-1,1].forEach(sx=>[-1,1].forEach(sz=>add(new THREE.CylinderGeometry(rf*0.12,rf*0.12,rf*1.6,6),dark,sx*bx,yb-rf*0.8,-0.08*Lf+sz*bl*0.42)));
  }
  PV.span=span; PV.Lf=Lf; g.traverse(o=>{ if (o.isMesh && o.material===propM) o.castShadow=true; });
  V3.scene.add(g); PV.g=g;
}

/* ---- Çizim ---- */
function pvInit(){
  if (PV.ok || !V3.ok) return PV.ok;
  const cv=$('planeView'); let r;
  try{ r=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'}); }catch(e){ return false; }
  r.setPixelRatio(Math.min(2,window.devicePixelRatio||1)); r.outputEncoding=THREE.sRGBEncoding; r.shadowMap.enabled=true; r.shadowMap.type=THREE.PCFSoftShadowMap;
  PV.r=r; PV.cam=new THREE.PerspectiveCamera(48,1,0.05,3500); PV.ok=true; PV.camPos=new THREE.Vector3(PV.start.x,4,PV.start.z+8);
  let drag=null;
  cv.addEventListener('pointerdown',e=>{ drag={x:e.clientX,y:e.clientY}; cv.setPointerCapture(e.pointerId); cv.focus({preventScroll:true}); });
  cv.addEventListener('pointermove',e=>{ if(!drag) return; PV.camYaw-=(e.clientX-drag.x)*0.006; PV.camPitch=Math.max(-0.1,Math.min(1.3,PV.camPitch+(e.clientY-drag.y)*0.004)); drag={x:e.clientX,y:e.clientY}; });
  const end=()=>{ drag=null; }; cv.addEventListener('pointerup',end); cv.addEventListener('pointercancel',end);
  cv.addEventListener('wheel',e=>{ e.preventDefault(); PV.zoom=Math.max(0.4,Math.min(12,PV.zoom*Math.exp(e.deltaY*0.0012))); },{passive:false});
  if ('IntersectionObserver' in window) new IntersectionObserver(es=>{ PV.visible=es[0].isIntersecting; }).observe(cv); else PV.visible=true;
  return true;
}
function pvFrame(dt){
  if (!PL.p || !PL.r) return;
  if (!PV.s) pvReset();
  if (V3.ok && !PV.ok) pvInit();
  pvTables();
  const sig=JSON.stringify([PL.p.type,PL.p.span,PL.p.chord,PL.p.af,PL.p.prop,PL.p.lprop,PL.p.ln,cssVar('--accent')]);
  if (PV.ok && sig!==PV.sig){ const typeChanged=PV.sig && JSON.parse(PV.sig)[0]!==PL.p.type; PV.sig=sig; pvBuild(); if (typeChanged) pvReset(); pvSyncType(); pvHud(true); }
  const n=8, h=Math.min(0.05,dt)/n; for (let i=0;i<n;i++) pvStep(h);
  PV.hudT-=dt; if (PV.hudT<=0){ PV.hudT=0.1; pvHud(); }
  if (!PV.ok || !PV.g) return;
  const s=PV.s, g=PV.g, t=performance.now()/1000;
  g.position.set(s.x, s.h+(s.mode==='ground'||s.crashed?PV.gearH:0), s.z);
  const shake=s.stall?0.03*Math.sin(t*31):0;
  g.rotation.set(s.crashed?0.2:(s.gam+s.alpha+shake), s.psi, s.crashed?0.6:-s.phi);
  const rpm=s.soc>0?s.thr:0, liftOn=s.lift&&s.Tl>0;
  PV.props.forEach(p=>{ const on=p.lift?(liftOn?Math.min(1,0.4+s.Tl/(PL.r.massG/1000*G)):0):rpm; p.blades.visible=on<0.55; p.disc.material.opacity=0.45*Math.min(1,on*1.6);
    if (p.lift) p.blades.rotation.y+=p.dir*on*40*dt; else p.blades.rotation.y+=p.dir*on*45*dt; });
  // kamera
  const cw=$('planeView'), w=cw.clientWidth, hh=cw.clientHeight, pr=PV.r.getPixelRatio();
  if (w&&hh&&(cw.width!==Math.round(w*pr)||cw.height!==Math.round(hh*pr))){ PV.r.setSize(w,hh,false); PV.cam.aspect=w/hh; PV.cam.updateProjectionMatrix(); }
  const tgt=new THREE.Vector3(s.x, s.h+PV.gearH, s.z);
  if (PV.camMode==='ground'){ PV.cam.position.set(PV.start.x+14, pvGround(PV.start.x,PV.start.z)+1.7, PV.start.z+20); }
  else { const d=(PV.span*2.6+0.6)*PV.zoom, yaw=s.psi+PV.camYaw;
    const want=new THREE.Vector3(s.x+Math.sin(yaw)*d*Math.cos(PV.camPitch), s.h+PV.gearH+d*Math.sin(PV.camPitch), s.z+Math.cos(yaw)*d*Math.cos(PV.camPitch));
    want.y=Math.max(want.y, pvGround(want.x,want.z)+0.3);
    if (PV.camPos.distanceTo(want)>d*4) PV.camPos.copy(want); else PV.camPos.lerp(want, Math.min(1,dt*5)); PV.cam.position.copy(PV.camPos); }
  PV.cam.lookAt(tgt);
  if (!PV.visible) return;
  // paylaşılan sahneyi bu kamerayla çiz: drone gizlenir, güneş ve gölge uçağı izler
  const dv=V3.drone?V3.drone.visible:true; if (V3.drone) V3.drone.visible=false;
  const sun=V3.sun, sc=sun.shadow.camera, saved=[sc.left,sc.right,sc.top,sc.bottom,sc.near,sc.far], ext=PV.span*1.6+1, sd=ext*6;
  sun.target.position.copy(tgt); sun.position.set(tgt.x+sd*0.45,tgt.y+sd,tgt.z+sd*0.3);
  sc.left=-ext; sc.right=ext; sc.top=ext; sc.bottom=-ext; sc.near=sd*0.2; sc.far=sd*2+s.h; sc.updateProjectionMatrix();
  const cd=PV.cam.position.distanceTo(tgt); V3.scene.fog.near=Math.max(140,cd*4); V3.scene.fog.far=2400;
  V3.sky.position.copy(PV.cam.position); V3.sky.material.uniforms.ctr.value.copy(PV.cam.position);
  if (typeof istFrame==='function') istFrame(dt);
  PV.r.render(V3.scene, PV.cam);
  if (V3.drone) V3.drone.visible=dv; [sc.left,sc.right,sc.top,sc.bottom,sc.near,sc.far]=saved; sc.updateProjectionMatrix();
}

/* ---- Gösterge ve kontroller ---- */
function pvHud(force){
  if (typeof document==='undefined') return;
  const s=PV.s, r=PL.r; if (!s || !r || !$('pvState')) return;
  const vt=PL.p.type==='vtol', alt=Math.max(0,s.h-pvGround(s.x,s.z));
  $('pvAlt').innerHTML=`${fmt(alt,1)}<small>m</small>`;
  $('pvVs').textContent=`${fmt(s.V,1)} m/s · ${fmt(s.V*3.6)} ${tl('km/sa','km/h')} · ↕ ${fmt(s.lift?s.vz:s.V*Math.sin(s.gam),1)} m/s`;
  let c='ok', tx;
  if (s.crashed){ c='bd'; tx=tl('Kaza','Crashed'); }
  else if (s.soc<=0){ c='bd'; tx=tl('Batarya bitti','Battery flat'); }
  else if (s.stall){ c='bd'; tx='STALL'; }
  else if (s.lift && s.mode!=='ground'){ c='wn'; tx = s.V>0.6*r.Vs ? tl('Geçiş','Transition') : 'Hover'; }
  else if (s.mode==='ground'){ tx = s.V>0.3 ? (s.landing?tl('İniş koşusu','Roll-out'):tl('Kalkış koşusu','Take-off roll')) : tl('Yerde','On the ground'); }
  else { const vv=s.V*Math.sin(s.gam); tx = vv>0.5?tl('Tırmanıyor','Climbing'):vv<-0.5?tl('Alçalıyor','Descending'):tl('Seyir','Cruise'); if (s.V<1.15*r.Vs){ c='wn'; tx=tl('Hız düşük!','Low speed!'); } }
  const st=$('pvState'); st.className='pill '+c; st.textContent=tx;
  $('pvStall').hidden=!s.stall||s.crashed;
  $('pvI').textContent=fmt(s.I,1)+' A'; $('pvBat').textContent=fmt(s.soc*100)+'%';
  const bb=$('pvBatBar'); bb.style.width=(s.soc*100)+'%'; bb.style.background=s.soc>0.3?'var(--good)':s.soc>0.15?'var(--warn)':'var(--bad)';
  const sec=Math.floor(s.t); $('pvTime').textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
  $('pvLift').textContent = vt ? (s.lift ? `${fmt(s.Tl/G*1000)} g` : tl('kapalı','off')) : `${fmt(PL.r.Vs,1)} m/s`;
  if (force){
    $('pvLiftL').textContent = vt ? tl('Kaldırma itkisi','Lift thrust') : tl('Stall hızı','Stall speed');
    $('pvThrL').textContent = vt ? tl('İtici gaz','Pusher') : tl('Gaz','Throttle');
    $('pvTrans').hidden=!vt; $('pvLaunch').hidden=vt;
    $('pvLaunch').disabled = !r.hand;
    $('pvLaunch').title = r.hand ? '' : tl('Bu tasarım elle atılamaz; pistten kalk.','This design can\'t be hand-launched; take off from the ground.');
    $('pvKeys').textContent = vt ? tl('Hover: ↑ ↓ yüksel/alçal · A D dön · gaz kaydırıcısı: itici · Uçak modu: W S burun · A D yatış','Hover: ↑ ↓ climb/descend · A D turn · slider: pusher · Plane mode: W S nose · A D bank')
                                 : tl('↑ ↓ gaz · W burun aşağı · S burun yukarı · A D yatış · sürükle: kamera','↑ ↓ throttle · W nose down · S nose up · A D bank · drag: camera');
  }
  if (vt) $('pvTrans').textContent = s.lift ? tl('Uçak moduna geç','Switch to plane mode') : tl('Hover moduna geç','Switch to hover mode');
}
function pvLang(){
  if (!$('ucus')) return;
  const T=(id,tr,en)=>{ const e=$(id); if (e) e.textContent=tl(tr,en); };
  T('pvTypePlane','Sabit kanat','Fixed wing'); T('pvCamChase','Takip','Chase'); T('pvCamGround','Gözlemci','Observer');
  T('pvLbl1','Akım','Current'); T('pvLbl2','Batarya','Battery'); T('pvLbl3','Süre','Time'); T('pvCruise','Seyir hızı','Cruise speed'); T('pvReset','Sıfırla','Reset'); T('pvLaunch','Elle at','Hand-launch');
  $('planeView').setAttribute('aria-label',tl('Uçağın 3B uçuş sahnesi. Sürükleyerek kamerayı döndür.','3D flight scene of the plane. Drag to orbit the camera.'));
  $('pvFs').setAttribute('aria-label',tl('Tam ekran','Full screen'));
  document.querySelectorAll('#pvPad button').forEach(b=>b.setAttribute('aria-label',tl({w:'Burun aşağı',s:'Burun yukarı',a:'Sola',d:'Sağa'}[b.dataset.k],{w:'Nose down',s:'Nose up',a:'Left',d:'Right'}[b.dataset.k])));
  pvHud(true);
}
function pvSyncType(){ document.querySelectorAll('#pvType button').forEach(b=>b.setAttribute('aria-pressed', b.dataset.type===(PL.p&&PL.p.type))); }

/* Sayfa geçişi (showPage, pageFromHash) workshop.js içindedir. */
if (typeof document!=='undefined' && document.getElementById('pagePlane')){
  $('pvThr').addEventListener('input',e=>{ PV.s.at=0; pvSetThr(e.target.value/100); });
  $('pvReset').addEventListener('click',()=>{ pvReset(); pvHud(true); });
  $('pvLaunch').addEventListener('click',pvLaunch);
  $('pvTrans').addEventListener('click',pvTransition);
  $('pvCruise').addEventListener('click',()=>{ const s=PV.s, r=PL.r; if (!s||!r||!r.best) return; if (s.lift){ pvNote(tl('Önce uçak moduna geç.','Switch to plane mode first.')); return; }
    s.at=r.best.V; pvNote(tl(`Otomatik gaz: en uzun menzil hızı ${fmt(r.best.V,1)} m/s tutuluyor. Gazı elle değiştirince kapanır.`,`Auto-throttle: holding the best-range speed ${fmt(r.best.V,1)} m/s. Moving the throttle turns it off.`)); });
  document.querySelectorAll('#pvType button').forEach(b=>b.addEventListener('click',()=>{ const btn=document.querySelector(`#plCtl [data-type="${b.dataset.type}"]`); if (btn) btn.click(); pvSyncType(); }));
  document.querySelectorAll('#pvCamSeg button').forEach(b=>b.addEventListener('click',()=>{ PV.camMode=b.dataset.cam; document.querySelectorAll('#pvCamSeg button').forEach(x=>x.setAttribute('aria-pressed',x===b)); }));
  $('pvFs').addEventListener('click',()=>{ const st=$('ucus'); try{ if(document.fullscreenElement) document.exitFullscreen(); else st.requestFullscreen&&st.requestFullscreen().catch(()=>{}); }catch(e){} });
  const kmap={w:'w',a:'a',s:'s',d:'d',arrowleft:'a',arrowright:'d',arrowup:'up',arrowdown:'down'};
  document.addEventListener('keydown',e=>{ if (PAGE!=='plane' || !PV.s) return; const ae=document.activeElement; if (ae && ['INPUT','SELECT','TEXTAREA'].includes(ae.tagName) && ae.id!=='pvThr') return;
    const k=kmap[e.key.toLowerCase()]; if (!k) return; e.preventDefault();
    if ((k==='up'||k==='down') && !(PV.s.lift && PL.p.type==='vtol')){ PV.s.at=0; pvSetThr(PV.s.thr+(k==='up'?0.04:-0.04)); return; }
    PV.keys[k]=1; const b=document.querySelector(`#pvPad [data-k="${k}"]`); if (b) b.classList.add('on'); });
  document.addEventListener('keyup',e=>{ const k=kmap[e.key.toLowerCase()]; if (!k) return; PV.keys[k]=0; const b=document.querySelector(`#pvPad [data-k="${k}"]`); if (b) b.classList.remove('on'); });
  window.addEventListener('blur',()=>{ for (const k in PV.keys) PV.keys[k]=0; });
  document.querySelectorAll('#pvPad button').forEach(b=>{ const k=b.dataset.k;
    const on=e=>{ e.preventDefault(); PV.keys[k]=1; b.classList.add('on'); b.setPointerCapture&&b.setPointerCapture(e.pointerId); }, off=()=>{ PV.keys[k]=0; b.classList.remove('on'); };
    b.addEventListener('pointerdown',on); ['pointerup','pointercancel','pointerleave'].forEach(ev=>b.addEventListener(ev,off)); });
}
