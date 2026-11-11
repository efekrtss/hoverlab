/* HoverLab · compare.js
 * Tasarım karşılaştırma: en fazla 3 tasarımı (şu anki tasarım, kayıtlı tasarımlar, akıllı tasarımcı önerileri) yan yana koyar;
 * değerleri aynı fizik modeliyle hesaplar, her satırda en iyisini işaretler ve itki eğrilerini üst üste çizer.
 * cmpEval() DOM kullanmaz. © 2026 HoverLab. Tüm hakları saklıdır. */
'use strict';

const CMP_KEY='hoverlab-compare', CMP_MAX=3;
const CMP = { list:[], lastFocus:null, msg:'' };
try{ const a=JSON.parse(localStorage.getItem(CMP_KEY)); if (Array.isArray(a)) CMP.list=a.filter(x=>x&&x.S&&x.name).slice(0,CMP_MAX); }catch(e){}
const cmpSave = () => { try{ localStorage.setItem(CMP_KEY, JSON.stringify(CMP.list)); }catch(e){} };

/* Bir tasarımın tüm değerlerini, kullanıcının açık tasarımına dokunmadan hesaplar */
function cmpEval(st){
  const s=sanitizeState(st); if (!s) return null;
  const savedS=S, savedR=R;
  try{
    S=s; derive();
    const full=operate(1), half=operate(0.5), hov=hoverAt(C.Voc), W=C.massKg*G, mG=C.massKg*1000, TW=W>0?full.Ttot/W:0;
    R={full,half,hov,W,TW,mG};
    const tmin = hov ? (S.bat.cap/1000*S.bat.usable/100)/hov.Ib*60 : 0; R.tmin=tmin;
    const checks=checksList();
    const ce=compatEval(S,{full,checks});
    const curve=[]; for (let i=0;i<=20;i++) curve.push(operate(i/20).Ttot/G*1000);
    const part=cat=>{ const c=S.components.find(x=>x.cat===cat); return c?c.name:'—'; };
    return { mass:mG, thrust:full.Ttot/G*1000, tw:TW, hover:hov?hov.d:null, tmin, Ihov:hov?hov.Ib:null, Ifull:full.Ib,
      gw: hov&&hov.Pbat>0 ? (hov.Ttot/G*1000)/hov.Pbat : 0, risk:ce.empty?null:ce.score, level:ce.level, missing:ce.missing||0,
      n:S.motorCount, cells:S.bat.cells, cap:S.bat.cap, frame:part('frame'), motor:part('motor'), prop:part('prop'), bat:part('battery'), curve };
  } finally { S=savedS; R=savedR; derive(); }
}

function cmpAdd(name, st){
  const snap=JSON.parse(JSON.stringify(st)); delete snap.preset;
  const key=JSON.stringify(snap);
  if (CMP.list.some(x=>JSON.stringify(x.S)===key)){ CMP.msg=tl('Bu tasarım zaten karşılaştırmada.','This design is already in the comparison.'); cmpUpdate(); return false; }
  let dropped=null;
  if (CMP.list.length>=CMP_MAX) dropped=CMP.list.shift();
  CMP.list.push({name:String(name).slice(0,40), S:snap}); cmpSave();
  CMP.msg = dropped ? tl(`En fazla 3 tasarım; “${dropped.name}” çıkarıldı.`,`Up to 3 designs; “${dropped.name}” was removed.`) : tl(`“${name}” karşılaştırmaya eklendi.`,`“${name}” added to the comparison.`);
  cmpUpdate(); return true;
}
function cmpCurrentName(){
  const m=S.components.find(c=>c.cat==='motor'), b=S.components.find(c=>c.cat==='battery');
  if (S.preset && PRESETS[S.preset]) return tt(PRESETS[S.preset].label);
  const short = s => (LANG==='en'?trName(s):s).replace(/\s*\(.*?\)\s*/g,' ').trim().split(' ').slice(0,2).join(' ');
  return m||b ? [m&&short(m.name), b&&`${S.bat.cells}S ${fmt(S.bat.cap)}`].filter(Boolean).join(' · ') : tl('Tasarımım','My design');
}

/* ---- Arayüz ---- */
const CMP_COL=['--accent','--accent2','--sun'];
function cmpUpdate(){
  const n=CMP.list.length;
  document.querySelectorAll('.cmp-count').forEach(e=>{ e.textContent=n?`(${n})`:''; });
  const tray=$('cmpTray'); if (tray){ tray.hidden=!n; const t=tray.querySelector('span'); if (t) t.textContent=tl(`Karşılaştır (${n})`,`Compare (${n})`); }
  if (!$('cmpDoc').hidden) cmpRender();
  const m=$('rpMsg'); if (m && CMP.msg && $('cmpDoc').hidden){ m.textContent=CMP.msg; setTimeout(()=>{ if (m.textContent===CMP.msg) m.textContent=''; },4000); }
}
function cmpOpen(){ CMP.lastFocus=document.activeElement; cmpRender(); $('cmpDoc').hidden=false; $('cmpBack').hidden=false; document.body.classList.add('noscroll');
  requestAnimationFrame(()=>{ $('cmpDoc').classList.add('open'); $('cmpBack').classList.add('open'); $('cmpClose').focus(); drawCmpChart(); }); }
function cmpClose(){ $('cmpDoc').classList.remove('open'); $('cmpBack').classList.remove('open'); document.body.classList.remove('noscroll');
  setTimeout(()=>{ $('cmpDoc').hidden=true; $('cmpBack').hidden=true; },220); if (CMP.lastFocus) CMP.lastFocus.focus(); }
let CMP_EV=[];
function cmpRender(){
  $('cmpTitle').textContent=tl('Tasarım karşılaştırma','Design comparison');
  const L=CMP.list; CMP_EV=L.map(x=>cmpEval(x.S));
  const pct=v=>v==null?'—':(LANG==='en'?`${fmt(v*100)}%`:`%${fmt(v*100)}`);
  const nm=s=>s==='—'?s:(LANG==='en'?trName(s).replace(/(\d),(\d)/g,'$1.$2'):s);
  // [etiket, değer, biçim, en iyi: 'max' | 'min' | null]
  const rows=[
    [tl('Kalkış ağırlığı','Takeoff weight'), e=>e.mass, v=>`${fmt(v)} g`, 'min'],
    [tl('Maks. itki','Max thrust'), e=>e.thrust, v=>`${fmt(v)} g`, 'max'],
    [tl('İtki/ağırlık','Thrust-to-weight'), e=>e.tw, v=>fmt(v,2), 'max'],
    [tl('Hover gazı','Hover throttle'), e=>e.hover, pct, 'min'],
    [tl('Hover uçuş süresi','Hover flight time'), e=>e.hover?e.tmin:null, v=>v==null?'—':`${fmt(v,1)} ${tl('dk','min')}`, 'max'],
    [tl('Hover verimi','Hover efficiency'), e=>e.gw||null, v=>v==null?'—':`${fmt(v,2)} g/W`, 'max'],
    [tl('Hover akımı','Hover current'), e=>e.Ihov, v=>v==null?'—':`${fmt(v,1)} A`, 'min'],
    [tl('Tam gaz akımı','Full-throttle current'), e=>e.Ifull, v=>`${fmt(v,1)} A`, null],
    [tl('Risk puanı','Risk score'), e=>e.level==='missing'?null:e.risk, v=>v==null?'—':`${v}/100`, 'min'],
  ];
  const head = L.length ? `<tr><th><span class="sr">${esc(tl('Değer','Value'))}</span></th>${L.map((x,i)=>`<th><span class="cmp-dot" style="background:var(${CMP_COL[i]})"></span>${esc(x.name)}</th>`).join('')}</tr>` : '';
  const body = rows.map(([lab,get,f,best])=>{
    const vals=CMP_EV.map(e=>e?get(e):null), nums=vals.filter(v=>typeof v==='number');
    const bv = best&&nums.length>1 ? (best==='max'?Math.max(...nums):Math.min(...nums)) : null;
    return `<tr><th>${esc(lab)}</th>${vals.map(v=>`<td class="${bv!=null&&v===bv?'best':''}">${esc(f(v))}</td>`).join('')}</tr>`;
  }).join('') + [['Gövde','Frame','frame'],['Motor','Motor','motor'],['Pervane','Prop','prop'],['Batarya','Battery','bat']].map(([t,en,k])=>
    `<tr class="part"><th>${esc(tl(t,en))}</th>${CMP_EV.map((e,i)=>`<td>${esc(e?nm(e[k]):'—')}${k==='motor'&&e?` <small>× ${e.n}</small>`:''}</td>`).join('')}</tr>`).join('')
    + `<tr class="cmp-acts"><th></th>${L.map((x,i)=>`<td><button class="btn sm primary" data-cload="${i}" type="button">${esc(tl('Aç','Open'))}</button> <button class="btn sm" data-cdel="${i}" type="button">${esc(tl('Çıkar','Remove'))}</button></td>`).join('')}</tr>`;
  const verdict = cmpVerdict();
  $('cmpBody').innerHTML = `
    <div class="row cmp-top"><button class="btn" id="cmpAddCur" type="button">${esc(tl('+ Şu anki tasarımı ekle','+ Add current design'))}</button>${L.length?`<button class="linkbtn" id="cmpClear" type="button">${esc(tl('Hepsini temizle','Clear all'))}</button>`:''}</div>
    <p class="cm-msg" role="status">${esc(CMP.msg||'')}</p>
    ${L.length<2 ? `<div class="dz-none"><b>${esc(tl('Karşılaştırmak için en az 2 tasarım ekle.','Add at least 2 designs to compare.'))}</b><p>${esc(tl('Şu anki tasarımı buradan, kayıtlı tasarımlarını "Tasarımlarım" listesinden, önerileri de Akıllı tasarımcıdan ekleyebilirsin.','Add the current design here, saved ones from "My designs", and suggestions from the Smart designer.'))}</p></div>`:''}
    ${L.length ? `<div class="tablewrap" tabindex="0" role="region" aria-label="${esc(tl('Karşılaştırma tablosu','Comparison table'))}"><table class="cmp-table">${head}${body}</table></div>
      ${verdict?`<p class="cmp-verdict">${esc(verdict)}</p>`:''}
      <h3>${esc(tl('Gaz – toplam itki','Throttle – total thrust'))}</h3>
      <canvas id="cmpChart" class="cmp-chart" aria-label="${esc(tl('İtki eğrileri','Thrust curves'))}"></canvas>
      <p class="hint">${esc(tl('Kesik çizgiler her tasarımın ağırlığıdır; eğrinin bu çizgiyi kestiği yer hover gazıdır.','Dashed lines are each design\'s weight; where a curve crosses its line is the hover throttle.'))}</p>` : ''}`;
  CMP.msg='';
  $('cmpAddCur').addEventListener('click',()=>{ if (!S.components.length){ CMP.msg=tl('Önce tasarıma parça ekle.','Add parts to the design first.'); cmpRender(); return; } cmpAdd(cmpCurrentName(), S); drawCmpChart(); });
  const cl=$('cmpClear'); if (cl) cl.addEventListener('click',()=>{ CMP.list=[]; cmpSave(); cmpUpdate(); });
  $('cmpBody').querySelectorAll('[data-cload]').forEach(b=>b.addEventListener('click',()=>{ const x=CMP.list[+b.dataset.cload];
    if (applyState({...x.S, preset:null})){ cmpClose(); setTab('tGovde'); document.getElementById('tasarim').scrollIntoView({behavior:'smooth'}); stageNote(tl(`“${x.name}” açıldı.`,`“${x.name}” opened.`)); } }));
  $('cmpBody').querySelectorAll('[data-cdel]').forEach(b=>b.addEventListener('click',()=>{ CMP.list.splice(+b.dataset.cdel,1); cmpSave(); cmpUpdate(); drawCmpChart(); }));
  drawCmpChart();
}
// Kısa yorum: hangisi neden öne çıkıyor
function cmpVerdict(){
  const E=CMP_EV.map((e,i)=>e&&{...e,name:CMP.list[i].name}).filter(Boolean); if (E.length<2) return '';
  const ok=E.filter(e=>e.hover!=null && e.level!=='missing');
  if (!ok.length) return tl('Hiçbiri askıda kalamıyor ya da parçası eksik.','None of them can hover or all have missing parts.');
  const longest=ok.reduce((a,b)=>b.tmin>a.tmin?b:a), strongest=ok.reduce((a,b)=>b.tw>a.tw?b:a), safest=ok.reduce((a,b)=>(b.risk??99)<(a.risk??99)?b:a);
  const parts=[tl(`En uzun uçan: ${longest.name} (${fmt(longest.tmin,1)} dk).`,`Longest flight: ${longest.name} (${fmt(longest.tmin,1)} min).`),
    tl(`En güçlü: ${strongest.name} (itki/ağırlık ${fmt(strongest.tw,1)}).`,`Most powerful: ${strongest.name} (thrust/weight ${fmt(strongest.tw,1)}).`)];
  if (safest.risk!=null) parts.push(tl(`En düşük risk: ${safest.name} (${safest.risk}/100).`,`Lowest risk: ${safest.name} (${safest.risk}/100).`));
  return parts.join(' ');
}
function drawCmpChart(){
  const cv=$('cmpChart'); if (!cv || !CMP_EV.length) return;
  const {ctx,w,h}=setupCanvas(cv); if (w<10) return;
  const ink=cssVar('--ink'), muted=cssVar('--muted'), line=cssVar('--line');
  ctx.clearRect(0,0,w,h);
  const E=CMP_EV.filter(Boolean); if (!E.length) return;
  const maxT=niceMax(Math.max(...E.map(e=>Math.max(e.curve[20],e.mass)))*1.05);
  const L=50,Rr=12,T=10,B=26,pw=w-L-Rr,ph=h-T-B, X=x=>L+x*pw, Y=v=>T+ph-v/maxT*ph;
  ctx.font='11px "JetBrains Mono", monospace'; ctx.lineWidth=1;
  for (let k=0;k<=4;k++){ const y=T+ph*k/4; ctx.strokeStyle=line; ctx.beginPath(); ctx.moveTo(L,y); ctx.lineTo(L+pw,y); ctx.stroke();
    ctx.fillStyle=muted; ctx.textAlign='right'; ctx.textBaseline='middle'; ctx.fillText(fmt(maxT*(1-k/4)),L-8,y); }
  ctx.textAlign='center'; ctx.textBaseline='top'; for (let k=0;k<=4;k++) ctx.fillText((k*25)+'%',X(k/4),T+ph+8);
  CMP_EV.forEach((e,i)=>{ if(!e) return; const col=cssVar(CMP_COL[i]);
    ctx.strokeStyle=col; ctx.lineWidth=2.5; ctx.beginPath(); e.curve.forEach((v,j)=>j?ctx.lineTo(X(j/20),Y(v)):ctx.moveTo(X(0),Y(v))); ctx.stroke();
    ctx.setLineDash([5,4]); ctx.lineWidth=1.5; ctx.beginPath(); ctx.moveTo(L,Y(e.mass)); ctx.lineTo(L+pw,Y(e.mass)); ctx.stroke(); ctx.setLineDash([]);
    if (e.hover!=null){ ctx.fillStyle=cssVar('--surface'); ctx.strokeStyle=col; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(X(e.hover),Y(e.mass),4.5,0,7); ctx.fill(); ctx.stroke(); }
  });
}
if (typeof document!=='undefined' && document.getElementById('cmpDoc')){
  document.querySelectorAll('[data-open-cmp]').forEach(b=>b.addEventListener('click',cmpOpen));
  $('cmpClose').addEventListener('click',cmpClose); $('cmpBack').addEventListener('click',cmpClose);
  document.addEventListener('keydown',e=>{ if(e.key==='Escape' && !$('cmpDoc').hidden) cmpClose(); });
  $('cmpAddBtn').addEventListener('click',()=>{ if (!S.components.length){ const m=$('rpMsg'); if (m) m.textContent=tl('Önce tasarıma parça ekle.','Add parts to the design first.'); return; } cmpAdd(cmpCurrentName(), S); });
  $('savedList').addEventListener('click',e=>{ const b=e.target.closest('[data-cmp]'); if(!b) return; const d=getDesigns()[+b.dataset.cmp]; if (d) cmpAdd(d.name, d.S); });
  window.addEventListener('resize',()=>{ if (!$('cmpDoc').hidden) drawCmpChart(); });
  cmpUpdate();
}
function cmpLang(){ cmpUpdate(); }
