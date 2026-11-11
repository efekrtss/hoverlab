/* HoverLab · control.js
 * Kontrol laboratuvarı. Aynı sistem (durum uzayı: x' = A·x + B·u, y = C·x) üzerinde beş denetleyici yarışır:
 *   PID · LQR (integralli) · MPC (kısıtlı, sonlu ufuk) · bulanık mantık (Sugeno PD + I) · kayan kip (sınır katmanlı)
 * Ayrıca: Kalman / tamamlayıcı filtre oyun alanı (jiroskop + ivmeölçer) ve açık çevrim Bode grafiği (kazanç / faz payı).
 * ctlSim(), ctlBode(), kfSim() DOM kullanmaz; tests/ altında doğrudan çalıştırılır. © 2026 HoverLab. Tüm hakları saklıdır. */
'use strict';

/* ================= küçük matris araçları ================= */
const cmZ = (r,c) => Array.from({length:r},()=>new Array(c).fill(0));
const cmI = n => { const m=cmZ(n,n); for (let i=0;i<n;i++) m[i][i]=1; return m; };
const cmT = A => A[0].map((_,j)=>A.map(r=>r[j]));
function cmMul(A,B){ const n=A.length, m=B[0].length, k=B.length, o=cmZ(n,m);
  for (let i=0;i<n;i++) for (let l=0;l<k;l++){ const a=A[i][l]; if (a!==0) for (let j=0;j<m;j++) o[i][j]+=a*B[l][j]; } return o; }
const cmAdd = (A,B,s=1) => A.map((r,i)=>r.map((v,j)=>v+s*B[i][j]));
const cmVec = (A,x) => A.map(r=>r.reduce((a,v,j)=>a+v*x[j],0));
const cmDot = (a,b) => a.reduce((s,v,i)=>s+v*b[i],0);
// A·x = b (kısmi pivotlu Gauss). Tekilse null.
function cmSolve(A,b){ const n=A.length, M=A.map((r,i)=>[...r,b[i]]);
  for (let c=0;c<n;c++){ let p=c; for (let r=c+1;r<n;r++) if (Math.abs(M[r][c])>Math.abs(M[p][c])) p=r;
    if (Math.abs(M[p][c])<1e-12) return null; [M[c],M[p]]=[M[p],M[c]];
    for (let r=c+1;r<n;r++){ const f=M[r][c]/M[c][c]; if (f!==0) for (let k=c;k<=n;k++) M[r][k]-=f*M[c][k]; } }
  const x=new Array(n).fill(0); for (let i=n-1;i>=0;i--){ let s=M[i][n]; for (let k=i+1;k<n;k++) s-=M[i][k]*x[k]; x[i]=s/M[i][i]; } return x; }
// Matris üsteli: ölçekle + Taylor + kare al
function cmExpm(M){ const n=M.length; let nrm=0; M.forEach(r=>{ const s=r.reduce((a,v)=>a+Math.abs(v),0); if (s>nrm) nrm=s; });
  const sq=Math.max(0,Math.ceil(Math.log2(Math.max(nrm,1e-9)))+2), A=M.map(r=>r.map(v=>v/Math.pow(2,sq)));
  let E=cmI(n), term=cmI(n); for (let k=1;k<=14;k++){ term=cmMul(term,A).map(r=>r.map(v=>v/k)); E=cmAdd(E,term); }
  for (let i=0;i<sq;i++) E=cmMul(E,E); return E; }
// Sıfırıncı mertebe tutucu ile ayrıklaştırma: x[k+1] = Ad·x[k] + Bd·u[k]
function cmC2d(A,B,Ts){ const n=A.length, M=cmZ(n+1,n+1); for (let i=0;i<n;i++){ for (let j=0;j<n;j++) M[i][j]=A[i][j]*Ts; M[i][n]=B[i]*Ts; }
  const E=cmExpm(M); return {Ad:E.slice(0,n).map(r=>r.slice(0,n)), Bd:E.slice(0,n).map(r=>r[n])}; }
// Ayrık Riccati (tek girişli): P = Q + Aᵀ·P·(A − B·K), K = (R + Bᵀ·P·B)⁻¹·Bᵀ·P·A
function cmDare(A,B,Q,R){ const n=A.length, At=cmT(A); let P=Q.map(r=>[...r]), K=new Array(n).fill(0);
  for (let it=0;it<5000;it++){ const PB=cmVec(P,B), s=R+cmDot(B,PB), PA=cmMul(P,A); K=A[0].map((_,j)=>B.reduce((a,b,i)=>a+b*PA[i][j],0)/s);
    const Acl=A.map((r,i)=>r.map((v,j)=>v-B[i]*K[j])), Pn=cmAdd(Q,cmMul(At,cmMul(P,Acl)));
    let d=0, m=0; for (let i=0;i<n;i++) for (let j=0;j<n;j++){ d=Math.max(d,Math.abs(Pn[i][j]-P[i][j])); m=Math.max(m,Math.abs(Pn[i][j])); }
    P=Pn.map((r,i)=>r.map((v,j)=>(v+Pn[j][i])/2)); if (d<=1e-10*Math.max(1,m)) break; }
  return {P,K}; }

/* ================= sistemler ================= */
// dIdx: bozucunun eklendiği durum türevi. dist: bozucu büyüklüğü (o durumun birimi/s). u, [umin, umax] aralığına kırpılır.
const CT_PLANTS = {
  roll:{tr:'Drone yatış ekseni', en:'Drone roll axis', str:'5 inç drone · açı', sen:'5-inch drone · angle',
    A:[[0,1,0],[0,0,1],[0,0,-1/0.03]], B:[0,0,3000/0.03], C:[1,0,0], dIdx:1, dist:300, umin:-1, umax:1, ref:20, unit:'°', T:4, noise:0.25,
    dtr:'Motor gecikmeli (30 ms) çift integratör: komut → tork → açısal hız → açı. Bozucu: rüzgâr darbesi.', den:'Double integrator with motor lag (30 ms): command → torque → rate → angle. Disturbance: wind gust.'},
  car:{tr:'Robot araba hızı', en:'Robot car speed', str:'DC motor · hız', sen:'DC motor · speed',
    A:[[-1/0.35]], B:[1.2/0.35], C:[1], dIdx:0, dist:-0.9, umin:-1, umax:1, ref:0.6, unit:'m/s', T:4, noise:0.012,
    dtr:'Birinci mertebe sistem: PWM → hız, zaman sabiti 0,35 s. Bozucu: yokuş.', den:'First-order system: PWM → speed, time constant 0.35 s. Disturbance: a slope.'},
  pend:{tr:'Dengede duran robot', en:'Balancing robot', str:'ters sarkaç · kararsız', sen:'inverted pendulum · unstable',
    A:[[0,1],[32.7,-0.5]], B:[0,600], C:[1,0], dIdx:1, dist:90, umin:-1, umax:1, ref:5, unit:'°', T:3, noise:0.08,
    dtr:'Kendi başına devrilen (kararsız) sistem: kutup +5,5 rad/s. Bozucu: itme.', den:'Falls over by itself (unstable): pole at +5.5 rad/s. Disturbance: a push.'},
  alt:{tr:'Drone irtifası', en:'Drone altitude', str:'hover çevresi · yükseklik', sen:'around hover · height',
    A:[[0,1],[0,-0.3]], B:[0,12], C:[1,0], dIdx:1, dist:-3.5, umin:-1, umax:1, ref:2, unit:'m', T:6, noise:0.02,
    dtr:'Az sönümlü çift integratör: gaz farkı → dikey ivme → yükseklik. Bozucu: aşağı hava akımı.', den:'Lightly damped double integrator: throttle offset → vertical acceleration → height. Disturbance: downdraft.'},
};
const CT_TS = 0.01, CT_T0 = 0.2, CT_TF = 0.02;   // örnekleme (100 Hz), basamak anı, türev süzgeci zaman sabiti
const ctClip = (v,lo,hi) => v<lo?lo:v>hi?hi:v;

/* ---- LQ tasarımı (LQR ve MPC ortak): sapma koordinatı ξ = [x − xs; z], z = ∫(r − y) ---- */
function ctlLq(P, q, qi, r){
  const n=P.A.length, Aa=cmZ(n+1,n+1), Ba=[...P.B,0];
  for (let i=0;i<n;i++) for (let j=0;j<n;j++) Aa[i][j]=P.A[i][j];
  for (let j=0;j<n;j++) Aa[n][j]=-P.C[j];
  const {Ad,Bd}=cmC2d(Aa,Ba,CT_TS), Q=cmZ(n+1,n+1);
  for (let i=0;i<n;i++) for (let j=0;j<n;j++) Q[i][j]=q*P.C[i]*P.C[j]+(i===j?1e-9*q:0);
  Q[n][n]=qi;
  const {P:Pf,K}=cmDare(Ad,Bd,Q,r);
  // r = 1 için kalıcı durum hedefi: A·xs + B·us = 0, C·xs = 1
  const M=cmZ(n+1,n+1); for (let i=0;i<n;i++){ for (let j=0;j<n;j++) M[i][j]=P.A[i][j]; M[i][n]=P.B[i]; } for (let j=0;j<n;j++) M[n][j]=P.C[j];
  const ss=cmSolve(M,[...new Array(n).fill(0),1]) || [...new Array(n).fill(0),0];
  return {Ad,Bd,Q,R:r,Pf,K,xs:ss.slice(0,n),us:ss[n],n};
}

/* ---- denetleyiciler: make(P, prm, lim) → {step(r, y, x)} ---- */
// Ölçümden türev (hedef değişince sıçramasın diye), birinci mertebe süzgeçli
function ctDeriv(){ let yp=null, d=0; const a=CT_TS/(CT_TF+CT_TS); return y=>{ if (yp===null) yp=y; d+=a*(-(y-yp)/CT_TS-d); yp=y; return d; }; }
const CT_CTRL = {
  pid:{name:'PID', tr:'oransal + integral + türev', en:'proportional + integral + derivative',
    prm:[['kp','Kp'],['ki','Ki'],['kd','Kd']],
    make(P,g,lim){ let I=0; const der=ctDeriv();
      return {step(r,y){ const e=r-y, d=der(y), u0=g.kp*e+I+g.kd*d, u=ctClip(u0,lim.umin,lim.umax);
        if (!((u0>lim.umax&&e>0)||(u0<lim.umin&&e<0))) I+=g.ki*e*CT_TS; return u; }}; }},
  lqr:{name:'LQR', tr:'doğrusal karesel düzenleyici', en:'linear quadratic regulator',
    prm:[['q',['Hata ağırlığı Q','Error weight Q']],['qi',['İntegral ağırlığı','Integral weight']],['r',['Kumanda ağırlığı R','Effort weight R']]],
    make(P,g,lim){ const d=ctlLq(P,g.q,g.qi,g.r); let z=0;
      return {K:d.K, step(r,y,x){ let v=-d.K[d.n]*z; for (let i=0;i<d.n;i++) v-=d.K[i]*(x[i]-d.xs[i]*r);
        const u0=d.us*r+v, u=ctClip(u0,lim.umin,lim.umax), e=r-y; if (!((u0>lim.umax&&e>0)||(u0<lim.umin&&e<0))) z+=e*CT_TS; return u; }}; }},
  mpc:{name:'MPC', tr:'model öngörülü kontrol', en:'model predictive control',
    prm:[['q',['Hata ağırlığı Q','Error weight Q']],['qi',['İntegral ağırlığı','Integral weight']],['r',['Kumanda ağırlığı R','Effort weight R']],['N',['Ufuk (adım)','Horizon (steps)'],'int']],
    make(P,g,lim){ const d=ctlLq(P,g.q,g.qi,g.r), N=Math.round(ctClip(g.N,2,60)), m=d.n+1;
      // Yoğunlaştırılmış QP: ξ_k = Ad^k·ξ0 + Σ Ad^(k−1−j)·Bd·v_j ;  J = Σ ξᵀQξ + R·v² + ξ_NᵀP·ξ_N
      const AB=[d.Bd.slice()], Ap=[cmI(m)]; for (let k=1;k<=N;k++){ Ap.push(cmMul(d.Ad,Ap[k-1])); AB.push(cmVec(d.Ad,AB[k-1])); }
      const W=k=>k===N?d.Pf:d.Q, WAB=[]; // WAB[k][i] = W_k · AB[i]
      for (let k=1;k<=N;k++){ WAB[k]=[]; for (let i=0;i<k;i++) WAB[k][i]=cmVec(W(k),AB[i]); }
      const H=cmZ(N,N), F=cmZ(N,m);
      for (let i=0;i<N;i++){ for (let j=i;j<N;j++){ let s=i===j?d.R:0; for (let k=j+1;k<=N;k++) s+=cmDot(AB[k-1-i],WAB[k][k-1-j]); H[i][j]=H[j][i]=s; }
        for (let k=i+1;k<=N;k++){ const w=WAB[k][k-1-i]; for (let c=0;c<m;c++){ let s=0; for (let a=0;a<m;a++) s+=w[a]*Ap[k][a][c]; F[i][c]+=s; } } }
      let v=new Array(N).fill(1), L=1; for (let it=0;it<40;it++){ const w=cmVec(H,v); L=Math.sqrt(cmDot(w,w)); v=w.map(x=>x/(L||1)); }   // en büyük özdeğer
      let V=new Array(N).fill(0), z=0;
      return {N, qp:0, step(r,y,x){ const xi=[]; for (let i=0;i<d.n;i++) xi.push(x[i]-d.xs[i]*r); xi.push(z);
        const lo=lim.umin-d.us*r, hi=lim.umax-d.us*r, e=r-y;
        // Kısıtlar etkin değilse en iyi çözüm LQR'ın kendisidir (uç maliyet = Riccati P): önce onu dene
        let s=xi.slice(), free=true; const Vl=new Array(N);
        for (let k=0;k<N;k++){ const vk=-cmDot(d.K,s); if (vk<lo||vk>hi){ free=false; break; } Vl[k]=vk; const sn=cmVec(d.Ad,s); for (let i=0;i<m;i++) sn[i]+=d.Bd[i]*vk; s=sn; }
        if (free) V=Vl;
        else { this.qp++; const f=cmVec(F,xi); V=V.slice(1).concat(V[N-1]).map(v=>ctClip(v,lo,hi)); let Yv=V.slice(), tk=1;   // sıcak başlangıç + hızlandırılmış izdüşümlü gradyan
          for (let it=0;it<80;it++){ const gr=cmVec(H,Yv), Vn=new Array(N); let dmax=0; for (let i=0;i<N;i++){ Vn[i]=ctClip(Yv[i]-(gr[i]+f[i])/L,lo,hi); dmax=Math.max(dmax,Math.abs(Vn[i]-V[i])); }
            const tn=(1+Math.sqrt(1+4*tk*tk))/2, b=(tk-1)/tn; for (let i=0;i<N;i++) Yv[i]=Vn[i]+b*(Vn[i]-V[i]); V=Vn; tk=tn; if (dmax<1e-6*(hi-lo)) break; } }
        const u0=d.us*r+V[0]; if (!((u0>=lim.umax-1e-9&&e>0)||(u0<=lim.umin+1e-9&&e<0))) z+=e*CT_TS;
        return ctClip(u0,lim.umin,lim.umax); }}; }},
  fuzzy:{name:'Fuzzy', tr:'bulanık mantık (PD + I)', en:'fuzzy logic (PD + I)',
    prm:[['er',['Hata aralığı','Error range']],['dr',['Hız aralığı','Rate range']],['gu',['Çıkış kazancı','Output gain']],['ki','Ki']],
    make(P,g,lim){ let I=0; const der=ctDeriv();
      return {step(r,y){ const e=r-y, d=der(y), f=ctFuzzy(e/g.er, d/g.dr), u0=g.gu*f+I, u=ctClip(u0,lim.umin,lim.umax);
        if (!((u0>lim.umax&&e>0)||(u0<lim.umin&&e<0))) I+=g.ki*e*CT_TS; return u; }}; }},
  smc:{name:'SMC', tr:'kayan kipli kontrol', en:'sliding mode control',
    prm:[['lam',['Yüzey eğimi λ','Surface slope λ']],['k',['Anahtarlama kazancı K','Switching gain K']],['phi',['Sınır katmanı Φ','Boundary layer Φ']]],
    make(P,g,lim){ let I=0; const der=ctDeriv();
      return {step(r,y){ const e=r-y, d=der(y), s=d+2*g.lam*e+g.lam*g.lam*I; if (Math.abs(s)<g.phi) I+=e*CT_TS;
        return ctClip(g.k*ctClip(s/g.phi,-1,1),lim.umin,lim.umax); }}; }},
};
// Bulanık çıkarım: 5×5 kural tablosu, üçgen üyelik, Sugeno tekil çıkışlar. Sıfır çevresinde yumuşak, büyük hatada sert.
const CT_FZ_OUT=[-1,-0.45,0,0.45,1];
function ctFuzzy(e,d){
  const mf=v=>{ v=ctClip(v,-1,1); const p=(v+1)*2, i=Math.min(3,Math.floor(p)), f=p-i, w=[0,0,0,0,0]; w[i]=1-f; w[i+1]=f; return w; };
  const we=mf(e), wd=mf(d); let num=0, den=0;
  for (let i=0;i<5;i++) if (we[i]) for (let j=0;j<5;j++) if (wd[j]){ const w=we[i]*wd[j]; num+=w*CT_FZ_OUT[ctClip(i+j-2,0,4)]; den+=w; }
  return den?num/den:0;
}
// Her sistem için başlangıç ayarları (elle ayarlandı; tests/ altında hepsinin kararlı olduğu denetlenir)
const CT_DEF = {
  roll:{pid:{kp:0.033,ki:0.041,kd:0.0054}, lqr:{q:0.039,qi:0.05,r:1}, mpc:{q:0.039,qi:0.05,r:1,N:25}, fuzzy:{er:34,dr:180,gu:1,ki:0.03}, smc:{lam:2.7,k:1,phi:210}},
  car:{pid:{kp:5,ki:50,kd:0}, lqr:{q:20,qi:5000,r:1}, mpc:{q:20,qi:5000,r:1,N:25}, fuzzy:{er:0.15,dr:8,gu:1,ki:60}, smc:{lam:40,k:1,phi:10}},
  pend:{pid:{kp:0.5,ki:1.2,kd:0.05}, lqr:{q:0.5,qi:1.5,r:1}, mpc:{q:0.5,qi:1.5,r:1,N:30}, fuzzy:{er:3.4,dr:23,gu:1,ki:0.5}, smc:{lam:4.7,k:1,phi:16}},
  alt:{pid:{kp:4.6,ki:0.5,kd:1.2}, lqr:{q:10,qi:2,r:1}, mpc:{q:10,qi:2,r:1,N:30}, fuzzy:{er:0.1,dr:1.7,gu:1,ki:0.012}, smc:{lam:2.2,k:1,phi:0.5}},
};
const CT_ORDER=['pid','lqr','mpc','fuzzy','smc'];

// Benzetim ölçüm gecikmesini alt adım (2 ms) çözünürlüğünde uygular; Bode da aynı yuvarlanmış değeri kullanır (saniye).
const ctlDelay = ms => Math.max(0,Math.round((ms||0)/1000/(CT_TS/5)))*(CT_TS/5);
/* ---- benzetim ----
 * o: {dist: bozucu çarpanı (0 kapalı), noise: gürültü çarpanı, ulim: kumanda sınırı çarpanı, delay: ölçüm gecikmesi (ms)} */
function ctlSim(pid, cid, prm, o){
  o = Object.assign({dist:1,noise:0,ulim:1,delay:0}, o||{});
  const P=CT_PLANTS[pid], n=P.A.length, Ts=CT_TS, sub=5, h=Ts/sub, T=P.T, td=0.55*T, N=Math.round(T/Ts);
  const lim={umin:P.umin*o.ulim, umax:P.umax*o.ulim}, ctl=CT_CTRL[cid].make(P,prm,lim), rng=wsRng(20261111);
  const dsub=Math.round(ctlDelay(o.delay)/h), hist=[], sig=P.noise*o.noise, zero=new Array(n).fill(0);
  let x=new Array(n).fill(0), u=0, bad=false;
  const f=(x,u,dv)=>{ const dx=cmVec(P.A,x); for (let i=0;i<n;i++) dx[i]+=P.B[i]*u; dx[P.dIdx]+=dv; return dx; };
  const t=[], y=[], us=[], rs=[];
  for (let k=0;k<=N;k++){
    const tk=k*Ts, r=tk>=CT_T0?P.ref:0, yv=cmDot(P.C,x), nz=sig?rng.g()*sig:0;
    const xd=dsub ? (hist[k*sub-dsub]||zero) : x, xm=xd.map((v,i)=>v+P.C[i]*nz);   // gecikmiş ölçüm (alt adım çözünürlüğünde) + gürültü
    u=ctl.step(r,cmDot(P.C,xd)+nz,xm); if (!isFinite(u)){ u=0; bad=true; }
    t.push(tk); y.push(yv); us.push(u); rs.push(r);
    const dv=tk>=td?P.dist*o.dist:0;
    for (let s=0;s<sub;s++){ hist.push(x); const k1=f(x,u,dv), k2=f(x.map((v,i)=>v+h/2*k1[i]),u,dv), k3=f(x.map((v,i)=>v+h/2*k2[i]),u,dv), k4=f(x.map((v,i)=>v+h*k3[i]),u,dv);
      x=x.map((v,i)=>v+h/6*(k1[i]+2*k2[i]+2*k3[i]+k4[i])); }
    if (!isFinite(x[0]) || Math.abs(cmDot(P.C,x))>40*Math.abs(P.ref)){ bad=true; break; }
  }
  return {t,y,u:us,r:rs,m:ctlMetrics(P,t,y,us,td,lim,bad,o,sig)};
}
function ctlMetrics(P,t,y,u,td,lim,bad,o,sig){
  const ref=P.ref, Ts=CT_TS, band=0.02*Math.abs(ref)+2*sig*0.3, n=t.length;
  const thr=0.03*Math.abs(ref)+4*sig, tev=o.dist?td:CT_T0, sw=[]; let ext=null, cand=null, dir=0, lastTurn=0;
  let t10=null,t90=null,peak=-Infinity,last1=CT_T0,iae=0,u2=0,tv=0,sat=0,dev=0,last2=td,sse=0,ssN=0;
  for (let k=0;k<n;k++){ const tk=t[k], e=(tk>=CT_T0?ref:0)-y[k]; iae+=Math.abs(e)*Ts; u2+=u[k]*u[k]; if (k) tv+=Math.abs(u[k]-u[k-1]);
    if (u[k]>=lim.umax-1e-9||u[k]<=lim.umin+1e-9) sat++;
    if (tk>=CT_T0&&tk<td){ const f=y[k]/ref; if (t10===null&&f>=0.1) t10=tk; if (t90===null&&f>=0.9) t90=tk; if (y[k]*Math.sign(ref)>peak) peak=y[k]*Math.sign(ref); if (Math.abs(e)>band) last1=tk;
      if (tk>=td-0.12*P.T){ sse+=Math.abs(e); ssN++; } }
    if (tk>=tev){ // dönüm noktaları (histerezisli): ardışık salınım genlikleri sw[] içinde toplanır
      const v=y[k];
      if (ext===null){ ext=cand=v; }
      else if (!dir){ if (v-ext>thr){ dir=1; cand=v; } else if (ext-v>thr){ dir=-1; cand=v; } }
      else if ((dir>0&&v>cand)||(dir<0&&v<cand)) cand=v;
      else if (Math.abs(v-cand)>thr){ sw.push(Math.abs(cand-ext)); ext=cand; cand=v; dir=-dir; lastTurn=tk; } }
    if (tk>=td){ dev=Math.max(dev,Math.abs(e)); if (Math.abs(e)>band) last2=tk; } }
  // Yavaş ama sönümlü tepki ya da kalıcı sapma kararsızlık sayılmaz: büyüyen / sönmeyen salınım ya da kontrolden çıkan çıkış sayılır.
  const end=t[n-1], ns=sw.length, osc = ns>=3 && sw[ns-1]>0.1*Math.abs(ref)+6*sig && sw[ns-1]>=0.8*sw[ns-3] && lastTurn>end-0.3*(end-tev);
  let far=0; for (let k=0;k<n;k++) far=Math.max(far,Math.abs(y[k]));
  const unstable = bad || n<Math.round(P.T/Ts) || osc || far>3*Math.abs(ref);   // hedefin 3 katını aşan çıkış: kontrolden çıkmış
  return {unstable, rise:t10!==null&&t90!==null?t90-t10:null, os:Math.max(0,(peak-Math.abs(ref))/Math.abs(ref))*100,
    settle:last1<td-2*Ts?Math.max(0,last1-CT_T0+Ts):null, sse:ssN?sse/ssN:null, iae, effort:Math.sqrt(u2/n)/Math.max(Math.abs(lim.umax),Math.abs(lim.umin))*100,
    tv:tv/end, sat:sat/n*100, dev:o.dist?dev:null, rec:o.dist?(last2<end-2*Ts?Math.max(0,last2-td+Ts):null):null};
}

/* ================= frekans yanıtı (Bode) ================= */
// G(jω) = C·(jωI − A)⁻¹·B: gerçek 2n×2n sistem olarak çözülür
function ctlG(P,w){ const n=P.A.length, M=cmZ(2*n,2*n), b=new Array(2*n).fill(0);
  for (let i=0;i<n;i++){ for (let j=0;j<n;j++){ M[i][j]=-P.A[i][j]; M[n+i][n+j]=-P.A[i][j]; } M[i][n+i]-=w; M[n+i][i]+=w; b[i]=P.B[i]; }
  const s=cmSolve(M,b); if (!s) return [0,0]; let re=0, im=0; for (let i=0;i<n;i++){ re+=P.C[i]*s[i]; im+=P.C[i]*s[n+i]; } return [re,im]; }
// Açık çevrim L(jω) = PID(jω)·G(jω)·e^(−jω·Td). Td = ölçüm gecikmesi + yarım örnekleme adımı.
function ctlBode(pid, g, delayMs){
  const P=CT_PLANTS[pid], Td=ctlDelay(delayMs)+CT_TS/2, n=360, w=[], mag=[], ph=[]; let prev=null, off=0;
  for (let i=0;i<n;i++){ const wi=0.1*Math.pow(3000,i/(n-1)), [gr,gi]=ctlG(P,wi);
    const dn=1+wi*wi*CT_TF*CT_TF, cr=g.kp+g.kd*wi*wi*CT_TF/dn, ci=-g.ki/wi+g.kd*wi/dn;
    const lr=cr*gr-ci*gi, li=cr*gi+ci*gr; let p=Math.atan2(li,lr)*180/Math.PI-wi*Td*180/Math.PI;
    if (prev!==null){ while (p+off-prev>180) off-=360; while (p+off-prev<-180) off+=360; } p+=off; prev=p;
    w.push(wi); mag.push(20*Math.log10(Math.max(1e-12,Math.hypot(lr,li)))); ph.push(p); }
  // Atan2 başlangıcı ±360° kayabilir: düşük frekans fazı (−360, 0] aralığına çekilir
  const base=Math.floor((ph[0]+360-1e-9)/360)*360; for (let i=0;i<n;i++) ph[i]-=base;
  const lerp=(i,a,key)=>{ const f=(key-a[i])/(a[i+1]-a[i]); return {f, w:w[i]*Math.pow(w[i+1]/w[i],f)}; };
  let wgc=null, pm=null; for (let i=n-2;i>=0;i--) if ((mag[i]>=0)!==(mag[i+1]>=0)){ const c=lerp(i,mag,0); wgc=c.w; const pv=ph[i]+c.f*(ph[i+1]-ph[i]); pm=pv-(-180+360*Math.round((pv+180)/360)); break; }
  // Faz geçişleri (−180° + k·360°): kazanç payı, 0 dB'ye en yakın olanlardan — artırma (gmUp) ve azaltma (gmDn) ayrı
  let gmUp=null, gmDn=null, wpc=null;
  for (let i=0;i<n-1;i++){ const a=ph[i]+180, b=ph[i+1]+180, ka=Math.floor(a/360), kb=Math.floor(b/360); if (ka===kb) continue;
    const key=Math.max(ka,kb)*360-180, c=lerp(i,ph,key), m=mag[i]+c.f*(mag[i+1]-mag[i]);
    if (m<0){ if (gmUp===null||-m<gmUp){ gmUp=-m; wpc=c.w; } } else if (gmDn===null||m<gmDn) gmDn=m; }
  return {w,mag,ph,wgc,pm,gmUp,gmDn,wpc,dm:pm!==null&&wgc?pm*Math.PI/180/wgc*1000:null};
}

/* ================= Kalman / tamamlayıcı filtre ================= */
// Gerçek açı: yavaş salınım + ani eğilme. Jiroskop: açısal hız + kayma (bias) + gürültü. İvmeölçer: açı + gürültü (+ titreşim / doğrusal ivme).
function kfSim(o){
  o=Object.assign({sg:1.2,sa:3,bias:4,vib:true,alpha:0.98,qa:0.001,qb:0.003,rm:3,T:16,seed:7}, o||{});
  const Ts=0.01, N=Math.round(o.T/Ts), rng=wsRng(o.seed);
  const th=t=>18*Math.sin(0.9*t)+12/(1+Math.exp(-(t-6)*6))-22/(1+Math.exp(-(t-11)*5));
  let gi=0, cf=0, ka=0, kb=0, P00=1, P01=0, P10=0, P11=1, first=true;
  const R={t:[],truth:[],acc:[],gyro:[],comp:[],kal:[],bias:[]}, se={acc:0,gyro:0,comp:0,kal:0}; let cnt=0;
  for (let k=0;k<=N;k++){ const t=k*Ts, a=th(t), rate=(th(t+1e-4)-th(t-1e-4))/2e-4;
    const vib=o.vib&&t>12.5&&t<14.5;
    const g=rate+o.bias+rng.g()*o.sg, acc=a+rng.g()*o.sa*(vib?3:1)+(vib?9*Math.sin(55*t)+4:0);
    if (first){ gi=cf=ka=acc; first=false; }
    gi+=g*Ts; cf=o.alpha*(cf+g*Ts)+(1-o.alpha)*acc;
    // Kalman: durum [açı, kayma]; öngörü jiroskopla, düzeltme ivmeölçerle
    ka+=Ts*(g-kb); P00+=Ts*(Ts*P11-P01-P10+o.qa); P01-=Ts*P11; P10-=Ts*P11; P11+=o.qb*Ts;
    const S=P00+o.rm, K0=P00/S, K1=P10/S, yv=acc-ka; ka+=K0*yv; kb+=K1*yv;
    const p00=P00, p01=P01; P00-=K0*p00; P01-=K0*p01; P10-=K1*p00; P11-=K1*p01;
    if (t>=1){ se.acc+=(acc-a)**2; se.gyro+=(gi-a)**2; se.comp+=(cf-a)**2; se.kal+=(ka-a)**2; cnt++; }
    if (k%2===0){ R.t.push(t); R.truth.push(a); R.acc.push(acc); R.gyro.push(gi); R.comp.push(cf); R.kal.push(ka); R.bias.push(kb); }
  }
  R.rms={acc:Math.sqrt(se.acc/cnt), gyro:Math.sqrt(se.gyro/cnt), comp:Math.sqrt(se.comp/cnt), kal:Math.sqrt(se.kal/cnt)}; R.biasEnd=kb; return R;
}

/* ================= arayüz ================= */
const CT = {plant:'roll', on:{pid:true,lqr:true,mpc:true,fuzzy:false,smc:false}, prm:{}, sc:{dist:1,noise:0,ulim:1,delay:0},
  kf:{sg:1.2,sa:3,bias:4,vib:true,alpha:0.98,qa:0.001,qb:0.003,rm:3}, res:{}, ready:false, raf:0};
const CT_KF_DEF = {...CT.kf};
const ctPrm = (c,p=CT.plant) => { CT.prm[p]=CT.prm[p]||{}; if (!CT.prm[p][c]) CT.prm[p][c]={...CT_DEF[p][c]}; return CT.prm[p][c]; };
function ctSave(){ try{ localStorage.setItem('hoverlab-ctl',JSON.stringify({plant:CT.plant,on:CT.on,prm:CT.prm,sc:CT.sc,kf:CT.kf})); }catch(e){} }
function ctLoad(){ try{ const s=JSON.parse(localStorage.getItem('hoverlab-ctl')); if (!s||typeof s!=='object') return;
    const num=(v,d,lo,hi)=>{ v=parseFloat(v); return isFinite(v)?ctClip(v,lo,hi):d; };
    if (CT_PLANTS[s.plant]) CT.plant=s.plant;
    CT_ORDER.forEach(c=>{ if (s.on && typeof s.on[c]==='boolean') CT.on[c]=s.on[c]; });
    for (const p in CT_PLANTS) for (const c of CT_ORDER){ const src=s.prm&&s.prm[p]&&s.prm[p][c]; if (!src) continue; const g=ctPrm(c,p);
      for (const k in g){ const [lo,hi]=ctRange(p,c,k); g[k]=num(src[k],g[k],k==='N'?lo:0,hi); } }
    if (s.sc){ CT.sc={dist:num(s.sc.dist,1,0,2), noise:num(s.sc.noise,0,0,3), ulim:num(s.sc.ulim,1,0.2,1), delay:num(s.sc.delay,0,0,80)}; }
    if (s.kf){ const k=s.kf, d=CT_KF_DEF; CT.kf={sg:num(k.sg,d.sg,0,6), sa:num(k.sa,d.sa,0,10), bias:num(k.bias,d.bias,-10,10), vib:k.vib!==false, alpha:num(k.alpha,d.alpha,0.8,0.999), qa:num(k.qa,d.qa,1e-5,1), qb:num(k.qb,d.qb,1e-5,1), rm:num(k.rm,d.rm,0.01,100)}; }
  }catch(e){} }
// Kaydırıcı aralığı: başlangıç değerinin 1/20 – 20 katı (üstel); MPC ufku doğrusal
function ctRange(p,c,k){ if (k==='N') return [3,50]; const d=CT_DEF[p][c][k]; if (d===0) return [0, c==='pid'&&k==='kd' ? CT_DEF[p].pid.kp*0.5 : 1]; return [d/20,d*20]; }
const ctName = c => CT_CTRL[c].name==='Fuzzy' ? wsT('Bulanık','Fuzzy') : CT_CTRL[c].name==='SMC' ? wsT('Kayan kip','Sliding mode') : CT_CTRL[c].name;
const ctCol = c => wsSeries(CT_ORDER.indexOf(c));
function ctSliders(c){ const p=CT.plant, g=ctPrm(c);
  return CT_CTRL[c].prm.map(([k,lab,kind])=>{ const [lo,hi]=ctRange(p,c,k), L=Array.isArray(lab)?lab[wsL()==='en'?1:0]:lab;
    return kind==='int' ? wsSlider(`p.${c}.${k}`,L,g[k],lo,hi,{int:true}) : lo===0 ? wsSlider(`p.${c}.${k}`,L,g[k],lo,hi) : wsSlider(`p.${c}.${k}`,L,g[k],lo,hi,{log:true}); }).join(''); }
function ctlRenderCtl(){
  const L=wsL(), P=CT_PLANTS[CT.plant];
  $('ctTitle').textContent=wsT('Denetleyici karşılaştırma','Controller comparison');
  $('ctSub').textContent=wsT('Aynı sistem, aynı hedef, aynı bozucu: denetleyicileri aç, ayarla, tepkilerini üst üste gör.','Same system, same target, same disturbance: switch controllers on, tune them and overlay their responses.');
  $('ctCtl').innerHTML=`
    <span class="lbl">${esc(wsT('Kontrol edilen sistem','System under control'))}</span>
    <div class="dz-chips" id="ctPlants">${Object.entries(CT_PLANTS).map(([k,v])=>`<button type="button" data-plant="${k}" aria-pressed="${k===CT.plant}">${esc(v[L])} <small>${esc(L==='en'?v.sen:v.str)}</small></button>`).join('')}</div>
    <p class="hint" style="margin:2px 0 0">${esc(L==='en'?P.den:P.dtr)} ${esc(wsT(`Hedef: ${wsNumTxt(P.ref,P.unit)}. Döngü 100 Hz.`,`Target: ${wsNumTxt(P.ref,P.unit)}. Loop at 100 Hz.`))}</p>
    <h3 class="pl-h">${esc(wsT('Senaryo','Scenario'))}</h3>
    <div class="ws-sls">
      ${wsSlider('sc.dist',wsT('Bozucu','Disturbance'),CT.sc.dist,0,2,{unit:'×'})}
      ${wsSlider('sc.noise',wsT('Sensör gürültüsü','Sensor noise'),CT.sc.noise,0,3,{unit:'×'})}
      ${wsSlider('sc.ulim',wsT('Kumanda sınırı','Actuator limit'),CT.sc.ulim,0.2,1,{unit:'×'})}
      ${wsSlider('sc.delay',wsT('Ölçüm gecikmesi','Measurement delay'),CT.sc.delay,0,80,{unit:'ms',int:true})}
    </div>
    <h3 class="pl-h">${esc(wsT('Denetleyiciler','Controllers'))}</h3>
    <div class="ct-list">${CT_ORDER.map(c=>`<details class="ct-item" data-c="${c}" ${CT.open===c?'open':''}>
        <summary><label class="ct-on" title="${esc(wsT('Grafikte göster','Show on chart'))}"><input type="checkbox" data-on="${c}" ${CT.on[c]?'checked':''}><i style="background:${ctCol(c)}"></i></label>
          <span class="ct-nm"><b>${esc(ctName(c))}</b><small>${esc(CT_CTRL[c][L])}</small></span><span class="ct-chev" aria-hidden="true">▾</span></summary>
        <div class="ws-sls">${ctSliders(c)}<button class="btn sm" type="button" data-reset="${c}">${esc(wsT('Başlangıç ayarına dön','Reset to defaults'))}</button></div>
      </details>`).join('')}</div>
    <p class="hint">${esc(wsT('LQR ve MPC sistemin modelini ve tüm durumlarını (açı, hız…) kullanır; PID, bulanık ve kayan kip yalnız ölçülen çıkışı görür.','LQR and MPC use the system model and all its states (angle, rate…); PID, fuzzy and sliding mode only see the measured output.'))}</p>`;
}
function ctSetVal(key, v){ const [a,b,c]=key.split('.'); if (a==='sc') CT.sc[b]=v; else if (a==='kf') CT.kf[b]=v; else ctPrm(b)[c]=v; }
function ctGetVal(key){ const [a,b,c]=key.split('.'); return a==='sc'?CT.sc[b]:a==='kf'?CT.kf[b]:ctPrm(b)[c]; }
const CT_UNITS={'sc.dist':'×','sc.noise':'×','sc.ulim':'×','sc.delay':'ms','kf.sg':'°/s','kf.sa':'°','kf.bias':'°/s'};
function ctOnInput(e){ const inp=e.target; if (!inp.dataset || !inp.dataset.wsK) return; const key=inp.dataset.wsK, v=wsSliderVal(inp); ctSetVal(key,v);
  document.querySelectorAll(`[data-ws-k="${key}"]`).forEach(o=>{ if (o!==inp){ o.value=inp.value; o.style.setProperty('--p',(inp.value/10)+'%'); } o.parentElement.querySelector('output').textContent=wsNumTxt(v,CT_UNITS[key]); });
  ctSchedule(key.startsWith('kf.')?'kf':'ct'); }
function ctSchedule(what){ CT.dirty=CT.dirty||{}; CT.dirty[what]=true; if (CT.raf) return;
  CT.raf=requestAnimationFrame(()=>{ CT.raf=0; const d=CT.dirty; CT.dirty={}; if (d.ct){ ctlUpdate(); bodeUpdate(); } if (d.kf) kfUpdate(); ctSave(); }); }

function ctlUpdate(){
  if (!CT.ready) return; const P=CT_PLANTS[CT.plant], L=wsL(), act=CT_ORDER.filter(c=>CT.on[c]); CT.res={};
  act.forEach(c=>{ try{ CT.res[c]=ctlSim(CT.plant,c,ctPrm(c),CT.sc); }catch(e){ console.error(e); } });
  ctlDraw();
  const f=(v,d=2)=>v==null?'—':fmt(v,d), ok=act.filter(c=>CT.res[c]&&!CT.res[c].m.unstable);
  const cols=[['rise',wsT('Yükselme','Rise'),'s',2],['os',wsT('Aşım','Overshoot'),'%',1],['settle',wsT('Oturma','Settling'),'s',2],['dev',wsT('Bozucu sapması','Disturbance dev.'),P.unit,2],['rec',wsT('Toparlanma','Recovery'),'s',2],['iae',wsT('Toplam hata (IAE)','Total error (IAE)'),'',2],['effort',wsT('Kumanda RMS','Effort RMS'),'%',0],['tv',wsT('Kumanda hareketi','Actuator activity'),'/s',1]];
  const best={}; cols.forEach(([k])=>{ let b=null; ok.forEach(c=>{ const v=CT.res[c].m[k]; if (v!=null && (b===null||v<CT.res[b].m[k]-1e-9)) b=c; }); best[k]=ok.length>1?b:null; });
  let html = act.length ? `<div class="tablewrap"><table class="ct-table"><thead><tr><th>${esc(wsT('Denetleyici','Controller'))}</th>${cols.map(c=>`<th>${esc(c[1])}${c[2]?` <small>${esc(c[2])}</small>`:''}</th>`).join('')}</tr></thead><tbody>
      ${act.map(c=>{ const m=CT.res[c]&&CT.res[c].m; if (!m) return ''; return `<tr class="${m.unstable?'bd':''}"><td><i style="background:${ctCol(c)}"></i>${esc(ctName(c))}${m.unstable?` <small class="st">${esc(wsT('kararsız','unstable'))}</small>`:''}</td>${cols.map(([k,,,d])=>`<td class="${best[k]===c?'best':''}">${m.unstable&&k!=='effort'&&k!=='tv'?'—':f(m[k],d)}</td>`).join('')}</tr>`; }).join('')}
      </tbody></table></div>` : `<p class="hint">${esc(wsT('En az bir denetleyiciyi aç.','Switch on at least one controller.'))}</p>`;
  if (ok.length>1){ const pick=k=>ctName(best[k]||ok[0]);
    html += `<p class="fine ct-sum">${wsT(`<b>En az toplam hata:</b> ${esc(pick('iae'))} · <b>en az aşım:</b> ${esc(pick('os'))} · <b>en sakin kumanda:</b> ${esc(pick('tv'))}. Koyu yazılan değer o sütunun en iyisidir.`,
      `<b>Lowest total error:</b> ${esc(pick('iae'))} · <b>least overshoot:</b> ${esc(pick('os'))} · <b>calmest actuator:</b> ${esc(pick('tv'))}. The bold value is the best in its column.`)}</p>`; }
  if (CT.on.mpc && CT.res.mpc && CT.on.lqr && CT.res.lqr){ const a=CT.res.mpc.m, b=CT.res.lqr.m;
    if (!a.unstable && !b.unstable && Math.abs(a.iae-b.iae)<1e-6) html += `<p class="fine">${esc(wsT('MPC ile LQR şu an aynı çizgide: kumanda sınırına takılmadıkça MPC\'nin çözümü LQR ile aynıdır. Farkı görmek için “Kumanda sınırı”nı düşür ya da Q ağırlığını artır.','MPC and LQR currently coincide: as long as the actuator limit is not hit, the MPC solution equals LQR. Lower the “Actuator limit” or raise the Q weight to see the difference.'))}</p>`; }
  $('ctRes').innerHTML=html;
  const vd=$('ctVerdict'), nb=act.length-ok.length; vd.className='pill '+(nb?'bd':'ok'); vd.textContent = !act.length?'—' : nb ? wsT(`${nb} kararsız`,`${nb} unstable`) : wsT(`${act.length} denetleyici kararlı`,`${act.length} controller(s) stable`);
}
function ctlDraw(){
  if (!CT.ready || $('pageControl').hidden) return; const P=CT_PLANTS[CT.plant], act=CT_ORDER.filter(c=>CT.res[c]), td=0.55*P.T;
  const any=act.length?CT.res[act[0]]:null, lo=P.umin*CT.sc.ulim, hi=P.umax*CT.sc.ulim;
  const ys=act.flatMap(c=>CT.res[c].y), top=Math.max(P.ref*1.3, Math.min(P.ref*2.5, Math.max(...ys,0)*1.05)), bot=Math.min(-0.1*P.ref, Math.max(-1.2*P.ref, Math.min(...ys,0)*1.05));
  wsPlot($('ctY'),{series:act.map(c=>({x:CT.res[c].t,y:CT.res[c].y,color:ctCol(c),label:ctName(c),width:2})), ref:any?[{x:any.t,y:any.r}]:[], xMin:0, xMax:P.T, yMin:bot, yMax:top, nice:true, xUnit:'s', yUnit:P.unit,
    vlines:CT.sc.dist?[{x:td,label:wsT('bozucu','disturbance')}]:[], endLabels:true});
  wsPlot($('ctU'),{series:act.map(c=>({x:CT.res[c].t,y:CT.res[c].u,color:ctCol(c),label:ctName(c),width:1.6})), xMin:0, xMax:P.T, yMin:-hi*1.25, yMax:hi*1.25, xUnit:'s', yTicks:2,
    hlines:[{y:hi,label:wsT('kumanda sınırı','actuator limit')}], endLabels:true, yFmt:v=>fmt(v*100)+'%'});
}

/* ---- Bode ---- */
function bodeRenderCtl(){
  $('bdTitle').textContent=wsT('Bode grafiği ve kararlılık payları','Bode plot and stability margins');
  $('bdSub').textContent=wsT('PID + sistem açık çevriminin frekans yanıtı. Faz payı, döngünün gecikmeye ve model hatasına ne kadar dayanacağını söyler.','Frequency response of the PID + system open loop. Phase margin tells how much delay and model error the loop can take.');
  $('bdCtl').innerHTML=`<span class="lbl">${esc(wsT('Sistem','System'))}: ${esc(CT_PLANTS[CT.plant][wsL()])}</span>
    <div class="ws-sls">${ctSliders('pid')}${wsSlider('sc.delay',wsT('Ölçüm gecikmesi','Measurement delay'),CT.sc.delay,0,80,{unit:'ms',int:true})}</div>
    <p class="hint">${esc(wsT('Bu kazançlar üstteki karşılaştırmadaki PID ile aynıdır: birini değiştirince öteki de değişir.','These gains are the same PID as in the comparison above: change one and the other follows.'))}</p>`;
}
function bodeUpdate(){
  if (!CT.ready) return; const b=CT.bode=ctlBode(CT.plant,ctPrm('pid'),CT.sc.delay); bodeDraw();
  const k=(lbl,val,sub,cls='')=>`<div class="${cls}"><span class="lbl">${esc(lbl)}</span><b>${val}</b>${sub?`<small>${esc(sub)}</small>`:''}</div>`;
  const pmC=b.pm===null?'':b.pm<=0?'bd':b.pm<30?'wn':'ok', gm=b.gmUp, sim=CT.res.pid ? CT.res.pid.m : ctlSim(CT.plant,'pid',ctPrm('pid'),CT.sc).m;
  let adv, cls;
  if (b.pm===null){ cls='wn'; adv=wsT('Kazanç 0 dB çizgisini kesmiyor: döngü çok zayıf ya da çok güçlü. Kp\'yi değiştir.','The gain never crosses 0 dB: the loop is far too weak or too strong. Change Kp.'); }
  else if (b.pm<=0 || sim.unstable){ cls='bd'; adv=wsT('Kararsız: faz payı kalmamış. Kp ya da Ki\'yi düşür, Kd\'yi artır ya da gecikmeyi azalt.','Unstable: no phase margin left. Lower Kp or Ki, raise Kd or reduce the delay.'); }
  else if (b.pm<30){ cls='wn'; adv=wsT(`Faz payı düşük: tepki salınımlı olur, ${fmt(b.dm)} ms ek gecikme döngüyü kararsız yapar. Kd'yi artır ya da Kp'yi düşür.`,`Low phase margin: the response rings, and ${fmt(b.dm)} ms of extra delay makes the loop unstable. Raise Kd or lower Kp.`); }
  else if (b.pm>75){ cls='ok'; adv=wsT('Çok sağlam ama yavaş olabilir: Kp\'yi artırarak hız kazanabilirsin.','Very robust but possibly slow: you can raise Kp to gain speed.'); }
  else if (b.pm<45){ cls='ok'; adv=wsT('Kararlı ama payı az: tepkide belirgin aşım olur. Kd\'yi biraz artırmak ya da Kp\'yi düşürmek 45–65° aralığına getirir.','Stable but with a thin margin: expect visible overshoot. A little more Kd or less Kp brings it into the 45–65° range.'); }
  else { cls='ok'; adv=wsT('Sağlıklı pay: 45–65° arası iyi sönümlü ve hızlı bir döngü verir.','Healthy margin: 45–65° gives a well-damped, fast loop.'); }
  $('bdRes').innerHTML=`<div class="ms-kpi">
      ${k(wsT('Faz payı','Phase margin'), b.pm===null?'—':`${fmt(b.pm)}<small>°</small>`, wsT('hedef 45–65°','aim for 45–65°'), pmC)}
      ${k(wsT('Kazanç payı','Gain margin'), gm===null?'∞':`${fmt(gm,1)}<small>dB</small>`, gm===null?wsT('faz −180°\'yi kesmiyor','phase never crosses −180°'):wsT(`kazanç ×${fmt(Math.pow(10,gm/20),1)} artabilir`,`gain can rise ×${fmt(Math.pow(10,gm/20),1)}`), gm!==null&&gm<6?'wn':'')}
      ${k(wsT('Geçiş frekansı','Crossover'), b.wgc?`${fmt(b.wgc/6.2832,1)}<small>Hz</small>`:'—', b.wgc?`${fmt(b.wgc,1)} rad/s`:'')}
      ${k(wsT('Gecikme payı','Delay margin'), b.dm!==null&&b.dm>0?`${fmt(b.dm)}<small>ms</small>`:'—', wsT('dayanabileceği ek gecikme','extra delay it tolerates'), b.dm!==null&&b.dm<10?'wn':'')}
    </div>
    ${wsChecksHtml([{l:cls==='ok'?'ok':cls, t:cls==='bd'?wsT('Kararsız','Unstable'):cls==='wn'?wsT('Dikkat','Caution'):wsT('Kararlı','Stable'), m:adv}]
      .concat(b.gmDn!==null?[{l:'i',t:wsT('Kazanç azaltma payı','Gain reduction margin'),m:wsT(`Kazanç ${fmt(b.gmDn,1)} dB (×${fmt(Math.pow(10,-b.gmDn/20),2)}) düşerse de kararsızlaşır: açık çevrimi kararsız ya da çift integratörlü sistemlerde kazancın alt sınırı da vardır.`,`The loop also goes unstable if gain drops by ${fmt(b.gmDn,1)} dB (×${fmt(Math.pow(10,-b.gmDn/20),2)}): open-loop unstable or double-integrator systems have a lower gain limit too.`)}]:[]))}`;
  const vd=$('bdVerdict'); vd.className='pill '+cls; vd.textContent=cls==='bd'?wsT('Kararsız','Unstable'):b.pm!==null?wsT(`Faz payı ${fmt(b.pm)}°`,`Phase margin ${fmt(b.pm)}°`):'—';
}
function bodeDraw(){
  const b=CT.bode; if (!b || $('pageControl').hidden) return; const col=ctCol('pid');
  const vl=[]; if (b.wgc) vl.push({x:b.wgc,label:wsT('kazanç geçişi','gain crossover')}); if (b.wpc) vl.push({x:b.wpc,label:wsT('faz geçişi','phase crossover')});
  wsPlot($('bdMag'),{series:[{x:b.w,y:b.mag,color:col,label:wsT('kazanç','gain'),width:2}], logX:true, xMin:0.1, xMax:300, yMin:-60, yMax:60, yTicks:4, yUnit:'dB', xUnit:'rad/s', hlines:[{y:0,label:'0 dB'}], vlines:vl.map(v=>({x:v.x}))});
  const pv=b.ph.filter((_,i)=>b.w[i]<=300), pmin=Math.max(-540,Math.floor(Math.min(...pv,-180)/90)*90), pmax=Math.min(180,Math.ceil(Math.max(...pv,-90)/90)*90);
  wsPlot($('bdPh'),{series:[{x:b.w,y:b.ph,color:col,label:wsT('faz','phase'),width:2}], logX:true, xMin:0.1, xMax:300, yMin:pmin, yMax:pmax, yTicks:Math.round((pmax-pmin)/90), yUnit:'°', xUnit:'rad/s',
    hlines:[-180,-540,180].filter(v=>v>=pmin&&v<=pmax).map(v=>({y:v,label:v+'°'})), vlines:vl});
}

/* ---- Kalman ---- */
function kfRenderCtl(){
  const o=CT.kf;
  $('kfTitle').textContent=wsT('Kalman ve tamamlayıcı filtre','Kalman and complementary filter');
  $('kfSub').textContent=wsT('MPU-6050 gibi bir IMU\'da jiroskop kayar, ivmeölçer gürültülüdür. Filtre ikisini birleştirip gerçek açıyı bulur.','On an IMU like the MPU-6050 the gyro drifts and the accelerometer is noisy. The filter fuses both to find the true angle.');
  $('kfCtl').innerHTML=`<h3 class="pl-h" style="margin-top:0">${esc(wsT('Sensör','Sensor'))}</h3><div class="ws-sls">
      ${wsSlider('kf.sg',wsT('Jiroskop gürültüsü','Gyro noise'),o.sg,0,6,{unit:'°/s'})}
      ${wsSlider('kf.bias',wsT('Jiroskop kayması (bias)','Gyro bias'),o.bias,-10,10,{unit:'°/s'})}
      ${wsSlider('kf.sa',wsT('İvmeölçer gürültüsü','Accelerometer noise'),o.sa,0,10,{unit:'°'})}
      <label class="chk"><input type="checkbox" id="kfVib" ${o.vib?'checked':''}> ${esc(wsT('Motor titreşimi (12,5–14,5 s)','Motor vibration (12.5–14.5 s)'))}</label></div>
    <h3 class="pl-h">${esc(wsT('Tamamlayıcı filtre','Complementary filter'))}</h3><div class="ws-sls">${wsSlider('kf.alpha',wsT('Jiroskop payı (alfa)','Gyro share (alpha)'),o.alpha,0.8,0.999)}</div>
    <h3 class="pl-h">${esc(wsT('Kalman filtresi','Kalman filter'))}</h3><div class="ws-sls">
      ${wsSlider('kf.qa','Q_angle',o.qa,1e-5,1,{log:true})}${wsSlider('kf.qb','Q_bias',o.qb,1e-5,1,{log:true})}${wsSlider('kf.rm','R_measure',o.rm,0.01,100,{log:true})}
      <button class="btn sm" type="button" id="kfReset">${esc(wsT('Başlangıç ayarına dön','Reset to defaults'))}</button></div>
    <p class="hint">${esc(wsT('R büyüdükçe filtre ivmeölçere daha az güvenir (yumuşak ama gecikmeli). Q büyüdükçe jiroskop modeline daha az güvenir (hızlı ama gürültülü).','A larger R trusts the accelerometer less (smooth but laggy). A larger Q trusts the gyro model less (fast but noisy).'))}</p>`;
  $('kfCodeSum').textContent=wsT('Bu ayarlarla Arduino / ESP32 + MPU-6050 kodu','Arduino / ESP32 + MPU-6050 code with these settings');
  $('kfCopy').textContent=wsT('Kodu kopyala','Copy code');
}
function kfUpdate(){
  if (!CT.ready) return; const r=CT.kfr=kfSim(CT.kf); kfDraw();
  const k=(lbl,v,sub,cls='',col)=>`<div class="${cls}"><span class="lbl">${col?`<i class="ws-dot" style="background:${col}"></i>`:''}${esc(lbl)}</span><b>${fmt(v,2)}<small>°</small></b><small>${esc(sub)}</small></div>`;
  const best=r.rms.kal<=r.rms.comp, ratio=r.rms.acc/Math.max(1e-9,Math.min(r.rms.kal,r.rms.comp));
  $('kfRes').innerHTML=`<div class="ms-kpi">
      ${k(wsT('Yalnız ivmeölçer','Accelerometer only'),r.rms.acc,wsT('RMS hata','RMS error'),'',wsSeries(3))}
      ${k(wsT('Yalnız jiroskop','Gyro only'),r.rms.gyro,wsT('kayar: integral hatası birikir','drifts: integration error builds up'),'',wsSeries(4))}
      ${k(wsT('Tamamlayıcı','Complementary'),r.rms.comp,`α = ${fmt(CT.kf.alpha,3)}`,best?'':'ok',wsSeries(1))}
      ${k('Kalman',r.rms.kal,wsT(`kestirilen kayma ${fmt(r.biasEnd,2)} °/s`,`estimated bias ${fmt(r.biasEnd,2)} °/s`),best?'ok':'',wsSeries(0))}
    </div>
    <p class="fine">${esc(wsT(`${best?'Kalman':'Tamamlayıcı filtre'} ham ivmeölçere göre ${fmt(ratio,1)} kat daha doğru. Kalman, jiroskop kaymasını da kestirir (gerçek değer ${fmt(CT.kf.bias,1)} °/s); tamamlayıcı filtre kestiremez, kayma büyüdükçe sabit bir açı hatası bırakır.`,
      `${best?'Kalman':'The complementary filter'} is ${fmt(ratio,1)}× more accurate than the raw accelerometer. Kalman also estimates the gyro bias (true value ${fmt(CT.kf.bias,1)} °/s); the complementary filter cannot, and leaves a constant angle error as the bias grows.`))}</p>`;
  $('kfCode').textContent=kfCode();
}
function kfDraw(){
  const r=CT.kfr; if (!r || $('pageControl').hidden) return;
  wsPlot($('kfChart'),{series:[
      {x:r.t,y:r.acc,color:wsSeries(3),label:wsT('ivmeölçer','accel'),width:1,alpha:.55},
      {x:r.t,y:r.gyro,color:wsSeries(4),label:wsT('jiroskop','gyro'),width:1.4},
      {x:r.t,y:r.comp,color:wsSeries(1),label:wsT('tamamlayıcı','compl.'),width:1.8},
      {x:r.t,y:r.kal,color:wsSeries(0),label:'Kalman',width:2.2}],
    ref:[{x:r.t,y:r.truth}], xMin:0, xMax:16, yMin:-50, yMax:50, yTicks:4, xUnit:'s', yUnit:'°', endLabels:true,
    vlines:CT.kf.vib?[{x:12.5,label:wsT('titreşim','vibration')}]:[]});
}
function kfCode(){ const o=CT.kf, n=v=>String(+v.toPrecision(3)), en=wsL()==='en';
  return `// HoverLab · ${en?'MPU-6050 tilt angle: Kalman + complementary filter':'MPU-6050 eğim açısı: Kalman + tamamlayıcı filtre'}
// ${en?'Wiring: SDA/SCL to the I2C pins (ESP32: 21/22, Arduino Uno: A4/A5), VCC 3.3 V, GND.':'Bağlantı: SDA/SCL → I2C pinleri (ESP32: 21/22, Arduino Uno: A4/A5), VCC 3,3 V, GND.'}
#include <Wire.h>

const float Q_ANGLE = ${n(o.qa)}, Q_BIAS = ${n(o.qb)}, R_MEASURE = ${n(o.rm)};   // Kalman
const float ALPHA = ${n(o.alpha)};                                   // ${en?'complementary filter':'tamamlayıcı filtre'}

float kAngle = 0, kBias = 0, P[2][2] = {{1, 0}, {0, 1}};
float cAngle = 0;
unsigned long lastUs;

float kalman(float accAngle, float gyroRate, float dt) {
  // ${en?'Predict with the gyro':'Öngörü: jiroskop'}
  kAngle += dt * (gyroRate - kBias);
  P[0][0] += dt * (dt * P[1][1] - P[0][1] - P[1][0] + Q_ANGLE);
  P[0][1] -= dt * P[1][1];
  P[1][0] -= dt * P[1][1];
  P[1][1] += Q_BIAS * dt;
  // ${en?'Correct with the accelerometer':'Düzeltme: ivmeölçer'}
  float S = P[0][0] + R_MEASURE, K0 = P[0][0] / S, K1 = P[1][0] / S, y = accAngle - kAngle;
  kAngle += K0 * y;
  kBias += K1 * y;
  float p00 = P[0][0], p01 = P[0][1];
  P[0][0] -= K0 * p00; P[0][1] -= K0 * p01;
  P[1][0] -= K1 * p00; P[1][1] -= K1 * p01;
  return kAngle;
}

void setup() {
  Serial.begin(115200);
  Wire.begin();
  Wire.beginTransmission(0x68); Wire.write(0x6B); Wire.write(0); Wire.endTransmission();   // ${en?'wake up':'uyandır'}
  lastUs = micros();
}

void loop() {
  Wire.beginTransmission(0x68); Wire.write(0x3B); Wire.endTransmission(false);
  Wire.requestFrom(0x68, 14);
  int16_t v[7];                                                      // ax, ay, az, ${en?'temperature':'sıcaklık'}, gx, gy, gz
  for (int i = 0; i < 7; i++) { int hi = Wire.read(), lo = Wire.read(); v[i] = (int16_t)((hi << 8) | lo); }
  int16_t ay = v[1], az = v[2], gx = v[4];

  unsigned long now = micros();
  float dt = (now - lastUs) / 1e6; lastUs = now;
  float accAngle = atan2((float)ay, (float)az) * 57.29578;           // ${en?'roll from gravity (deg)':'yerçekiminden yatış açısı (°)'}
  float gyroRate = gx / 131.0;                                       // ±250 °/s → °/s

  float k = kalman(accAngle, gyroRate, dt);
  cAngle = ALPHA * (cAngle + gyroRate * dt) + (1 - ALPHA) * accAngle;

  Serial.print(accAngle); Serial.print('\\t'); Serial.print(cAngle); Serial.print('\\t'); Serial.println(k);
  delay(${Math.round(CT_TS*1000)});                                                         // ~100 Hz
}
`; }

/* ---- rehber ---- */
function ctlGuide(){
  $('ctGuideT').textContent=wsT('Hangi algoritma, ne zaman?','Which algorithm, and when?');
  const rows=[
    ['PID',wsT('Hata, hatanın birikimi ve değişim hızı üzerinden kumanda üretir. Model gerektirmez, üç sayı ayarlanır.','Acts on the error, its accumulation and its rate of change. Needs no model; three numbers to tune.'),
      wsT('İlk tercih. Arduino\'da birkaç satır, mikrosaniyeler sürer.','The first choice. A few lines on an Arduino, microseconds to run.')],
    ['LQR',wsT('Sistemin modelinden, “hata ne kadar önemli, kumanda ne kadar pahalı” sorusuna en iyi cevabı veren kazançları hesaplar.','From the system model it computes the gains that best answer “how much does error matter, how costly is effort”.'),
      wsT('Model iyi biliniyorsa ve tüm durumlar ölçülüyorsa (ya da Kalman ile kestiriliyorsa). Çalışırken PID kadar ucuzdur.','When the model is well known and all states are measured (or estimated with Kalman). As cheap as PID at run time.')],
    ['MPC',wsT('Her adımda ileriye doğru bir ufuk boyunca en iyi kumanda dizisini çözer; kumanda sınırlarını baştan bilir.','At every step it solves for the best command sequence over a horizon ahead; it knows the actuator limits from the start.'),
      wsT('Sınırlar önemliyse (doygunluk, güvenlik). Her adımda eniyileme çözer: ESP32 küçük ufukları kaldırır, Arduino Uno zorlanır.','When limits matter (saturation, safety). Solves an optimisation each step: an ESP32 handles short horizons, an Arduino Uno struggles.')],
    [wsT('Bulanık mantık','Fuzzy logic'),wsT('“Hata büyük ve hızla artıyorsa sert kumanda ver” gibi kurallarla çalışır; küçük hatada yumuşak, büyük hatada serttir.','Works with rules like “if the error is large and growing fast, command hard”; gentle on small errors, firm on large ones.'),
      wsT('Model yoksa ama sezgin varsa, ya da sistem doğrusal değilse. Kural tablosu küçük bir diziye sığar.','When you have no model but good intuition, or the system is nonlinear. The rule table fits in a small array.')],
    [wsT('Kayan kip','Sliding mode'),wsT('Durumu bir “kayma yüzeyine” iter ve orada tutar. Model hatasına ve bozucuya karşı çok dayanıklıdır.','Drives the state onto a “sliding surface” and keeps it there. Very robust to model error and disturbance.'),
      wsT('Belirsizlik büyükse. Sınır katmanı Φ küçülürse kumanda titrer (chattering): motorları ısıtır, “Kumanda hareketi” sütununda görürsün.','When uncertainty is large. With a small boundary layer Φ the command chatters: it heats motors, and you see it in the “Actuator activity” column.')],
  ];
  $('ctGuide').innerHTML=`<div class="tablewrap"><table class="cmp-table ct-guide"><thead><tr><th>${esc(wsT('Algoritma','Algorithm'))}</th><th>${esc(wsT('Nasıl çalışır?','How it works'))}</th><th>${esc(wsT('Ne zaman, hangi kartta?','When, on which board?'))}</th></tr></thead>
    <tbody>${rows.map(r=>`<tr><td><b>${esc(r[0])}</b></td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</tbody></table></div>
    <p>${wsT('<b>Sınırlar.</b> Sistemler doğrusal modellerdir; gerçek araçta sürtünme, batarya gerilimi ve sensör hataları ek fark yaratır. Ölçütler yalnızca bu senaryo içindir: farklı bozucu ve gürültüde sıralama değişir, kaydırıcılarla dene.',
      '<b>Limits.</b> The systems are linear models; on a real vehicle friction, battery voltage and sensor errors add further differences. The metrics hold for this scenario only: the ranking changes with other disturbances and noise, so try the sliders.')}</p>`;
}

function ctlRenderAll(){ ctlRenderCtl(); bodeRenderCtl(); kfRenderCtl(); ctlGuide(); }
function ctlShow(){
  if (!CT.ready){ CT.ready=true; ctLoad(); ctlRenderAll(); ctlUpdate(); bodeUpdate(); kfUpdate(); }
  setTimeout(()=>{ ctlDraw(); bodeDraw(); kfDraw(); },30);
}
function ctlLang(){ if (!CT.ready) return; ctlRenderAll(); ctlUpdate(); bodeUpdate(); kfUpdate(); }
if (typeof document!=='undefined' && document.getElementById('pageControl')){
  const pg=$('pageControl');
  pg.addEventListener('input',ctOnInput);
  pg.addEventListener('change',e=>{ const t=e.target;
    if (t.dataset.on){ CT.on[t.dataset.on]=t.checked; ctlUpdate(); ctSave(); }
    if (t.id==='kfVib'){ CT.kf.vib=t.checked; kfUpdate(); ctSave(); } });
  pg.addEventListener('click',e=>{
    const pl=e.target.closest('[data-plant]'); if (pl){ CT.plant=pl.dataset.plant; ctlRenderCtl(); bodeRenderCtl(); ctlUpdate(); bodeUpdate(); ctSave(); return; }
    const rs=e.target.closest('[data-reset]'); if (rs){ const c=rs.dataset.reset; CT.prm[CT.plant][c]={...CT_DEF[CT.plant][c]}; CT.open=c; ctlRenderCtl(); bodeRenderCtl(); ctlUpdate(); bodeUpdate(); ctSave(); return; }
    if (e.target.closest('.ct-on')){ e.stopPropagation(); return; }
    if (e.target.id==='kfReset'){ CT.kf={...CT_KF_DEF}; kfRenderCtl(); kfUpdate(); ctSave(); return; }
    if (e.target.id==='kfCopy'){ const done=m=>{ $('kfCopyMsg').textContent=m; setTimeout(()=>$('kfCopyMsg').textContent='',2500); };
      try{ navigator.clipboard.writeText(kfCode()).then(()=>done(wsT('Kopyalandı','Copied')),()=>done(wsT('Kopyalanamadı: metni elle seç','Could not copy: select the text manually'))); }catch(err){ done(wsT('Kopyalanamadı: metni elle seç','Could not copy: select the text manually')); } }
  });
  pg.addEventListener('toggle',e=>{ const d=e.target; if (d.classList && d.classList.contains('ct-item') && d.open) CT.open=d.dataset.c; },true);
  window.addEventListener('resize',()=>{ clearTimeout(CT.rt); CT.rt=setTimeout(()=>{ ctlDraw(); bodeDraw(); kfDraw(); },80); });
}
