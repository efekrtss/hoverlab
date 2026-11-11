/* HoverLab · view3d.js
 * Modüllerin ortak, hafif 3B görüntüleyicisi (three.js): sahne, ışık, zemin ızgarası, sürükleyerek döndürme, tekerlekle yakınlaşma.
 * Her modül kendi modelini V.scene'e ekler ve çerçeve başına V.render() çağırır. WebGL yoksa ws3dCreate null döner (modül 3B'siz çalışır).
 * © 2026 HoverLab. Tüm hakları saklıdır. */
'use strict';

function ws3dCreate(host, o={}){
  if (typeof THREE==='undefined' || !host) return null;
  let r; try{ r=new THREE.WebGLRenderer({antialias:true}); }catch(e){ return null; }
  r.setPixelRatio(Math.min(2,window.devicePixelRatio||1)); host.insertBefore(r.domElement, host.firstChild);
  const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(o.fov||42,1,o.near||0.01,o.far||400);
  const hemi=new THREE.HemisphereLight(0xffffff,0x8899aa,0.75), sun=new THREE.DirectionalLight(0xffffff,0.6); sun.position.set(3,6,4); scene.add(hemi,sun);
  const gs=o.ground||20, ground=new THREE.Mesh(new THREE.PlaneGeometry(gs,gs), new THREE.MeshBasicMaterial({color:0xcccccc, polygonOffset:true, polygonOffsetFactor:2, polygonOffsetUnits:2})); ground.rotation.x=-Math.PI/2; ground.position.y=-0.0005; scene.add(ground);
  const grid=new THREE.GridHelper(gs, o.div||40, 0x888888, 0x888888); grid.material.transparent=true; grid.material.opacity=0.45; grid.position.y=0.0005; scene.add(grid);
  const V={r, scene, cam, host, ground, grid, target:new THREE.Vector3(0,0,0), dist:o.dist||1, yaw:o.yaw??0.7, pitch:o.pitch??0.4, minDist:o.minDist||0.05, maxDist:o.maxDist||200, w:0, h:0};
  V.theme=()=>{ const c=n=>new THREE.Color(cssVar(n)||'#888'); scene.background=c('--sky-hor'); ground.material.color=c('--ground'); grid.material.color=c('--muted'); };
  V.render=()=>{ const w=host.clientWidth, h=host.clientHeight; if (w<10||h<10) return;
    if (w!==V.w||h!==V.h){ V.w=w; V.h=h; r.setSize(w,h,false); cam.aspect=w/h; cam.updateProjectionMatrix(); }
    const cp=Math.cos(V.pitch); cam.position.set(V.target.x+V.dist*cp*Math.sin(V.yaw), V.target.y+V.dist*Math.sin(V.pitch), V.target.z+V.dist*cp*Math.cos(V.yaw)); cam.lookAt(V.target); r.render(scene,cam); };
  let drag=null; const el=r.domElement; el.style.touchAction='none'; el.style.cursor='grab';
  el.addEventListener('pointerdown',e=>{ drag={x:e.clientX,y:e.clientY}; el.setPointerCapture&&el.setPointerCapture(e.pointerId); el.style.cursor='grabbing'; });
  el.addEventListener('pointermove',e=>{ if (!drag) return; V.yaw-=(e.clientX-drag.x)*0.008; V.pitch=Math.max(0.03,Math.min(1.5,V.pitch+(e.clientY-drag.y)*0.006)); drag={x:e.clientX,y:e.clientY}; });
  ['pointerup','pointercancel'].forEach(ev=>el.addEventListener(ev,()=>{ drag=null; el.style.cursor='grab'; }));
  el.addEventListener('wheel',e=>{ e.preventDefault(); V.dist=Math.max(V.minDist,Math.min(V.maxDist,V.dist*(e.deltaY>0?1.1:0.9))); },{passive:false});
  V.theme(); return V;
}
// Kısa yardımcılar: kutu ve silindir (renk CSS değişkeni adı ya da onaltılık sayı olabilir)
function ws3dMat(col){ return new THREE.MeshLambertMaterial({color: typeof col==='string' ? new THREE.Color(col.startsWith('--')?(cssVar(col)||'#888'):col) : col}); }
function ws3dBox(w,h,d,col){ return new THREE.Mesh(new THREE.BoxGeometry(w,h,d), ws3dMat(col)); }
function ws3dCyl(r,len,col,seg=24){ return new THREE.Mesh(new THREE.CylinderGeometry(r,r,len,seg), ws3dMat(col)); }
function ws3dClear(g){ while (g.children.length){ const c=g.children.pop(); if (c.geometry) c.geometry.dispose(); if (c.material) c.material.dispose(); if (c.children&&c.children.length) ws3dClear(c); } }
