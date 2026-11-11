/* HoverLab · designer.js
 * Akıllı tasarımcı: kullanıcının hedefine (boyut, kullanım, motor sayısı, uçuş süresi, ek yük) göre katalogdaki
 * gövde–motor–pervane–batarya–ESC kombinasyonlarını fizik modeliyle tarar ve en iyi 3 tasarımı önerir.
 * designSearch() DOM kullanmaz; tests/ altında doğrudan çalıştırılır.
 * © 2026 HoverLab. Tüm hakları saklıdır. */
'use strict';

/* ---- Sınıflar ve profiller ---- */
const DZ_SIZES = {
  micro: {lo:0,   hi:2.6,  avA:0.15, cable:4,  tr:'Mikro (≤2,5″)',     en:'Micro (≤2.5″)'},
  small: {lo:2.6, hi:4.5,  avA:0.5,  cable:8,  tr:'Küçük (3–4″)',      en:'Small (3–4″)'},
  fpv:   {lo:4.5, hi:6.5,  avA:0.8,  cable:18, tr:'FPV (5–6″)',        en:'FPV (5–6″)'},
  lr:    {lo:6.5, hi:10.5, avA:0.9,  cable:22, tr:'Orta (7–10″)',      en:'Medium (7–10″)'},
  big:   {lo:10.5,hi:99,   avA:1.2,  cable:40, tr:'Büyük (10″ üstü)',  en:'Large (over 10″)'},
  any:   {lo:0,   hi:99,   avA:null, cable:null, tr:'Fark etmez',      en:'Any size'},
};
const DZ_USES = {
  race:      {tw:5,   hover:0.40, tr:'Yarış / freestyle', en:'Racing / freestyle', score:(r)=>3*Math.min(r.tw,10)+0.5*r.tmin},
  general:   {tw:3,   hover:0.50, tr:'Genel uçuş',        en:'General flying',     score:(r)=>r.tmin+4*Math.min(r.tw,5)},
  endurance: {tw:1.8, hover:0.65, tr:'Uzun uçuş',         en:'Long flights',       score:(r)=>r.tmin+0.5*Math.min(r.tw,3)},
  cargo:     {tw:2,   hover:0.65, tr:'Yük taşıma',        en:'Carrying a payload', score:(r)=>r.tmin+0.5*Math.min(r.tw,3)},
};
const sizeOf = d => d<=2.6?'micro':d<=4.5?'small':d<=6.5?'fpv':d<=10.5?'lr':'big';

/* Önerilen elektronik seti (kullanıcının mevcut tasarımı yoksa) */
function dzElectronics(sz, cls){
  const C=(name,w)=>({name, w, qty:1, pm:false, cat:CATALOG.find(i=>i.name===name).cat});
  if (sz==='micro') return [C('ESP32-C3 SuperMini',2),C('MPU-6050 IMU modülü (GY-521)',2.5),C('ESP-NOW (ESP32 dahili, ek ağırlık yok)',0)];
  if (sz==='small') return [C('F411 uçuş kontrolcüsü (20×20)',4),C('ELRS 2,4 GHz alıcı (nano)',0.7),C('FPV kamera (nano)',3),C('Analog VTX 25–400 mW (nano)',2.5)];
  if (sz==='fpv')   return [C('F405 uçuş kontrolcüsü (30×30)',8),C('ELRS alıcı (nano)',1),C('FPV kamera (mikro)',6),C('Analog VTX + anten',8)];
  if (sz==='lr' && !cls.big) return [C('F405 uçuş kontrolcüsü (30×30)',8),C('ELRS 900 MHz alıcı',2),C('GPS M10 mini',8),C('FPV kamera (mikro)',6),C('Analog VTX + anten',8)];
  return [C('Pixhawk 6C',59),C('GPS M9N + pusula',25),C('ELRS 900 MHz alıcı',2),C('Telemetri radyosu 433/915 MHz',15),C('Güç modülü (akım + gerilim)',15)];
}

/* En hafif uygun sürücü: tip, hücre aralığı, akım ve (4'ü 1 arada için) kontrolcü yığın ölçüsü */
function dzPickEsc(N, brushed, cells, needA, imax, fcMount){
  const need=Math.max(needA*1.15, imax*0.8);
  let best=null;
  CATALOG.filter(i=>i.cat==='esc').forEach(it=>{
    const [lo,hi,type,ch]=escInfo({name:it.name});
    if ((type==='br')!==brushed || cells<lo || cells>hi || it.spec.esc<need) return;
    let qty, w;
    if (ch===4){ if (N!==4) return; const m=mountOf({name:it.name}); if (m && fcMount && Math.abs(m-fcMount)>1) return; qty=1; w=it.w; }
    else { qty=N; w=it.w*N; }
    if (!best || w<best.wTot) best={it, qty, pm:ch===1, wTot:w};
  });
  return best;
}

/* ---- Hızlı yaklaşık değerlendirme ----
 * operate() kütleden bağımsızdır; gaz–itki eğrisini 9 noktada örnekleyip hover noktasını doğrusal ara değerle buluruz.
 * Son elemede en iyi adaylar tam modelle (operate + hoverAt) yeniden hesaplanır. */
const DZ_D=[0.15,0.25,0.35,0.45,0.55,0.65,0.75,0.87,1];
function dzCurve(){ return DZ_D.map(d=>operate(d)); }
function dzHoverFromCurve(curve, W){
  if (curve[curve.length-1].Ttot < W) return null;
  for (let i=1;i<curve.length;i++){ const a=curve[i-1], b=curve[i];
    if (b.Ttot>=W){ const t=(W-a.Ttot)/Math.max(1e-9,b.Ttot-a.Ttot); return {d:a.d+t*(b.d-a.d), Ib:a.Ib+t*(b.Ib-a.Ib)}; } }
  return null;
}
// Gövde sınıfına göre gerçekçi en büyük kalkış ağırlığı (g): pervane çapının karesiyle ölçeklenir.
const dzMaxAUW = (maxP, arms) => 30*maxP*maxP*(arms/4);

/* ---- Arama ----
 * goal: {size, use, n, minTime, payload, chem:'lipo'|'liion'|'any', elec:'auto'|'mine'}
 * opts: {base: mevcut tasarım (S), onProgress(k), yieldEvery}
 * Dönen: {results:[en fazla 3], tried, found, reasons} */
async function designSearch(goal, opts={}){
  const base=opts.base||S, use=DZ_USES[goal.use]||DZ_USES.general, N=goal.n||4, wantSize=DZ_SIZES[goal.size]?goal.size:'any';
  const reasons={size:0, thrust:0, hover:0, current:0, battery:0, weight:0, compat:0, time:0};
  const frames=CATALOG.filter(i=>i.cat==='frame' && FRAME_INFO[i.name]).filter(i=>{ const [mp,arms]=FRAME_INFO[i.name]; const sz=DZ_SIZES[wantSize];
    return arms===N && mp>sz.lo && mp<=sz.hi; });
  if (!frames.length) return {results:[], tried:0, found:0, reasons:{...reasons, size:1}, noFrame:true};
  const props=CATALOG.filter(i=>i.cat==='prop'), motors=CATALOG.filter(i=>i.cat==='motor');
  const bats=CATALOG.filter(i=>i.cat==='battery' && (goal.chem==='any'||!goal.chem||i.spec.chem===goal.chem));
  const cellsList=[...new Set(bats.map(b=>b.spec.cells))];
  const mineElec = goal.elec==='mine' ? base.components.filter(c=>['fc','sensor','rx','video','safety'].includes(c.cat)).map(c=>({...c})) : null;
  const payload=Math.max(0, +goal.payload||0), minTime=Math.max(0,+goal.minTime||0);
  const saved=S, env=base.env||{alt:0,temp:20,cda:0.02};
  const cands=[]; let tried=0, k=0;
  // Arayüz donmasın diye ~40 ms'de bir tarayıcıya nefes aldır (her adımda beklemek aramayı çok yavaşlatır)
  const now=()=>(typeof performance!=='undefined'?performance.now():Date.now()); let last=now();
  const tick=async()=>{ k++; if (now()-last>40){ if (opts.onProgress) opts.onProgress(k); await new Promise(r=>setTimeout(r,0)); last=now(); } };
  try{
    for (const fr of frames){
      const [maxP, arms]=FRAME_INFO[fr.name], sz=sizeOf(maxP), szi=DZ_SIZES[sz], auwMax=dzMaxAUW(maxP, arms);
      const elec = mineElec && mineElec.length ? mineElec : dzElectronics(sz, {big:N>4});
      const fcRow = elec.find(c=>c.cat==='fc'), fcMount = fcRow ? mountOf(fcRow) : null;
      const baseRows = [{name:fr.name,w:fr.w,qty:1,pm:false,cat:'frame'}, ...elec, {name:'Kablo, vida, kayış',w:szi.cable,qty:1,pm:false,cat:'other'}]
        .concat(payload>0?[{name:'Faydalı yük',w:payload,qty:1,pm:false,cat:'other'}]:[]);
      const baseMass = baseRows.reduce((a,c)=>a+c.w*c.qty,0);
      const cda = sz==='micro'?0.004:sz==='small'?0.008:sz==='fpv'?0.012:sz==='lr'?0.03:0.07;
      for (const pr of props.filter(p=>p.spec.d<=maxP*1.04 && p.spec.d>=maxP*0.6)){
        const prop={d:pr.spec.d,p:pr.spec.p,b:pr.spec.b,ct:'',cp:''};
        for (const mo of motors){
          const brushed = RE.brushed.test(mo.name) && !RE.brushless.test(mo.name);
          const motorMass=(mo.w+pr.w)*N;
          if (baseMass+motorMass > auwMax){ reasons.weight++; continue; }
          for (const cells of cellsList){
            if (brushed && cells > (/7[,.]4 ?V|2s/i.test(mo.name)?2:1)) continue;
            const hint=mo.name.match(/\((\d+)S\)/i); if (hint && cells>+hint[1]) continue;
            // 1) Ön eleme: tam gazda motor + pervane
            S={motorCount:N, components:[], motor:{...mo.spec}, prop, bat:{chem:'lipo',cells,cap:1000,crate:100,rint:0.02,esc:999,avA:0,usable:80}, env}; derive();
            const mp=motorPoint(C.Voc*0.97); tried++; await tick();
            const mach=mp.rpm/60*Math.PI*C.D/343, load=mp.rpm/Math.max(1,mo.spec.kv*C.Voc*0.97);
            if (mp.I>mo.spec.imax*1.25 || load<0.5 || mach>0.8){ reasons.current++; continue; }
            const Tg=mp.T*N/G*1000;
            if (Tg < (baseMass+motorMass)*use.tw*0.9){ reasons.thrust++; continue; }
            for (const bt of bats.filter(b=>b.spec.cells===cells)){
              const est=baseMass+motorMass+bt.w;
              if (est > auwMax || bt.w > 0.5*est){ reasons.weight++; continue; }
              if (Tg < est*use.tw*0.95){ reasons.thrust++; continue; }
              // 2) Yaklaşık değerlendirme (eğri örnekleme)
              S={motorCount:N, components:[], motor:{...mo.spec}, prop, bat:{chem:bt.spec.chem,cells,cap:bt.spec.cap,crate:bt.spec.crate,rint:bt.spec.rint,esc:999,avA:szi.avA,usable:80}, env:{...env,cda}}; derive();
              const curve=dzCurve(), full=curve[curve.length-1]; await tick();
              const esc=dzPickEsc(N, brushed, cells, full.Im*full.d, mo.spec.imax, fcMount);
              if (!esc){ reasons.current++; continue; }
              const mass=est+esc.wTot;
              if (mass > auwMax){ reasons.weight++; continue; }
              const tw=full.Ttot/(mass/1000*G);
              if (tw<use.tw){ reasons.thrust++; continue; }
              if (full.Ib > bt.spec.cap/1000*bt.spec.crate){ reasons.battery++; continue; }
              const hv=dzHoverFromCurve(curve, mass/1000*G);
              if (!hv || hv.d>use.hover){ reasons.hover++; continue; }
              const tmin=(bt.spec.cap/1000*0.8)/hv.Ib*60;
              const r={tw, tmin, mass, fr, mo, pr, bt, esc, N, prop, cda, baseRows, brushed};
              r.score=use.score(r)+(tmin>=minTime?1000:0);
              cands.push(r);
            }
          }
        }
      }
    }
    // 3) En iyi adayları tam modelle doğrula, uyumluluğu denetle, çeşitliliği koru
    cands.sort((a,b)=>b.score-a.score);
    const out=[]; let checked=0;
    for (const c of cands){
      if (out.length===3 || checked>=60) break;
      if (out.some(o=>(o.motor===c.mo.name&&o.prop===c.pr.name)||(o.motor===c.mo.name&&o.bat===c.bt.name))) continue;
      checked++;
      const rows=[...c.baseRows,{name:c.mo.name,w:c.mo.w,qty:c.N,pm:true,cat:'motor'},{name:c.pr.name,w:c.pr.w,qty:c.N,pm:true,cat:'prop'},
        {name:c.bt.name,w:c.bt.w,qty:1,pm:false,cat:'battery'},{name:c.esc.it.name,w:c.esc.it.w,qty:c.esc.pm?c.N:1,pm:c.esc.pm,cat:'esc'}];
      S={motorCount:c.N, components:rows, motor:{...c.mo.spec}, prop:{...c.prop},
         bat:{chem:c.bt.spec.chem,cells:c.bt.spec.cells,cap:c.bt.spec.cap,crate:c.bt.spec.crate,rint:c.bt.spec.rint,esc:c.esc.it.spec.esc,avA:S.bat.avA,usable:80}, env:{...env,cda:c.cda}};
      S.bat.avA=DZ_SIZES[sizeOf(FRAME_INFO[c.fr.name][0])].avA; derive();
      const full=operate(1), hov=hoverAt(C.Voc), W=C.massKg*G; await tick();
      if (!hov || hov.d>use.hover+0.02 || full.Ttot/W<use.tw*0.98){ reasons.hover++; continue; }
      const ce=compatEval(S,{full,checks:[]});
      if (ce.items.some(x=>x.l==='bd')){ reasons.compat++; continue; }
      const tmin=(c.bt.spec.cap/1000*0.8)/hov.Ib*60;
      out.push({tw:full.Ttot/W, tmin, hover:hov.d, mass:C.massKg*1000, warns:ce.items.filter(x=>x.l==='wn').length,
        frame:c.fr.name, motor:c.mo.name, prop:c.pr.name, bat:c.bt.name, esc:c.esc.it.name, escQty:c.esc.pm?c.N:1,
        meetsTime:tmin>=minTime, state:JSON.parse(JSON.stringify(S))});
    }
    if (out.some(o=>!o.meetsTime)) reasons.time++;
    return {results:out, tried, found:cands.length, reasons};
  } finally { S=saved; derive(); }
}

/* ---- Tarayıcı tarafı: panel ---- */
const DZ = {goal:{size:'fpv', use:'general', n:4, minTime:0, payload:0, chem:'any', elec:'auto'}, res:null, busy:false, lastFocus:null};
function dzOpen(){
  DZ.lastFocus=document.activeElement;
  if (S && S.components.some(c=>c.cat==='prop')){ const k=sizeOf(S.prop.d); DZ.goal.size=k; DZ.goal.n=[4,6,8].includes(S.motorCount)?S.motorCount:4; }
  dzRender(); $('dzDoc').hidden=false; $('dzBack').hidden=false; document.body.classList.add('noscroll');
  requestAnimationFrame(()=>{ $('dzDoc').classList.add('open'); $('dzBack').classList.add('open'); $('dzClose').focus(); });
}
function dzClose(){ $('dzDoc').classList.remove('open'); $('dzBack').classList.remove('open'); document.body.classList.remove('noscroll');
  setTimeout(()=>{ $('dzDoc').hidden=true; $('dzBack').hidden=true; },220); if (DZ.lastFocus) DZ.lastFocus.focus(); }
const dzChips=(key,opts)=>`<div class="dz-chips" role="group" data-k="${key}">${opts.map(([v,l])=>`<button type="button" data-v="${v}" aria-pressed="${String(DZ.goal[key])===String(v)}">${esc(l)}</button>`).join('')}</div>`;
function dzRender(){
  const g=DZ.goal, L=LANG==='en'?'en':'tr', hasMine=S&&S.components.some(c=>c.cat==='fc');
  if (!hasMine && g.elec==='mine') g.elec='auto';
  $('dzTitle').textContent=tl('Akıllı tasarımcı','Smart designer');
  $('dzBody').innerHTML=`
    <p class="lead">${esc(tl('Ne istediğini söyle; HoverLab katalogdaki parçaları fizik modeliyle tarayıp en uygun 3 drone\'u kursun.','Tell us what you want; HoverLab scans the catalog with its physics model and builds the 3 best drones.'))}</p>
    <form id="dzForm" class="dz-form">
      <span class="lbl">${esc(tl('Boyut (pervane)','Size (propeller)'))}</span>
      ${dzChips('size',Object.entries(DZ_SIZES).map(([k,v])=>[k,v[L]]))}
      <span class="lbl">${esc(tl('Ne için kullanacaksın?','What will you use it for?'))}</span>
      ${dzChips('use',Object.entries(DZ_USES).map(([k,v])=>[k,v[L]]))}
      <span class="lbl">${esc(tl('Motor sayısı','Motor count'))}</span>
      ${dzChips('n',[[4,'4'],[6,'6'],[8,'8']])}
      <div class="dz-row">
        <label class="field"><span class="lbl">${esc(tl('En az uçuş süresi (dk)','Minimum flight time (min)'))}</span><input type="number" id="dzTime" min="0" max="120" step="1" value="${g.minTime}"></label>
        <label class="field"><span class="lbl">${esc(tl('Ek yük (g)','Extra payload (g)'))}</span><input type="number" id="dzPay" min="0" max="20000" step="10" value="${g.payload}"></label>
      </div>
      <span class="lbl">${esc(tl('Batarya','Battery'))}</span>
      ${dzChips('chem',[['any',tl('Fark etmez','Any')],['lipo','LiPo'],['liion','Li-ion']])}
      <span class="lbl">${esc(tl('Elektronik (kontrolcü, alıcı, kamera…)','Electronics (controller, receiver, camera…)'))}</span>
      ${dzChips('elec',[['auto',tl('Boyuta göre öner','Suggest by size')]].concat(hasMine?[['mine',tl('Şu anki tasarımımdakiler','From my current design')]]:[]))}
      <button class="btn primary dz-go" type="submit">${esc(tl('Tasarla','Design it'))}</button>
    </form>
    <div id="dzOut" aria-live="polite"></div>`;
  $('dzBody').querySelectorAll('.dz-chips').forEach(box=>box.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return;
    const k=box.dataset.k; DZ.goal[k]= k==='n' ? +b.dataset.v : b.dataset.v; box.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b)); }));
  $('dzForm').addEventListener('submit',dzRun);
  if (DZ.res) dzShow();
}
async function dzRun(e){
  e.preventDefault(); if (DZ.busy) return;
  DZ.goal.minTime=Math.max(0,parseFloat($('dzTime').value)||0); DZ.goal.payload=Math.max(0,parseFloat($('dzPay').value)||0);
  DZ.busy=true; document.body.classList.add('dz-busy'); const out=$('dzOut'), btn=document.querySelector('.dz-go'); btn.disabled=true;
  out.innerHTML=`<div class="dz-prog"><span></span></div><p class="hint">${esc(tl('Kombinasyonlar deneniyor…','Trying combinations…'))}</p>`;
  const bar=out.querySelector('.dz-prog span'); let p=0;
  try{
    DZ.res = await designSearch(DZ.goal, {base:S, onProgress:()=>{ p=Math.min(95,p+1.5); bar.style.width=p+'%'; }});
    dzShow();
  }catch(err){ console.error(err); out.innerHTML=`<p class="hint">${esc(tl('Bir hata oluştu.','Something went wrong.'))}</p>`; }
  DZ.busy=false; document.body.classList.remove('dz-busy'); btn.disabled=false;
}
const DZ_REASON = {
  size:   ()=>tl('Bu boyut ve motor sayısında katalogda gövde yok.','No frame in the catalog for this size and motor count.'),
  thrust: ()=>tl('İtki yetmiyor: ek yükü azalt ya da kullanım amacını "Uzun uçuş"a çek.','Not enough thrust: reduce the payload or switch the use to "Long flights".'),
  hover:  ()=>tl('Askıda kalma gazı çok yüksek çıkıyor; daha büyük boyut dene.','Hover throttle comes out too high; try a larger size.'),
  current:()=>tl('Motorlar aşırı akım çekiyor; daha büyük boyut ya da daha düşük uçuş hedefi dene.','Motors draw too much current; try a larger size or a lower target.'),
  battery:()=>tl('Bataryalar bu akımı veremiyor (C değeri yetersiz).','Batteries can\'t deliver this current (C rating too low).'),
  compat: ()=>tl('Parça uyumsuzluğu çıkıyor.','Parts turn out incompatible.'),
  weight: ()=>tl('Bu boyuttaki gövdeler bu kadar ağırlığı taşıyamaz: ek yükü azalt ya da daha büyük boyut seç.','Frames of this size can\'t carry that much weight: reduce the payload or pick a larger size.'),
  time:   ()=>tl('İstenen uçuş süresine ulaşılamıyor; en yakın sonuçlar gösteriliyor.','The target flight time can\'t be reached; showing the closest results.'),
};
function dzShow(){
  const out=$('dzOut'), r=DZ.res; if (!out||!r) return;
  if (!r.results.length){
    const top=Object.entries(r.reasons).filter(([k])=>k!=='time').sort((a,b)=>b[1]-a[1])[0];
    out.innerHTML=`<div class="dz-none"><b>${esc(tl('Bu hedefe uyan tasarım bulunamadı.','No design matches this goal.'))}</b><p>${esc(r.noFrame?DZ_REASON.size():(DZ_REASON[top&&top[1]?top[0]:'thrust']||DZ_REASON.thrust)())}</p></div>`;
    return;
  }
  const best={t:Math.max(...r.results.map(x=>x.tmin)), w:Math.max(...r.results.map(x=>x.tw)), m:Math.min(...r.results.map(x=>x.mass))};
  const nm=s=>LANG==='en'?trName(s).replace(/(\d),(\d)/g,'$1.$2'):s;
  out.innerHTML = (r.results.some(x=>!x.meetsTime)?`<p class="dz-note">${esc(DZ_REASON.time())}</p>`:'') + r.results.map((x,i)=>{
    const tags=[]; if (x.tmin===best.t) tags.push(tl('En uzun uçuş','Longest flight')); if (x.tw===best.w) tags.push(tl('En güçlü','Most powerful')); if (x.mass===best.m) tags.push(tl('En hafif','Lightest'));
    return `<article class="dz-card">
      <header><span class="dz-rank">${i+1}</span><div>${tags.map(t=>`<span class="pill ok">${esc(t)}</span>`).join(' ')}</div></header>
      <div class="dz-kpi">
        <div><b>${fmt(x.tmin,1)}</b><small>${esc(tl('dk uçuş','min flight'))}</small></div>
        <div><b>${fmt(x.tw,1)}</b><small>${esc(tl('itki/ağırlık','thrust/weight'))}</small></div>
        <div><b>${fmt(x.mass)}</b><small>g</small></div>
        <div><b>${LANG==='en'?fmt(x.hover*100)+'%':'%'+fmt(x.hover*100)}</b><small>${esc(tl('hover gazı','hover throttle'))}</small></div>
      </div>
      <ul class="dz-parts">
        <li><span>${esc(tl('Gövde','Frame'))}</span>${esc(nm(x.frame))}</li>
        <li><span>${esc(tl('Motor','Motor'))}</span>${x.state.motorCount} × ${esc(nm(x.motor))}</li>
        <li><span>${esc(tl('Pervane','Prop'))}</span>${x.state.motorCount} × ${esc(nm(x.prop))}</li>
        <li><span>${esc(tl('Batarya','Battery'))}</span>${esc(nm(x.bat))}</li>
        <li><span>ESC</span>${x.escQty>1?x.escQty+' × ':''}${esc(nm(x.esc))}</li>
      </ul>
      ${x.warns?`<p class="hint">${esc(tl(`${x.warns} küçük uyarı var; yükleyince Uygunluk panelinde görünür.`,`${x.warns} minor warning(s); you'll see them in the Compatibility panel after loading.`))}</p>`:''}
      <div class="row"><button class="btn primary" type="button" data-load="${i}">${esc(tl('Bu tasarımı yükle','Load this design'))}</button><button class="btn" type="button" data-dzcmp="${i}">${esc(tl('Karşılaştırmaya ekle','Add to comparison'))}</button></div>
    </article>`; }).join('') + (r.results.length>1&&typeof cmpAdd==='function'?`<button class="btn dz-cmpall" type="button" id="dzCmpAll">${esc(tl(`Bu ${r.results.length} öneriyi karşılaştır`,`Compare these ${r.results.length} suggestions`))}</button>`:'') + `<p class="fine">${esc(tl(`${fmt(r.tried)} motor–pervane–gerilim eşleşmesi denendi, ${fmt(r.found)} uygun tasarım bulundu. Sonuçlar fizik modeline dayalı tahminlerdir; parçaları almadan önce üretici verisiyle doğrula.`,
      `${fmt(r.tried)} motor–prop–voltage pairings tried, ${fmt(r.found)} valid designs found. Results are model estimates; verify with maker data before buying parts.`))}</p>`;
  const dzName=(x,i)=>tl(`Öneri ${i+1}`,`Suggestion ${i+1}`)+' · '+(LANG==='en'?trName(x.motor):x.motor).split(' ')[0]+' · '+x.state.bat.cells+'S '+fmt(x.state.bat.cap)+' mAh';
  out.querySelectorAll('[data-dzcmp]').forEach(b=>b.addEventListener('click',()=>{ const i=+b.dataset.dzcmp; cmpAdd(dzName(r.results[i],i), r.results[i].state); b.textContent=tl('Eklendi ✓','Added ✓'); b.disabled=true; }));
  const ca=$('dzCmpAll'); if (ca) ca.addEventListener('click',()=>{ CMP.list=[]; r.results.forEach((x,i)=>cmpAdd(dzName(x,i), x.state)); dzClose(); setTimeout(cmpOpen,250); });
  out.querySelectorAll('[data-load]').forEach(b=>b.addEventListener('click',()=>{ const x=r.results[+b.dataset.load];
    if (applyState({...x.state, preset:null})){ dzClose(); setTab('tGovde'); document.getElementById('tasarim').scrollIntoView({behavior:'smooth'});
      stageNote(tl('Akıllı tasarımcının önerisi yüklendi. Parçaları ve ağırlıkları dilediğin gibi değiştirebilirsin.','The smart designer\'s suggestion is loaded. Change parts and weights as you like.')); } }));
}
if (typeof document!=='undefined' && document.getElementById('dzDoc')){
  document.querySelectorAll('[data-open-dz]').forEach(b=>b.addEventListener('click',dzOpen));
  $('dzClose').addEventListener('click',dzClose); $('dzBack').addEventListener('click',dzClose);
  document.addEventListener('keydown',e=>{ if(e.key==='Escape' && !$('dzDoc').hidden) dzClose(); });
}
function dzLang(){ if (!$('dzDoc').hidden) dzRender(); }
