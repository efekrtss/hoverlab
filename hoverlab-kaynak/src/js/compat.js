/* HoverLab · compat.js
 * Uygunluk paneli: parça uyumu, "uçuşa hazır mı?" listesi ve uçuş riski puanı.
 * compatEval() DOM kullanmaz; tests/ altında doğrudan çalıştırılır. Çizim kısmı yalnızca tarayıcıda devreye girer.
 * Metinler iki dilde yazılır: tl('Türkçe', 'English').
 * © 2026 HoverLab. Tüm hakları saklıdır. */
'use strict';

const tl = (tr, en) => (typeof LANG!=='undefined' && LANG==='en') ? en : tr;

/* ---- Katalog dışı bilgiler: gövde ve sürücü özellikleri ----
 * Gövde: [en büyük pervane (inç), kol sayısı]
 * Sürücü: [en az hücre, en çok hücre, 'bl' fırçasız | 'br' fırçalı, kanal sayısı] */
const FRAME_INFO = {
  '65 mm tiny whoop gövdesi':[1.25,4], '75 mm tiny whoop gövdesi':[1.6,4], 'Mikro fırçalı drone gövdesi (8520 uyumlu)':[2.3,4],
  '3D baskı gövde (PLA, ~100 mm)':[2.5,4], '2,5" toothpick gövde':[2.5,4], '3" toothpick gövde':[3,4], '3" cinewhoop gövdesi (ductlu)':[3,4],
  '3,5" cinewhoop gövdesi (ductlu)':[3.5,4], '4" mikro uzun menzil gövde':[4,4], '4" freestyle karbon gövde':[4,4], '5" freestyle karbon gövde':[5.2,4],
  '6" freestyle karbon gövde':[6,4], '7" uzun menzil karbon gövde':[7.5,4], '8" cinelifter gövde':[8,4], '10" uzun menzil gövde':[10,4],
  'X-Class 13" yarış gövdesi':[13,4], 'F450 kuadkopter gövdesi':[10,4], 'S500 gövde (iniş takımlı)':[12,4], 'Tarot 650 katlanır kuad gövde':[16,4],
  'Heksakopter gövdesi 550 mm':[10.8,6], 'F550 heksakopter gövdesi':[10,6], 'Heksa 680 katlanır gövde':[13,6], 'Tarot 680 Pro heksa gövde (katlanır)':[13,6],
  'Okta X8 gövde 1000 mm':[17,8],
};
const ESC_INFO = {
  'L9110S motor sürücü':[1,2,'br',2], 'DRV8833 motor sürücü':[1,2,'br',2], 'TB6612FNG motor sürücü':[1,3,'br',2], 'MOSFET sürücü modülü (4 kanal)':[1,2,'br',4],
  'IRF520 MOSFET modülü (tekli)':[1,3,'br',1], 'AO3400 MOSFET (tekli, SMD)':[1,2,'br',1],
  "ESC 5A 4'ü 1 arada (fırçasız whoop)":[1,1,'bl',4], "ESC 12A 4'ü 1 arada (whoop)":[1,3,'bl',4], "ESC 20A 4'ü 1 arada (20×20)":[2,4,'bl',4],
  "ESC 25A 4'ü 1 arada (20×20)":[2,6,'bl',4], "ESC 35A 4'ü 1 arada (20×20)":[2,6,'bl',4], "ESC 45A 4'ü 1 arada (30×30)":[3,6,'bl',4],
  "ESC 55A 4'ü 1 arada (30×30)":[3,6,'bl',4], "ESC 60A 4'ü 1 arada (30×30)":[3,6,'bl',4], "ESC 70A 4'ü 1 arada (30×30)":[3,6,'bl',4],
  'ESC 12A tekli':[2,3,'bl',1], 'ESC 20A tekli':[2,4,'bl',1], 'ESC 30A tekli':[2,4,'bl',1], 'ESC 40A tekli':[2,6,'bl',1], 'ESC 50A tekli':[2,6,'bl',1],
  'ESC 60A tekli (ağır yük)':[3,6,'bl',1], 'ESC 80A tekli (ağır yük)':[3,6,'bl',1], 'ESC 120A tekli (12S)':[6,14,'bl',1],
  'AIO whoop kartı (FC + ESC + alıcı)':[1,2,'bl',4], 'F411 AIO 1S whoop kartı (FC + ESC + ELRS)':[1,1,'bl',4],
  'F405 AIO kart (25,5×25,5, 20A)':[2,4,'bl',4], 'F405 yığını (FC + 55A ESC)':[3,6,'bl',4],
};

const RE = {
  brushed:/fırçalı|coreless|brushed/i, brushless:/fırçasız|brushless/i,
  imu:/mpu|imu|bmi|icm/i, fcImu:/f4|f7|h7|pixhawk|cube|aio|yığın|stack|matek|flight controller|uçuş kontrolcüsü/i,
  autopilot:/pixhawk|cube|matek|h743|ardupilot|px4/i, linuxOnly:/raspberry pi(?! pico)|jetson/i,
  wireless:/esp32|esp8266|pico w|elrs|alıcı|receiver|wifi/i, gps:/gps/i, bt:/bluetooth|hc-05/i,
  mount:/(\d+(?:[.,]\d+)?)\s*[×x]\s*(\d+(?:[.,]\d+)?)/,
};
const catByName = (()=>{ const m=new Map(); if (typeof CATALOG!=='undefined') CATALOG.forEach(it=>{ m.set(it.name,it); if (typeof trName==='function') m.set(trName(it.name),it); }); return m; })();
const origName = c => { const it=catByName.get(c.name); return it?it.name:c.name; };
function frameInfo(c){
  const n=origName(c); if (FRAME_INFO[n]) return FRAME_INFO[n];
  const arms = /hexa|heksa|f550/i.test(n)?6 : /okta|octa|x8/i.test(n)?8 : 4;
  const inch = n.match(/(\d+(?:[.,]\d+)?)\s*(?:"|″|inç|inch)/i); if (inch) return [parseFloat(inch[1].replace(',','.')), arms];
  const mm = n.match(/(\d{2,4})\s*mm/i); if (mm){ const wb=+mm[1]; return [wb*(arms===4?0.6:arms===6?0.5:0.383)/25.4, arms]; }
  return null;
}
function escInfo(c){
  const n=origName(c); if (ESC_INFO[n]) return ESC_INFO[n];
  const br=RE.brushed.test(n)||/h köprü|mosfet|l298|drv|tb6612/i.test(n), four=/4'ü 1|4in1|4 in 1|4 kanal/i.test(n);
  return [br?1:2, br?2:6, br?'br':'bl', four?4:1];
}
const mountOf = c => { const m=origName(c).match(RE.mount); return m ? parseFloat(m[1].replace(',','.')) : null; };

/* ---- Değerlendirme ----
 * perf: {full, checks} (ui.js'teki recompute sonuçları). Dönen: {empty, essentials, items, factors, score, level} */
function compatEval(S, perf){
  const comps=S.components, has=cat=>comps.filter(c=>c.cat===cat && (c.qty>0||c.pm));
  const N=S.motorCount, items=[], add=(l,pair,t,m)=>items.push({l,pair,t,m});
  if (!comps.length) return {empty:true, essentials:[], items:[], factors:[], score:0, level:'none'};
  const frames=has('frame'), motors=has('motor'), props=has('prop'), escs=has('esc'), fcs=has('fc'), bats=has('battery'), rxs=has('rx'), sens=has('sensor');
  const fcEsc=fcs.find(c=>{ const it=catByName.get(c.name); return it&&it.spec&&it.spec.esc; });
  const driver = escs[0] || fcEsc || null;
  const motorName = motors[0] ? origName(motors[0]) : '';
  const isBrushed = motors.length>0 && RE.brushed.test(motorName) && !RE.brushless.test(motorName);
  const hasImu = sens.some(c=>RE.imu.test(origName(c))) || fcs.some(c=>RE.fcImu.test(origName(c)));
  const realFc = fcs.filter(c=>!RE.linuxOnly.test(origName(c)));
  const hasLink = rxs.length>0 || fcs.some(c=>RE.wireless.test(origName(c)));
  const cnt = c => c.pm ? N : c.qty;

  /* 1) Uçuşa hazır mı? — olmazsa olmaz parçalar */
  const essentials = [
    {k:'frame', ok:frames.length>0, t:tl('Gövde','Frame')},
    {k:'motor', ok:motors.length>0, t:tl(`Motorlar (${N})`,`Motors (${N})`)},
    {k:'prop',  ok:props.length>0,  t:tl('Pervaneler','Propellers')},
    {k:'esc',   ok:!!driver,        t:tl('ESC / sürücü','ESC / driver')},
    {k:'fc',    ok:fcs.length>0,    t:tl('Uçuş kontrolcüsü','Flight controller')},
    {k:'imu',   ok:hasImu,          t:tl('IMU (jiroskop)','IMU (gyro)')},
    {k:'link',  ok:hasLink,         t:tl('Kumanda bağlantısı','Control link')},
    {k:'bat',   ok:bats.length>0,   t:tl('Batarya','Battery')},
  ];
  const missing = essentials.filter(e=>!e.ok);
  if (missing.length) add('bd', tl('Eksik parça','Missing parts'), tl('Uçuş için gerekli parçalar eksik','Parts needed for flight are missing'),
    tl(`${missing.map(e=>e.t).join(', ')} listede yok. Bunlar olmadan drone kalkamaz ya da kontrol edilemez.`,
       `${missing.map(e=>e.t).join(', ')} not in the list. Without them the drone can't take off or be controlled.`));

  /* 2) Gövde ↔ pervane ve motor sayısı */
  if (frames.length){
    const fi=frameInfo(frames[0]);
    if (!fi) add('i', tl('Gövde ↔ Pervane','Frame ↔ Prop'), tl('Gövde ölçüsü bilinmiyor','Frame size unknown'),
      tl('Özel gövdede pervane uçları arasında ve gövdeyle en az 5 mm boşluk bırak.','On a custom frame keep at least 5 mm between prop tips and the frame.'));
    else {
      const [maxP, arms]=fi, d=S.prop.d;
      if (d>maxP*1.04) add('bd', tl('Gövde ↔ Pervane','Frame ↔ Prop'), tl('Pervane gövdeye sığmıyor','Props don\'t fit the frame'),
        tl(`${fmt(d,1)}″ pervane, bu gövdenin en fazla ${fmt(maxP,1)}″ sınırını aşıyor; uçlar birbirine ya da gövdeye çarpar.`,
           `A ${fmt(d,1)}″ prop exceeds this frame's ${fmt(maxP,1)}″ limit; the tips will hit each other or the frame.`));
      else if (d<maxP*0.6) add('wn', tl('Gövde ↔ Pervane','Frame ↔ Prop'), tl('Pervane gövdeye göre küçük','Props are small for the frame'),
        tl(`Gövde ${fmt(maxP,1)}″ pervaneye kadar alıyor, seçilen ${fmt(d,1)}″. Daha büyük pervane aynı itkiyi daha az akımla verir.`,
           `The frame takes up to ${fmt(maxP,1)}″, you chose ${fmt(d,1)}″. A larger prop gives the same thrust with less current.`));
      else add('ok', tl('Gövde ↔ Pervane','Frame ↔ Prop'), tl('Pervane ölçüsü uygun','Prop size fits'),
        tl(`${fmt(d,1)}″ pervane, gövdenin ${fmt(maxP,1)}″ sınırı içinde.`, `${fmt(d,1)}″ prop is within the frame's ${fmt(maxP,1)}″ limit.`));
      if (arms!==N) add('bd', tl('Gövde ↔ Motor sayısı','Frame ↔ Motor count'), tl('Kol sayısı tutmuyor','Arm count mismatch'),
        tl(`Gövdede ${arms} motor yeri var, tasarımda ${N} motor seçili.`, `The frame has ${arms} motor mounts, the design uses ${N} motors.`));
    }
  }

  /* 3) Motor ↔ batarya gerilimi */
  if (motors.length && bats.length){
    const cells=S.bat.cells;
    if (isBrushed){
      const max2 = /7[,.]4 ?V|2s/i.test(motorName) ? 2 : 1;
      if (cells>max2) add('bd', tl('Motor ↔ Batarya','Motor ↔ Battery'), tl('Gerilim fırçalı motor için fazla','Voltage too high for brushed motors'),
        tl(`Fırçalı coreless motor ${max2}S için yapılmış, batarya ${cells}S. Motor kısa sürede yanar.`, `The brushed coreless motor is made for ${max2}S, the battery is ${cells}S. It will burn out quickly.`));
      else add('ok', tl('Motor ↔ Batarya','Motor ↔ Battery'), tl('Gerilim uygun','Voltage fits'), tl(`${cells}S, fırçalı motorun aralığında.`, `${cells}S is within the brushed motor's range.`));
    } else {
      const hint = motorName.match(/\((\d+)S\)/i);
      if (hint && cells>+hint[1]) add('bd', tl('Motor ↔ Batarya','Motor ↔ Battery'), tl('Batarya motor için yüksek gerilimli','Battery voltage too high for the motor'),
        tl(`Motor ${hint[1]}S için sarılmış, batarya ${cells}S. Devir ve akım tasarım sınırını aşar.`, `The motor is wound for ${hint[1]}S, the battery is ${cells}S. RPM and current exceed its design limits.`));
      else if (perf.full){
        const free=S.motor.kv*perf.full.V, load=perf.full.rpm/Math.max(1,free);
        const lbl=tl('Motor ↔ Pervane','Motor ↔ Prop');
        if (load<0.5) add('bd', lbl, tl('Pervane motor için çok ağır','Prop too heavy for the motor'),
          tl(`Tam gazda motor boştaki devrinin yalnızca %${fmt(load*100)}'ine çıkabiliyor; aşırı akım çeker ve ısınır. Daha küçük/az hatveli pervane ya da düşük KV'li daha büyük motor seç.`,
             `At full throttle the motor reaches only ${fmt(load*100)}% of its no-load RPM; it draws too much current and overheats. Use a smaller/lower-pitch prop or a bigger low-KV motor.`));
        else if (load<0.6) add('wn', lbl, tl('Pervane motoru zorluyor','Prop is loading the motor hard'),
          tl(`Tam gaz devri boştaki devrin %${fmt(load*100)}'i. %65–90 arası sağlıklı kabul edilir.`, `Full-throttle RPM is ${fmt(load*100)}% of no-load. 65–90% is considered healthy.`));
        else if (load>0.95) add('wn', lbl, tl('Pervane motor için küçük','Prop is small for the motor'),
          tl(`Motor tam gazda neredeyse boşta dönüyor (%${fmt(load*100)}). Motorun gücü kullanılmıyor; daha büyük pervane daha verimli olur.`,
             `The motor is almost unloaded at full throttle (${fmt(load*100)}%). Its power is wasted; a bigger prop would be more efficient.`));
        else add('ok', lbl, tl('Motor ve pervane eşleşiyor','Motor and prop are matched'),
          tl(`Tam gaz devri boştaki devrin %${fmt(load*100)}'i; sağlıklı aralıkta.`, `Full-throttle RPM is ${fmt(load*100)}% of no-load; within the healthy range.`));
      }
    }
  }

  /* 4) Sürücü ↔ motor tipi, batarya, kanal sayısı, akım */
  if (driver && motors.length){
    const [lo,hi,type,ch]=escInfo(driver), cells=S.bat.cells;
    if (isBrushed && type==='bl') add('bd', tl('ESC ↔ Motor','ESC ↔ Motor'), tl('Fırçalı motora fırçasız ESC','Brushless ESC on brushed motors'),
      tl('Fırçasız ESC üç faz üretir; fırçalı motor tek yönlü DC ister. MOSFET ya da H köprüsü sürücü kullan.', 'A brushless ESC drives three phases; a brushed motor needs plain DC. Use a MOSFET or H-bridge driver.'));
    else if (!isBrushed && type==='br') add('bd', tl('ESC ↔ Motor','ESC ↔ Motor'), tl('Fırçasız motora fırçalı sürücü','Brushed driver on brushless motors'),
      tl('Fırçasız motor üç fazlı ESC ister; MOSFET / H köprüsü onu döndüremez.', 'Brushless motors need a three-phase ESC; a MOSFET / H-bridge cannot spin them.'));
    else add('ok', tl('ESC ↔ Motor','ESC ↔ Motor'), tl('Sürücü tipi doğru','Driver type is correct'),
      isBrushed ? tl('Fırçalı motor + DC sürücü.','Brushed motor + DC driver.') : tl('Fırçasız motor + 3 fazlı ESC.','Brushless motor + 3-phase ESC.'));
    if (bats.length){
      if (cells>hi) add('bd', tl('Batarya ↔ ESC','Battery ↔ ESC'), tl('Batarya ESC için yüksek gerilimli','Battery voltage too high for the ESC'),
        tl(`Sürücü en fazla ${hi}S destekliyor, batarya ${cells}S. İlk takılışta yanabilir.`, `The driver supports up to ${hi}S, the battery is ${cells}S. It may burn on first plug-in.`));
      else if (cells<lo) add('wn', tl('Batarya ↔ ESC','Battery ↔ ESC'), tl('Batarya ESC için düşük gerilimli','Battery voltage too low for the ESC'),
        tl(`Sürücü en az ${lo}S istiyor, batarya ${cells}S. Çalışmayabilir ya da düzensiz çalışır.`, `The driver needs at least ${lo}S, the battery is ${cells}S. It may not start or may run erratically.`));
      else add('ok', tl('Batarya ↔ ESC','Battery ↔ ESC'), tl('Gerilim aralığı uygun','Voltage range fits'),
        tl(`${cells}S, sürücünün ${lo}–${hi}S aralığında.`, `${cells}S is within the driver's ${lo}–${hi}S range.`));
    }
    const channels = escs.length ? escs.reduce((a,c)=>a+escInfo(c)[3]*cnt(c),0) : 4;
    if (channels<N) add('bd', tl('ESC ↔ Motor sayısı','ESC ↔ Motor count'), tl('Sürücü kanalı yetmiyor','Not enough driver channels'),
      tl(`${N} motor var ama sürücüler toplam ${channels} motor sürebilir.`, `There are ${N} motors but the drivers can run only ${channels}.`));
    if (S.bat.esc < S.motor.imax*0.8) add('wn', tl('ESC ↔ Motor','ESC ↔ Motor'), tl('ESC akım sınıfı motordan düşük','ESC current rating below the motor'),
      tl(`Motorun sürekli akımı ${fmt(S.motor.imax,1)} A, sürücü ${fmt(S.bat.esc,1)} A. Sert manevrada sürücü ısınır.`, `The motor's continuous current is ${fmt(S.motor.imax,1)} A, the driver is ${fmt(S.bat.esc,1)} A. It will heat up in hard manoeuvres.`));
  }

  /* 5) Kontrolcü ↔ ESC yuvası, kontrolcü türü, GPS, bağlantı */
  const fcStack=realFc.find(c=>mountOf(c)), escStack=escs.find(c=>mountOf(c));
  if (fcStack && escStack){ const a=mountOf(fcStack), b=mountOf(escStack);
    if (Math.abs(a-b)>1) add('wn', tl('Kontrolcü ↔ ESC','FC ↔ ESC'), tl('Yığın ölçüleri farklı','Stack sizes differ'),
      tl(`Kontrolcü ${fmt(a,1)} mm, ESC ${fmt(b,1)} mm vida aralığında; üst üste oturmaz, ara plaka ya da ayrı montaj gerekir.`, `FC is ${fmt(a,1)} mm, ESC is ${fmt(b,1)} mm hole spacing; they won't stack without an adapter plate.`));
    else add('ok', tl('Kontrolcü ↔ ESC','FC ↔ ESC'), tl('Yığın ölçüsü uyumlu','Stack size matches'), tl(`İkisi de ${fmt(a,1)} mm.`, `Both are ${fmt(a,1)} mm.`)); }
  if (fcs.length && !realFc.length) add('wn', tl('Kontrolcü','Controller'), tl('Yalnızca Linux kart var','Only a Linux board'),
    tl('Raspberry Pi / Jetson gerçek zamanlı değildir; motorları doğrudan sürmek için ayrı bir uçuş kontrolcüsü ekle, bunu yardımcı bilgisayar olarak kullan.',
       'Raspberry Pi / Jetson are not real-time; add a separate flight controller and use this as a companion computer.'));
  if (realFc.some(c=>RE.autopilot.test(origName(c))) && !sens.some(c=>RE.gps.test(origName(c))))
    add('wn', tl('Kontrolcü ↔ GPS','FC ↔ GPS'), tl('Otopilot var, GPS yok','Autopilot without GPS'),
      tl('Eve dönüş, konum tutma ve görev uçuşu GPS olmadan çalışmaz.', 'Return-to-home, position hold and missions won\'t work without GPS.'));
  if (hasLink && rxs.length && rxs.every(c=>RE.bt.test(origName(c))))
    add('wn', tl('Kumanda bağlantısı','Control link'), tl('Bluetooth menzili kısa','Bluetooth range is short'),
      tl('Bluetooth açık alanda ~10–30 m gider; bağlantı koparsa drone kontrolsüz kalır. Failsafe ayarla ya da ELRS/ESP-NOW kullan.',
         'Bluetooth reaches ~10–30 m in the open; if the link drops the drone is uncontrolled. Set a failsafe or use ELRS/ESP-NOW.'));

  /* 6) Ağırlık dağılımı */
  const mG=totalMassG();
  if (bats.length && mG>0){ const bw=bats.reduce((a,c)=>a+(c.w||0)*cnt(c),0), f=bw/mG;
    if (f<0.15) add('wn', tl('Batarya ↔ Gövde','Battery ↔ Airframe'), tl('Batarya payı küçük','Battery share is small'),
      tl(`Batarya toplam ağırlığın %${fmt(f*100)}'i. Uçuş süresi kısa kalır; %25–40 iyi bir aralık.`, `The battery is ${fmt(f*100)}% of total weight. Flight time will be short; 25–40% is a good range.`));
    else if (f>0.5) add('wn', tl('Batarya ↔ Gövde','Battery ↔ Airframe'), tl('Batarya çok ağır','Battery is very heavy'),
      tl(`Batarya toplam ağırlığın %${fmt(f*100)}'i. Fazla kapasite kendi ağırlığını taşımaya gider; süre artmaz, manevra kötüleşir.`, `The battery is ${fmt(f*100)}% of total weight. Extra capacity just carries itself; flight time stops improving and handling suffers.`));
    else add('ok', tl('Batarya ↔ Gövde','Battery ↔ Airframe'), tl('Ağırlık dağılımı dengeli','Weight balance is good'),
      tl(`Batarya toplam ağırlığın %${fmt(f*100)}'i.`, `The battery is ${fmt(f*100)}% of total weight.`)); }
  add('i', tl('Mevzuat','Regulations'), mG<250 ? tl('250 g altı','Under 250 g') : tl('250 g ve üstü','250 g or more'),
    mG<250 ? tl('Birçok ülkede en hafif kural sınıfı; yine de yerel kuralları kontrol et.', 'The lightest rule class in many countries; still check local rules.')
           : tl('Çoğu ülkede kayıt ve pilot kuralları uygulanır (Türkiye\'de SHGM). Uçmadan önce kontrol et.', 'Most countries require registration and pilot rules for this class. Check before flying.'));

  /* 7) Performans kontrollerinden gelen risk etkenleri */
  const factors=(perf.checks||[]).filter(x=>x.l!=='ok');
  const ord={bd:0,wn:1,ok:2,i:3}; items.sort((a,b)=>ord[a.l]-ord[b.l]);
  const W={bd:22,wn:7};
  let score=[...items,...factors].reduce((a,x)=>a+(W[x.l]||0),0);
  score=Math.min(100,score);
  const level = missing.length ? 'missing' : score>=70?'vhigh' : score>=40?'high' : score>=15?'mid' : 'low';
  return {empty:false, essentials, items, factors, score, level, missing:missing.length};
}

/* ---- Tarayıcı tarafı: panel ---- */
const LEVEL_TXT = {
  low:   ()=>[tl('Düşük risk','Low risk'),        tl('Uçuşa hazır görünüyor. Yine de aşağıdaki uçuş öncesi listeyi uygula.','Looks ready to fly. Still go through the pre-flight list below.'),'ok'],
  mid:   ()=>[tl('Orta risk','Moderate risk'),    tl('Uçabilir ama uyarıları gözden geçir.','It can fly, but review the warnings.'),'wn'],
  high:  ()=>[tl('Yüksek risk','High risk'),      tl('Uçmadan önce kırmızı maddeleri düzelt.','Fix the red items before flying.'),'bd'],
  vhigh: ()=>[tl('Çok yüksek risk','Very high risk'), tl('Bu haliyle uçurma.','Don\'t fly it as it is.'),'bd'],
  missing:()=>[tl('Henüz uçamaz','Not flyable yet'), tl('Önce eksik parçaları tamamla.','Complete the missing parts first.'),'bd'],
  none:  ()=>[tl('Parça yok','No parts'), tl('Parça ekledikçe uygunluk burada hesaplanır.','Compatibility is calculated here as you add parts.'),''],
};
let CE=null, compatLastFocus=null;
function compatUpdate(){
  if (typeof document==='undefined' || !document.getElementById('compatBtn')) return;
  CE = compatEval(S, {full:R.full, checks:R.checks});
  const [lbl,,cls]=LEVEL_TXT[CE.level]();
  document.querySelectorAll('.compat-badge').forEach(b=>{ b.className='pill compat-badge '+cls; b.textContent=CE.empty?'—':lbl; });
  if (!$('compatDoc').hidden) renderCompat();
}
function renderCompat(){
  if (!CE) return;
  const [lbl,sub,cls]=LEVEL_TXT[CE.level]();
  const ic={bd:'×',wn:'!',ok:'✓',i:'i'};
  const li = x => `<li><span class="ic ${x.l}">${ic[x.l]}</span><div>${x.pair?`<em class="pair">${esc(x.pair)}</em>`:''}<b>${esc(x.t)}</b><span>${esc(x.m)}</span></div></li>`;
  const r=52, c=Math.PI*r, frac=CE.empty?0:CE.level==='missing'?1:CE.score/100;
  const nOk=CE.items.filter(x=>x.l==='ok').length, nBd=CE.items.filter(x=>x.l==='bd').length, nWn=CE.items.filter(x=>x.l==='wn').length;
  const pre = tl(['Pervaneler takılı değilken motor dönüş yönlerini ve kontrolcüdeki motor sırasını doğrula.','Kumanda kapanınca motorların durduğunu (failsafe) test et.',
      'Bataryayı tam şarj et; hücre gerilimlerini ölç.','Pervane ve motor vidalarını sık; pervane yönlerini kontrol et.','Ağırlık merkezini gövdenin ortasına getir.',
      'İlk kalkışı açık alanda, insanlardan uzakta, alçakta yap.'],
    ['With props off, check motor spin directions and motor order in the controller.','Turn off the transmitter and confirm the motors stop (failsafe).',
      'Fully charge the battery; measure cell voltages.','Tighten prop and motor screws; check prop directions.','Put the centre of gravity in the middle of the frame.',
      'Do the first take-off low, in an open area, away from people.']);
  $('compatBody').innerHTML = CE.empty ? `<p class="lead">${esc(sub)}</p>` : `
    <div class="risk">
      <svg viewBox="0 0 128 74" class="gauge" aria-hidden="true"><path d="M12 66a52 52 0 0 1 104 0" class="g-bg"/><path d="M12 66a52 52 0 0 1 104 0" class="g-fg ${cls}" style="stroke-dasharray:${c};stroke-dashoffset:${c*(1-frac)}"/></svg>
      <div><div class="risk-lbl ${cls}">${esc(lbl)}</div><div class="risk-num">${esc(tl('Risk puanı','Risk score'))} <b>${CE.level==='missing'?'—':CE.score}</b>/100</div><p>${esc(sub)}</p></div>
    </div>
    <h3>${esc(tl('Uçuşa hazır mı?','Ready to fly?'))}</h3>
    <ul class="ess">${CE.essentials.map(e=>`<li class="${e.ok?'ok':'bd'}"><span>${e.ok?'✓':'×'}</span>${esc(e.t)}</li>`).join('')}</ul>
    <h3>${esc(tl('Parça uyumu','Part compatibility'))} <span class="cnt">${nBd?`<span class="pill bd">${nBd}</span>`:''}${nWn?`<span class="pill wn">${nWn}</span>`:''}<span class="pill ok">${nOk}</span></span></h3>
    <ul class="checks">${CE.items.map(li).join('')}</ul>
    <h3>${esc(tl('Uçuş riski etkenleri','Flight risk factors'))}</h3>
    ${CE.factors.length ? `<ul class="checks">${CE.factors.map(x=>li({l:x.l,t:tt(x.t),m:tt(x.m)})).join('')}</ul>` : `<p>${esc(tl('Performans tarafında uyarı yok: itki, akım, batarya ve eğilme payı yeterli.','No performance warnings: thrust, current, battery and tilt margin are fine.'))}</p>`}
    <h3>${esc(tl('Uçuş öncesi liste','Pre-flight list'))}</h3>
    <ol class="pre">${pre.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>
    <p class="fine">${esc(tl('Puan; uyum ve performans uyarılarından hesaplanan bir tahmindir (kritik 22, uyarı 7 puan). Parça verileri tipik değerlerdir; kendi parçalarının etiketini ve üretici tablolarını esas al.',
      'The score is an estimate built from compatibility and performance warnings (critical 22, warning 7 points). Part data are typical values; trust your own parts\' labels and maker tables.'))}</p>`;
}
function openCompat(){ compatLastFocus=document.activeElement; renderCompat(); $('compatDoc').hidden=false; $('compatBack').hidden=false; document.body.classList.add('noscroll');
  requestAnimationFrame(()=>{ $('compatDoc').classList.add('open'); $('compatBack').classList.add('open'); $('compatClose').focus(); }); }
function closeCompat(){ $('compatDoc').classList.remove('open'); $('compatBack').classList.remove('open'); document.body.classList.remove('noscroll');
  setTimeout(()=>{ $('compatDoc').hidden=true; $('compatBack').hidden=true; },220); if (compatLastFocus) compatLastFocus.focus(); }
if (typeof document!=='undefined' && document.getElementById('compatBtn')){
  document.querySelectorAll('[data-open-compat]').forEach(b=>b.addEventListener('click',openCompat));
  $('compatClose').addEventListener('click',closeCompat); $('compatBack').addEventListener('click',closeCompat);
  document.addEventListener('keydown',e=>{ if(e.key==='Escape' && !$('compatDoc').hidden) closeCompat(); });
}
