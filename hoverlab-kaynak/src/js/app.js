/* HoverLab · app.js
 * Uygulama döngüsü, kayıt, kayıtlı tasarımlar, olay bağlantıları ve başlatma.
 * © 2026 HoverLab. Tüm hakları saklıdır. */
'use strict';

/* ================= HUD + loop ================= */
function updHud(){
  $('hAlt').innerHTML=`${fmt(sim.alt,1)}<small>m</small>`;
  const ti=tiltInfo(); $('hVs').textContent=`↕ ${sim.v>=0?'+':''}${fmt(sim.v,1)} m/s · ↔ ${fmt(Math.hypot(sim.vf,sim.vr),1)} m/s · θ ${fmt(ti.deg)}°`;
  $('hT').textContent=fmt((sim.Teff??sim.T)/G*1000)+' g'; $('hI').textContent=fmt(sim.Ib,1)+' A';
  $('hBat').textContent=fmt(sim.soc*100)+'%'; const bb=$('batBar'); bb.style.width=(sim.soc*100)+'%'; bb.style.background=sim.soc>0.3?'var(--good)':sim.soc>0.15?'var(--warn)':'var(--bad)';
  const s=Math.floor(sim.t); $('hTime').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
  const st=$('simState'), hs=Math.hypot(sim.vf,sim.vr); let c='ok', tx='Yerde';
  if (C.massKg<=0){ c=''; tx='Bileşen yok'; }
  else if (sim.soc<=0){ c='bd'; tx='Batarya bitti'; }
  else if (sim.chuteOn && sim.alt>0.01){ c='wn'; tx='Paraşütle iniyor'; }
  else if (sim.mode!=='manual'){ c=sim.mode==='tumble'||sim.mode==='drop'?'bd':'wn'; tx=MODE_TXT[sim.mode]; }
  else if (sim.alt<=0.01 && sim.landing && sim.thr===0){ const L=sim.landing; c=L.kind==='soft'?'ok':L.kind==='hard'?'wn':'bd'; tx=(L.kind==='soft'?'Yumuşak iniş':L.kind==='hard'?'Sert iniş':'Çarpışma')+` · ${fmt(L.v,1)} m/s`; }
  else if (sim.alt<=0.01){ c='ok'; tx = sim.thr>0 && R.TW<1 ? 'İtki yetersiz' : 'Yerde'; if (sim.thr>0&&R.TW<1) c='bd'; }
  else if (Math.abs(sim.v)<0.25){ tx = hs>0.5?'Seyir':'Hover'; }
  else { c='wn'; tx = sim.v>0?'Tırmanıyor':'Alçalıyor'; }
  st.className='pill '+c; st.textContent=tt(tx);
}
let show3D=true;
function loop(ts){
  const dt=Math.min(0.05,(ts-(sim.last||ts))/1000); sim.last=ts;
  if (PAGE!=='drone' && PAGE!=='plane'){ const m=wsModule(PAGE); if (m && m.frame) try{ m.frame(Math.max(dt,0.001)); }catch(e){ console.error(e); } requestAnimationFrame(loop); return; }   // atölye ve kontrol sayfalarında uçuş sahnesi bekler
  const sub=4, hh=dt*sim.speed/sub; for(let i=0;i<sub;i++) step(hh);
  if (typeof DZ!=='undefined' && DZ.busy){ /* akıllı tasarımcı çalışırken sahne bekler */ }
  else if (typeof PAGE!=='undefined' && PAGE==='plane'){ try{ pvFrame(Math.max(dt,0.001)); }catch(e){ console.error(e); } }
  else if (show3D&&V3.ok){ update3D(Math.max(dt,0.001)); perfSample(dt); } else drawSim();
  updHud(); requestAnimationFrame(loop);
}

/* ================= persistence ================= */
let saveT=null;
function save(){ clearTimeout(saveT); saveT=setTimeout(()=>{ try{ localStorage.setItem('itkilab-v3',JSON.stringify(S)); }catch(e){} },300); }
function restore(){ try{ return sanitizeState(JSON.parse(localStorage.getItem('itkilab-v3'))); }catch(e){ return null; } }

/* ================= saved designs ================= */
const DKEY='itkilab-designs';
function getDesigns(){ try{ const a=JSON.parse(localStorage.getItem(DKEY)); return Array.isArray(a)?a:[]; }catch(e){ return []; } }
function setDesigns(a){ try{ localStorage.setItem(DKEY,JSON.stringify(a)); return true; }catch(e){ return false; } }
function renderSaved(){
  const a=getDesigns(); $('savedBtn').textContent = tt(a.length?`Tasarımlarım (${a.length})`:'Tasarımlarım');
  $('savedList').innerHTML = a.length ? a.map((d,i)=>`<li><div style="min-width:0"><b>${esc(d.name)}</b><span>${esc(tt(`${fmt(d.mass)} g · itki/ağırlık ${fmt(d.tw,2)} · ${d.hover!=null?'hover %'+fmt(d.hover):'hover yok'}`))} · ${esc(d.date)}</span></div>
      <button class="btn sm" data-load="${i}">${tt('Aç')}</button><button class="btn sm" data-cmp="${i}" type="button">${tt('Karşılaştır')}</button><button class="btn sm" data-del="${i}" aria-label="${esc(tt(d.name+' tasarımını sil'))}">${tt('Sil')}</button></li>`).join('')
    : `<li class="empty">${esc(tt('Henüz kayıtlı tasarım yok. Yukarıya bir ad yazıp kaydet; farklı denemeleri burada karşılaştırırsın.'))}</li>`;
}
$('savedBtn').addEventListener('click',()=>{ const p=$('savedPanel'); p.hidden=!p.hidden; $('savedBtn').setAttribute('aria-expanded',!p.hidden); if(!p.hidden){ renderSaved(); $('saveName').focus(); } });
function doSave(){
  const a=getDesigns(), name=($('saveName').value.trim()||tt(`Tasarım ${a.length+1}`)).slice(0,40);
  const d={name, date:new Date().toLocaleDateString('tr-TR'), mass:R.mG, tw:R.TW, hover:R.hov?R.hov.d*100:null, S:JSON.parse(JSON.stringify(S))};
  const j=a.findIndex(x=>x.name===name); if(j>=0) a[j]=d; else a.unshift(d);
  if (setDesigns(a.slice(0,30))){ $('saveMsg').textContent = tt(j>=0?`“${name}” güncellendi.`:`“${name}” kaydedildi.`); $('saveName').value=''; }
  else $('saveMsg').textContent=tt('Bu tarayıcı kayıt yapmaya izin vermiyor. “Başkasıyla paylaş” bölümünden metni kopyalayıp saklayabilirsin.');
  renderSaved();
}
$('saveBtn').addEventListener('click',doSave);
$('saveName').addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); doSave(); } });
$('savedList').addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b) return; const a=getDesigns();
  if (b.dataset.load!=null){ const d=a[+b.dataset.load]; if(!d) return; if(!applyState({...d.S,preset:null})) return; $('saveMsg').textContent=tt(`“${d.name}” açıldı.`); }
  if (b.dataset.del!=null){
    if (!b.classList.contains('armed')){ b.classList.add('armed'); b.textContent=tt('Emin misin?'); setTimeout(()=>{ if(b.isConnected){ b.classList.remove('armed'); b.textContent=tt('Sil'); } },3000); return; }
    const d=a.splice(+b.dataset.del,1)[0]; setDesigns(a); renderSaved(); $('saveMsg').textContent=tt(`“${d.name}” silindi.`); }
});

/* ================= wiring ================= */
FIELDS.forEach(id=>$(id).addEventListener('input',()=>{ markCustom(); recompute(); }));
$('thr').addEventListener('input',e=>userThr(parseFloat(e.target.value)));
$('hoverBtn').addEventListener('click',()=>{ const h=hoverAt(S.bat.cells*cellVoc(Math.max(0,sim.soc))); if(h) userThr(Math.round(h.d*1000)/10); });
$('resetBtn').addEventListener('click',resetSim);

/* ---- arıza ve güvenlik senaryoları ---- */
function motorLabel(i,N){
  const a=((i+0.5)*360/N)%360, dirs=['ön','ön-sağ','sağ','arka-sağ','arka','arka-sol','sol','ön-sol'];
  return `M${i+1} · ${tt(dirs[Math.round(a/45)%8])}`;
}
function scenUI(){
  if (typeof C==='undefined' || !C.N) return;
  const N=C.N, sel=$('breakSel'), cur=sel.value, key=N+'|'+sim.broken.join(',');
  if (sel.dataset.key!==key){ sel.dataset.key=key; sel.innerHTML=`<option value="-1">${tt('Rastgele')}</option>`+[...Array(N).keys()].map(i=>`<option value="${i}" ${sim.broken.includes(i)?'disabled':''}>${motorLabel(i,N)}${sim.broken.includes(i)?' '+tt('(kırık)'):''}</option>`).join('');
  if ([...sel.options].some(o=>o.value===cur&&!o.disabled)) sel.value=cur; }
  const tol=tolerance(N), area=chuteArea(), m=C.massKg;
  let info = tol===0 ? `${N} motorlu tasarım: tek pervane kaybında kontrol kaybedilir.` : `${N} motorlu tasarım: ${tol} pervane kaybına kadar inebilir.`;
  info=tt(info);
  if (area>0 && m>0) info += ' '+tt(`Paraşüt: iniş ~${fmt(chuteSpeed(m,area,C.rho),1)} m/s.`);
  $('scenInfo').textContent=info;
  const air=sim.alt>0.03;
  $('landBtn').disabled=!air||sim.mode==='land'||sim.mode==='tumble'; $('rthBtn').disabled=!air||sim.mode==='rth'||sim.mode==='tumble'||Math.hypot(sim.x,sim.z)<0.6;
  $('sigBtn').disabled=!air||sim.mode!=='manual'; $('breakBtn').disabled=sim.broken.length>=N||m<=0;
}
$('breakBtn').addEventListener('click',()=>{ breakProp(+$('breakSel').value); scenUI(); });
$('landBtn').addEventListener('click',()=>{ setMode('land','Güvenli iniş başladı: ~1,5 m/s, yere yakın yavaşlıyor.'); });
$('rthBtn').addEventListener('click',()=>{ setMode('rth','Eve dönülüyor: önce güvenli irtifa, sonra kalkış noktası.'); });
$('sigBtn').addEventListener('click',()=>{ signalLoss(); scenUI(); });
$('fsSel').addEventListener('change',e=>{ sim.fsMode=e.target.value; });
$('lowBat').addEventListener('change',e=>{ sim.lowBatLand=e.target.checked; });
$('tiltMax').addEventListener('input',e=>{ sim.maxTiltDeg=+e.target.value; $('tiltOut').textContent=e.target.value+'°'; e.target.style.setProperty('--p',((+e.target.value-5)/40*100)+'%'); });
$('tiltComp').addEventListener('change',e=>{ sim.tiltComp=e.target.checked; });
setInterval(()=>{ try{ scenUI(); }catch(e){} },400);
$('speedBtn').addEventListener('click',e=>{ sim.speed=sim.speed===1?5:sim.speed===5?20:1; e.target.textContent='×'+sim.speed; });
function setView(three){ show3D=three&&V3.ok; $('v3d').setAttribute('aria-pressed',show3D); $('v2d').setAttribute('aria-pressed',!show3D);
  $('view3d').hidden=!show3D; $('sim').hidden=show3D; $('camSeg').style.display=show3D?'':'none'; $('arrowsBtn').style.display=show3D?'':'none'; $('perfBtn').style.display=show3D?'':'none'; }
$('v3d').addEventListener('click',()=>setView(true)); $('v2d').addEventListener('click',()=>setView(false));
$('camChase').addEventListener('click',()=>{ V3.camMode='chase'; $('camChase').setAttribute('aria-pressed',true); $('camGround').setAttribute('aria-pressed',false); });
$('camGround').addEventListener('click',()=>{ V3.camMode='ground'; $('camGround').setAttribute('aria-pressed',true); $('camChase').setAttribute('aria-pressed',false); });
$('arrowsBtn').addEventListener('click',e=>{ V3.arrows_on=!V3.arrows_on; e.currentTarget.setAttribute('aria-pressed',!!V3.arrows_on); });
$('perfBtn').addEventListener('click',()=>setQuality(!V3.low,false));
$('fsBtn').addEventListener('click',()=>{ const st=$('sahne'); try{ if(document.fullscreenElement) document.exitFullscreen(); else st.requestFullscreen&&st.requestFullscreen().catch(()=>{}); }catch(e){} });
const keyMap={w:'w',a:'a',s:'s',d:'d',arrowleft:'a',arrowright:'d'};
const padBtn=k=>document.querySelector(`.pad [data-k="${k}"]`);
document.addEventListener('keydown',e=>{
  if (typeof PAGE!=='undefined' && PAGE==='plane') return;   // uçak sayfasının kendi tuşları var (plane3d.js)
  const ae=document.activeElement; if (ae && ['INPUT','SELECT','TEXTAREA'].includes(ae.tagName) && ae.id!=='thr') return;
  if (e.key==='ArrowUp'){ userThr(sim.thr+2); e.preventDefault(); return; }
  if (e.key==='ArrowDown'){ userThr(sim.thr-2); e.preventDefault(); return; }
  const k=keyMap[e.key.toLowerCase()]; if(k){ keys[k]=1; padBtn(k).classList.add('on'); e.preventDefault(); }
});
document.addEventListener('keyup',e=>{ const k=keyMap[e.key.toLowerCase()]; if(k){ keys[k]=0; padBtn(k).classList.remove('on'); } });
window.addEventListener('blur',()=>{ for(const k in keys){ keys[k]=0; padBtn(k).classList.remove('on'); } });
document.querySelectorAll('.pad button').forEach(b=>{ const k=b.dataset.k;
  const on=e=>{ e.preventDefault(); if(sim.mode==='land'||sim.mode==='rth') setMode('manual','Kontrol sende.'); keys[k]=1; b.classList.add('on'); b.setPointerCapture&&b.setPointerCapture(e.pointerId); }, off=()=>{ keys[k]=0; b.classList.remove('on'); };
  b.addEventListener('pointerdown',on); ['pointerup','pointercancel','pointerleave'].forEach(ev=>b.addEventListener(ev,off)); });
$('copyCfg').addEventListener('click',()=>{ const txt=JSON.stringify(S), done=m=>{ $('cfgMsg').textContent=tt(m); setTimeout(()=>$('cfgMsg').textContent='',2500); };
  const fb=()=>{ $('importBox').hidden=false; $('cfgText').value=txt; $('cfgText').select(); done('Metni seçtim, kopyalayabilirsin'); };
  try{ navigator.clipboard.writeText(txt).then(()=>done('Kopyalandı'),fb); }catch(e){ fb(); } });
$('showImport').addEventListener('click',()=>{ $('importBox').hidden=!$('importBox').hidden; });
$('applyCfg').addEventListener('click',()=>{ try{ const c=JSON.parse($('cfgText').value); if(!applyState({...c,preset:null})) throw 0;
  $('cfgErr').textContent=''; $('importBox').hidden=true; $('cfgMsg').textContent=tt('Yapılandırma yüklendi'); }
  catch(e){ $('cfgErr').textContent=tt('Metin okunamadı. “Metni kopyala” ile alınmış tam metni yapıştır.'); } });
let rT=null; window.addEventListener('resize',()=>{ clearTimeout(rT); rT=setTimeout(drawChart,80); });
const onTheme=()=>{ MODULES.forEach(m=>{ if (m.lang) try{ m.lang(); }catch(e){ console.error(e); } }); drawChart(); theme3D(); drawPid(); if (typeof drawMission==='function') drawMission(); if (typeof drawPlane==='function') drawPlane(); };
window.matchMedia('(prefers-color-scheme: dark)').addEventListener&&window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change',onTheme);
new MutationObserver(onTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});

if (!init3D()){ $('v3d').disabled=true; setView(false); $('perfBtn').style.display='none'; }
else { let pref=null; try{ pref=localStorage.getItem('itkilab-low'); }catch(e){} if (pref==='1'){ V3.low=true; V3.r.setPixelRatio(1); V3.sun.castShadow=false; $('perfBtn').setAttribute('aria-pressed',true); } }
/* ---- paylaşım bağlantısı (#d-...) ---- */
// Sitenin adresi (ör. https://kullanici.github.io/hoverlab/). Boş bırakılırsa sayfanın kendi adresi kullanılır.
const SITE_URL = 'https://efekrtss.github.io/hoverlab/';
// Depo gizli (private); alt bilgide kaynak bağlantısı gösterilmez.
const REPO_URL = '';
const IS_EMBED = (()=>{ try{ return window.top!==window.self; }catch(e){ return true; } })();
function encodeState(){ const b=new TextEncoder().encode(JSON.stringify(S)); let bin=''; b.forEach(x=>bin+=String.fromCharCode(x)); return btoa(bin).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }
function decodeState(t){ t=t.replace(/-/g,'+').replace(/_/g,'/'); while(t.length%4) t+='='; const bin=atob(t); return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin,c=>c.charCodeAt(0)))); }
if (IS_EMBED) $('copyLink').hidden=true;
$('copyLink').addEventListener('click',()=>{
  const url=(SITE_URL||location.href.split('#')[0])+'#d-'+encodeState(), done=m=>{ $('cfgMsg').textContent=tt(m); setTimeout(()=>$('cfgMsg').textContent='',2500); };
  try{ navigator.clipboard.writeText(url).then(()=>done('Bağlantı kopyalandı'),()=>{ $('importBox').hidden=false; $('cfgText').value=url; $('cfgText').select(); done('Bağlantıyı seçtim, kopyalayabilirsin'); }); }
  catch(e){ $('importBox').hidden=false; $('cfgText').value=url; $('cfgText').select(); }
});
if (REPO_URL){ const a=$('repoLink'); if (a){ a.href=REPO_URL; a.hidden=false; } }

/* ---- dil ---- */
i18nStatic();   // sabit metinlerin Türkçe asıllarını dinamik içerik çizilmeden önce kaydeder
function setLang(l){
  LANG=l; try{ localStorage.setItem('hoverlab-lang',l); }catch(e){}
  ['addMsg','saveMsg','cfgMsg','cfgErr','pidCopyMsg'].forEach(id=>{ const e=$(id); if(e) e.textContent=''; });
  i18nStatic();
  renderPresets(); renderCats(); renderComp(); recompute(); renderSaved(); $('breakSel').dataset.key=''; scenUI();
  if (typeof dzLang==='function') dzLang();
  if (typeof cmpLang==='function') cmpLang();
  if (typeof standLang==='function') standLang();
  if (typeof missionLang==='function') missionLang();
  if (typeof planeLang==='function') planeLang();
  if (typeof pvLang==='function') pvLang();
  wsLang(); MODULES.forEach(m=>{ if (m.lang) try{ m.lang(); }catch(e){ console.error(e); } });
  if (!$('results').hidden) openResults();
  if (typeof drawMinis==='function' && !$('pidDoc').hidden) drawMinis();
}
$('langBtn').addEventListener('click',()=>setLang(LANG==='tr'?'en':'tr'));

let booted=false;
if (location.hash.startsWith('#d-')){ try{ booted=applyState({...decodeState(location.hash.slice(3)),preset:null}); if(booted) setTimeout(()=>stageNote('Paylaşılan tasarım açıldı.'),300); }catch(e){} }
if (!booted){ const saved=restore(); if (saved) applyState(saved); else loadPreset('fpv5'); }
document.fonts && document.fonts.ready.then(()=>{ drawChart(); if(V3.ok) V3.sig=''; });
wsLang();
{ const p0=booted && location.hash.startsWith('#d-') ? 'drone' : (pageFromHash()||'home'); showPage(p0); const h0=location.hash.slice(1), el=h0 && !h0.startsWith('d-') && h0!==wsModule(p0).hash[0] ? $(h0) : null; if (el && el.id!=='ust') setTimeout(()=>el.scrollIntoView(),50); else { const top=()=>window.scrollTo(0,0); setTimeout(top,60); window.addEventListener('load',()=>setTimeout(top,0),{once:true}); }   // modülün ana adresinde sayfa başından başla (tarayıcı kendiliğinden bölüme kaydırır)
}
if (typeof pvLang==='function') pvLang();
requestAnimationFrame(loop);

/* ================= erişilebilirlik: açık panelde odak tuzağı ================= */
document.addEventListener('keydown',e=>{
  if (e.key!=='Tab') return;
  const d=[...document.querySelectorAll('.drawer.open')].find(x=>!x.hidden); if (!d) return;
  const f=[...d.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])')].filter(x=>x.offsetParent!==null||x===document.activeElement);
  if (!f.length) return; const first=f[0], last=f[f.length-1];
  if (!d.contains(document.activeElement)){ e.preventDefault(); first.focus(); return; }
  if (e.shiftKey && document.activeElement===first){ e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement===last){ e.preventDefault(); first.focus(); }
});

/* ---- menüde şu an görünen bölümü vurgula (telefonda alt çubukta da) ---- */
(()=>{ if (!('IntersectionObserver' in window)) return;
  const links=[...document.querySelectorAll('nav.bar .links a[href^="#"]')], seen=new Map();
  const io=new IntersectionObserver(es=>{ es.forEach(e=>seen.set(e.target.id, e.isIntersecting?e.intersectionRatio:0));
    let best=null, br=0; seen.forEach((r,id)=>{ if(r>br){ br=r; best=id; } });
    links.forEach(a=>{ const on=a.getAttribute('href')==='#'+best; a.classList.toggle('on',on); if(on && a.scrollIntoView && getComputedStyle(a.parentElement).position==='fixed') a.parentElement.scrollTo({left:a.offsetLeft-a.parentElement.clientWidth/2+a.clientWidth/2,behavior:'smooth'}); });
  },{threshold:[0,.15,.35,.6],rootMargin:'-20% 0px -35% 0px'});
  links.forEach(a=>{ const el=document.getElementById(a.getAttribute('href').slice(1)); if (el) io.observe(el); });
})();

