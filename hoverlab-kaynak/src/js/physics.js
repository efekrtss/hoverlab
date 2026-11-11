/* HoverLab · physics.js
 * Motor–pervane–batarya modeli. DOM kullanmaz; tests/ altındaki testler bu dosyayı doğrudan çalıştırır.
 * © 2026 HoverLab. Tüm hakları saklıdır. */
'use strict';

/* global S */
function compQty(c){ return c.pm ? S.motorCount : c.qty; }
function totalMassG(){ return S.components.reduce((a,c)=>a + (c.w||0)*compQty(c), 0); }

/* ================= physics ================= */
function airDensity(alt,temp){ const p=101325*Math.pow(1-2.25577e-5*alt,5.25588); return p/(287.05*(temp+273.15)); }
let C = {};
function derive(){
  C.rho = airDensity(S.env.alt, S.env.temp);
  const r=S.prop.p/S.prop.d, bf=S.prop.b/2;
  C.ctA=(0.04+0.11*r)*Math.pow(bf,0.7); C.cpA=(0.01+0.07*r)*Math.pow(bf,0.8);
  const ct=parseFloat(S.prop.ct), cp=parseFloat(S.prop.cp);
  C.ct = ct>0?ct:C.ctA; C.cp = cp>0?cp:C.cpA;
  C.D = S.prop.d*0.0254; C.kvr = S.motor.kv*2*Math.PI/60;
  C.Voc = S.bat.cells*(S.bat.chem==='lipo'?3.7:3.6);
  C.N = S.motorCount; C.massKg = totalMassG()/1000;
}
function motorPoint(Vm){
  const {kvr,D,rho,ct,cp}=C, {rm,i0}=S.motor, D5=Math.pow(D,5), D4=Math.pow(D,4);
  const Qp = w => { const n=w/(2*Math.PI); return cp*rho*n*n*D5/(2*Math.PI); };
  const Qm = w => ((Vm - w/kvr)/rm - i0)/kvr;
  if (Vm<=0 || Qm(0)<=0) return {rpm:0,T:0,I:Vm>0?Math.min(Vm/rm,i0):0,Pmech:0};
  let lo=0, hi=kvr*Vm;
  for(let k=0;k<44;k++){ const m=(lo+hi)/2; if(Qm(m)>Qp(m)) lo=m; else hi=m; }
  const w=(lo+hi)/2, n=w/(2*Math.PI);
  return {rpm:w*60/(2*Math.PI), T:ct*rho*n*n*D4, I:(Vm-w/kvr)/rm, Pmech:Qp(w)*w};
}
function operate(d, Voc=C.Voc){
  let V=Voc, mp=null, Ib=0;
  for(let k=0;k<12;k++){ mp=motorPoint(d*V); Ib=C.N*d*mp.I+S.bat.avA; V=0.5*V+0.5*Math.max(0.1,Voc-Ib*S.bat.rint); }
  return {d,V,Ib,rpm:mp.rpm,Tm:mp.T,Im:mp.I,Ttot:mp.T*C.N,Pbat:V*Ib};
}
function hoverAt(Voc){
  const W=C.massKg*G; if (W<=0 || operate(1,Voc).Ttot<W) return null;
  let lo=0,hi=1; for(let k=0;k<32;k++){ const m=(lo+hi)/2; if(operate(m,Voc).Ttot<W) lo=m; else hi=m; }
  return operate(hi,Voc);
}
