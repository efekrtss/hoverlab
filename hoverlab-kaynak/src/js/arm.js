/* HoverLab · arm.js
 * Robot kol (omuz + dirsek + bilek, düşey düzlemde) hesaplayıcı.
 *   eklem torku: τ = g · Σ (kütle × eklemden yatay uzaklık)   → en kötü durum: kol yatay ve tam açık
 *   güvenlik katsayısı = servo sıkışma torku / gereken tork (hareket için en az 2 önerilir)
 *   ters kinematik (2 uzuv): cos q2 = (d² − L1² − L2²) / (2·L1·L2)
 * armEval() DOM kullanmaz; tests/ altında doğrudan çalıştırılır. © 2026 HoverLab. Tüm hakları saklıdır. */
'use strict';

// v1/t1, v2/t2: iki besleme geriliminde sıkışma torku (kg·cm); is: sıkışma akımı (A); g: gram
const ARM_SERVOS = {
  sg90:   {name:'SG90 (9 g, plastik dişli)',    en:'SG90 (9 g, plastic gears)', v1:4.8, t1:1.6, v2:6,   t2:1.8, is:0.65, g:9},
  mg90s:  {name:'MG90S (metal dişli)',          en:'MG90S (metal gears)',       v1:4.8, t1:1.8, v2:6,   t2:2.2, is:0.8,  g:14},
  mg996r: {name:'MG996R',                       en:'MG996R',                    v1:4.8, t1:9.4, v2:6,   t2:11,  is:2.5,  g:55},
  ds3218: {name:'DS3218 (20 kg)',               en:'DS3218 (20 kg)',            v1:5,   t1:17,  v2:6.8, t2:20,  is:2.3,  g:60},
  ds3235: {name:'DS3235 (35 kg)',               en:'DS3235 (35 kg)',            v1:5,   t1:29,  v2:7.4, t2:35,  is:3,    g:60},
  es08ma: {name:'ES08MA II (12 g, metal dişli)', en:'ES08MA II (12 g, metal gears)', v1:4.8, t1:1.6, v2:6, t2:2.0, is:0.7, g:12},
  mg92b:  {name:'MG92B',                        en:'MG92B',                     v1:4.8, t1:3.1, v2:6,   t2:3.5, is:1.0,  g:14},
  s3003:  {name:'Futaba S3003',                 en:'Futaba S3003',              v1:4.8, t1:3.2, v2:6,   t2:4.1, is:0.9,  g:37},
  mg995:  {name:'MG995',                        en:'MG995',                     v1:4.8, t1:8.5, v2:6,   t2:10,  is:2.0,  g:55},
  mg946r: {name:'MG946R',                       en:'MG946R',                    v1:4.8, t1:10.5,v2:6,   t2:13,  is:2.2,  g:55},
  ds3225: {name:'DS3225 (25 kg)',               en:'DS3225 (25 kg)',            v1:5,   t1:21,  v2:6.8, t2:25,  is:2.5,  g:60},
  lx16a:  {name:'LX-16A seri servo',            en:'LX-16A serial servo',       v1:6,   t1:17,  v2:7.4, t2:19.5,is:2.4,  g:52},
  ds5160: {name:'DS5160 (60 kg)',               en:'DS5160 (60 kg)',            v1:6,   t1:58,  v2:8.4, t2:65,  is:5,    g:158},
  ax12a:  {name:'Dynamixel AX-12A',             en:'Dynamixel AX-12A',          v1:9,   t1:12,  v2:12,  t2:15.3,is:1.5,  g:55},
  ds51150:{name:'DS51150 (150 kg, 12 V)',       en:'DS51150 (150 kg, 12 V)',    v1:10,  t1:130, v2:12,  t2:150, is:8,    g:300},
  nema17: {name:'NEMA 17 step motor (doğrudan)', en:'NEMA 17 stepper (direct)', v1:12,  t1:4.2, v2:24,  t2:4.2, is:1.7,  g:280},
  nema17g:{name:'NEMA 17 + 5:1 planet redüktör', en:'NEMA 17 + 5:1 planetary gearbox', v1:12, t1:19, v2:24, t2:19, is:1.7, g:450},
};
const ARM_PRESETS = {
  mini: {tr:'Mini (SG90)',     en:'Mini (SG90)',    sub:['20 cm erişim','20 cm reach'], L1:80,  L2:80,  L3:40, m1:12,  m2:10,  m3:10, payload:15,  s1:'mg90s',  s2:'sg90',   s3:'sg90',   volt:5, x:120, y:40},
  mid:  {tr:'Orta (MG996R)',   en:'Medium (MG996R)',sub:['30 cm erişim','30 cm reach'], L1:120, L2:120, L3:60, m1:60,  m2:45,  m3:30, payload:100, s1:'ds3218', s2:'mg996r', s3:'mg90s',  volt:6, x:180, y:60},
  xl:   {tr:'Dev (DS5160)',    en:'Giant (DS5160)', sub:['60 cm erişim','60 cm reach'], L1:260, L2:240, L3:100, m1:220, m2:160, m3:90, payload:300, s1:'ds5160', s2:'ds5160', s3:'ds3235', volt:7.4, x:420, y:120},
  big:  {tr:'Büyük (DS3235)',  en:'Large (DS3235)', sub:['46 cm erişim','46 cm reach'], L1:200, L2:180, L3:80, m1:150, m2:110, m3:60, payload:300, s1:'ds3235', s2:'ds3235', s3:'ds3225', volt:7.4, x:280, y:80},
};
const ARM_DEF = {...ARM_PRESETS.mid, preset:'mid'};
const ARM_KGCM = 0.0980665;
function armSanitize(x){
  const n=(v,d,lo,hi)=>{ v=parseFloat(v); return isFinite(v)?Math.min(hi,Math.max(lo,v)):d; };
  x = x && typeof x==='object' ? x : {}; const sv=(v,d)=>ARM_SERVOS[v]?v:d;
  return {L1:n(x.L1,120,20,1000), L2:n(x.L2,120,20,1000), L3:n(x.L3,60,0,500), m1:n(x.m1,60,0,5000), m2:n(x.m2,45,0,5000), m3:n(x.m3,30,0,5000), payload:n(x.payload,100,0,20000),
    s1:sv(x.s1,'ds3218'), s2:sv(x.s2,'mg996r'), s3:sv(x.s3,'mg90s'), volt:n(x.volt,6,4.8,24), x:n(x.x,180,-1500,1500), y:n(x.y,60,-1000,1500), preset:ARM_PRESETS[x.preset]?x.preset:null};
}
// Servo torku besleme gerilimine göre (iki katalog noktası arasında doğrusal; dışına taşmaz), N·m
function armServoNm(key, V){ const s=ARM_SERVOS[key], u=Math.max(0,Math.min(1,(V-s.v1)/(s.v2-s.v1))); return (s.t1+u*(s.t2-s.t1))*ARM_KGCM; }
// Verilen uzuv açılarında (yataydan, rad) eklem torkları (N·m). mp: uçtaki yük (kg)
function armTorques(P, a1, a2, a3, mp){
  const L1=P.L1/1000, L2=P.L2/1000, L3=P.L3/1000, m1=P.m1/1000, m2=P.m2/1000, m3=P.m3/1000, ms2=ARM_SERVOS[P.s2].g/1000, ms3=P.L3>0?ARM_SERVOS[P.s3].g/1000:0;
  const c1=L1*Math.cos(a1), c2=L2*Math.cos(a2), c3=L3*Math.cos(a3);
  const t3=G*(m3*c3/2+mp*c3), t2=G*(m2*c2/2+ms3*c2+m3*(c2+c3/2)+mp*(c2+c3));
  const t1=G*(m1*c1/2+ms2*c1+m2*(c1+c2/2)+ms3*(c1+c2)+m3*(c1+c2+c3/2)+mp*(c1+c2+c3));
  return [t1,t2,t3];
}
function armIK(P, x, y){ // bilek noktası hedefe (x, y) gider; tutucu yatay kalır. Dirsek yukarı çözümü.
  const xw=x-P.L3, yw=y, d2=xw*xw+yw*yw, c=(d2-P.L1*P.L1-P.L2*P.L2)/(2*P.L1*P.L2);
  if (c>1 || c<-1) return null;
  const q2=-Math.acos(c), a1=Math.atan2(yw,xw)-Math.atan2(P.L2*Math.sin(q2),P.L1+P.L2*Math.cos(q2));
  return {a1, a2:a1+q2, a3:0, q2};
}
function armEval(x){
  const P=armSanitize(x), mp=P.payload/1000, keys=[P.s1,P.s2,P.s3], cap=keys.map(k=>armServoNm(k,P.volt)), nj=P.L3>0?3:2;
  const worst=armTorques(P,0,0,0,mp), ik=armIK(P,P.x,P.y), pose=ik?armTorques(P,ik.a1,ik.a2,ik.a3,mp).map(Math.abs):null;
  const sf=worst.map((t,i)=>t>1e-9?cap[i]/t:Infinity), sfPose=pose?pose.map((t,i)=>t>1e-9?cap[i]/t:Infinity):null;
  // Tam açık kolda her eklemde güvenlik katsayısı 2 kalacak en büyük yük
  const base=armTorques(P,0,0,0,0), arms=[(P.L1+P.L2+P.L3)/1000,(P.L2+P.L3)/1000,P.L3/1000];
  let maxPay=Infinity; for (let i=0;i<nj;i++) if (arms[i]>0) maxPay=Math.min(maxPay,(cap[i]/2-base[i])/(G*arms[i]));
  const iStall=keys.slice(0,nj).reduce((a,k)=>a+ARM_SERVOS[k].is,0)+0.8;   // + taban ve tutucu servoları için pay
  return {P, nj, cap, worst, sf, ik, pose, sfPose, reach:P.L1+P.L2+P.L3, inner:Math.abs(P.L1-P.L2)+P.L3, maxPay:Math.max(0,maxPay)*1000, iStall, iSupply:Math.ceil(iStall*0.7*2)/2,
    mass:P.m1+P.m2+P.m3+ARM_SERVOS[P.s2].g+(P.L3>0?ARM_SERVOS[P.s3].g:0)};
}
function armChecks(r){
  const L=[], add=(l,t,m)=>L.push({l,t,m}), P=r.P, nm=[wsT('Omuz','Shoulder'),wsT('Dirsek','Elbow'),wsT('Bilek','Wrist')];
  for (let i=0;i<r.nj;i++){ const s=r.sf[i], need=r.worst[i]/ARM_KGCM, have=r.cap[i]/ARM_KGCM;
    if (s<1) add('bd',wsT(`${nm[i]} servosu taşıyamaz`,`${nm[i]} servo cannot hold`),wsT(`Kol yatay ve tam açıkken ${fmt(need,1)} kg·cm gerekir, servo ${fmt(have,1)} kg·cm verir. Kol düşer.`,`With the arm horizontal and fully extended it needs ${fmt(need,1)} kg·cm; the servo gives ${fmt(have,1)} kg·cm. The arm drops.`));
    else if (s<2) add('wn',wsT(`${nm[i]} servosu sınırda`,`${nm[i]} servo at its limit`),wsT(`Gereken ${fmt(need,1)} kg·cm, servo ${fmt(have,1)} kg·cm (katsayı ${fmt(s,1)}). Tutar ama yavaş ve titrek hareket eder, ısınır. En az 2 kat pay hedefle.`,`Needs ${fmt(need,1)} kg·cm, servo gives ${fmt(have,1)} kg·cm (factor ${fmt(s,1)}). It holds but moves slowly and shakily and runs hot. Aim for a factor of at least 2.`));
    else add('ok',wsT(`${nm[i]} servosu`,`${nm[i]} servo`),wsT(`Gereken ${fmt(need,1)} kg·cm, servo ${fmt(have,1)} kg·cm (katsayı ${fmt(s,1)}).`,`Needs ${fmt(need,1)} kg·cm, servo gives ${fmt(have,1)} kg·cm (factor ${fmt(s,1)}).`)); }
  [P.s1,P.s2,P.s3].slice(0,r.nj).forEach((k,i)=>{ const s=ARM_SERVOS[k];
    if (P.volt>s.v2*1.1) add('bd',wsT(`${nm[i]} servosu bu gerilime dayanmaz`,`${nm[i]} servo cannot take this voltage`),wsT(`Besleme ${fmt(P.volt,1)} V; ${s.name} en fazla ${fmt(s.v2,1)} V ile çalışır. Servo yanar.`,`Supply is ${fmt(P.volt,1)} V; ${s.en} runs on ${fmt(s.v2,1)} V at most. The servo burns.`));
    else if (P.volt<s.v1*0.9) add('wn',wsT(`${nm[i]} servosu düşük gerilimde`,`${nm[i]} servo under-volted`),wsT(`Besleme ${fmt(P.volt,1)} V; ${s.name} en az ${fmt(s.v1,1)} V ister. Torku katalog değerinin altında kalır ya da hiç çalışmaz.`,`Supply is ${fmt(P.volt,1)} V; ${s.en} wants at least ${fmt(s.v1,1)} V. Torque falls below the catalog value or it does not run at all.`)); });
  if (!r.ik) add('wn',wsT('Hedef erişim dışında','Target out of reach'),wsT(`Tutucu en fazla ${fmt(r.reach)} mm, en az ${fmt(r.inner)} mm uzağa ulaşır.`,`The gripper reaches ${fmt(r.reach)} mm at most and ${fmt(r.inner)} mm at least.`));
  add('i',wsT('Besleme','Power supply'),wsT(`Servolar birlikte zorlanınca ${fmt(r.iStall,1)} A çekebilir. Servoları Arduino'nun 5 V pininden beslememelisin: en az ${fmt(r.iSupply,1)} A verebilen ayrı bir ${fmt(P.volt,1)} V kaynak (BEC / UBEC) kullan, GND'leri birleştir.`,`Under load together the servos can draw ${fmt(r.iStall,1)} A. Do not power them from the Arduino 5 V pin: use a separate ${fmt(P.volt,1)} V supply (BEC / UBEC) rated at least ${fmt(r.iSupply,1)} A and join the grounds.`));
  const o={bd:0,wn:1,i:2,ok:3}; L.sort((a,b)=>o[a.l]-o[b.l]); return L;
}
function armCode(r){ const P=r.P, en=wsL()==='en';
  return `// HoverLab · ${en?'Robot arm: 2-link inverse kinematics + level gripper':'Robot kol: 2 uzuvlu ters kinematik + yatay tutucu'}
#include <Servo.h>

const float L1 = ${fmt0(P.L1)}, L2 = ${fmt0(P.L2)}, L3 = ${fmt0(P.L3)};   // mm
Servo ${en?'shoulder, elbow, wrist':'omuz, dirsek, bilek'};

// ${en?'Moves the gripper tip to (x, y) mm, measured from the shoulder joint. Returns false if out of reach.':'Tutucu ucunu omuz eklemine göre (x, y) mm noktasına götürür. Erişim dışındaysa false döner.'}
bool ${en?'moveTo':'git'}(float x, float y) {
  float xw = x - L3, d2 = xw * xw + y * y;
  float c = (d2 - L1 * L1 - L2 * L2) / (2 * L1 * L2);
  if (c > 1 || c < -1) return false;
  float q2 = -acos(c);                                              // ${en?'elbow up':'dirsek yukarı'}
  float a1 = atan2(y, xw) - atan2(L2 * sin(q2), L1 + L2 * cos(q2));
  float a2 = a1 + q2;
  // ${en?'Servo angles: adjust the offsets (90) and signs to how your servos are mounted':'Servo açıları: 90 ofsetlerini ve işaretleri kendi montajına göre ayarla'}
  ${en?'shoulder':'omuz'}.write(constrain(degrees(a1), 0, 180));
  ${en?'elbow':'dirsek'}.write(constrain(90 - degrees(q2), 0, 180));
  ${en?'wrist':'bilek'}.write(constrain(90 - degrees(a2), 0, 180));     // ${en?'keeps the gripper level':'tutucuyu yatay tutar'}
  return true;
}

void setup() {
  ${en?'shoulder':'omuz'}.attach(9); ${en?'elbow':'dirsek'}.attach(10); ${en?'wrist':'bilek'}.attach(11);
  ${en?'moveTo':'git'}(${fmt0(P.x)}, ${fmt0(P.y)});
}

void loop() {
  // ${en?'Example: slide along a horizontal line in small steps (smooth motion)':'Örnek: yatay bir çizgide küçük adımlarla kay (yumuşak hareket)'}
  for (float x = ${fmt0(r.reach*0.55)}; x <= ${fmt0(r.reach*0.85)}; x += 2) { ${en?'moveTo':'git'}(x, ${fmt0(P.y)}); delay(20); }
  for (float x = ${fmt0(r.reach*0.85)}; x >= ${fmt0(r.reach*0.55)}; x -= 2) { ${en?'moveTo':'git'}(x, ${fmt0(P.y)}); delay(20); }
}
`; }
const fmt0 = v => String(Math.round(v));

/* ---- Tarayıcı tarafı ---- */
const ARM = {p:null, r:null, geo:null};
function armLoad(){ let x=null; try{ x=JSON.parse(localStorage.getItem('hoverlab-arm')); }catch(e){} ARM.p=armSanitize(x && typeof x==='object' ? x : ARM_DEF); }
function armSave(){ try{ localStorage.setItem('hoverlab-arm',JSON.stringify(ARM.p)); }catch(e){} }
function armRenderCtl(){
  const P=ARM.p, L=wsL(), sv=(k,label)=>`<label class="field"><span class="lbl">${esc(label)}</span><select data-k="${k}">${Object.entries(ARM_SERVOS).map(([id,s])=>`<option value="${id}" ${P[k]===id?'selected':''}>${esc(L==='en'?s.en:s.name)} · ${fmt(armServoNm(id,P.volt)/ARM_KGCM,1)} kg·cm</option>`).join('')}</select></label>`;
  $('armTitle').textContent=wsT('Robot kol hesaplayıcı','Robot arm calculator');
  $('armSub').textContent=wsT('Uzuv boylarını, kütleleri ve servoları gir: her eklemde gereken tork, güvenlik payı, erişim alanı ve taşınabilecek yük hesaplanır.','Enter link lengths, masses and servos: required torque at each joint, safety margin, reach and payload capacity are calculated.');
  $('armCtl').innerHTML=`<span class="lbl">${esc(wsT('Hazır tasarımlar','Presets'))}</span>
    <div class="dz-chips" id="armPresets">${Object.entries(ARM_PRESETS).map(([k,v])=>`<button type="button" data-p="${k}" aria-pressed="${P.preset===k}">${esc(v[L])} <small>${esc(v.sub[L==='en'?1:0])}</small></button>`).join('')}</div>
    <h3 class="pl-h">${esc(wsT('Uzuvlar','Links'))}</h3>
    <div class="fields three">
      ${wsNum('L1',wsT('Üst kol','Upper arm'),'mm',P.L1,5,20,1000)}${wsNum('L2',wsT('Ön kol','Forearm'),'mm',P.L2,5,20,1000)}${wsNum('L3',wsT('Tutucu','Gripper'),'mm',P.L3,5,0,500)}
      ${wsNum('m1',wsT('Üst kol kütlesi','Upper arm mass'),'g',P.m1,5,0,5000)}${wsNum('m2',wsT('Ön kol kütlesi','Forearm mass'),'g',P.m2,5,0,5000)}${wsNum('m3',wsT('Tutucu kütlesi','Gripper mass'),'g',P.m3,5,0,5000)}
    </div>
    <h3 class="pl-h">${esc(wsT('Servolar ve yük','Servos and payload'))}</h3>
    <div class="fields">
      ${sv('s1',wsT('Omuz servosu','Shoulder servo'))}${sv('s2',wsT('Dirsek servosu','Elbow servo'))}${sv('s3',wsT('Bilek servosu','Wrist servo'))}
      <label class="field"><span class="lbl">${esc(wsT('Besleme gerilimi','Supply voltage'))}</span><select data-k="volt">${[5,6,7.4,8.4,12,24].map(v=>`<option value="${v}" ${P.volt===v?'selected':''}>${fmt(v,v%1?1:0)} V</option>`).join('')}</select></label>
      ${wsNum('payload',wsT('Taşınan yük','Payload'),'g',P.payload,5,0,20000)}
    </div>
    <h3 class="pl-h">${esc(wsT('Hedef nokta','Target point'))}</h3>
    <div class="fields">${wsNum('x',wsT('Yatay uzaklık','Horizontal distance'),'mm',P.x,5,-1500,1500)}${wsNum('y',wsT('Yükseklik','Height'),'mm',P.y,5,-1000,1500)}</div>
    <p class="hint">${esc(wsT('Çizimde hedefi sürükleyerek de taşıyabilirsin. Kütleler uzvun ortasında, servolar eklemde varsayılır.','You can also drag the target in the drawing. Link masses are assumed at mid-link, servos at the joints.'))}</p>`;
  $('armDzTitle').textContent=wsT('Akıllı tasarımcı','Smart designer'); $('armDzRun').textContent=wsT('Bu kol için servo öner','Suggest servos for this arm');
  $('armDzSub').textContent=wsT('Bu uzuv boyları, kütleler ve yük için her eklemde en az 2 kat pay bırakan en hafif servo takımını bulur (her besleme gerilimi için bir öneri).','Finds the lightest servo set that leaves a factor of at least 2 at every joint for these link lengths, masses and payload (one suggestion per supply voltage).');
  $('armCodeSum').textContent=wsT('Bu kol için Arduino ters kinematik kodu','Arduino inverse-kinematics code for this arm'); $('armCopy').textContent=wsT('Kodu kopyala','Copy code');
}
function armUpdate(){
  if (!ARM.p) return; const r=ARM.r=armEval(ARM.p), ch=armChecks(r), rk=wsRisk(ch), P=r.P, deg=v=>fmt(v*180/Math.PI);
  const vd=$('armVerdict'); vd.className='pill '+rk.cls; vd.textContent=rk.nb?wsT(`${rk.nb} kritik`,`${rk.nb} critical`):rk.nw?wsT(`${rk.nw} uyarı`,`${rk.nw} warning(s)`):wsT('Taşır','Holds the load');
  const k=(lbl,val,sub,cls='')=>`<div class="${cls}"><span class="lbl">${esc(lbl)}</span><b>${val}</b>${sub?`<small>${esc(sub)}</small>`:''}</div>`;
  const sc=s=>s<1?'bd':s<2?'wn':'ok', nm=[wsT('Omuz','Shoulder'),wsT('Dirsek','Elbow'),wsT('Bilek','Wrist')];
  $('armRes').innerHTML=`<div class="ms-kpi pl-kpi">
      ${[0,1,2].slice(0,r.nj).map(i=>k(wsT(`${nm[i]} torku`,`${nm[i]} torque`),`${fmt(r.worst[i]/ARM_KGCM,1)}<small>kg·cm</small>`,wsT(`pay ×${fmt(Math.min(99,r.sf[i]),1)} · bu duruşta ${r.pose?fmt(r.pose[i]/ARM_KGCM,1):'—'}`,`margin ×${fmt(Math.min(99,r.sf[i]),1)} · this pose ${r.pose?fmt(r.pose[i]/ARM_KGCM,1):'—'}`),sc(r.sf[i]))).join('')}
      ${k(wsT('Erişim','Reach'),`${fmt(r.reach)}<small>mm</small>`,wsT(`en yakın ${fmt(r.inner)} mm`,`nearest ${fmt(r.inner)} mm`))}
      ${k(wsT('Güvenli yük','Safe payload'),`${fmt(r.maxPay)}<small>g</small>`,wsT('tam açık kolda, 2 kat payla','arm fully out, factor 2'),r.maxPay<P.payload?'wn':'ok')}
      ${k(wsT('Eklem açıları','Joint angles'),r.ik?`${deg(r.ik.a1)}°<small>/ ${deg(-r.ik.q2)}°</small>`:'—',wsT('omuz / dirsek bükümü','shoulder / elbow bend'))}
    </div><div class="risk-bar" role="img" aria-label="${esc(wsT('Risk puanı','Risk score'))} ${rk.score}"><span class="lbl">${esc(wsT('Risk puanı','Risk score'))}</span><div><i class="${rk.cls}" style="width:${Math.max(4,rk.score)}%"></i></div><b class="mono">${rk.score}/100</b></div>${wsChecksHtml(ch)}<p class="fine">${wsT('Bu hesapların arkasındaki fizik: <a href="#teori" data-go="theory" data-hash="teori" data-th-open="arm">Teorik öğrenme</a>.','The physics behind these numbers: <a href="#teori" data-go="theory" data-hash="teori" data-th-open="arm">Theory</a>.')}</p>`;
  $('armCode').textContent=armCode(r); armDraw(); arm3dBuild();
}
function armDraw(){
  const r=ARM.r, cv=$('armView'); if (!r || !cv || $('pageArm').hidden) return; const {ctx,w,h}=setupCanvas(cv); if (w<10) return; ctx.clearRect(0,0,w,h);
  const P=r.P, R=r.reach, s=Math.min((w-40)/(2*R*0.78+R*0.3), (h-50)/(R*1.25)), ox=w*0.3, oy=h-40-R*0.18*s, X=x=>ox+x*s, Y=y=>oy-y*s; ARM.geo={ox,oy,s};
  const ink=cssVar('--ink'), muted=cssVar('--muted'), line=cssVar('--line'), acc=cssVar('--accent'), surf2=cssVar('--surface2'), bad=cssVar('--bad'), good=cssVar('--good');
  // erişim alanı (bilek noktasının ulaştığı halka, tutucu boyu kadar kaydırılmış)
  ctx.fillStyle=surf2; ctx.beginPath(); ctx.arc(X(P.L3),Y(0),(P.L1+P.L2)*s,Math.PI,0); ctx.arc(X(P.L3),Y(0),Math.max(1,Math.abs(P.L1-P.L2)*s),0,Math.PI,true); ctx.closePath(); ctx.fill();
  ctx.strokeStyle=line; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(10,Y(0)+R*0.18*s); ctx.lineTo(w-10,Y(0)+R*0.18*s); ctx.stroke();
  ctx.fillStyle=muted; ctx.fillRect(X(0)-14,Y(0),28,R*0.18*s);
  ctx.font='11px "JetBrains Mono", monospace'; ctx.textAlign='left'; ctx.textBaseline='top'; ctx.fillText(wsT('erişim alanı','reach envelope'),X(P.L3)+(P.L1+P.L2)*s*0.5,Y((P.L1+P.L2)*0.8));
  const ik=r.ik || {a1:Math.atan2(P.y,Math.max(1,P.x-P.L3)), a2:Math.atan2(P.y,Math.max(1,P.x-P.L3)), a3:0};
  const e={x:P.L1*Math.cos(ik.a1),y:P.L1*Math.sin(ik.a1)}, wr={x:e.x+P.L2*Math.cos(ik.a2),y:e.y+P.L2*Math.sin(ik.a2)}, tp={x:wr.x+P.L3,y:wr.y};
  ctx.lineCap='round'; ctx.strokeStyle=r.ik?ink:muted; ctx.lineWidth=9; ctx.beginPath(); ctx.moveTo(X(0),Y(0)); ctx.lineTo(X(e.x),Y(e.y)); ctx.stroke();
  ctx.lineWidth=7; ctx.beginPath(); ctx.moveTo(X(e.x),Y(e.y)); ctx.lineTo(X(wr.x),Y(wr.y)); ctx.stroke();
  if (P.L3>0){ ctx.lineWidth=5; ctx.beginPath(); ctx.moveTo(X(wr.x),Y(wr.y)); ctx.lineTo(X(tp.x),Y(tp.y)); ctx.stroke(); }
  [[0,0,0],[e.x,e.y,1],[wr.x,wr.y,2]].slice(0,r.nj).forEach(([x,y,i])=>{ const sf=r.sfPose?r.sfPose[i]:r.sf[i]; ctx.fillStyle=sf<1?bad:sf<2?cssVar('--sun'):good; ctx.strokeStyle=cssVar('--surface'); ctx.lineWidth=2; ctx.beginPath(); ctx.arc(X(x),Y(y),8,0,6.3); ctx.fill(); ctx.stroke(); });
  // hedef
  ctx.strokeStyle=r.ik?acc:bad; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(X(P.x),Y(P.y),11,0,6.3); ctx.stroke(); ctx.beginPath(); ctx.moveTo(X(P.x)-16,Y(P.y)); ctx.lineTo(X(P.x)+16,Y(P.y)); ctx.moveTo(X(P.x),Y(P.y)-16); ctx.lineTo(X(P.x),Y(P.y)+16); ctx.stroke();
  ctx.fillStyle=ink; ctx.textBaseline='bottom'; ctx.fillText(`${fmt(P.x)}, ${fmt(P.y)} mm`,Math.min(X(P.x)+14,w-90),Y(P.y)-12);
  if (P.payload>0){ ctx.fillStyle=acc; ctx.fillRect(X(tp.x)-7,Y(tp.y)+4,14,14); }
}
function armShow(){ if (!ARM.p){ armLoad(); armRenderCtl(); armUpdate(); } setTimeout(armDraw,30); arm3dInit(); }
function armLang(){ if (!ARM.p) return; if (ARM3.v){ ARM3.v.theme(); ARM3.key=''; } armRenderCtl(); armUpdate(); arm3dUi(); if (ARM.dz) armRunDesigner(); }
if (typeof document!=='undefined' && document.getElementById('pageArm')){
  const pg=$('pageArm'), cv=$('armView');
  pg.addEventListener('change',e=>{ const k=e.target.dataset.k; if (!k) return; ARM.p=armSanitize({...ARM.p,[k]:e.target.value,preset:null}); if (k==='volt') armRenderCtl(); else pg.querySelectorAll('#armPresets button').forEach(b=>b.setAttribute('aria-pressed','false')); armUpdate(); armSave(); });
  pg.addEventListener('click',e=>{ const p=e.target.closest('#armPresets [data-p]'); if (p){ ARM.p=armSanitize({...ARM.p,...ARM_PRESETS[p.dataset.p],preset:p.dataset.p}); armRenderCtl(); armUpdate(); armSave(); return; }
    if (e.target.id==='armCopy') wsCopy(armCode(ARM.r), $('armCopyMsg'));
    if (e.target.id==='arm3dDemo'){ ARM3.demo=!ARM3.demo; ARM3.t=0; arm3dUi(); }
    if (e.target.id==='armDzRun') armRunDesigner();
    const d=e.target.closest('[data-adz]'); if (d && ARM.dz){ const o=ARM.dz[+d.dataset.adz]; ARM.p=armSanitize({...ARM.p, s1:o.s1, s2:o.s2, s3:o.s3, volt:o.volt, preset:null}); armRenderCtl(); armUpdate(); armSave(); $('robotkol').scrollIntoView({behavior:'smooth'}); } });
  pg.addEventListener('input',e=>{ if (e.target.id==='arm3dYaw'){ ARM3.yaw=+e.target.value*Math.PI/180; e.target.style.setProperty('--p',((+e.target.value+180)/3.6)+'%'); $('arm3dYawOut').textContent=e.target.value+'°'; } });
  let drag=false; const mv=e=>{ if (!drag || !ARM.geo) return; const b=cv.getBoundingClientRect(), g=ARM.geo; ARM.p=armSanitize({...ARM.p, x:Math.round((e.clientX-b.left-g.ox)/g.s/5)*5, y:Math.round((g.oy-(e.clientY-b.top))/g.s/5)*5, preset:ARM.p.preset});
    pg.querySelectorAll('[data-k="x"]').forEach(i=>i.value=ARM.p.x); pg.querySelectorAll('[data-k="y"]').forEach(i=>i.value=ARM.p.y); armUpdate(); };
  cv.addEventListener('pointerdown',e=>{ drag=true; cv.setPointerCapture&&cv.setPointerCapture(e.pointerId); mv(e); });
  cv.addEventListener('pointermove',mv); ['pointerup','pointercancel'].forEach(ev=>cv.addEventListener(ev,()=>{ if (drag){ drag=false; armSave(); } }));
  window.addEventListener('resize',()=>{ clearTimeout(ARM.rt); ARM.rt=setTimeout(armDraw,80); });
}

/* ---- Akıllı tasarımcı: bu kol ve yük için her eklemde en az 2 kat pay bırakan en hafif servo takımı (besleme gerilimi başına bir öneri) ---- */
function armDesign(base){
  const P0=armSanitize(base), keys=Object.keys(ARM_SERVOS), out=[];
  for (const volt of [5,6,7.4,12]){ const ok=keys.filter(k=>volt<=ARM_SERVOS[k].v2*1.1 && volt>=ARM_SERVOS[k].v1*0.9); let best=null;
    for (const s2 of ok) for (const s3 of (P0.L3>0?ok:[ok[0]])){ const P={...P0,s2,s3,volt}, t=armTorques(P,0,0,0,P0.payload/1000);
        if (armServoNm(s2,volt)<2*t[1] || (P0.L3>0 && armServoNm(s3,volt)<2*t[2])) continue;
        for (const s1 of ok){ if (armServoNm(s1,volt)<2*t[0]) continue; const mass=ARM_SERVOS[s1].g+ARM_SERVOS[s2].g+(P0.L3>0?ARM_SERVOS[s3].g:0);
          if (!best || mass<best.mass) best={s1,s2,s3,volt,mass}; } }
    if (best) out.push({...best, r:armEval({...P0,...best})}); }
  return out.sort((a,b)=>a.mass-b.mass).slice(0,3);
}
function armRunDesigner(){
  const top=ARM.dz=armDesign(ARM.p), L=wsL(), nm=k=>L==='en'?ARM_SERVOS[k].en:ARM_SERVOS[k].name;
  $('armDzOut').innerHTML = top.length ? top.map((o,i)=>`<div class="dz-rowx"><div><b>${i+1}. ${fmt(o.volt,o.volt%1?1:0)} V · ${fmt(o.mass)} g ${esc(wsT('servo','of servos'))}</b>
      <span>${esc(nm(o.s1))} · ${esc(nm(o.s2))}${o.r.nj>2?' · '+esc(nm(o.s3)):''}</span>
      <span class="mono">${esc(wsT('pay','margin'))} ×${o.r.sf.slice(0,o.r.nj).map(v=>fmt(Math.min(99,v),1)).join(' / ×')} · ${esc(wsT('güvenli yük','safe payload'))} ${fmt(o.r.maxPay)} g</span></div>
      <button class="btn sm primary" type="button" data-adz="${i}">${esc(wsT('Yükle','Load'))}</button></div>`).join('')
    : `<p class="hint">${esc(wsT('Katalogdaki hiçbir servo takımı bu kolu 2 kat payla taşıyamıyor. Kolu kısalt, uzuvları hafiflet ya da yükü azalt.','No servo set in the catalog holds this arm with a factor of 2. Shorten the arm, lighten the links or reduce the payload.'))}</p>`;
}
/* ---- 3B görünüm: taban dönüşü dahil kolun duruşu; eklem renkleri güvenlik payını gösterir ---- */
const ARM3 = {v:null, g:null, key:'', yaw:0.5, demo:false, t:0, parts:null, tried:false};
function arm3dInit(){
  if (ARM3.tried){ arm3dUi(); return; } ARM3.tried=true; const host=$('arm3d'); if (!host) return;
  ARM3.v=ws3dCreate(host,{ground:6, div:60, dist:1, yaw:0.9, pitch:0.35, far:40});
  if (!ARM3.v){ host.hidden=true; $('arm3dCtl').hidden=true; return; }
  ARM3.g=new THREE.Group(); ARM3.v.scene.add(ARM3.g); arm3dBuild(); arm3dUi();
}
function arm3dUi(){ const b=$('arm3dDemo'); if (!b) return; b.textContent=ARM3.demo?wsT('Gösteriyi durdur','Stop demo'):wsT('Al–bırak gösterisi','Pick-and-place demo'); b.setAttribute('aria-pressed',ARM3.demo);
  $('arm3dYawLbl').textContent=wsT('Taban dönüşü','Base rotation'); }
function arm3dBuild(){
  const r=ARM.r, V=ARM3.v; if (!V || !r) return; const P=r.P, key=JSON.stringify([P.L1,P.L2,P.L3,P.payload>0,document.documentElement.dataset.theme||'']); if (key===ARM3.key) return; ARM3.key=key;
  ws3dClear(ARM3.g); const R=r.reach/1000, t=R*0.055, hb=R*0.16, yawG=new THREE.Group(); ARM3.g.add(yawG);
  const base=ws3dCyl(R*0.13,hb,'--muted',32); base.position.y=hb/2; ARM3.g.add(base);
  const l1=ws3dBox(P.L1/1000,t,t*1.3,'--ink'), l2=ws3dBox(P.L2/1000,t*0.85,t*1.1,'--ink'), l3=ws3dBox(Math.max(0.001,P.L3/1000),t*0.6,t*0.9,'--accent');
  const js=[0,1,2].map(()=>new THREE.Mesh(new THREE.SphereGeometry(t*0.95,20,14), ws3dMat('--good')));
  const pay=ws3dBox(t*1.4,t*1.4,t*1.4,'--sun'); pay.visible=P.payload>0; l3.visible=P.L3>0; js[2].visible=P.L3>0;
  const tgt=new THREE.Mesh(new THREE.TorusGeometry(t*1.3,t*0.16,8,24), ws3dMat('--accent2'));
  yawG.add(l1,l2,l3,pay,tgt,...js); ARM3.parts={yawG,l1,l2,l3,js,pay,tgt,hb,t}; V.target.set(0,hb+R*0.3,0); V.dist=Math.max(0.35,R*3.2);
}
function armFrame(dt){
  const V=ARM3.v, r=ARM.r, p=ARM3.parts; if (!V || !r || !p) return; const P=r.P; let ik=r.ik, yaw=ARM3.yaw, x=P.x, y=P.y, sf=r.sfPose||r.sf;
  if (ARM3.demo){ ARM3.t+=dt; const u=ARM3.t*0.9, R=r.reach; x=R*(0.7+0.14*Math.sin(u)); y=R*(0.14+0.14*Math.sin(u*2+1.2)); yaw=1.1*Math.sin(u*0.5); const k=armIK(P,x,y); if (k){ ik=k; sf=armTorques(P,k.a1,k.a2,0,P.payload/1000).map((tq,i)=>Math.abs(tq)>1e-9?r.cap[i]/Math.abs(tq):99); } }
  if (!ik){ const a=Math.atan2(P.y,Math.max(1,P.x-P.L3)); ik={a1:a,a2:a}; }
  const L1=P.L1/1000, L2=P.L2/1000, L3=P.L3/1000, e=[L1*Math.cos(ik.a1), p.hb+L1*Math.sin(ik.a1)], w=[e[0]+L2*Math.cos(ik.a2), e[1]+L2*Math.sin(ik.a2)];
  p.yawG.rotation.y=yaw; p.l1.position.set(e[0]/2,(p.hb+e[1])/2,0); p.l1.rotation.z=ik.a1; p.l2.position.set((e[0]+w[0])/2,(e[1]+w[1])/2,0); p.l2.rotation.z=ik.a2;
  p.l3.position.set(w[0]+L3/2,w[1],0); p.pay.position.set(w[0]+L3,w[1]-p.t*1.1,0); p.tgt.position.set(x/1000,p.hb+y/1000,0); p.tgt.rotation.y=Math.PI/2;
  [[0,p.hb],e,w].forEach((q,i)=>{ p.js[i].position.set(q[0],q[1],0); p.js[i].material.color.set(cssVar(sf[i]<1?'--bad':sf[i]<2?'--sun':'--good')); });
  V.render();
}
