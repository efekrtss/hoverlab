/* HoverLab · core.js
 * Ortak yardımcılar: DOM seçici, sayı biçimlendirme, tuval kurulumu.
 * © 2026 HoverLab. Tüm hakları saklıdır. */
'use strict';

const G = 9.80665;
const $ = id => document.getElementById(id);
const fmt = (x, d=0) => (isFinite(x) ? x : 0).toLocaleString(typeof locale==='function'?locale():'tr-TR', {minimumFractionDigits:d, maximumFractionDigits:d});
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

function cssVar(n){ return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }
function setupCanvas(cv){
  const dpr=window.devicePixelRatio||1, r=cv.getBoundingClientRect();
  cv.width=Math.max(1,Math.round(r.width*dpr)); cv.height=Math.max(1,Math.round(r.height*dpr));
  const ctx=cv.getContext('2d'); ctx.setTransform(dpr,0,0,dpr,0,0); return {ctx,w:r.width,h:r.height};
}
function niceMax(v){ if(v<=0) return 1; const p=Math.pow(10,Math.floor(Math.log10(v))), m=v/p; return (m<=1?1:m<=2?2:m<=2.5?2.5:m<=5?5:10)*p; }
