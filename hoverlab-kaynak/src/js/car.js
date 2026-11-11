/* HoverLab · car.js
 * Arduino / ESP32 robot araba hesaplayıcı. Doğrusal DC motor modeli:
 *   devir:  ω = ω0·(1 − τ/τs)        akım:  I = I0 + (Is − I0)·τ/τs        (ω0, τs, Is motor gerilimiyle orantılı)
 *   motor gerilimi = batarya gerilimi (iç dirençle çöker) − sürücü düşümü
 *   tekerlek kuvveti: F = m·g·(Crr·cos θ + sin θ);  çekiş sınırı: μ · (tahrikli tekerleklerdeki yük)
 * carEval() DOM kullanmaz; tests/ altında doğrudan çalıştırılır. Değerler tipik katalog değerleridir. © 2026 HoverLab. Tüm hakları saklıdır. */
'use strict';

// v: anma gerilimi, rpm: boşta devir, stall: sıkışma torku (kg·cm), is: sıkışma akımı (A), i0: boşta akım (A), g: gram
const CAR_MOTORS = {
  tt:      {tr:'TT sarı redüktörlü (1:48)', en:'TT yellow gearmotor (1:48)', v:6,  rpm:200, stall:0.8, is:1.5, i0:0.15, g:30},
  n20_50:  {tr:'N20 mikro 6 V · 1:50',      en:'N20 micro 6 V · 1:50',       v:6,  rpm:400, stall:0.6, is:0.7, i0:0.06, g:10},
  n20_100: {tr:'N20 mikro 6 V · 1:100',     en:'N20 micro 6 V · 1:100',      v:6,  rpm:200, stall:1.1, is:0.7, i0:0.06, g:10},
  jga280:  {tr:'JGA25-370 12 V · 280 rpm',  en:'JGA25-370 12 V · 280 rpm',   v:12, rpm:280, stall:3.5, is:2.2, i0:0.10, g:95},
  jga130:  {tr:'JGA25-370 12 V · 130 rpm',  en:'JGA25-370 12 V · 130 rpm',   v:12, rpm:130, stall:7,   is:2.2, i0:0.10, g:95},
  gm37:    {tr:'37 mm redüktörlü 12 V · 300 rpm', en:'37 mm gearmotor 12 V · 300 rpm', v:12, rpm:300, stall:10, is:5, i0:0.25, g:200},
  tt120:   {tr:'TT sarı redüktörlü (1:120)', en:'TT yellow gearmotor (1:120)', v:6,  rpm:80,  stall:1.8, is:1.5, i0:0.15, g:30},
  ttmetal: {tr:'TT metal dişli (1:90)',      en:'TT metal-gear (1:90)',        v:6,  rpm:110, stall:2.0, is:1.6, i0:0.18, g:38},
  n20_30:  {tr:'N20 mikro 6 V · 1:30',       en:'N20 micro 6 V · 1:30',        v:6,  rpm:660, stall:0.35,is:0.7, i0:0.06, g:10},
  n20_150: {tr:'N20 mikro 6 V · 1:150',      en:'N20 micro 6 V · 1:150',       v:6,  rpm:133, stall:1.6, is:0.7, i0:0.06, g:10},
  n20_298: {tr:'N20 mikro 6 V · 1:298',      en:'N20 micro 6 V · 1:298',       v:6,  rpm:67,  stall:3.0, is:0.7, i0:0.06, g:10},
  n20hp:   {tr:'N20 HP 6 V · 1:50 (yüksek güç)', en:'N20 HP 6 V · 1:50 (high power)', v:6, rpm:600, stall:1.0, is:1.6, i0:0.10, g:10},
  n20_12:  {tr:'N20 mikro 12 V · 1:100',     en:'N20 micro 12 V · 1:100',      v:12, rpm:300, stall:1.6, is:0.8, i0:0.05, g:10},
  jga6v:   {tr:'JGA25-370 6 V · 170 rpm',    en:'JGA25-370 6 V · 170 rpm',     v:6,  rpm:170, stall:2.5, is:2.0, i0:0.12, g:95},
  jga60:   {tr:'JGA25-370 12 V · 60 rpm',    en:'JGA25-370 12 V · 60 rpm',     v:12, rpm:60,  stall:12,  is:2.2, i0:0.10, g:95},
  gm37_100:{tr:'37 mm redüktörlü 12 V · 100 rpm', en:'37 mm gearmotor 12 V · 100 rpm', v:12, rpm:100, stall:25, is:5, i0:0.25, g:200},
  gm37_500:{tr:'37 mm redüktörlü 12 V · 500 rpm', en:'37 mm gearmotor 12 V · 500 rpm', v:12, rpm:500, stall:6,  is:5, i0:0.25, g:200},
  gm37_24: {tr:'37 mm redüktörlü 24 V · 300 rpm', en:'37 mm gearmotor 24 V · 300 rpm', v:24, rpm:300, stall:12, is:3, i0:0.15, g:210},
  m775:    {tr:'775 redüktörlü 12 V · 200 rpm',   en:'775 gearmotor 12 V · 200 rpm',   v:12, rpm:200, stall:40, is:14, i0:1.0, g:420},
  wiper:   {tr:'Cam silecek motoru 12 V · 50 rpm', en:'Wiper motor 12 V · 50 rpm',     v:12, rpm:50,  stall:150, is:14, i0:1.5, g:1300},
  m130:    {tr:'130 tipi DC motor 6 V (redüktörsüz)', en:'130-size DC motor 6 V (no gearbox)', v:6, rpm:12000, stall:0.03, is:2.0, i0:0.25, g:18},
  fs90r:   {tr:'FS90R sürekli dönüş servosu',  en:'FS90R continuous servo',    v:6,  rpm:130, stall:1.5, is:0.8, i0:0.10, g:9},
  mg996c:  {tr:'MG996R sürekli dönüş servosu', en:'MG996R continuous servo',   v:6,  rpm:55,  stall:9.5, is:2.5, i0:0.10, g:55},
};
// ic: kanal başına sürekli akım, ipk: tepe akım, drop: toplam gerilim düşümü (V), vmax: en yüksek motor gerilimi, io: kod arayüzü
const CAR_DRIVERS = {
  l298n:  {name:'L298N',     ic:2,   ipk:3,   drop:1.8, vmax:35,   g:26, io:'en'},
  l293d:  {name:'L293D',     ic:0.6, ipk:1.2, drop:2.0, vmax:36,   g:5,  io:'en'},
  tb6612: {name:'TB6612FNG', ic:1.2, ipk:3.2, drop:0.3, vmax:13.5, g:3,  io:'en'},
  drv8833:{name:'DRV8833',   ic:1.2, ipk:2,   drop:0.4, vmax:10.8, g:2,  io:'in'},
  bts7960:{name:'BTS7960 (×2)', ic:30, ipk:43, drop:0.1, vmax:27,  g:140, io:'rl'},
  l9110s: {name:'L9110S',    ic:0.8, ipk:1.5, drop:1.2, vmax:12,   g:3,  io:'in'},
  mx1508: {name:'MX1508',    ic:1.5, ipk:2.5, drop:0.4, vmax:10,   g:3,  io:'in'},
  drv8835:{name:'DRV8835',   ic:1.2, ipk:1.5, drop:0.3, vmax:11,   g:1,  io:'in'},
  a4950:  {name:'A4950 (×2)',ic:2,   ipk:3.5, drop:0.5, vmax:40,   g:4,  io:'in'},
  drv8871:{name:'DRV8871 (×2)', ic:2.1, ipk:3.6, drop:0.5, vmax:45, g:6, io:'in'},
  l298p:  {name:'L298P shield', ic:2, ipk:3, drop:1.8, vmax:18, g:30, io:'en'},
  tb67h420:{name:'TB67H420FTG', ic:4.5, ipk:9, drop:0.4, vmax:50,  g:15, io:'en'},
  vnh5019:{name:'VNH5019 (×2)', ic:12, ipk:30, drop:0.15, vmax:24, g:20, io:'en'},
};
// v: anma gerilimi, cap: mAh, rint: iç direnç (Ω), imax: güvenle verebildiği akım (A)
const CAR_BATS = {
  aa4alk: {tr:'4×AA alkalin (6 V)',        en:'4×AA alkaline (6 V)',       v:6,    cap:2000, rint:0.6,  imax:2,   g:100},
  aa4nimh:{tr:'4×AA NiMH (4,8 V)',         en:'4×AA NiMH (4.8 V)',         v:4.8,  cap:2000, rint:0.12, imax:6,   g:120},
  aa6nimh:{tr:'6×AA NiMH (7,2 V)',         en:'6×AA NiMH (7.2 V)',         v:7.2,  cap:2000, rint:0.18, imax:6,   g:180},
  li2s:   {tr:'2×18650 Li-ion (7,4 V)',    en:'2×18650 Li-ion (7.4 V)',    v:7.4,  cap:2600, rint:0.12, imax:10,  g:95},
  li3s:   {tr:'3×18650 Li-ion (11,1 V)',   en:'3×18650 Li-ion (11.1 V)',   v:11.1, cap:2600, rint:0.18, imax:10,  g:145},
  lipo2s: {tr:'2S LiPo 1500 mAh (7,4 V)',  en:'2S LiPo 1500 mAh (7.4 V)',  v:7.4,  cap:1500, rint:0.04, imax:30,  g:90},
  lipo3s: {tr:'3S LiPo 2200 mAh (11,1 V)', en:'3S LiPo 2200 mAh (11.1 V)', v:11.1, cap:2200, rint:0.03, imax:50,  g:180},
  aa6alk: {tr:'6×AA alkalin (9 V)',        en:'6×AA alkaline (9 V)',       v:9,    cap:2000, rint:0.9,  imax:2,   g:150},
  aa8nimh:{tr:'8×AA NiMH (9,6 V)',         en:'8×AA NiMH (9.6 V)',         v:9.6,  cap:2000, rint:0.24, imax:6,   g:240},
  li1s:   {tr:'1×18650 Li-ion (3,7 V)',    en:'1×18650 Li-ion (3.7 V)',    v:3.7,  cap:2600, rint:0.06, imax:10,  g:48},
  li2s2p: {tr:'4×18650 Li-ion 2S2P (7,4 V, 5200 mAh)', en:'4×18650 Li-ion 2S2P (7.4 V, 5200 mAh)', v:7.4, cap:5200, rint:0.06, imax:20, g:190},
  li21700:{tr:'2×21700 Li-ion (7,4 V, 5000 mAh)', en:'2×21700 Li-ion (7.4 V, 5000 mAh)', v:7.4, cap:5000, rint:0.05, imax:20, g:140},
  li4s:   {tr:'4×18650 Li-ion (14,8 V)',   en:'4×18650 Li-ion (14.8 V)',   v:14.8, cap:2600, rint:0.24, imax:10,  g:195},
  lipo1s: {tr:'1S LiPo 1000 mAh (3,7 V)',  en:'1S LiPo 1000 mAh (3.7 V)',  v:3.7,  cap:1000, rint:0.05, imax:15,  g:25},
  lipo2sb:{tr:'2S LiPo 2200 mAh (7,4 V)',  en:'2S LiPo 2200 mAh (7.4 V)',  v:7.4,  cap:2200, rint:0.03, imax:40,  g:120},
  lipo3ss:{tr:'3S LiPo 1300 mAh (11,1 V)', en:'3S LiPo 1300 mAh (11.1 V)', v:11.1, cap:1300, rint:0.04, imax:40,  g:110},
  lipo3sb:{tr:'3S LiPo 5000 mAh (11,1 V)', en:'3S LiPo 5000 mAh (11.1 V)', v:11.1, cap:5000, rint:0.015,imax:100, g:400},
  lipo4s: {tr:'4S LiPo 3300 mAh (14,8 V)', en:'4S LiPo 3300 mAh (14.8 V)', v:14.8, cap:3300, rint:0.02, imax:80,  g:350},
  lipo6s: {tr:'6S LiPo 5000 mAh (22,2 V)', en:'6S LiPo 5000 mAh (22.2 V)', v:22.2, cap:5000, rint:0.025,imax:100, g:750},
  life4s: {tr:'LiFePO4 4S (12,8 V, 6 Ah)', en:'LiFePO4 4S (12.8 V, 6 Ah)', v:12.8, cap:6000, rint:0.03, imax:30,  g:800},
  sla12:  {tr:'12 V kurşun asit akü (7 Ah)', en:'12 V lead-acid battery (7 Ah)', v:12, cap:7000, rint:0.03, imax:30, g:2100},
  pbank:  {tr:'5 V powerbank (2 A çıkış)', en:'5 V power bank (2 A output)', v:5,  cap:6000, rint:0.15, imax:2,   g:220},
  pp3:    {tr:'9 V pil (6F22)',            en:'9 V block battery (6F22)',  v:9,    cap:500,  rint:2.5,  imax:0.4, g:45},
};
// i: kart + sensörlerin çektiği akım (A), vmin: kartın sağlıklı çalıştığı en düşük besleme (V)
const CAR_BOARDS = {
  uno:  {name:'Arduino Uno',  i:0.07, vmin:6.5, g:25, pins:{en:[5,7,8,6,9,10], in:[5,6,9,10], rl:[5,6,9,10]}},
  nano: {name:'Arduino Nano', i:0.05, vmin:6.5, g:7,  pins:{en:[5,7,8,6,9,10], in:[5,6,9,10], rl:[5,6,9,10]}},
  esp32:{name:'ESP32',        i:0.15, vmin:4.5, g:10, pins:{en:[25,26,27,14,12,13], in:[25,26,27,14], rl:[25,26,27,14]}},
  mega: {name:'Arduino Mega 2560', i:0.09, vmin:6.5, g:37, pins:{en:[5,7,8,6,9,10], in:[5,6,9,10], rl:[5,6,9,10]}},
  esp32c3:{name:'ESP32-C3 SuperMini', i:0.10, vmin:4.5, g:2, pins:{en:[2,3,4,5,6,7], in:[2,3,4,5], rl:[2,3,4,5]}},
  esp32s3:{name:'ESP32-S3', i:0.15, vmin:4.5, g:9, pins:{en:[4,5,6,7,15,16], in:[4,5,6,7], rl:[4,5,6,7]}},
  esp8266:{name:'ESP8266 NodeMCU', i:0.08, vmin:4.5, g:9, pins:{en:[5,4,0,14,12,13], in:[5,4,14,12], rl:[5,4,14,12]}},
  pico: {name:'Raspberry Pi Pico', i:0.03, vmin:2.2, g:3, pins:{en:[2,3,4,5,6,7], in:[2,3,4,5], rl:[2,3,4,5]}},
  picow:{name:'Raspberry Pi Pico W', i:0.07, vmin:2.2, g:3, pins:{en:[2,3,4,5,6,7], in:[2,3,4,5], rl:[2,3,4,5]}},
  bluepill:{name:'STM32 Blue Pill', i:0.04, vmin:4.5, g:6, pins:{en:['PA0','PA4','PA5','PA1','PA6','PA7'], in:['PA0','PA1','PA2','PA3'], rl:['PA0','PA1','PA2','PA3']}},
};
const CAR_PRESETS = {
  starter:{tr:'Başlangıç kiti', en:'Starter kit',    sub:['2 teker · L298N','2WD · L298N'], motor:'tt', driver:'l298n', bat:'li2s', board:'uno', n:2, wheel:65, chassis:300, payload:0},
  fast:   {tr:'Hızlı 4 çeker',  en:'Fast 4WD',       sub:['4 teker · TB6612','4WD · TB6612'], motor:'n20_50', driver:'tb6612', bat:'lipo2s', board:'esp32', n:4, wheel:43, chassis:180, payload:0},
  line:   {tr:'Çizgi izleyen',  en:'Line follower',  sub:['N20 · DRV8833','N20 · DRV8833'], motor:'n20_50', driver:'drv8833', bat:'lipo2s', board:'nano', n:2, wheel:43, chassis:120, payload:0},
  sumo:   {tr:'Mini sumo',      en:'Mini sumo',      sub:['N20 HP · TB6612','N20 HP · TB6612'], motor:'n20hp', driver:'tb6612', bat:'lipo2s', board:'nano', n:2, wheel:32, chassis:330, payload:0},
  rover:  {tr:'Arazi rover',    en:'Outdoor rover',  sub:['4 teker · 37 mm','4WD · 37 mm'], motor:'gm37', driver:'vnh5019', bat:'lipo3sb', board:'mega', n:4, wheel:120, chassis:1800, payload:500},
  carry:  {tr:'Yük taşıyıcı',   en:'Load carrier',   sub:['4 teker · 12 V','4WD · 12 V'], motor:'jga130', driver:'bts7960', bat:'lipo3s', board:'esp32', n:4, wheel:80, chassis:900, payload:2000},
};
const CAR_DEF = {...CAR_PRESETS.starter, slope:10, mu:0.7, crr:0.03, usable:80, preset:'starter', rpm:null, stall:null, is:null};
const CAR_KGCM = 0.0980665;   // 1 kg·cm = 0,0981 N·m
function carSanitize(x){
  const n=(v,d,lo,hi)=>{ v=parseFloat(v); return isFinite(v)?Math.min(hi,Math.max(lo,v)):d; };
  x = x && typeof x==='object' ? x : {};
  const mk=CAR_MOTORS[x.motor]?x.motor:CAR_DEF.motor, mo=CAR_MOTORS[mk], opt=(v,lo,hi)=>v==null||v===''?null:n(v,null,lo,hi);
  return {motor:mk, driver:CAR_DRIVERS[x.driver]?x.driver:CAR_DEF.driver, bat:CAR_BATS[x.bat]?x.bat:CAR_DEF.bat, board:CAR_BOARDS[x.board]?x.board:CAR_DEF.board,
    n:+x.n===4?4:2, wheel:n(x.wheel,65,20,300), chassis:n(x.chassis,300,20,50000), payload:n(x.payload,0,0,100000),
    slope:n(x.slope,10,0,45), mu:n(x.mu,0.7,0.1,1.5), crr:n(x.crr,0.03,0.005,0.3), usable:n(x.usable,80,10,100),
    rpm:opt(x.rpm,5,5000), stall:opt(x.stall,0.01,500), is:opt(x.is,0.05,100), preset:CAR_PRESETS[x.preset]?x.preset:null, _mo:mo};
}
// fast: akıllı tasarımcı için hızlı değerlendirme (kalkış eğrisi hesaplanmaz, daha az yineleme)
function carEval(x, fast){
  const P=carSanitize(x), mo={...P._mo}, dr=CAR_DRIVERS[P.driver], bt=CAR_BATS[P.bat], bd=CAR_BOARDS[P.board], n=P.n;
  if (P.rpm!=null) mo.rpm=P.rpm; if (P.stall!=null) mo.stall=P.stall; if (P.is!=null) mo.is=P.is;
  const massG=P.chassis+P.payload+n*mo.g+bt.g+dr.g+bd.g, m=massG/1000, r=P.wheel/2000, W=m*G;
  const w0n=mo.rpm*2*Math.PI/60, tsn=mo.stall*CAR_KGCM, frac=n===4?1:0.6;   // 2 çekerde ağırlığın ~%60'ı tahrikli tekerleklerde
  // Verilen tekerlek hızında (rad/s) çalışma noktası: batarya çökmesi iteratif çözülür
  const at = (w) => { let Vb=bt.v, o=null;
    for (let k=0;k<(fast?8:14);k++){ const Vm=Math.max(0,Vb-dr.drop), kk=Vm/mo.v, w0=kk*w0n, ts=kk*tsn, Is=kk*mo.is;
      const tau=w0>0?Math.max(0,ts*(1-w/w0)):0, I=w0>0&&w<w0?Math.max(0,mo.i0+(Is-mo.i0)*(1-w/w0)):0, Ib=n*I+bd.i;
      o={Vm,Vb,w0,ts,Is,tau,I,Ib}; Vb=0.5*Vb+0.5*Math.max(0.1,bt.v-Ib*bt.rint); }
    return o; };
  const trac = th => P.mu*W*Math.cos(th)*frac, resist = th => W*(P.crr*Math.cos(th)+Math.sin(th));
  // Eğimde kalıcı hız: motor doğrusaldır, gereken tork τ = F·r/n doğrudan bilinir; yalnız batarya çökmesi yinelenir
  const steady = th => { const F=resist(th), st=at(0), Fmax=Math.min(n*st.tau/r, trac(th));
    if (F>=Fmax) return {v:0, stalled:true, slip:n*st.tau/r>trac(th), F, Fmax, ...st};
    const tau=F*r/n; let Vb=bt.v, o=null;
    for (let k=0;k<12;k++){ const Vm=Math.max(0,Vb-dr.drop), kk=Vm/mo.v, w0=kk*w0n, ts=kk*tsn, Is=kk*mo.is, u=ts>0?Math.min(1,tau/ts):1;
      const I=mo.i0+Math.max(0,Is-mo.i0)*u, Ib=n*I+bd.i; o={Vm,Vb,w0,ts,Is,tau,I,Ib,w:w0*(1-u)}; Vb=0.5*Vb+0.5*Math.max(0.1,bt.v-Ib*bt.rint); }
    return {v:o.w*r, stalled:false, F, Fmax, ...o}; };
  const flat=steady(0), th=P.slope*Math.PI/180, slope=steady(th), stall=at(0);
  // En dik eğim (kapalı çözüm): tork sınırı W·(Crr·cos θ + sin θ) = F_sıkışma, çekiş sınırı tan θ = μ·pay − Crr
  const thT=Math.asin(Math.min(1,n*stall.tau/r/(W*Math.sqrt(1+P.crr*P.crr))))-Math.atan(P.crr), thM=Math.atan(Math.max(0,P.mu*frac-P.crr));
  const maxSlope=Math.max(0,Math.min(thT,thM,Math.PI/3))*180/Math.PI, slopeLimit = thM<thT ? 'traction' : 'torque';
  const Fst=n*stall.tau/r, pull=Math.max(0,Math.min(Fst,trac(0))-resist(0));
  // Düzde kalkış: hız–zaman eğrisi
  const acc={t:[],v:[]}; let v=0, t90=null; const dt=0.005;
  for (let k=0;k<=(fast?-1:1200);k++){ const t=k*dt; if (k%4===0){ acc.t.push(t); acc.v.push(v); }
    const o=at(v/r), F=Math.min(n*o.tau/r, trac(0))-resist(0); v=Math.max(0,v+F/m*dt); if (t90===null && flat.v>0 && v>=0.9*flat.v) t90=t; }
  const Ah=bt.cap/1000*P.usable/100, tmin=flat.Ib>0?Ah/flat.Ib*60:0;
  return {P, mo, dr, bt, bd, massG, m, r, flat, slope, stall, maxSlope, slopeLimit, pull, acc, t90, tmin, range:flat.v*tmin*60, a0:Math.max(0,(Math.min(Fst,trac(0))-resist(0))/m),
    net:(vv,tt)=>Math.min(n*at(vv/r).tau/r, trac(tt))-resist(tt),   // hızda ve eğimde net itici kuvvet (N): 3B sürüş bunu kullanır
    chanI:stall.Is*n/2, wheelRpm:flat.v/r*60/(2*Math.PI), overV:(flat.stalled?stall.Vm:flat.Vm)/mo.v, loss:dr.drop/bt.v, slipStart:Fst>trac(0)};
}
function carChecks(r){
  const L=[], add=(l,t,m)=>L.push({l,t,m}), P=r.P, f1=(v,d=1)=>fmt(v,d);
  if (r.flat.stalled) add('bd',wsT('Hareket edemez','Cannot move'),wsT(`Motorların sıkışma kuvveti ${f1(r.flat.Fmax)} N, yuvarlanma direnci ${f1(r.flat.F)} N. Daha güçlü motor, küçük tekerlek ya da hafif gövde gerekir.`,`Motor stall force ${f1(r.flat.Fmax)} N against ${f1(r.flat.F)} N of rolling resistance. Needs stronger motors, smaller wheels or a lighter chassis.`));
  if (P.bat==='pp3') add('bd',wsT('9 V pil motor süremez','A 9 V block cannot drive motors'),wsT(`İç direnci çok yüksek: motorlar ${f1(r.stall.Ib)} A çekmek isterken gerilim ${f1(r.stall.Vb)} V'a çöker. 18650 ya da LiPo kullan.`,`Its internal resistance is far too high: with the motors asking for ${f1(r.stall.Ib)} A the voltage collapses to ${f1(r.stall.Vb)} V. Use 18650 cells or a LiPo.`));
  if (r.bt.v>r.dr.vmax) add('bd',wsT('Sürücü bu gerilime dayanmaz','Driver cannot take this voltage'),wsT(`${r.dr.name} en fazla ${f1(r.dr.vmax)} V; batarya ${f1(r.bt.v)} V.`,`${r.dr.name} is rated ${f1(r.dr.vmax)} V max; the battery is ${f1(r.bt.v)} V.`));
  const ci=r.chanI;
  if (ci>r.dr.ipk) add('bd',wsT('Sürücü akımı yetmez','Driver current too low'),wsT(`Kalkışta ve tekerlek sıkışınca kanal başına ${f1(ci)} A çekilir; ${r.dr.name} tepe sınırı ${f1(r.dr.ipk)} A. Sürücü kapanır ya da yanar.`,`At start and when a wheel stalls each channel draws ${f1(ci)} A; ${r.dr.name} peaks at ${f1(r.dr.ipk)} A. The driver shuts down or burns.`));
  else if (ci>r.dr.ic) add('wn',wsT('Sürücü sınırda','Driver at its limit'),wsT(`Sıkışma akımı kanal başına ${f1(ci)} A, sürekli sınır ${f1(r.dr.ic)} A. Kısa kalkışlar sorun olmaz; tekerlek sıkışırsa ısınır.`,`Stall current is ${f1(ci)} A per channel, continuous limit ${f1(r.dr.ic)} A. Short starts are fine; it heats up if a wheel stays stalled.`));
  else add('ok',wsT('Sürücü akımı','Driver current'),wsT(`Sıkışmada kanal başına ${f1(ci)} A, sürekli sınırın %${fmt(ci/r.dr.ic*100)} kadarı.`,`${f1(ci)} A per channel at stall, ${fmt(ci/r.dr.ic*100)}% of the continuous limit.`));
  if (P.bat!=='pp3' && r.stall.Ib>r.bt.imax) add('wn',wsT('Batarya zorlanıyor','Battery overstressed'),wsT(`Kalkışta ${f1(r.stall.Ib)} A, bataryanın rahat verdiği ${f1(r.bt.imax)} A.`,`${f1(r.stall.Ib)} A at start; the battery comfortably gives ${f1(r.bt.imax)} A.`));
  if (P.bat!=='pp3' && r.stall.Vb<r.bd.vmin) add('wn',wsT('Kalkışta kart yeniden başlayabilir','Board may reset at start'),wsT(`Motorlar kalkarken batarya ${f1(r.stall.Vb)} V'a düşer; ${r.bd.name} için en az ${f1(r.bd.vmin)} V gerekir. Kartı ayrı regülatörden besle ya da daha güçlü batarya seç.`,`While the motors start the battery sags to ${f1(r.stall.Vb)} V; ${r.bd.name} needs at least ${f1(r.bd.vmin)} V. Power the board from a separate regulator or pick a stronger battery.`));
  if (r.overV>1.35) add('wn',wsT('Motor aşırı gerilimde','Motor over-volted'),wsT(`Motora ${f1(r.overV*r.mo.v)} V gidiyor, anma değeri ${f1(r.mo.v)} V. Hızlı gider ama fırçalar ve dişliler çabuk yıpranır.`,`The motor gets ${f1(r.overV*r.mo.v)} V against a ${f1(r.mo.v)} V rating. It runs fast but brushes and gears wear quickly.`));
  else if (r.overV<0.65) add('wn',wsT('Motor düşük gerilimde','Motor under-volted'),wsT(`Motora yalnız ${f1(r.overV*r.mo.v)} V gidiyor (anma ${f1(r.mo.v)} V): hız ve tork anma değerinin %${fmt(r.overV*100)} kadarı.`,`The motor only gets ${f1(r.overV*r.mo.v)} V (rated ${f1(r.mo.v)} V): speed and torque are ${fmt(r.overV*100)}% of nominal.`));
  if (r.loss>0.18) add('i',wsT('Sürücü kaybı yüksek','High driver loss'),wsT(`${r.dr.name} batarya geriliminin %${fmt(r.loss*100)} kadarını (${f1(r.dr.drop)} V) ısıya çevirir. TB6612FNG ya da DRV8833 ile aynı batarya daha hızlı ve uzun gider.`,`${r.dr.name} turns ${fmt(r.loss*100)}% of the battery voltage (${f1(r.dr.drop)} V) into heat. A TB6612FNG or DRV8833 goes faster and longer on the same battery.`));
  if (!r.flat.stalled){
    if (P.slope>0 && r.slope.stalled) add('bd',wsT(`${fmt(P.slope)}° eğimi çıkamaz`,`Cannot climb ${fmt(P.slope)}°`),r.slope.slip?wsT(`Tekerlekler patinaj yapar: en fazla ${f1(r.maxSlope)}° çıkar. Daha yapışkan lastik ya da 4 çeker gerekir.`,`The wheels spin: it climbs ${f1(r.maxSlope)}° at most. Needs grippier tyres or 4WD.`):wsT(`Tork yetmez: en fazla ${f1(r.maxSlope)}° çıkar. Daha yüksek redüksiyon ya da küçük tekerlek gerekir.`,`Not enough torque: it climbs ${f1(r.maxSlope)}° at most. Needs more gear reduction or smaller wheels.`));
    else if (P.slope>0) add('ok',wsT('Eğim','Slope'),wsT(`${fmt(P.slope)}° eğimi ${fmt(r.slope.v,2)} m/s hızla çıkar; sınır ${f1(r.maxSlope)}° (${r.slopeLimit==='traction'?'çekiş':'tork'} sınırlı).`,`Climbs ${fmt(P.slope)}° at ${fmt(r.slope.v,2)} m/s; limit ${f1(r.maxSlope)}° (${r.slopeLimit==='traction'?'traction':'torque'} limited).`));
    if (r.slipStart) add('i',wsT('Kalkışta patinaj','Wheel spin at start'),wsT('Motor kuvveti lastiğin tutunmasından büyük: tam gazla kalkışta tekerlekler kayar. Kodda gazı yumuşak artır (rampa).','Motor force exceeds tyre grip: the wheels slip on a full-throttle start. Ramp the throttle up in code.'));
    if (r.tmin<10) add('wn',wsT('Çalışma süresi kısa','Short runtime'),wsT(`Tam hızda ${f1(r.tmin)} dakika.`,`${f1(r.tmin)} minutes at full speed.`));
  }
  const o={bd:0,wn:1,i:2,ok:3}; L.sort((a,b)=>o[a.l]-o[b.l]); return L;
}
// carChecks ile aynı koşullar, metin üretmeden: [kritik sayısı, uyarı sayısı]. Akıllı tasarımcı binlerce birleşimi bununla eler.
function carFlags(r){
  const P=r.P, pp=P.bat==='pp3', ci=r.chanI; let nb=0, nw=0;
  if (r.flat.stalled) nb++; if (pp) nb++; if (r.bt.v>r.dr.vmax) nb++;
  if (ci>r.dr.ipk) nb++; else if (ci>r.dr.ic) nw++;
  if (!pp && r.stall.Ib>r.bt.imax) nw++; if (!pp && r.stall.Vb<r.bd.vmin) nw++;
  if (r.overV>1.35 || r.overV<0.65) nw++;
  if (!r.flat.stalled){ if (P.slope>0 && r.slope.stalled) nb++; if (r.tmin<10) nw++; }
  return [nb,nw];
}
// Akıllı tasarımcı: tüm motor × sürücü × batarya × tekerlek × çekiş birleşimlerini dener; kritik hatası olmayanları hedefe göre sıralar.
const CAR_GOALS = {speed:['En hızlı','Fastest'], climb:['En iyi tırmanan','Best climber'], endurance:['En uzun süre','Longest runtime'], carry:['En çok yük','Most payload']};
function carDesign(goal, base){
  const out=[];
  for (const motor in CAR_MOTORS) for (const driver in CAR_DRIVERS) for (const bat in CAR_BATS) for (const wheel of [43,65,80,120]) for (const n of [2,4]){
    const kv=(CAR_BATS[bat].v-CAR_DRIVERS[driver].drop)/CAR_MOTORS[motor].v;   // ucuz ön eleme: gerilim uyumsuz birleşimler denenmez
    if (bat==='pp3' || CAR_BATS[bat].v>CAR_DRIVERS[driver].vmax || kv>1.6 || kv<0.55) continue;
    const r=carEval({...base, motor, driver, bat, wheel, n, rpm:null, stall:null, is:null, preset:null}, true), [nb,nw]=carFlags(r);
    if (nb) continue;
    if (r.a0<0.8) continue;   // kalkışı çok ağır olan (redüktörsüz, dev tekerlekli) birleşimler önerilmez
    const s = goal==='speed' ? r.flat.v : goal==='climb' ? r.maxSlope*(r.flat.v>0.15?1:r.flat.v/0.15) : goal==='endurance' ? r.tmin*Math.min(1,r.flat.v/0.3) : r.pull*Math.min(1,r.flat.v/0.2);
    // eşit sonuçta gereğinden büyük sürücü seçilmesin: sürücü akım sınıfı küçük bir ceza getirir
    out.push({motor, driver, bat, wheel, n, score:s*Math.pow(0.8,nw)*(1-0.03*Math.log10(1+CAR_DRIVERS[driver].ic)), nw, r});
  }
  out.sort((a,b)=>b.score-a.score);
  const top=[], seen=new Set(); for (const o of out){ const k=o.motor; if (seen.has(k)) continue; seen.add(k); top.push({...o, r:carEval({...base, motor:o.motor, driver:o.driver, bat:o.bat, wheel:o.wheel, n:o.n, rpm:null, stall:null, is:null, preset:null})}); if (top.length===3) break; }
  return top;
}
function carCode(r){
  const P=r.P, io=r.dr.io, p=r.bd.pins[io], en=wsL()==='en', esp=P.board==='esp32';
  const head=`// HoverLab · ${r.bd.name} + ${r.dr.name} · ${P.n===4?(en?'4 motors (two per side in parallel)':'4 motor (her yanda ikisi paralel)'):(en?'2 motors':'2 motor')}
// ${en?'drive(left, right): -255 … 255. Negative = reverse.':'sur(sol, sag): -255 … 255. Eksi değer = geri.'}
// ${en?'Motor power comes from the battery through the driver; share GND with the board.':'Motor gücü bataryadan sürücüye gider; kartla GND ortak olmalı.'}
`;
  const f=en?'drive':'sur', ramp=en?'rampTo':'rampa';
  let body;
  if (io==='en') body=`const int ENA = ${p[0]}, IN1 = ${p[1]}, IN2 = ${p[2]};   // ${en?'left':'sol'}
const int ENB = ${p[3]}, IN3 = ${p[4]}, IN4 = ${p[5]};   // ${en?'right':'sağ'}

void motor(int en, int a, int b, int v) {
  digitalWrite(a, v > 0); digitalWrite(b, v < 0);
  analogWrite(en, constrain(abs(v), 0, 255));
}
void ${f}(int l, int r) { motor(ENA, IN1, IN2, l); motor(ENB, IN3, IN4, r); }

void setup() {
  for (int p : {ENA, IN1, IN2, ENB, IN3, IN4}) pinMode(p, OUTPUT);${P.driver==='tb6612'?`\n  // TB6612FNG: STBY ${en?'pin must be HIGH (tie it to VCC)':'pini HIGH olmalı (VCC\'ye bağla)'}`:''}
}`;
  else body=`const int L_A = ${p[0]}, L_B = ${p[1]};   // ${en?'left':'sol'}: ${io==='rl'?'RPWM, LPWM':'IN1, IN2'}
const int R_A = ${p[2]}, R_B = ${p[3]};   // ${en?'right':'sağ'}: ${io==='rl'?'RPWM, LPWM':'IN3, IN4'}

void motor(int a, int b, int v) {
  v = constrain(v, -255, 255);
  analogWrite(a, v > 0 ? v : 0); analogWrite(b, v < 0 ? -v : 0);
}
void ${f}(int l, int r) { motor(L_A, L_B, l); motor(R_A, R_B, r); }

void setup() {
  for (int p : {L_A, L_B, R_A, R_B}) pinMode(p, OUTPUT);${io==='rl'?`\n  // BTS7960: R_EN ${en?'and':'ve'} L_EN ${en?'pins must be HIGH':'pinleri HIGH olmalı'}`:''}
}`;
  return head+body+`

// ${en?'Soft start: avoids wheel spin and the battery sag that resets the board':'Yumuşak kalkış: patinajı ve kartı yeniden başlatan gerilim çökmesini önler'}
void ${ramp}(int target, int ms) {
  for (int v = 0; v <= target; v += 5) { ${f}(v, v); delay(ms / (target / 5 + 1)); }
}

void loop() {
  ${ramp}(255, 400);      // ${en?`forward: top speed ≈ ${fmt(r.flat.v,2)} m/s`:`ileri: en yüksek hız ≈ ${fmt(r.flat.v,2)} m/s`}
  delay(1500);
  ${f}(0, 0);   delay(400);
  ${f}(180, -180);        // ${en?'spin right':'sağa dön'}
  delay(500);
  ${f}(0, 0);   delay(1000);
}
`+(esp?`// ESP32: analogWrite ${en?'needs Arduino-ESP32 core 2.0.5 or newer.':'için Arduino-ESP32 çekirdeği 2.0.5 ya da yenisi gerekir.'}\n`:'');
}

/* ---- Tarayıcı tarafı ---- */
const CAR = {p:null, r:null, goal:'speed', dz:null};
function carLoad(){ let x=null; try{ x=JSON.parse(localStorage.getItem('hoverlab-car')); }catch(e){} CAR.p=carSanitize(x && typeof x==='object' ? x : CAR_DEF); }
function carSave(){ try{ const {_mo,...p}=CAR.p; localStorage.setItem('hoverlab-car',JSON.stringify(p)); }catch(e){} }
function carRenderCtl(){
  const P=CAR.p, L=wsL(), mo=P._mo;
  const sel=(k,label,opts)=>`<label class="field"><span class="lbl">${esc(label)}</span><select data-k="${k}">${opts.map(([v,t])=>`<option value="${v}" ${String(P[k])===String(v)?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
  $('carTitle').textContent=wsT('Robot araba hesaplayıcı','Robot car calculator');
  $('carSub').textContent=wsT('Motor, sürücü, batarya ve tekerleği seç: hız, tırmanma, çekiş, çalışma süresi ve sürücünün dayanıp dayanmayacağı hesaplanır.','Pick the motors, driver, battery and wheels: speed, climbing, traction, runtime and whether the driver survives are calculated.');
  $('carCtl').innerHTML=`<span class="lbl">${esc(wsT('Hazır tasarımlar','Presets'))}</span>
    <div class="dz-chips" id="carPresets">${Object.entries(CAR_PRESETS).map(([k,v])=>`<button type="button" data-p="${k}" aria-pressed="${P.preset===k}">${esc(v[L])} <small>${esc(v.sub[L==='en'?1:0])}</small></button>`).join('')}</div>
    <h3 class="pl-h">${esc(wsT('Elektronik','Electronics'))}</h3>
    <div class="fields">
      ${sel('board',wsT('Kart','Board'),Object.entries(CAR_BOARDS).map(([k,v])=>[k,v.name]))}
      ${sel('driver',wsT('Motor sürücü','Motor driver'),Object.entries(CAR_DRIVERS).map(([k,v])=>[k,`${v.name} · ${wsNumTxt(v.ic)} A`]))}
      ${sel('bat',wsT('Batarya','Battery'),Object.entries(CAR_BATS).map(([k,v])=>[k,v[L]]))}
      ${sel('n',wsT('Çekiş','Drive'),[[2,wsT('2 motor + sarhoş teker','2 motors + caster')],[4,wsT('4 motor (4 çeker)','4 motors (4WD)')]])}
    </div>
    <h3 class="pl-h">${esc(wsT('Motor ve tekerlek','Motor and wheel'))}</h3>
    <div class="fields">
      <label class="field" style="grid-column:1/-1"><span class="lbl">${esc(wsT('Motor','Motor'))}</span><select data-k="motor">${Object.entries(CAR_MOTORS).map(([k,v])=>`<option value="${k}" ${P.motor===k?'selected':''}>${esc(v[L])}</option>`).join('')}</select></label>
      ${wsNum('rpm',wsT('Boşta devir','No-load speed'),'rpm',P.rpm??mo.rpm,5,5,5000)}
      ${wsNum('stall',wsT('Sıkışma torku','Stall torque'),'kg·cm',P.stall??mo.stall,0.1,0.01,500)}
      ${wsNum('is',wsT('Sıkışma akımı','Stall current'),'A',P.is??mo.is,0.1,0.05,100)}
      ${wsNum('wheel',wsT('Tekerlek çapı','Wheel diameter'),'mm',P.wheel,1,20,300)}
    </div>
    <p class="hint">${esc(wsT(`Değerler ${fmt(mo.v)} V anma gerilimindeki tipik katalog değerleridir; kendi motorunun etiketindeki değerleri yazabilirsin.`,`Values are typical catalog figures at the ${fmt(mo.v)} V rating; enter the numbers from your own motor's datasheet.`))}</p>
    <h3 class="pl-h">${esc(wsT('Kütle ve zemin','Mass and ground'))}</h3>
    <div class="fields">
      ${wsNum('chassis',wsT('Şasi, tekerlekler, kablolar','Chassis, wheels, wiring'),'g',P.chassis,10,20,50000)}
      ${wsNum('payload',wsT('Yük','Payload'),'g',P.payload,10,0,100000)}
      ${wsNum('slope',wsT('Çıkılacak eğim','Slope to climb'),'°',P.slope,1,0,45)}
      ${sel('mu',wsT('Zemin','Surface'),[[0.4,wsT('Kaygan (fayans, parke)','Slippery (tile, parquet)')],[0.7,wsT('Normal (beton, halı)','Normal (concrete, carpet)')],[1,wsT('Yapışkan (kauçuk lastik)','Grippy (rubber tyres)')]])}
    </div>`;
  $('carDzTitle').textContent=wsT('Akıllı tasarımcı','Smart designer');
  $('carDzSub').textContent=wsT('Hedefini seç; şasi ağırlığın, yükün ve eğimin için tüm motor, sürücü, batarya ve tekerlek birleşimlerini deneyip en iyi 3 arabayı önerir.','Pick a goal; it tries every motor, driver, battery and wheel combination for your chassis mass, payload and slope and suggests the 3 best cars.');
  $('carGoals').innerHTML=Object.entries(CAR_GOALS).map(([k,v])=>`<button type="button" data-goal="${k}" aria-pressed="${CAR.goal===k}">${esc(v[L==='en'?1:0])}</button>`).join('');
  $('carCodeSum').textContent=wsT('Bu tasarım için Arduino kodu','Arduino code for this design'); $('carCopy').textContent=wsT('Kodu kopyala','Copy code');
}
function carUpdate(){
  if (!CAR.p) return; const r=CAR.r=carEval(CAR.p), ch=carChecks(r), rk=wsRisk(ch), L=wsL();
  const vd=$('carVerdict'); vd.className='pill '+rk.cls; vd.textContent=rk.nb?wsT(`${rk.nb} kritik`,`${rk.nb} critical`):rk.nw?wsT(`${rk.nw} uyarı`,`${rk.nw} warning(s)`):wsT('Yola hazır','Ready to roll');
  const k=(lbl,val,sub,cls='')=>`<div class="${cls}"><span class="lbl">${esc(lbl)}</span><b>${val}</b>${sub?`<small>${esc(sub)}</small>`:''}</div>`;
  const km=r.range>=1000?`${fmt(r.range/1000,1)} km`:`${fmt(r.range)} m`;
  $('carRes').innerHTML=`<div class="ms-kpi pl-kpi">
      ${k(wsT('En yüksek hız','Top speed'),`${fmt(r.flat.v,2)}<small>m/s</small>`,`${fmt(r.flat.v*3.6,1)} km/${wsT('sa','h')} · ${fmt(r.wheelRpm)} rpm`,r.flat.stalled?'bd':'')}
      ${k(wsT('Hızlanma','Acceleration'),r.t90!=null?`${fmt(r.t90,2)}<small>s</small>`:'—',wsT(`0 → %90 hız · ${fmt(r.a0,1)} m/s²`,`0 → 90% speed · ${fmt(r.a0,1)} m/s²`))}
      ${k(wsT('En dik eğim','Steepest slope'),`${fmt(r.maxSlope)}<small>°</small>`,r.slopeLimit==='traction'?wsT('çekiş sınırlı','traction limited'):wsT('tork sınırlı','torque limited'))}
      ${k(wsT('Çekme kuvveti','Pulling force'),`${fmt(r.pull/G*1000)}<small>g</small>`,`${fmt(r.pull,1)} N`)}
      ${k(wsT('Çalışma süresi','Runtime'),`${fmt(r.tmin)}<small>${esc(wsT('dk','min'))}</small>`,wsT(`tam hızda · ${fmt(r.flat.Ib,2)} A`,`at full speed · ${fmt(r.flat.Ib,2)} A`),r.tmin<10?'wn':'')}
      ${k(wsT('Menzil','Range'),km,wsT('düz zeminde','on flat ground'))}
    </div>
    <dl class="pl-facts">
      <div><dt>${esc(wsT('Toplam kütle','Total mass'))}</dt><dd>${fmt(r.massG)} g</dd></div>
      <div><dt>${esc(wsT('Motor gerilimi','Motor voltage'))}</dt><dd>${fmt(r.flat.Vm,1)} V</dd></div>
      <div><dt>${esc(wsT('Sıkışma akımı','Stall current'))}</dt><dd>${fmt(r.stall.Ib,1)} A</dd></div>
      <div><dt>${esc(wsT('Kalkışta batarya','Battery at start'))}</dt><dd>${fmt(r.stall.Vb,1)} V</dd></div>
    </dl>
    <div class="risk-bar" role="img" aria-label="${esc(wsT('Risk puanı','Risk score'))} ${rk.score}"><span class="lbl">${esc(wsT('Risk puanı','Risk score'))}</span><div><i class="${rk.cls}" style="width:${Math.max(4,rk.score)}%"></i></div><b class="mono">${rk.score}/100</b></div>
    ${wsChecksHtml(ch)}
    <p class="fine">${wsT('Hız PID\'ini denemek için <a href="#kontrol" data-go="control" data-hash="kontrol">Kontrol laboratuvarı</a>ndaki “Robot araba hızı” sistemini aç.','To try a speed PID open the “Robot car speed” system in the <a href="#kontrol" data-go="control" data-hash="kontrol">Control lab</a>.')}</p><p class="fine">${wsT('Bu hesapların arkasındaki fizik: <a href="#teori" data-go="theory" data-hash="teori" data-th-open="car">Teorik öğrenme</a>.','The physics behind these numbers: <a href="#teori" data-go="theory" data-hash="teori" data-th-open="car">Theory</a>.')}</p>`;
  $('carCode').textContent=carCode(r); carDraw(); car3dReset();
}
function carDraw(){ const r=CAR.r; if (!r || $('pageCar').hidden) return;
  wsPlot($('carAcc'),{series:[{x:r.acc.t,y:r.acc.v,color:wsSeries(0),label:wsT('hız','speed'),width:2.2}], xMin:0, xMax:Math.max(1,Math.min(6,Math.ceil((r.t90||1)*2.5))), yMin:0, yMax:Math.max(0.1,r.flat.v*1.15), nice:true, xUnit:'s', yUnit:'m/s',
    hlines:r.flat.v>0?[{y:r.flat.v,label:wsT('en yüksek hız','top speed')}]:[]}); }
function carRunDesigner(){
  const top=CAR.dz=carDesign(CAR.goal, CAR.p), L=wsL();
  $('carDzOut').innerHTML = top.length ? top.map((o,i)=>`<div class="dz-rowx"><div><b>${i+1}. ${esc(CAR_MOTORS[o.motor][L])} × ${o.n}</b>
      <span>${esc(CAR_DRIVERS[o.driver].name)} · ${esc(CAR_BATS[o.bat][L])} · ${o.wheel} mm</span>
      <span class="mono">${fmt(o.r.flat.v,2)} m/s · ${fmt(o.r.maxSlope)}° · ${fmt(o.r.tmin)} ${esc(wsT('dk','min'))} · ${fmt(o.r.pull/G*1000)} g ${esc(wsT('çekiş','pull'))}${o.nw?` · ${o.nw} ${esc(wsT('uyarı','warning(s)'))}`:''}</span></div>
      <button class="btn sm primary" type="button" data-dz="${i}">${esc(wsT('Yükle','Load'))}</button></div>`).join('')
    : `<p class="hint">${esc(wsT('Bu yük ve eğim için kritik hatasız bir birleşim yok. Yükü ya da eğimi azalt.','No combination without a critical error for this payload and slope. Reduce the payload or the slope.'))}</p>`;
}
function carShow(){ if (!CAR.p){ carLoad(); carRenderCtl(); carUpdate(); } setTimeout(carDraw,30); car3dInit(); }
function carLang(){ if (!CAR.p) return; if (CAR3.v){ CAR3.v.theme(); CAR3.key=''; } carRenderCtl(); carUpdate(); if (CAR.dz) carRunDesigner(); }
if (typeof document!=='undefined' && document.getElementById('pageCar')){
  const pg=$('pageCar');
  pg.addEventListener('change',e=>{ const k=e.target.dataset.k; if (!k) return; const P={...CAR.p, [k]:e.target.value, preset:null};
    if (k==='motor'){ P.rpm=P.stall=P.is=null; } CAR.p=carSanitize(P); if (k==='motor') carRenderCtl(); else pg.querySelectorAll('#carPresets button').forEach(b=>b.setAttribute('aria-pressed','false')); carUpdate(); carSave(); });
  pg.addEventListener('click',e=>{
    const p=e.target.closest('#carPresets [data-p]'); if (p){ CAR.p=carSanitize({...CAR.p, ...CAR_PRESETS[p.dataset.p], rpm:null, stall:null, is:null, preset:p.dataset.p}); carRenderCtl(); carUpdate(); carSave(); return; }
    const g=e.target.closest('[data-goal]'); if (g){ CAR.goal=g.dataset.goal; pg.querySelectorAll('[data-goal]').forEach(b=>b.setAttribute('aria-pressed',b===g)); carRunDesigner(); return; }
    const d=e.target.closest('[data-dz]'); if (d && CAR.dz){ const o=CAR.dz[+d.dataset.dz]; CAR.p=carSanitize({...CAR.p, motor:o.motor, driver:o.driver, bat:o.bat, wheel:o.wheel, n:o.n, rpm:null, stall:null, is:null, preset:null}); carRenderCtl(); carUpdate(); carSave(); $('araba').scrollIntoView({behavior:'smooth'}); return; }
    if (e.target.id==='carCopy') wsCopy(carCode(CAR.r), $('carCopyMsg'));
    if (e.target.id==='car3dGo'){ if (CAR3.done||CAR3.s>0&&!CAR3.run) car3dReset(); CAR3.run=true; }
    if (e.target.id==='car3dReset') car3dReset();
  });
  window.addEventListener('resize',()=>{ clearTimeout(CAR.rt); CAR.rt=setTimeout(carDraw,80); });
}

/* ---- 3B sürüş: düz yol + seçilen eğimde rampa. Hareket, hesaplayıcıyla aynı kuvvet modelinden (r.net) gelir. ---- */
const CAR3 = {v:null, g:null, car:null, wheels:[], s:0, vel:0, run:false, done:'', key:'', LF:1.5, LR:1.5, tried:false};
function car3dInit(){
  if (CAR3.tried) return; CAR3.tried=true; const host=$('car3d'); if (!host) return;
  CAR3.v=ws3dCreate(host,{ground:12, div:60, dist:1.4, yaw:-0.6, pitch:0.32, far:60});
  if (!CAR3.v){ host.hidden=true; return; }
  CAR3.g=new THREE.Group(); CAR3.v.scene.add(CAR3.g); car3dReset();
}
function car3dBuild(){
  const r=CAR.r, V=CAR3.v; if (!V || !r) return; const key=JSON.stringify([r.P.wheel,r.P.n,r.P.slope,r.P.payload>0,document.documentElement.dataset.theme||'']); if (key===CAR3.key) return; CAR3.key=key;
  ws3dClear(CAR3.g); const R=r.r, L=Math.max(0.16,R*5), Wd=Math.max(0.12,R*3.6), th=r.P.slope*Math.PI/180, LF=CAR3.LF=Math.max(1.2,L*7), LR=CAR3.LR=Math.max(1.2,L*7);
  const road=ws3dBox(LF+0.4,0.004,Wd*2.6,'--surface2'); road.position.set(LF/2-0.2,0.002,0); CAR3.g.add(road);
  if (th>0){ const ramp=ws3dBox(LR,0.012,Wd*2.6,'--sun'); ramp.rotation.z=th; ramp.position.set(LF+LR/2*Math.cos(th), LR/2*Math.sin(th)-0.006, 0); CAR3.g.add(ramp);
    const top=ws3dBox(0.5,0.012,Wd*2.6,'--surface2'); top.position.set(LF+LR*Math.cos(th)+0.25, LR*Math.sin(th)-0.006, 0); CAR3.g.add(top); }
  const car=CAR3.car=new THREE.Group(); CAR3.wheels=[];
  const body=ws3dBox(L,R*0.5,Wd,'--accent'); body.position.y=R*1.25; car.add(body);
  const bat=ws3dBox(L*0.42,R*0.5,Wd*0.6,'--ink'); bat.position.set(-L*0.12,R*1.75,0); car.add(bat);
  const brd=ws3dBox(L*0.28,R*0.16,Wd*0.5,'--good'); brd.position.set(L*0.27,R*1.6,0); car.add(brd);
  if (r.P.payload>0){ const pl=ws3dBox(L*0.36,R*0.9,Wd*0.6,'--sun'); pl.position.set(-L*0.12,R*2.45,0); car.add(pl); }
  const xs=r.P.n===4?[-L*0.32,L*0.32]:[-L*0.3];
  xs.forEach(x=>[-1,1].forEach(sd=>{ const w=new THREE.Group(), t=ws3dCyl(R,R*0.7,'--ink'); t.rotation.x=Math.PI/2; const hub=ws3dBox(R*1.5,R*0.25,R*0.72,'--sun'); w.add(t,hub); w.position.set(x,R,sd*(Wd/2+R*0.42)); car.add(w); CAR3.wheels.push(w); }));
  if (r.P.n!==4){ const c=new THREE.Mesh(new THREE.SphereGeometry(R*0.4,16,12), ws3dMat('--muted')); c.position.set(L*0.36,R*0.4,0); car.add(c); }
  CAR3.g.add(car); V.dist=Math.max(0.9,L*6);
}
function car3dReset(){ CAR3.s=0; CAR3.vel=0; CAR3.run=false; CAR3.done=''; if (CAR3.v){ car3dBuild(); car3dHud(); } }
function car3dHud(){ const el=$('car3dHud'); if (!el) return; const r=CAR.r, onRamp=CAR3.s>CAR3.LF && r.P.slope>0;
  const st = CAR3.done==='top' ? wsT('Rampayı çıktı','Climbed the ramp') : CAR3.done==='end' ? wsT('Yolun sonu','End of the road') : CAR3.done==='stall' ? wsT('Rampada kaldı: tork yetmiyor','Stuck on the ramp: not enough torque') : CAR3.done==='slip' ? wsT('Rampada patinaj yapıyor','Wheels spinning on the ramp') : CAR3.done==='nogo' ? wsT('Hareket edemiyor','Cannot move') : CAR3.run ? (onRamp?wsT('Tırmanıyor','Climbing'):wsT('Hızlanıyor','Accelerating')) : wsT('Hazır','Ready');
  el.innerHTML=`<b>${fmt(CAR3.vel,2)}<small>m/s</small></b><span>${fmt(CAR3.s,2)} m · ${esc(st)}</span>`;
  const go=$('car3dGo'); if (go){ go.textContent=CAR3.done||(!CAR3.run&&CAR3.s>0)?wsT('Yeniden sür','Drive again'):wsT('Sür','Drive'); $('car3dReset').textContent=wsT('Sıfırla','Reset'); } }
function carFrame(dt){
  const V=CAR3.v, r=CAR.r; if (!V || !r || !CAR3.car) return; const th=r.P.slope*Math.PI/180, end=CAR3.LF+(th>0?CAR3.LR:0.3);
  if (CAR3.run){ for (let k=0;k<5;k++){ const h=dt/5, on=CAR3.s>CAR3.LF&&th>0, F=r.net(CAR3.vel,on?th:0); CAR3.vel=Math.max(0,CAR3.vel+F/r.m*h); CAR3.s+=CAR3.vel*h;
      if (CAR3.vel<1e-3 && F<=0){ CAR3.run=false; CAR3.done=on?(r.slope.slip?'slip':'stall'):'nogo'; break; }
      if (CAR3.s>=end){ CAR3.s=end; CAR3.run=false; CAR3.done=th>0?'top':'end'; CAR3.vel=0; break; } }
    const spin=(CAR3.done==='slip'?3:CAR3.vel/r.r)*dt; CAR3.wheels.forEach(w=>w.rotation.z-=spin||0); car3dHud(); }
  else if (CAR3.done==='slip') CAR3.wheels.forEach(w=>w.rotation.z-=3*dt);
  const d=Math.max(0,CAR3.s-CAR3.LF), on=d>0&&th>0, c=CAR3.car;
  c.position.set(on?CAR3.LF+d*Math.cos(th):CAR3.s, on?d*Math.sin(th):0, 0); c.rotation.z=on?th:0;
  V.target.set(c.position.x, c.position.y+r.r*1.5, 0); V.render();
}
