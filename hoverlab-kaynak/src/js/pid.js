/* HoverLab · pid.js
 * PID ayar laboratuvarı: tek eksen simülasyonu, otomatik ayar, grafik ve ESP32 kod üretici.
 * © 2026 HoverLab. Tüm hakları saklıdır. */
'use strict';

/* ================= PID lab ================= */
const PIDOUT={pwm8:{max:255,bits:8,label:'PWM 0–255'}, pwm10:{max:1023,bits:10,label:'PWM 0–1023'}, esc:{max:1000,bits:16,label:'ESC 1000–2000 µs'}};
let PM=null, PR=null; // physical model, last result
const rad=57.29578;
function pidDefaults(){ return {kp:0,ki:0,kd:0,ref:null,hz:250,out:featuresSig().brushed?'pwm8':'esc',sp:20,dist:true,noise:true}; }
function pidModel(){
  if (!R.hov || C.massKg<=0) return null;
  const N=C.N, D=C.D, rArm=Math.max(0.56*D/Math.sin(Math.PI/N),0.72*D);
  let X=0, X2=0; for(let i=0;i<N;i++){ const x=rArm*Math.sin((i+0.5)*2*Math.PI/N); X2+=x*x; if(x>1e-6) X+=x; }
  let mMot=S.components.filter(c=>c.cat==='motor'||c.cat==='prop').reduce((a,c)=>a+(c.w||0)*compQty(c),0)/1000;
  if (mMot<=0) mMot=C.massKg*0.15;
  const mRest=Math.max(0,C.massKg-mMot);
  const I=(mMot/N)*X2 + mRest*0.046*rArm*rArm;
  const Tt=[]; for(let k=0;k<=50;k++) Tt.push(operate(k/50).Tm);
  const tau=(0.012+0.0055*S.prop.d)*(featuresSig().brushed?1.6:1);
  const dh=R.hov.d, dTdd=(Tt[Math.min(50,Math.round(dh*50)+1)]-Tt[Math.max(0,Math.round(dh*50)-1)])/(2/50);
  return {I,X,Tt,tau,dh,Th:R.hov.Tm,rArm,dTdd};
}
function TmOf(d){ const x=Math.max(0,Math.min(1,d))*50, i=Math.min(49,Math.floor(x)), f=x-i; return PM.Tt[i]*(1-f)+PM.Tt[i+1]*f; }
const STEP=0.5, GUST=1.8, TEND=3.0;
function simPID(g,o,record){
  const M=PM, fs=record?4000:1200, dt=1/fs, n=Math.round(TEND/dt), every=Math.max(1,Math.round(fs/o.hz)), cdt=every*dt, delay=Math.max(0,Math.round(0.0048*o.hz));
  const max=PIDOUT[o.out].max, Ilim=0.3*max, sp0=o.sp, bias=0.04*M.X*M.Th;
  let th=0,w=0,TL=M.Th,TR=M.Th,Iacc=0,out=0,prevOut=0,seed=987654321; const buf=[];
  const rnd=()=>{ seed=(seed*48271)%2147483647; return seed/2147483647; };
  const gauss=()=>Math.sqrt(-2*Math.log(rnd()+1e-12))*Math.cos(6.2831853*rnd());
  const rec=record?{t:[],a:[],sp:[],u:[],L:[],R:[]}:null;
  let itae=0, eff=0, satN=0, unstable=false, maxA=-1e9, t10=null, t90=null, lastOut=STEP, sse=0, sseN=0, distDev=0, hi=-1e9, lo=1e9;
  for(let k=0;k<=n;k++){
    const t=k*dt, sp=t>=STEP?sp0:0;
    if (k%every===0){
      const m={a:th*rad+(o.noise?gauss()*0.3:0), r:w*rad+(o.noise?gauss()*2:0)}; buf.push(m);
      const sm = buf.length>delay ? buf.shift() : {a:0,r:0};
      const e=sp-sm.a; Iacc=Math.max(-Ilim,Math.min(Ilim,Iacc+g.ki*e*cdt));
      out=g.kp*e+Iacc-g.kd*sm.r; eff+=Math.pow((out-prevOut)/max,2); prevOut=out;
    }
    const du=out/max, dL=M.dh+du, dR=M.dh-du; if(dL>1||dL<0||dR>1||dR<0) satN++;
    TL+=(TmOf(dL)-TL)*dt/M.tau; TR+=(TmOf(dR)-TR)*dt/M.tau;
    const dist=bias+(o.dist&&t>=GUST&&t<GUST+0.15?0.2*M.X*M.Th:0); // ağırlık merkezi kayması + rüzgâr darbesi
    const acc=((TL-TR)*M.X-dist-0.4*M.I*w)/M.I; w+=acc*dt; th+=w*dt;
    const a=th*rad, e=sp-a;
    if (Math.abs(a)>85){ unstable=true; break; }
    itae+=(t<STEP?t:t<GUST?t-STEP:t-GUST)*Math.abs(e)*dt;
    if (t>=STEP&&t<GUST){ if(a>maxA) maxA=a; if(t10===null&&a>=0.1*sp0) t10=t; if(t90===null&&a>=0.9*sp0) t90=t; if(Math.abs(e)>0.05*sp0) lastOut=t; }
    if (t>=GUST-0.3&&t<GUST){ sse+=Math.abs(e); sseN++; if(a>hi) hi=a; if(a<lo) lo=a; }
    if (t>=GUST) distDev=Math.max(distDev,Math.abs(e));
    if (record && k%40===0){ rec.t.push(t); rec.a.push(a); rec.sp.push(sp); rec.u.push(Math.max(-1.5,Math.min(1.5,du/Math.max(0.05,Math.min(M.dh,1-M.dh))))); rec.L.push(TL/M.Th); rec.R.push(TR/M.Th); }
  }
  const os=Math.max(0,(maxA-sp0)/sp0), tr=t10!==null&&t90!==null?t90-t10:null, ts=lastOut-STEP, sat=satN/n, sseV=sseN?sse/sseN:99;
  const osc = !unstable && (hi-lo)>0.25*sp0;
  const cost = unstable?1e9 : itae/sp0 + 4*Math.max(0,os-0.05) + 0.8*sat + 0.004*eff + (tr===null?5:0) + 2*sseV/sp0 + (osc?5:0);
  return {unstable,os,tr,ts,sse:sseV,distDev,sat,cost,rec,osc};
}
function pidOpt(){ return {hz:S.pid.hz,out:S.pid.out,sp:S.pid.sp,dist:true,noise:true}; }
function autoTune(){
  const M=PM, max=PIDOUT[S.pid.out].max, Kt=2*M.X*M.dTdd/max; // tork / çıkış birimi
  const wn=1/(2.5*M.tau), kp0=M.I*wn*wn/(rad*Kt), kd0=2*0.8*wn*M.I/(rad*Kt), o=pidOpt();
  let best={kp:kp0,ki:kp0,kd:kd0}, bc=simPID(best,o).cost;
  for(const a of [0.25,0.5,1,2,4]) for(const b of [0.4,1,2.5]) for(const c of [0.6,2]){
    const g={kp:kp0*a,kd:kd0*b,ki:kp0*a*c}, r=simPID(g,o).cost; if(r<bc){ bc=r; best=g; } }
  let step=1.45;
  for(let it=0;it<4;it++){ let improved=false;
    for(const p of ['kp','kd','ki']) for(const f of [step,1/step]){ const g={...best}; g[p]=best[p]*f; const r=simPID(g,o).cost; if(r<bc){ bc=r; best=g; improved=true; } }
    if(!improved) step=Math.sqrt(step); }
  return best;
}
const sig3=v=>{ if(!v) return 0; const d=Math.max(0,2-Math.floor(Math.log10(Math.abs(v)))); return +v.toFixed(Math.min(5,d)); };
let tuneT=null;
function pidUpdate(newDesign){
  if (!S.pid) S.pid=pidDefaults();
  PM=pidModel();
  $('pidNo').hidden=!!PM; $('pidBody').hidden=!PM;
  if (!PM){ $('pidNo').textContent = tt(C.massKg<=0 ? 'PID simülasyonu için önce bileşen ekle.' : 'Bu tasarım havada duramıyor (itki yetersiz); PID ayarı ancak hover mümkün olunca anlamlı.'); return; }
  if (!S.pid.ref || newDesign){
    // Otomatik ayar ~100 simülasyon sürer; arayüzü dondurmamak için bir sonraki kareye ertelenir.
    $('pidVerdict').className='pill'; $('pidVerdict').textContent=tt('Ayarlanıyor…');
    clearTimeout(tuneT); tuneT=setTimeout(()=>{ PM=pidModel(); if(!PM) return; const b=autoTune();
      S.pid.ref={kp:b.kp,ki:b.ki||b.kp*0.3,kd:b.kd}; S.pid.kp=sig3(b.kp); S.pid.ki=sig3(b.ki); S.pid.kd=sig3(b.kd); writePid(); runPid(); },50);
    return;
  }
  writePid(); runPid();
}
function runPid(){
  if (!PM) return;
  PR=simPID({kp:S.pid.kp,ki:S.pid.ki,kd:S.pid.kd},{hz:S.pid.hz,out:S.pid.out,sp:S.pid.sp,dist:S.pid.dist,noise:S.pid.noise},true);
  const r=PR, sp=S.pid.sp;
  $('pidPhys').textContent=tt(`Atalet ${LANG==='en'?PM.I.toExponential(2):PM.I.toExponential(2).replace('.',',')} kg·m² · kol ${fmt(PM.rArm*100,1)} cm · motor tepkisi ~${fmt(PM.tau*1000)} ms · hover gazı %${fmt(PM.dh*100)}`);
  let lvl='ok', txt='İyi ayar';
  if (r.unstable){ lvl='bd'; txt='Kararsız'; } else if (r.osc){ lvl='bd'; txt='Salınım yapıyor'; }
  else if (r.os>0.25){ lvl='wn'; txt='Fazla aşım'; } else if (r.tr===null||r.ts>Math.max(0.6,14*PM.tau)){ lvl='wn'; txt='Yavaş tepki'; } else if (r.sat>0.15){ lvl='wn'; txt='Motorlar doyumda'; } else if (r.sse>0.05*sp){ lvl='wn'; txt='Kalıcı hata'; }
  $('pidVerdict').className='pill '+lvl; $('pidVerdict').textContent=tt(txt);
  const m=(id,v)=>$(id).textContent=v;
  m('pmRise', r.unstable||r.tr===null?'—':fmt(r.tr*1000)+' ms');
  m('pmOs', r.unstable?'—':'%'+fmt(r.os*100));
  m('pmSettle', r.unstable||r.osc?'—':fmt(Math.max(0,r.ts)*1000)+' ms');
  m('pmSse', r.unstable?'—':fmt(r.sse,2)+'°');
  m('pmDist', r.unstable||!S.pid.dist?'—':fmt(r.distDev,1)+'°');
  $('pidAdvice').textContent = tt(advice(r,lvl));
  drawPid(); $('pidCode').textContent=genCode(); save(); pidPlay.t0=performance.now();
}
function advice(r,lvl){
  if (r.unstable) return 'Drone devriliyor. Önce Kd\'yi artır, sonra Kp\'yi yarıya indir. Döngü frekansı düşükse yükselt.';
  if (r.osc) return 'Sürekli titreşim: Kp ya da Ki fazla, veya Kd yetersiz. Kp\'yi %20–30 azalt, Kd\'yi biraz artır.';
  if (r.os>0.25) return 'Hedef açıyı geçip geri dönüyor. Kd\'yi artır ya da Kp\'yi biraz azalt.';
  if (r.tr===null||r.ts>Math.max(0.6,14*PM.tau)) return 'Hedefe yavaş ulaşıyor. Kp\'yi kademeli artır; aşım başlarsa Kd ile dengele.';
  if (r.sat>0.15) return 'Motorlar sık sık sınıra dayanıyor. Kazançları biraz azalt ya da itki payı daha yüksek bir tasarım seç.';
  if (r.sse>0.05*S.pid.sp) return 'Hedefin biraz altında kalıyor. Ki\'yi artır.';
  return 'Dengeli bir başlangıç. Gerçek drone\'da bu değerlerin %50\'siyle başla, pervanesiz test et, sonra adım adım yükselt.';
}
function writePid(){
  const p=S.pid, ref=p.ref||{kp:1,ki:1,kd:1};
  ['kp','ki','kd'].forEach(k=>{ $('g_'+k).value=p[k]; $('s_'+k).value=p[k]>0? Math.round(500+500*Math.log10(p[k]/ref[k])/1.5):0; });
  $('pidHz').value=p.hz; $('pidOut').value=p.out; $('pidSp').value=p.sp; $('pidDist').checked=p.dist; $('pidNoise').checked=p.noise;
}
['kp','ki','kd'].forEach(k=>{
  $('s_'+k).addEventListener('input',e=>{ const s=+e.target.value, ref=S.pid.ref[k]; S.pid[k]= s===0?0:sig3(ref*Math.pow(10,(s-500)/500*1.5)); $('g_'+k).value=S.pid[k]; runPid(); });
  $('g_'+k).addEventListener('input',e=>{ const v=Math.max(0,parseFloat(e.target.value)||0); S.pid[k]=v; const ref=S.pid.ref[k]; $('s_'+k).value=v>0?Math.round(500+500*Math.log10(v/ref)/1.5):0; runPid(); });
});
$('pidHz').addEventListener('change',e=>{ S.pid.hz=+e.target.value; runPid(); });
$('pidOut').addEventListener('change',e=>{ const old=PIDOUT[S.pid.out].max, nw=PIDOUT[e.target.value].max, f=nw/old; S.pid.out=e.target.value;
  ['kp','ki','kd'].forEach(k=>{ S.pid[k]=sig3(S.pid[k]*f); S.pid.ref[k]*=f; }); writePid(); runPid(); });
$('pidSp').addEventListener('change',e=>{ S.pid.sp=+e.target.value; runPid(); });
$('pidDist').addEventListener('change',e=>{ S.pid.dist=e.target.checked; runPid(); });
$('pidNoise').addEventListener('change',e=>{ S.pid.noise=e.target.checked; runPid(); });
$('pidAuto').addEventListener('click',()=>{ const b=$('pidAuto'); b.textContent=tt('Ayarlanıyor…'); b.disabled=true;
  setTimeout(()=>{ const g=autoTune(); S.pid.ref={kp:g.kp,ki:g.ki||g.kp*0.3,kd:g.kd}; S.pid.kp=sig3(g.kp); S.pid.ki=sig3(g.ki); S.pid.kd=sig3(g.kd); writePid(); runPid(); b.textContent=tt('Otomatik ayarla'); b.disabled=false; },30); });
$('pidCopy').addEventListener('click',()=>{ const t=$('pidCode').textContent, done=m=>{ $('pidCopyMsg').textContent=tt(m); setTimeout(()=>$('pidCopyMsg').textContent='',2500); };
  try{ navigator.clipboard.writeText(t).then(()=>done('Kopyalandı'),()=>{ selectCode(); done('Kodu seçtim, kopyalayabilirsin'); }); }catch(e){ selectCode(); done('Kodu seçtim, kopyalayabilirsin'); } });
function selectCode(){ const r=document.createRange(); r.selectNodeContents($('pidCode')); const s=getSelection(); s.removeAllRanges(); s.addRange(r); }

/* ---- PID chart + rear view ---- */
const pidPlay={t0:0, vis:true};
function drawPid(cursor){
  if (!PR||!PR.rec) return;
  const cv=$('pidChart'); const {ctx,w,h}=setupCanvas(cv); if(w<10) return;
  const ink=cssVar('--ink'), muted=cssVar('--muted'), line=cssVar('--line'), acc=cssVar('--accent'), acc2=cssVar('--accent2'), bad=cssVar('--bad');
  const r=PR.rec, sp=S.pid.sp, L=40, Rr=12, T=10, B=24, gap=14, pw=w-L-Rr, h1=(h-T-B-gap)*0.66, h2=(h-T-B-gap)*0.34, y2=T+h1+gap;
  const tmax=TEND, X=t=>L+t/tmax*pw;
  const aMax=Math.max(sp*1.5, Math.min(90,Math.max(...r.a.map(Math.abs))*1.1)), aMin=Math.min(-sp*0.3, Math.max(-90,Math.min(...r.a)*1.1));
  const uM=Math.min(1.5,Math.max(0.3,Math.max(...r.u.map(Math.abs))*1.25));
  const YA=a=>T+h1-(a-aMin)/(aMax-aMin)*h1, YU=u=>y2+h2/2-u/uM*(h2/2);
  ctx.font='11px "JetBrains Mono", monospace'; ctx.lineWidth=1;
  ctx.fillStyle=muted; ctx.globalAlpha=.06; ctx.fillRect(L,T,X(STEP)-L,h1); ctx.globalAlpha=1;
  if (S.pid.dist){ ctx.fillStyle=bad; ctx.globalAlpha=.08; ctx.fillRect(X(GUST),T,X(GUST+0.15)-X(GUST),h1+gap+h2); ctx.globalAlpha=1;
    ctx.fillStyle=muted; ctx.textAlign='left'; ctx.textBaseline='top'; ctx.fillText(tt('rüzgâr darbesi'),X(GUST+0.16)+4,T+2); }
  const step=aMax-aMin>60?20:aMax-aMin>25?10:5;
  for(let v=Math.ceil(aMin/step)*step; v<=aMax; v+=step){ const y=YA(v); ctx.strokeStyle=line; ctx.beginPath(); ctx.moveTo(L,y); ctx.lineTo(L+pw,y); ctx.stroke(); ctx.fillStyle=muted; ctx.textAlign='right'; ctx.textBaseline='middle'; ctx.fillText(v+'°',L-6,y); }
  ctx.strokeStyle=line; [-1,0,1].filter(u=>Math.abs(u)<=uM).forEach(u=>{ ctx.setLineDash(u?[3,3]:[]); ctx.beginPath(); ctx.moveTo(L,YU(u)); ctx.lineTo(L+pw,YU(u)); ctx.stroke(); }); ctx.setLineDash([]);
  ctx.fillStyle=muted; ctx.textAlign='right'; ctx.textBaseline='middle'; if(uM>=1) ctx.fillText(tt('sınır'),L-6,YU(1)); ctx.fillText('0',L-6,YU(0));
  ctx.textAlign='center'; ctx.textBaseline='top'; for(let t=0;t<=TEND+1e-9;t+=0.5) ctx.fillText(fmt(t,1)+' s',X(t),y2+h2+6);
  const path=(arr,Y)=>{ ctx.beginPath(); arr.forEach((v,i)=>i?ctx.lineTo(X(r.t[i]),Y(v)):ctx.moveTo(X(r.t[i]),Y(v))); ctx.stroke(); };
  ctx.lineJoin='round';
  ctx.strokeStyle=muted; ctx.setLineDash([5,4]); ctx.lineWidth=1.5; path(r.sp,YA); ctx.setLineDash([]);
  ctx.strokeStyle=acc; ctx.lineWidth=2.5; path(r.a,YA);
  ctx.strokeStyle=acc2; ctx.lineWidth=1.6; path(r.u,YU);
  ctx.fillStyle=muted; ctx.textAlign='left'; ctx.textBaseline='top'; ctx.font='600 11px "Source Sans 3", sans-serif';
  ctx.fillText(tt('Açı'),L+6,T+2); ctx.fillText(tt('Motor komutu'),L+6,y2-2);
  if (PR.unstable){ ctx.fillStyle=bad; ctx.font='600 13px "Source Sans 3", sans-serif'; ctx.textAlign='center'; ctx.fillText(tt('Kararsız: drone devrildi'), L+pw/2, T+h1/2); }
  if (cursor!=null && cursor<=r.t[r.t.length-1]){ ctx.strokeStyle=ink; ctx.globalAlpha=.35; ctx.beginPath(); ctx.moveTo(X(cursor),T); ctx.lineTo(X(cursor),y2+h2); ctx.stroke(); ctx.globalAlpha=1; }
}
function drawPidView(t){
  if (!PR||!PR.rec) return;
  const cv=$('pidView'); const {ctx,w,h}=setupCanvas(cv); if(w<10) return;
  const r=PR.rec, i=Math.min(r.t.length-1,Math.max(0,Math.round(t/0.01))), a=r.a[i], sp=r.sp[i];
  const ink=cssVar('--ink'), muted=cssVar('--muted'), acc=cssVar('--accent'), acc2=cssVar('--accent2');
  const sky=ctx.createLinearGradient(0,0,0,h); sky.addColorStop(0,cssVar('--sky-top')); sky.addColorStop(1,cssVar('--sky-hor')); ctx.fillStyle=sky; ctx.fillRect(0,0,w,h);
  ctx.fillStyle=cssVar('--ground'); ctx.fillRect(0,h*0.82,w,h*0.18);
  const cx=w/2, cy=h*0.47, span=Math.min(w*0.36,130);
  ctx.save(); ctx.translate(cx,cy); ctx.rotate(sp/rad); ctx.strokeStyle=muted; ctx.setLineDash([5,4]); ctx.lineWidth=1.5; ctx.beginPath(); ctx.moveTo(-span*1.15,0); ctx.lineTo(span*1.15,0); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
  ctx.save(); ctx.translate(cx,cy); ctx.rotate(Math.max(-1.6,Math.min(1.6,a/rad)));
  [[-span,r.L[i]],[span,r.R[i]]].forEach(([x,f])=>{ const L=Math.max(0,Math.min(70,30*f)); ctx.strokeStyle=acc2; ctx.fillStyle=acc2; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(x,-12); ctx.lineTo(x,-12-L); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x,-18-L); ctx.lineTo(x-5,-10-L); ctx.lineTo(x+5,-10-L); ctx.closePath(); ctx.fill(); });
  ctx.fillStyle=ink; ctx.fillRect(-span,-2.5,span*2,5); ctx.beginPath(); ctx.roundRect?ctx.roundRect(-22,-10,44,20,5):ctx.rect(-22,-10,44,20); ctx.fill();
  [-span,span].forEach(x=>{ ctx.fillRect(x-6,-11,12,9); ctx.fillStyle=acc; ctx.globalAlpha=.5; ctx.beginPath(); ctx.ellipse(x,-12,span*0.42,2.5,0,0,7); ctx.fill(); ctx.globalAlpha=1; ctx.fillStyle=ink; });
  ctx.restore();
  ctx.font='600 12px "JetBrains Mono", monospace'; ctx.textAlign='left'; ctx.textBaseline='top'; ctx.fillStyle=ink; ctx.fillText(`${fmt(a,1)}°`,10,10);
  ctx.fillStyle=muted; ctx.font='11px "JetBrains Mono", monospace'; ctx.fillText(tt(`hedef ${fmt(sp)}° · t=${fmt(r.t[i],2)} s`),10,28);
  ctx.textAlign='right'; ctx.fillText(tt('arkadan görünüm · 0,5× hız'),w-10,10);
}
function pidLoop(now){
  if (PR && pidPlay.vis && !$('pidBody').hidden){ const T=TEND/0.5+1, t=((now-pidPlay.t0)/1000)%T*0.5; const tt=Math.min(TEND,t); drawPidView(tt); drawPid(tt); }
  requestAnimationFrame(pidLoop);
}
if ('IntersectionObserver' in window) new IntersectionObserver(es=>{ pidPlay.vis=es[0].isIntersecting; }).observe($('pid'));
requestAnimationFrame(pidLoop);

/* ---- generated ESP32 code ---- */
const CODE_EN=[
  ['PID başlangıç kodu','PID starter code'],['(Arduino çekirdeği 3.x)','(Arduino core 3.x)'],['X düzeni','X layout'],
  ["simülasyonundan geldi. Gerçek drone'da önce bunların yarısıyla,","simulation. On the real drone start with half of these,"],
  ['PERVANESİZ test et; yönler ters çıkarsa mixer işaretlerini değiştir.','test WITHOUT PROPS; if directions are reversed, flip the mixer signs.'],
  ['Kazançlar (açı döngüsü, çıkış birimi:','Gains (angle loop, output unit:'],['Kazançlar','Gains'],['roll ve pitch','roll and pitch'],['yaw: yalnızca dönüş hızı için P','yaw: P on rotation rate only'],
  ['integral sınırı','integral limit'],['ESC sinyali (Hz)','ESC signal (Hz)'],['fırçalı motorlar için 20 kHz (duyulmaz)','20 kHz for brushed motors (inaudible)'],
  ['M1 ön-sağ, M2 arka-sağ, M3 arka-sol, M4 ön-sol. Pinleri kendi bağlantına göre değiştir.','M1 front-right, M2 rear-right, M3 rear-left, M4 front-left. Change the pins to match your wiring.'],
  ['ESP32-C3 SuperMini örneği','ESP32-C3 SuperMini example'],['// derece','// degrees'],['jiroskop sıfır hatası','gyro zero offset'],['hedefler (kumandadan gelecek)','setpoints (from your radio)'],
  ['taban gaz','base throttle'],['çekirdek 2.x: ledcSetup + ledcAttachPin','core 2.x: ledcSetup + ledcAttachPin'],['// uyandır','// wake up'],
  ['dijital alçak geçiren filtre ~44 Hz','digital low-pass filter ~44 Hz'],['jiroskop ±500 °/s','gyro ±500 °/s'],['ivmeölçer ±2 g','accelerometer ±2 g'],
  ['Kalibrasyon: drone düz ve hareketsiz olmalı','Calibration: keep the drone level and still'],['Test komutları (seri port)','Test commands (serial port)'],
  ['Tamamlayıcı filtre','Complementary filter'],['PID (D terimi doğrudan jiroskoptan: daha az gürültü)','PID (D term straight from the gyro: less noise)'],
  ['Mixer (X düzeni)','Mixer (X layout)'],['M1 ön-sağ','M1 front-right'],['M2 arka-sağ','M2 rear-right'],['M3 arka-sol','M3 rear-left'],['M4 ön-sol','M4 front-left'],
  ['"Hazir. a: arm, d: disarm, +/-: gaz"','"Ready. a: arm, d: disarm, +/-: throttle"'],
];
function genCode(){ const c=genCodeTR(); if (LANG!=='en') return c; let o=c; for (const [a,b] of CODE_EN) o=o.split(a).join(b); return o; }
function genCodeTR(){
  const p=S.pid, o=PIDOUT[p.out], esc=p.out==='esc', f=v=>(+v).toString();
  return `// HoverLab PID başlangıç kodu
// ESP32 (Arduino çekirdeği 3.x) + MPU-6050 + 4 motor, X düzeni
// Kazançlar HoverLab simülasyonundan geldi. Gerçek drone'da önce bunların yarısıyla,
// PERVANESİZ test et; yönler ters çıkarsa mixer işaretlerini değiştir.
#include <Wire.h>
#include <math.h>

// ---- Kazançlar (açı döngüsü, çıkış birimi: ${o.label}) ----
float KP = ${f(p.kp)}, KI = ${f(p.ki)}, KD = ${f(p.kd)};   // roll ve pitch
float KP_YAW = ${f(sig3(p.kp*0.5))};                             // yaw: yalnızca dönüş hızı için P
const float I_LIMIT = ${Math.round(0.3*o.max)};                          // integral sınırı

const int LOOP_HZ = ${p.hz};
${esc
? `const int PWM_FREQ = 400;          // ESC sinyali (Hz)
const int PWM_BITS = 16;
const int OUT_MIN = 1000, OUT_MAX = 2000;   // µs`
: `const int PWM_FREQ = 20000;        // fırçalı motorlar için 20 kHz (duyulmaz)
const int PWM_BITS = ${o.bits};
const int OUT_MIN = 0, OUT_MAX = ${o.max};`}
// M1 ön-sağ, M2 arka-sağ, M3 arka-sol, M4 ön-sol. Pinleri kendi bağlantına göre değiştir.
const int MOTOR_PIN[4] = {2, 3, 4, 5};
const int SDA_PIN = 8, SCL_PIN = 9;          // ESP32-C3 SuperMini örneği
const uint8_t MPU = 0x68;

float roll = 0, pitch = 0;                   // derece
float bias[3] = {0, 0, 0};                   // jiroskop sıfır hatası
float iRoll = 0, iPitch = 0;
float spRoll = 0, spPitch = 0, spYaw = 0;    // hedefler (kumandadan gelecek)
int   throttle = OUT_MIN;                    // taban gaz
bool  armed = false;
unsigned long lastUs = 0;

void mpuWrite(uint8_t reg, uint8_t val) {
  Wire.beginTransmission(MPU); Wire.write(reg); Wire.write(val); Wire.endTransmission();
}

void mpuRead(float &ax, float &ay, float &az, float &gx, float &gy, float &gz) {
  Wire.beginTransmission(MPU); Wire.write(0x3B); Wire.endTransmission(false);
  Wire.requestFrom(MPU, (uint8_t)14);
  int16_t v[7];
  for (int i = 0; i < 7; i++) { int hi = Wire.read(), lo = Wire.read(); v[i] = (int16_t)((hi << 8) | lo); }
  ax = v[0] / 16384.0; ay = v[1] / 16384.0; az = v[2] / 16384.0;   // ±2 g
  gx = v[4] / 65.5 - bias[0]; gy = v[5] / 65.5 - bias[1]; gz = v[6] / 65.5 - bias[2];  // ±500 °/s
}

void writeMotor(int i, float value) {
  value = constrain(value, (float)OUT_MIN, (float)OUT_MAX);
${esc
? `  uint32_t duty = (uint32_t)(value * ((1 << PWM_BITS) - 1) / (1000000.0 / PWM_FREQ));
  ledcWrite(MOTOR_PIN[i], duty);`
: `  ledcWrite(MOTOR_PIN[i], (uint32_t)value);`}
}

void setup() {
  Serial.begin(115200);
  for (int i = 0; i < 4; i++) {
    ledcAttach(MOTOR_PIN[i], PWM_FREQ, PWM_BITS);   // çekirdek 2.x: ledcSetup + ledcAttachPin
    writeMotor(i, OUT_MIN);
  }
  Wire.begin(SDA_PIN, SCL_PIN);
  Wire.setClock(400000);
  mpuWrite(0x6B, 0x00);   // uyandır
  mpuWrite(0x1A, 0x03);   // dijital alçak geçiren filtre ~44 Hz
  mpuWrite(0x1B, 0x08);   // jiroskop ±500 °/s
  mpuWrite(0x1C, 0x00);   // ivmeölçer ±2 g
  delay(100);

  // Kalibrasyon: drone düz ve hareketsiz olmalı
  float ax, ay, az, gx, gy, gz, s[3] = {0, 0, 0};
  for (int i = 0; i < 1000; i++) { mpuRead(ax, ay, az, gx, gy, gz); s[0] += gx; s[1] += gy; s[2] += gz; delay(2); }
  for (int k = 0; k < 3; k++) bias[k] = s[k] / 1000.0;
  Serial.println("Hazir. a: arm, d: disarm, +/-: gaz");
  lastUs = micros();
}

void loop() {
  // Test komutları (seri port)
  if (Serial.available()) {
    char c = Serial.read();
    if (c == 'a') armed = true;
    if (c == 'd') { armed = false; throttle = OUT_MIN; }
    if (c == '+') throttle = min(throttle + (OUT_MAX - OUT_MIN) / 50, OUT_MAX);
    if (c == '-') throttle = max(throttle - (OUT_MAX - OUT_MIN) / 50, OUT_MIN);
  }

  unsigned long now = micros();
  if (now - lastUs < 1000000UL / LOOP_HZ) return;
  float dt = (now - lastUs) / 1000000.0;
  lastUs = now;

  float ax, ay, az, gx, gy, gz;
  mpuRead(ax, ay, az, gx, gy, gz);

  // Tamamlayıcı filtre
  float rollAcc  = atan2(ay, az) * 57.2958;
  float pitchAcc = atan2(-ax, sqrt(ay * ay + az * az)) * 57.2958;
  roll  = 0.98 * (roll  + gx * dt) + 0.02 * rollAcc;
  pitch = 0.98 * (pitch + gy * dt) + 0.02 * pitchAcc;

  if (!armed || throttle <= OUT_MIN + (OUT_MAX - OUT_MIN) / 20) {
    for (int i = 0; i < 4; i++) writeMotor(i, OUT_MIN);
    iRoll = iPitch = 0;
    return;
  }

  // PID (D terimi doğrudan jiroskoptan: daha az gürültü)
  float eR = spRoll - roll, eP = spPitch - pitch;
  iRoll  = constrain(iRoll  + KI * eR * dt, -I_LIMIT, I_LIMIT);
  iPitch = constrain(iPitch + KI * eP * dt, -I_LIMIT, I_LIMIT);
  float outR = KP * eR + iRoll  - KD * gx;
  float outP = KP * eP + iPitch - KD * gy;
  float outY = KP_YAW * (spYaw - gz);

  // Mixer (X düzeni)
  writeMotor(0, throttle - outR + outP + outY);   // M1 ön-sağ
  writeMotor(1, throttle - outR - outP - outY);   // M2 arka-sağ
  writeMotor(2, throttle + outR - outP + outY);   // M3 arka-sol
  writeMotor(3, throttle + outR + outP - outY);   // M4 ön-sol
}
`;
}

/* ---- "PID nedir?" açılır paneli ---- */
function drawMinis(){
  const cvs=[...document.querySelectorAll('#pidDoc [data-lang="'+LANG+'"] canvas[data-mini]')];
  if (!PM || !S.pid){ cvs.forEach(cv=>{ const {ctx,w,h}=setupCanvas(cv); ctx.clearRect(0,0,w,h); ctx.fillStyle=cssVar('--muted'); ctx.font='12px "Source Sans 3", sans-serif'; ctx.textAlign='center'; ctx.fillText(tt('PID simülasyonu için önce bileşen ekle.'),w/2,h/2); }); return; }
  const p=S.pid, o={hz:p.hz,out:p.out,sp:p.sp,dist:p.dist,noise:p.noise};
  const V={P:{kp:p.kp,ki:0,kd:0}, PD:{kp:p.kp,ki:0,kd:p.kd}, PID:{kp:p.kp,ki:p.ki,kd:p.kd}};
  const col={P:cssVar('--warn'),PD:cssVar('--accent2'),PID:cssVar('--accent')};
  cvs.forEach(cv=>{
    const k=cv.dataset.mini, r=simPID(V[k],o,true).rec, {ctx,w,h}=setupCanvas(cv); if(!r||w<10) return;
    const line=cssVar('--line'), muted=cssVar('--muted'), L=30, Rr=6, Tp=8, B=18, pw=w-L-Rr, ph=h-Tp-B;
    const aMax=Math.max(p.sp*1.6, ...r.a.map(Math.abs).slice(0,400).map(v=>Math.min(v,90))), aMin=Math.min(-p.sp*0.25, Math.max(-90,Math.min(...r.a)));
    const X=t=>L+t/TEND*pw, Y=a=>Tp+ph-(Math.max(aMin,Math.min(aMax,a))-aMin)/(aMax-aMin)*ph;
    ctx.clearRect(0,0,w,h); ctx.strokeStyle=line; ctx.lineWidth=1;
    [0,p.sp].forEach(v=>{ ctx.beginPath(); ctx.moveTo(L,Y(v)); ctx.lineTo(L+pw,Y(v)); ctx.stroke(); });
    ctx.fillStyle=muted; ctx.font='10px "JetBrains Mono", monospace'; ctx.textAlign='right'; ctx.textBaseline='middle'; ctx.fillText(p.sp+'°',L-4,Y(p.sp)); ctx.fillText('0°',L-4,Y(0));
    ctx.textAlign='center'; ctx.textBaseline='top'; [0,1,2,3].forEach(t=>ctx.fillText(t+' s',X(t),Tp+ph+4));
    ctx.setLineDash([4,3]); ctx.strokeStyle=muted; ctx.beginPath(); r.sp.forEach((v,i)=>i?ctx.lineTo(X(r.t[i]),Y(v)):ctx.moveTo(X(r.t[i]),Y(v))); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle=col[k]; ctx.lineWidth=2.2; ctx.lineJoin='round'; ctx.beginPath(); r.a.forEach((v,i)=>i?ctx.lineTo(X(r.t[i]),Y(v)):ctx.moveTo(X(r.t[i]),Y(v))); ctx.stroke();
  });
}
let docLastFocus=null;
function openPidDoc(){ docLastFocus=document.activeElement; $('pidDoc').hidden=false; $('pidDocBack').hidden=false; document.body.classList.add('noscroll');
  requestAnimationFrame(()=>{ $('pidDoc').classList.add('open'); $('pidDocBack').classList.add('open'); drawMinis(); $('pidDocClose').focus(); }); }
function closePidDoc(){ $('pidDoc').classList.remove('open'); $('pidDocBack').classList.remove('open'); document.body.classList.remove('noscroll');
  setTimeout(()=>{ $('pidDoc').hidden=true; $('pidDocBack').hidden=true; },220); if (docLastFocus) docLastFocus.focus(); }
$('pidDocBtn').addEventListener('click',openPidDoc);
$('pidDocClose').addEventListener('click',closePidDoc);
$('pidDocBack').addEventListener('click',closePidDoc);
document.addEventListener('keydown',e=>{ if(e.key==='Escape' && !$('pidDoc').hidden) closePidDoc(); });
