/* HoverLab · flight.js
 * Uçuş dinamiği: gaz, eğim, sürükleme, batarya tüketimi; arıza senaryoları
 * (pervane kırılması, takla), otomatik güvenli iniş, eve dönüş, sinyal kaybı ve paraşüt.
 * © 2026 HoverLab. Tüm hakları saklıdır. */
'use strict';

/* ================= flight sim ================= */
const sim={alt:0,v:0,x:0,z:0,vf:0,vr:0,pitch:0,roll:0,soc:1,T:0,thr:0,t:0,speed:1,Ib:0,rpm:0,crashed:false,last:0,
  mode:'manual', broken:[], tumble:0, tumbleW:0, yaw:0, chute:0, chuteOn:false, landing:null, lastAir:false, apT:0, msg:'', msgT:0,
  fsMode:'land', lowBatLand:true, maxTiltDeg:25, tiltComp:false};
const keys={w:0,a:0,s:0,d:0};
const MODE_TXT={manual:'Elle', land:'Otomatik iniş', rth:'Eve dönüyor', drop:'Motorlar kapalı', tumble:'Kontrol kaybı'};

// Hücre açık devre gerilimi: %10 doluluğun altında hızla düşer. İki doğru parçası %10'da aynı değerde birleşir (LiPo 3,678 V, Li-ion 3,345 V).
function cellVoc(soc){ return S.bat.chem==='lipo' ? (soc>0.1?3.62+0.58*soc:3.3+3.78*soc) : (soc>0.1?3.25+0.95*soc:2.9+4.45*soc); }
function resetSim(){
  Object.assign(sim,{alt:0,v:0,x:0,z:0,vf:0,vr:0,pitch:0,roll:0,soc:1,T:0,t:0,Ib:0,rpm:0,crashed:false,
    mode:'manual',broken:[],tumble:0,tumbleW:0,yaw:0,chute:0,chuteOn:false,landing:null,lastAir:false,msg:'',msgT:0});
  setThr(0); if (typeof V3!=='undefined' && V3.ok){ V3.plife.fill(0); V3.sig=''; }
  if (typeof scenUI==='function') scenUI();
}
function setThr(p){ sim.thr=Math.max(0,Math.min(100,p)); const t=$('thr'); t.value=sim.thr; t.style.setProperty('--p',sim.thr+'%'); $('thrOut').textContent=fmt(sim.thr,sim.thr%1?1:0)+'%'; }
// Kullanıcı gazı ya da eğimi değiştirirse otomatik pilot devreden çıkar (kontrol kaybı ve kapalı motor hariç).
function userThr(p){ if (sim.mode==='land'||sim.mode==='rth') setMode('manual','Kontrol sende.'); setThr(p); }
function note(msg){ sim.msg=tt(msg); sim.msgT=4; if (typeof stageNote==='function') stageNote(msg); }
function setMode(m,msg){ if (m!=='land') sim.homeLand=false; sim.mode=m; sim.apT=0; if(msg) note(msg); if (typeof scenUI==='function') scenUI(); }

/* ---- arıza modeli ---- */
// Kaç pervane kaybı tolere edilir? Kuadda 0, heksada 1, oktada 2 (karşı motor dengelemek için kısılır).
function tolerance(N){ return N>=8?2:N>=6?1:0; }
function failState(){
  const N=C.N, f=sim.broken.length;
  if (!f) return {frac:1, ok:true};
  if (f<=tolerance(N)) return {frac:Math.max(0,(N-2*f)/N), ok:true};
  return {frac:(N-f)/N, ok:false};
}
function chuteArea(){ return S.components.reduce((a,c)=>Math.max(a,+c.chute||0),0); }
function breakProp(i){
  const N=C.N; if (C.massKg<=0) return;
  if (i==null || i<0) { const free=[...Array(N).keys()].filter(k=>!sim.broken.includes(k)); if(!free.length) return; i=free[Math.floor(Math.random()*free.length)]; }
  if (sim.broken.includes(i)) return;
  sim.broken.push(i);
  if (typeof V3!=='undefined' && V3.ok && V3.props && V3.props[i]) spawnDebris(i);
  const fs=failState(), air=sim.alt>0.03;
  if (!fs.ok){
    if (air){ setMode('tumble', N<=4 ? `M${i+1} pervanesi kırıldı. ${N}-motorlu drone bu kaybı dengeleyemez: kontrol kaybı.` : `M${i+1} da kırıldı: tolerans aşıldı, kontrol kaybı.`); sim.tumbleW=1.5; }
    else note(`M${i+1} pervanesi kırık. Bu haliyle kalkış yapılamaz.`);
  } else {
    note(`M${i+1} pervanesi kırıldı. ${N} motor sayesinde kontrol korunuyor; kalan itki %${fmt(fs.frac*100)}.`);
    if (air && $('autoLandFail').checked) setTimeout(()=>{ if(sim.mode==='manual'&&sim.alt>0.03) setMode('land','Arıza nedeniyle otomatik güvenli iniş başladı.'); },600);
  }
}
function signalLoss(){
  if (sim.alt<=0.03){ note('Drone yerde; sinyal kaybı etkisiz.'); return; }
  const m=sim.fsMode;
  if (m==='drop'){ setMode('drop','Sinyal kaybı: motorlar kapatıldı (Betaflight varsayılanı).'); setThr(0); }
  else if (m==='rth') setMode('rth','Sinyal kaybı: eve dönülüyor.');
  else setMode('land','Sinyal kaybı: bulunduğu yere iniyor.');
}

/* ---- otomatik pilot yardımcıları ---- */
let apHov={t:-1,d:0.5};
function thrForThrust(Tw,Voc,frac){ // istenen toplam itki için gaz (0–1)
  let lo=0,hi=1; if (operate(1,Voc).Ttot*frac<Tw) return 1;
  for(let k=0;k<18;k++){ const m=(lo+hi)/2; if(operate(m,Voc).Ttot*frac<Tw) lo=m; else hi=m; } return hi;
}
function autopilot(dt,Voc,fs){
  const m=C.massKg, air=sim.alt>0.03;
  let vzT=0, tP=0, tR=0;
  if (sim.mode==='land'){
    vzT = sim.alt>10 ? -2.5 : sim.alt>3 ? -1.5 : sim.alt>0.8 ? -0.8 : -0.35;
    // yatayda fren; eve dönüşten geliyorsa kalkış noktasının üstünde kal
    const dist=Math.hypot(sim.x,sim.z), sp=sim.homeLand?Math.min(1.2,dist*0.8):0;
    const vfD = sim.homeLand&&dist>1e-3 ? sim.z/dist*sp : 0, vrD = sim.homeLand&&dist>1e-3 ? -sim.x/dist*sp : 0;
    tP=Math.max(-0.3,Math.min(0.3,0.15*(vfD-sim.vf))); tR=Math.max(-0.3,Math.min(0.3,0.15*(vrD-sim.vr)));
  } else if (sim.mode==='rth'){
    const dist=Math.hypot(sim.x,sim.z), safe=Math.max(3, Math.min(sim.alt, 30));
    vzT=Math.max(-1,Math.min(1.5,(safe-sim.alt)*0.8));
    const sp=Math.min(4, dist*0.6), vfD = dist>1e-3 ? sim.z/dist*sp : 0, vrD = dist>1e-3 ? -sim.x/dist*sp : 0;
    tP=Math.max(-0.35,Math.min(0.35,0.12*(vfD-sim.vf))); tR=Math.max(-0.35,Math.min(0.35,0.12*(vrD-sim.vr)));
    if (dist<0.6 && Math.hypot(sim.vf,sim.vr)<0.6){ setMode('land','Eve varıldı, iniş başlıyor.'); sim.homeLand=true; }
  }
  // dikey hız denetimi: gerekli itki = m(g + k·(vz* − vz)) / (cos·cos)
  const Tneed = m*(G + 2.5*(vzT - sim.v)) / Math.max(0.4, Math.cos(sim.pitch)*Math.cos(sim.roll));
  sim.apT -= dt;
  if (sim.apT<=0){ sim.apT=0.08; setThr(Math.round(thrForThrust(Math.max(0,Tneed),Voc,fs.frac)*1000)/10); }
  return {tP,tR};
}

function step(dt){
  const Voc=S.bat.cells*cellVoc(Math.max(0,sim.soc)), fs=failState(), m=C.massKg;
  if (m<=0) return;
  const mt=sim.maxTiltDeg*Math.PI/180;
  let tP=(keys.w-keys.s)*mt, tR=(keys.d-keys.a)*mt;
  if (sim.mode==='land'||sim.mode==='rth'){ const a=autopilot(dt,Voc,fs); tP=a.tP; tR=a.tR; }
  if (sim.mode==='drop') setThr(0);
  if (sim.mode==='manual' && sim.lowBatLand && sim.soc<0.12 && sim.alt>0.03 && sim.soc>0) setMode('land','Batarya kritik: otomatik iniş.');
  const thrNow = sim.chuteOn ? 0 : sim.thr;
  const o = sim.soc>0 ? operate(thrNow/100,Voc) : {Ttot:0,Ib:0,rpm:0};
  // takla atan pervaneler verimsizdir
  sim.T += (o.Ttot*fs.frac*(sim.mode==='tumble'?0.45:1) - sim.T)*Math.min(1,dt/0.06);
  // Akım, çalışan motor oranıyla ölçeklenir: tolere edilen arızada karşı motor da kısılır (itkiyle aynı oran).
  sim.Ib=sim.broken.length?S.bat.avA+(o.Ib-S.bat.avA)*fs.frac:o.Ib; sim.rpm=o.rpm;
  if (!fs.ok && sim.alt>0.03 && sim.mode!=='tumble' && !sim.chuteOn){ setMode('tumble'); sim.tumbleW=1.5; }
  const air=sim.alt>0.03, k=Math.min(1,dt/0.12);
  sim.pitch += ((air?tP:0)-sim.pitch)*k;
  sim.roll  += ((air?tR:0)-sim.roll)*k;
  // kontrol kaybı: dengelenemeyen tork drone'u döndürür
  if (sim.mode==='tumble' && air && !sim.chuteOn){ sim.tumbleW=Math.min(22, sim.tumbleW+16*dt); sim.tumble+=sim.tumbleW*dt; sim.yaw+=9*dt; }
  else if (sim.chuteOn){ sim.tumble*=Math.pow(0.15,dt); sim.tumbleW=0; sim.yaw+=0.6*dt; }
  // paraşüt: kontrol kaybında ya da motorlar kapalıyken düşerken açılır
  const area=chuteArea();
  if (!sim.chuteOn && area>0 && air && sim.alt>1.2 && ((sim.mode==='tumble') || (sim.mode==='drop' && sim.v<-2.5))){ sim.chuteOn=true; note('Paraşüt açıldı, motorlar durduruldu.'); setThr(0); }
  if (sim.chuteOn) sim.chute = sim.alt>0.03 ? Math.min(1, sim.chute+dt/0.9) : Math.max(0.02, sim.chute-dt/1.5); // yere inince söner
  // Eğimde gaz telafisi: uçuş kontrolcüsü itkiyi 1/cos(θ) kadar artırarak dikey bileşeni korur (motor sınırına kadar).
  let Teff=sim.T;
  if (sim.tiltComp && sim.mode==='manual' && sim.alt>0.03 && sim.soc>0){
    const c=Math.max(0.3,Math.cos(sim.pitch)*Math.cos(sim.roll)), Tmax=operate(1,Voc).Ttot*fs.frac;
    Teff=Math.min(Tmax, sim.T/c);
  }
  // Telafi bedava değildir: ek itki ek güç ister (P ∝ T^1,5), batarya akımı da o oranda artar.
  if (Teff>sim.T && sim.T>0) sim.Ib=S.bat.avA+(sim.Ib-S.bat.avA)*Math.pow(Teff/sim.T,1.5);
  sim.Teff=Teff;
  const att=Math.cos(sim.pitch)*Math.cos(sim.roll+sim.tumble);
  const drag=v=>0.5*C.rho*S.env.cda*v*Math.abs(v), chuteDrag=v=>0.5*C.rho*1.5*area*sim.chute*v*Math.abs(v);
  let ay=(Teff*att - m*G - drag(sim.v) - chuteDrag(sim.v))/m;
  const af=(Teff*Math.sin(sim.pitch)*Math.cos(sim.roll) - 1.5*drag(sim.vf) - chuteDrag(sim.vf))/m;
  const ar=(Teff*Math.sin(sim.roll+sim.tumble) - 1.5*drag(sim.vr) - chuteDrag(sim.vr))/m;
  if (sim.alt<=0 && ay<0 && sim.v<=0){ sim.v=0; ay=0; }
  sim.v+=ay*dt; sim.alt+=sim.v*dt;
  if (air){ sim.vf+=af*dt; sim.vr+=ar*dt; } else { sim.vf*=0.8; sim.vr*=0.8; }
  sim.z-=sim.vf*dt; sim.x+=sim.vr*dt;
  if (sim.alt<0){ // yere temas: iniş değerlendirmesi
    const imp=-sim.v; sim.alt=0; sim.v=0;
    if (sim.lastAir){ sim.lastAir=false;
      const kind = imp<1.8?'soft':imp<5?'hard':'crash';
      sim.landing={kind, v:imp}; if (kind==='crash') sim.crashed=true;
      if (sim.mode!=='manual'||sim.chuteOn){ setThr(0); }
      if (sim.mode==='land'||sim.mode==='rth') setMode('manual', kind==='soft'?`Güvenli iniş: ${fmt(imp,1)} m/s.`:`İniş sert oldu: ${fmt(imp,1)} m/s.`);
      else if (sim.mode==='tumble'||sim.mode==='drop'||sim.chuteOn) setMode('manual', kind==='crash'?`Yere çarptı: ${fmt(imp,1)} m/s. Gerçekte büyük olasılıkla hasar oluşurdu.`:`Yere indi: ${fmt(imp,1)} m/s${sim.chuteOn?' (paraşütle)':''}.`);
      if (sim.tumble) { sim.tumble = Math.round(sim.tumble/Math.PI)*Math.PI; }
    }
  }
  if (sim.alt>0.05) sim.lastAir=true;
  sim.soc=Math.max(0, sim.soc - sim.Ib*dt/3600/(S.bat.cap/1000));
  sim.t+=dt; if (sim.msgT>0) sim.msgT-=dt;
}

/* ---- eğim analizi: itkinin dikey ve yatay bileşenleri ---- */
function tiltInfo(){
  const th=Math.acos(Math.max(-1,Math.min(1,Math.cos(sim.pitch)*Math.cos(sim.roll+sim.tumble))));
  const Tg=(sim.Teff??sim.T)/G*1000, Wg=C.massKg*1000;
  return {deg:th*180/Math.PI, Tg, vert:Tg*Math.cos(th), horiz:Tg*Math.sin(th), Wg};
}
// Tam gazda irtifa kaybetmeden çıkılabilecek en büyük eğim: cos θ = W / Tmax
function maxHoldTiltDeg(){
  const Tmax=R.full?R.full.Ttot:0, W=R.W||0; if (!Tmax||!W||Tmax<W) return 0;
  return Math.acos(W/Tmax)*180/Math.PI;
}
