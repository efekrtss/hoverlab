/* HoverLab · scene3d.js
 * three.js ile 3B sahne, drone modeli, kamera, hafif mod ve 2B kuvvet şeması.
 * © 2026 HoverLab. Tüm hakları saklıdır. */
'use strict';

/* ================= 3D scene ================= */
const V3={ok:false};
function canvasTex(w,h,draw,srgb=true){ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); if(srgb) t.encoding=THREE.sRGBEncoding; return t; }
const SKY_VS='varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
const SKY_FS=`uniform vec3 top; uniform vec3 hor; uniform vec3 bot; uniform vec3 ctr; varying vec3 vW;
void main(){ float h=normalize(vW-ctr).y; vec3 c = h>0.0 ? mix(hor,top,pow(h,0.55)) : mix(hor,bot,pow(min(-h*4.0,1.0),0.7)); gl_FragColor=vec4(c,1.0); }`;
function skyMat(){ return new THREE.ShaderMaterial({vertexShader:SKY_VS, fragmentShader:SKY_FS, side:THREE.BackSide, depthWrite:false, fog:false,
  uniforms:{top:{value:new THREE.Color()},hor:{value:new THREE.Color()},bot:{value:new THREE.Color()},ctr:{value:new THREE.Vector3()}}}); }
function init3D(){
  if (!window.THREE) return false;
  const cv=$('view3d'); let r;
  try { r=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'}); } catch(e){ return false; }
  r.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
  r.outputEncoding=THREE.sRGBEncoding; r.toneMapping=THREE.NoToneMapping;
  r.shadowMap.enabled=true; r.shadowMap.type=THREE.PCFSoftShadowMap;
  const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(42,1,0.005,3000);
  const sky=new THREE.Mesh(new THREE.SphereGeometry(1000,32,16), skyMat()); sky.renderOrder=-1; scene.add(sky);
  const hemi=new THREE.HemisphereLight(0xffffff,0x444444,0.35); scene.add(hemi);
  const rim=new THREE.DirectionalLight(0xffffff,0.6); rim.position.set(-4,3,-6); scene.add(rim);
  const sun=new THREE.DirectionalLight(0xffffff,1.7); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-0.0004;
  scene.add(sun); scene.add(sun.target);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(4000,4000), new THREE.MeshStandardMaterial({roughness:1,metalness:0}));
  ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);
  const pad=new THREE.Mesh(new THREE.CircleGeometry(1,64), new THREE.MeshStandardMaterial({transparent:true,roughness:.9,polygonOffset:true,polygonOffsetFactor:-2}));
  pad.rotation.x=-Math.PI/2; pad.position.y=0.0005; pad.receiveShadow=true; scene.add(pad);
  const NP=700, pos=new Float32Array(NP*3).fill(-999), pg=new THREE.BufferGeometry(); pg.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const dot=canvasTex(64,64,(g)=>{ const gr=g.createRadialGradient(32,32,0,32,32,32); gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=gr; g.fillRect(0,0,64,64); });
  const pm=new THREE.PointsMaterial({map:dot,size:0.02,transparent:true,opacity:.35,depthWrite:false});
  const pts=new THREE.Points(pg,pm); pts.frustumCulled=false; scene.add(pts);
  Object.assign(V3,{ok:true,r,scene,cam,sky,hemi,sun,rim,ground,pad,pg,pm,pos,NP,pv:new Float32Array(NP*3),plife:new Float32Array(NP),pi:0,
    drone:null,sig:'',debris:[],chuteG:null,orbit:{th:0.8,ph:1.2,zoom:1,vth:0,vph:0,idle:0},camMode:'chase',arrows:false,tgt:new THREE.Vector3(),tmp:new THREE.Vector3(),down:new THREE.Vector3(),visible:true});
  buildIstanbul(scene); V3.place='istanbul'; theme3D(); bindOrbit(cv);
  if ('IntersectionObserver' in window) new IntersectionObserver(es=>{ V3.visible=es[0].isIntersecting; }).observe(cv);
  return true;
}
function theme3D(){
  if (!V3.ok) return;
  const top=new THREE.Color(cssVar('--sky-top')), hor=new THREE.Color(cssVar('--sky-hor')), gnd=new THREE.Color(cssVar('--ground'));
  const u=V3.sky.material.uniforms; u.top.value.copy(top); u.hor.value.copy(hor); u.bot.value.copy(gnd);
  V3.dark = hor.getHSL({}).l<0.4;
  V3.scene.fog=new THREE.Fog(hor,10,100);
  V3.hemi.color.set(0xffffff).lerp(top,.2); V3.hemi.groundColor.copy(gnd).multiplyScalar(.7); V3.ground.material.color.setScalar(V3.dark?1:0.8);
  V3.sun.intensity = V3.dark?0.85:1.05; V3.hemi.intensity = V3.dark?0.5:0.55; V3.rim.intensity = V3.dark?0.55:0.35;
  V3.sig=''; // rebuild ground/pad textures with theme colors
  if (typeof istTheme==='function') istTheme();
}
function groundTextures(cell){
  const gc=cssVar('--ground'), ink=cssVar('--ink'), acc=cssVar('--accent');
  const gTex=canvasTex(512,512,(g,w)=>{ g.fillStyle=gc; g.fillRect(0,0,w,w);
    g.globalAlpha=V3.dark?.10:.09; g.strokeStyle=ink; g.lineWidth=2; for(let i=1;i<5;i++){ g.beginPath(); g.moveTo(i*w/5,0); g.lineTo(i*w/5,w); g.moveTo(0,i*w/5); g.lineTo(w,i*w/5); g.stroke(); }
    g.globalAlpha=V3.dark?.22:.2; g.lineWidth=4; g.strokeRect(0,0,w,w); });
  gTex.wrapS=gTex.wrapT=THREE.RepeatWrapping; gTex.anisotropy=V3.r.capabilities.getMaxAnisotropy(); gTex.repeat.set(4000/(cell*5),4000/(cell*5));
  const pTex=canvasTex(512,512,(g,w)=>{ const c=w/2;
    g.fillStyle=V3.dark?'rgba(255,255,255,.06)':'rgba(15,26,34,.07)'; g.beginPath(); g.arc(c,c,c-2,0,7); g.fill();
    g.strokeStyle=acc; g.lineWidth=14; g.beginPath(); g.arc(c,c,c-12,0,7); g.stroke();
    g.lineWidth=3; g.globalAlpha=.6; g.beginPath(); g.arc(c,c,c-44,0,7); g.stroke(); g.globalAlpha=1;
    g.fillStyle=V3.dark?'rgba(230,237,242,.85)':'rgba(15,26,34,.8)'; g.font='700 220px "Chakra Petch", sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText('H',c,c+10);
    for(let i=0;i<36;i++){ const a=i/36*Math.PI*2; g.save(); g.translate(c,c); g.rotate(a); g.fillStyle=acc; g.globalAlpha=i%9===0?1:.45; g.fillRect(c-36,-2,i%9===0?20:10,4); g.restore(); } });
  if (V3.ground.material.map) V3.ground.material.map.dispose(); V3.ground.material.map=gTex; V3.ground.material.needsUpdate=true;
  if (V3.pad.material.map) V3.pad.material.map.dispose(); V3.pad.material.map=pTex; V3.pad.material.needsUpdate=true;
}

/* ---- drone geometry helpers ---- */
function rrect(w,l,r){ const s=new THREE.Shape(), x=-w/2, y=-l/2; r=Math.min(r,w/2,l/2);
  s.moveTo(x+r,y); s.lineTo(x+w-r,y); s.quadraticCurveTo(x+w,y,x+w,y+r); s.lineTo(x+w,y+l-r); s.quadraticCurveTo(x+w,y+l,x+w-r,y+l);
  s.lineTo(x+r,y+l); s.quadraticCurveTo(x,y+l,x,y+l-r); s.lineTo(x,y+r); s.quadraticCurveTo(x,y,x+r,y); return s; }
function flatExtrude(shape,t){ const g=new THREE.ExtrudeGeometry(shape,{depth:t,bevelEnabled:true,bevelThickness:t*0.18,bevelSize:t*0.18,bevelSegments:2,curveSegments:10}); g.rotateX(-Math.PI/2); return g; }
function armShape(len,wRoot,wTip,mountR){ const s=new THREE.Shape();
  s.moveTo(-wRoot*0.2,-wRoot/2); s.lineTo(len,-Math.max(wTip/2,mountR*0.7)); s.absarc(len,0,mountR,-Math.PI/2,Math.PI/2,false);
  s.lineTo(-wRoot*0.2,wRoot/2); s.closePath(); return s; }
function bladeGeo(R,r0,chord,thick,pitch,mirror){
  const sh=new THREE.Shape(), n=18, c=t=>{ let b=chord*(0.62+0.7*Math.sin(Math.PI*Math.min(t,1)*0.75)); if(t>0.8) b*=Math.sqrt(Math.max(0.02,1-Math.pow((t-0.8)/0.2,2))); return b; };
  const lead=[], trail=[];
  for(let i=0;i<=n;i++){ const t=i/n, x=r0+t*(R-r0), cc=c(t); lead.push([x,cc*0.58]); trail.push([x,-cc*0.42]); }
  sh.moveTo(lead[0][0],lead[0][1]); lead.slice(1).forEach(p=>sh.lineTo(p[0],p[1]));
  trail.reverse().forEach(p=>sh.lineTo(p[0],p[1])); sh.closePath();
  const g=new THREE.ExtrudeGeometry(sh,{depth:thick,bevelEnabled:true,bevelThickness:thick*0.3,bevelSize:thick*0.3,bevelSegments:1,curveSegments:4});
  g.translate(0,0,-thick/2); g.rotateX(-Math.PI/2);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){ const x=Math.max(p.getX(i),r0*0.8), y=p.getY(i), z=p.getZ(i), th=Math.atan(pitch/(2*Math.PI*x))*0.85;
    p.setY(i, y*Math.cos(th)-z*Math.sin(th)); p.setZ(i, y*Math.sin(th)+z*Math.cos(th)); }
  if (mirror) g.scale(1,1,-1);
  g.computeVertexNormals(); return g;
}
function featuresSig(){
  const bat=S.components.find(c=>c.cat==='battery');
  const has=re=>S.components.some(c=>re.test(c.name));
  return {gear:has(/iniş takımı|landing/i), gimbal:has(/gimbal/i), chute:chuteArea(),
    cam:has(/kamera|camera|o3|gopro/i), gps:has(/gps/i), ant:has(/vtx|o3|elrs|alıcı|anten/i), heavyCam:has(/aksiyon|gopro/i),
    batW:bat?bat.w:0, batName:bat?bat.name:'', brushed:S.motor.kv>9000 || S.components.some(c=>c.cat==='motor'&&/fırçalı|coreless/i.test(c.name)&&!/fırçasız/i.test(c.name))};
}
function buildDrone(){
  const N=C.N, D=S.prop.d*0.0254, B=S.prop.b, Pp=S.prop.p*0.0254, F=featuresSig();
  V3.sig=[N,D,B,Pp,JSON.stringify(F),V3.dark].join('|');
  if (V3.drone){ V3.scene.remove(V3.drone); V3.drone.traverse(o=>{ if(o.geometry) o.geometry.dispose(); }); }
  const g=new THREE.Group();
  const rArm=Math.max(0.56*D/Math.sin(Math.PI/N), 0.72*D);
  const plateT=Math.max(0.0012, rArm*0.03), bodyW=Math.max(0.02, rArm*0.42), bodyL=bodyW*1.5;
  const accent=new THREE.Color(cssVar('--accent')), acc2=new THREE.Color(cssVar('--accent2'));
  const weave=canvasTex(64,64,(c)=>{ c.fillStyle='#1b1e22'; c.fillRect(0,0,64,64);
    for(let i=0;i<2;i++)for(let j=0;j<2;j++){ const x=i*32,y=j*32, gr=(i+j)%2? c.createLinearGradient(x,y,x+32,y):c.createLinearGradient(x,y,x,y+32);
      gr.addColorStop(0,'#16191c'); gr.addColorStop(.5,'#2e333a'); gr.addColorStop(1,'#16191c'); c.fillStyle=gr; c.fillRect(x+1,y+1,30,30); } });
  weave.wrapS=weave.wrapT=THREE.RepeatWrapping; const wr=1/Math.max(0.004,rArm*0.035); weave.repeat.set(wr,wr);
  const carbonW=new THREE.MeshStandardMaterial({map:weave,roughness:.38,metalness:.25});
  const carbon=new THREE.MeshStandardMaterial({color:0x1a1d21,roughness:.45,metalness:.2});
  const anod=new THREE.MeshStandardMaterial({color:accent,roughness:.32,metalness:.45});
  const dmetal=new THREE.MeshStandardMaterial({color:0x30353c,roughness:.32,metalness:.5});
  const steel=new THREE.MeshStandardMaterial({color:0xc4cad1,roughness:.25,metalness:.55});
  const pcb=new THREE.MeshStandardMaterial({color:0x0e2e25,roughness:.5,metalness:.1});
  const rubber=new THREE.MeshStandardMaterial({color:0x111214,roughness:.95});
  const glass=new THREE.MeshStandardMaterial({color:0x0a0c10,roughness:.05,metalness:.3});
  const propMat=new THREE.MeshStandardMaterial({color:accent.clone().multiplyScalar(0.8),roughness:.4,metalness:0,transparent:true,opacity:1,side:THREE.DoubleSide});
  const add=(geo,mat,x=0,y=0,z=0)=>{ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true; g.add(m); return m; };

  // bottom plate + arms
  add(flatExtrude(rrect(bodyW,bodyL,bodyW*0.18),plateT),carbonW);
  const mr=Math.max(0.0035,D*0.085), mh=Math.max(0.005,D*0.13);
  const motors=[];
  for(let i=0;i<N;i++){
    const a=(i+0.5)*2*Math.PI/N, mx=rArm*Math.sin(a), mz=-rArm*Math.cos(a);
    const arm=add(flatExtrude(armShape(rArm,bodyW*0.34,bodyW*0.2,mr*1.35),plateT),carbonW); arm.rotation.y=Math.PI/2-a;
    motors.push({x:mx,z:mz,a});
  }
  // stack
  const sh=Math.max(0.01,bodyW*0.5);
  [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([sx,sz])=>add(new THREE.CylinderGeometry(bodyW*0.035,bodyW*0.035,sh,10),anod,sx*bodyW*0.36,plateT+sh/2,sz*bodyL*0.38));
  add(new THREE.BoxGeometry(bodyW*0.62,plateT*0.8,bodyW*0.62),pcb,0,plateT+sh*0.32,0);
  add(new THREE.BoxGeometry(bodyW*0.18,plateT*0.9,bodyW*0.18),carbon,0,plateT+sh*0.32+plateT*0.6,0);
  const statusLed=add(new THREE.BoxGeometry(bodyW*0.06,plateT*0.6,bodyW*0.06),new THREE.MeshBasicMaterial({color:0x2f8bff}),bodyW*0.22,plateT+sh*0.32+plateT*0.6,bodyW*0.2);
  add(new THREE.BoxGeometry(bodyW*0.6,plateT*0.8,bodyW*0.6),pcb,0,plateT+sh*0.65,0);
  const topY=plateT+sh;
  add(flatExtrude(rrect(bodyW*0.92,bodyL*0.92,bodyW*0.16),plateT*0.8),carbonW,0,topY,0);
  // battery (sized by its weight, ~1.9 g/cm³)
  if (F.batW>0){
    const vol=F.batW/1.9/1e6, bw=bodyW*0.8, bl=Math.min(bodyL*1.25, Math.max(bodyL*0.7, Math.cbrt(vol)*1.9));
    const bh=Math.min(bw*1.3, Math.max(bw*0.25, vol/(bw*bl)));
    const lbl=canvasTex(512,256,(c)=>{ c.fillStyle='#1d2329'; c.fillRect(0,0,512,256); c.fillStyle=cssVar('--accent'); c.fillRect(0,0,512,26); c.fillRect(0,230,512,26);
      const m=F.batName.match(/(\d+S(?:1P)?)\s*([\d.,]+\s*mAh)/i)||[]; c.fillStyle='#fff'; c.textAlign='center'; c.textBaseline='middle';
      c.font='700 92px "Chakra Petch", sans-serif'; c.fillText(m[1]||'LiPo',256,105); c.font='500 48px "Source Sans 3", sans-serif'; c.globalAlpha=.75; c.fillText(m[2]||'',256,180); });
    const bat=add(new THREE.BoxGeometry(bw,bh,bl),[new THREE.MeshStandardMaterial({color:0x1d2329,roughness:.55}),new THREE.MeshStandardMaterial({color:0x1d2329,roughness:.55}),
      new THREE.MeshStandardMaterial({map:lbl,roughness:.45}),new THREE.MeshStandardMaterial({color:0x1d2329,roughness:.55}),new THREE.MeshStandardMaterial({color:0x1d2329,roughness:.55}),new THREE.MeshStandardMaterial({color:0x1d2329,roughness:.55})],0,topY+plateT+bh/2,0);
    bat.children; // label faces up (+y)
    const strap=new THREE.MeshStandardMaterial({color:acc2,roughness:.8});
    add(new THREE.BoxGeometry(bw*1.06,bh*1.04+plateT,bl*0.12),strap,0,topY+plateT+bh/2,bl*0.18);
    add(new THREE.BoxGeometry(bw*1.06,bh*1.04+plateT,bl*0.12),strap,0,topY+plateT+bh/2,-bl*0.22);
    V3.batTop=topY+plateT+bh;
  } else V3.batTop=topY+plateT;
  // camera
  if (F.cam){
    const cs=bodyW*(F.heavyCam?0.5:0.3), cy=plateT+sh*0.55, cz=-bodyL*0.5-cs*0.25;
    const camG=new THREE.Group(); camG.position.set(0,cy,cz); camG.rotation.x=0.38; g.add(camG);
    const body=new THREE.Mesh(new THREE.BoxGeometry(cs,cs,cs*0.9),new THREE.MeshStandardMaterial({color:F.heavyCam?0x2c3036:0x15171a,roughness:.5})); body.castShadow=true; camG.add(body);
    const lens=new THREE.Mesh(new THREE.CylinderGeometry(cs*0.32,cs*0.36,cs*0.4,24),dmetal); lens.rotation.x=Math.PI/2; lens.position.z=-cs*0.6; camG.add(lens);
    const gl=new THREE.Mesh(new THREE.CircleGeometry(cs*0.26,24),glass); gl.position.z=-cs*0.81; gl.rotation.y=Math.PI; camG.add(gl);
    [-1,1].forEach(sx=>add(new THREE.BoxGeometry(plateT*0.8,cs*1.1,cs*1.2),anod,sx*(cs/2+plateT*0.6),cy,cz+cs*0.05));
  }
  // antenna (VTX / RX)
  if (F.ant){
    const al=bodyW*0.9, ag=new THREE.Group(); ag.position.set(0,topY,bodyL*0.45); ag.rotation.x=0.65; g.add(ag);
    const tube=new THREE.Mesh(new THREE.CylinderGeometry(bodyW*0.03,bodyW*0.03,al,8),new THREE.MeshStandardMaterial({color:0x111111,roughness:.7})); tube.position.y=al/2; tube.castShadow=true; ag.add(tube);
    const cap=new THREE.Mesh(new THREE.SphereGeometry(bodyW*0.07,16,10),new THREE.MeshStandardMaterial({color:acc2,roughness:.4})); cap.scale.y=1.6; cap.position.y=al; cap.castShadow=true; ag.add(cap);
  }
  // GPS mast
  if (F.gps){
    const mh2=bodyW*0.9, gx=0, gz=bodyL*0.22, base=V3.batTop>topY+plateT? topY+plateT : topY+plateT;
    add(new THREE.CylinderGeometry(bodyW*0.03,bodyW*0.03,mh2,8),carbon,bodyW*0.3,base+mh2/2,gz);
    add(new THREE.CylinderGeometry(bodyW*0.22,bodyW*0.24,bodyW*0.08,32),new THREE.MeshStandardMaterial({color:0xe9ecef,roughness:.4}),bodyW*0.3,base+mh2+bodyW*0.04,gz);
    add(new THREE.CylinderGeometry(bodyW*0.06,bodyW*0.06,bodyW*0.085,3),new THREE.MeshStandardMaterial({color:accent}),bodyW*0.3,base+mh2+bodyW*0.05,gz-bodyW*0.08);
  }
  // motors, props, LEDs, feet
  const props=[], leds=[], arrows=[];
  const glow=canvasTex(64,64,(c)=>{ const gr=c.createRadialGradient(32,32,0,32,32,32); gr.addColorStop(0,'rgba(255,255,255,1)'); gr.addColorStop(.3,'rgba(255,255,255,.35)'); gr.addColorStop(1,'rgba(255,255,255,0)'); c.fillStyle=gr; c.fillRect(0,0,64,64); });
  const blurTex=canvasTex(256,256,(c)=>{ const k=128, col=cssVar('--accent');
    for(let r=k;r>k*0.12;r-=2){ const t=r/k; c.globalAlpha=(t>0.97?0.35:0.5)*Math.min(1,t*1.4)*(0.75+0.25*Math.sin(t*38)); c.strokeStyle=col; c.lineWidth=2; c.beginPath(); c.arc(k,k,r,0,7); c.stroke(); } });
  motors.forEach((m,i)=>{
    const front=Math.cos(m.a)>0;
    if (F.brushed){
      add(new THREE.CylinderGeometry(mr*0.95,mr*0.95,mh*2.2,24),steel,m.x,plateT-mh*0.5,m.z);
      add(new THREE.CylinderGeometry(mr*1.25,mr*1.25,mh*0.5,24),carbon,m.x,plateT+mh*0.1,m.z);
    } else {
      add(new THREE.CylinderGeometry(mr*1.05,mr*1.05,mh*0.22,24),dmetal,m.x,plateT+mh*0.11,m.z);
      add(new THREE.CylinderGeometry(mr,mr,mh*0.62,28),dmetal,m.x,plateT+mh*0.53,m.z);
      add(new THREE.CylinderGeometry(mr*1.01,mr*1.01,mh*0.12,28),anod,m.x,plateT+mh*0.3,m.z);
      add(new THREE.CylinderGeometry(mr*0.8,mr*0.95,mh*0.12,28),anod,m.x,plateT+mh*0.9,m.z);
    }
    const py=plateT+mh*(F.brushed?0.55:1.0)+0.0015;
    add(new THREE.CylinderGeometry(mr*0.12,mr*0.12,mh*0.5,8),steel,m.x,py+mh*0.15,m.z);
    const pg=new THREE.Group(); pg.position.set(m.x,py,m.z); g.add(pg);
    const blades=new THREE.Group(); pg.add(blades);
    const thick=Math.max(0.0007,D*0.009), mirror=i%2===1;
    const bg=bladeGeo(D/2,mr*0.45,D*0.085,thick,Pp,mirror);
    for(let b=0;b<B;b++){ const bl=new THREE.Mesh(bg,propMat); bl.rotation.y=b*2*Math.PI/B; bl.castShadow=true; blades.add(bl); }
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(mr*0.5,mr*0.55,thick*5,20),propMat); hub.castShadow=true; blades.add(hub);
    const nut=new THREE.Mesh(new THREE.ConeGeometry(mr*0.32,mh*0.38,16),anod); nut.position.y=thick*2.5+mh*0.19; pg.add(nut);
    const disc=new THREE.Mesh(new THREE.CircleGeometry(D/2,48),new THREE.MeshBasicMaterial({map:blurTex,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide}));
    disc.rotation.x=-Math.PI/2; disc.position.y=thick*0.5; pg.add(disc);
    props.push({g:pg,blades,disc,dir:mirror?1:-1});
    // nav LED under arm
    const lc=front?0xdff6ff:0xff3344, lx=m.x*0.78, lz=m.z*0.78;
    const led=add(new THREE.BoxGeometry(mr*0.9,plateT*0.6,mr*0.9),new THREE.MeshBasicMaterial({color:lc}),lx,-plateT*0.2,lz); led.castShadow=false;
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:lc,transparent:true,opacity:.0,depthWrite:false,blending:THREE.AdditiveBlending}));
    sp.userData.skip=1; sp.scale.setScalar(mr*4.5); sp.position.set(lx,-plateT*0.6,lz); g.add(sp); leds.push({sp,front});
    // foot
    add(new THREE.CylinderGeometry(mr*0.35,mr*0.45,mh*0.35,12),rubber,m.x*0.9,-mh*0.17,m.z*0.9);
    const ar=new THREE.ArrowHelper(new THREE.Vector3(0,1,0),new THREE.Vector3(m.x,py+mh*0.4,m.z),D,cssVar('--accent2'),D*0.25,D*0.14);
    ar.visible=false; ar.userData.skip=1; g.add(ar); arrows.push(ar);
  });
  // landing gear (çift kızak)
  if (F.gear){
    const gh=bodyW*0.75, gx=bodyW*0.55, tube=Math.max(0.0015,bodyW*0.035), skidL=bodyL*1.5;
    [-1,1].forEach(sx=>{
      const sk=add(new THREE.CylinderGeometry(tube,tube,skidL,10),carbon,sx*gx,-gh,0); sk.rotation.x=Math.PI/2;
      [-1,1].forEach(sz=>{ const leg=add(new THREE.CylinderGeometry(tube*0.8,tube*0.8,gh*1.08,8),carbon,sx*gx*0.72,-gh*0.5,sz*bodyL*0.32); leg.rotation.z=sx*0.35; });
      [-1,1].forEach(sz=>add(new THREE.SphereGeometry(tube*1.4,10,8),rubber,sx*gx,-gh,sz*skidL/2));
    });
  }
  // gimbal + camera under the body
  if (F.gimbal){
    const gs=bodyW*0.32, gy=-gs*0.9;
    add(new THREE.BoxGeometry(gs*0.9,gs*0.12,gs*0.9),dmetal,0,-gs*0.15,-bodyL*0.15);
    add(new THREE.BoxGeometry(gs*0.1,gs*0.9,gs*0.1),dmetal,0,gy*0.55,-bodyL*0.15);
    const ball=add(new THREE.SphereGeometry(gs*0.45,24,16),new THREE.MeshStandardMaterial({color:0x1f2328,roughness:.35,metalness:.3}),0,gy,-bodyL*0.15);
    const lens=add(new THREE.CylinderGeometry(gs*0.2,gs*0.22,gs*0.25,20),glass,0,gy,-bodyL*0.15-gs*0.42); lens.rotation.x=Math.PI/2;
  }
  // parachute (sahneye ayrı eklenir; drone dönse de yukarıda kalır)
  if (V3.chuteG){ V3.scene.remove(V3.chuteG); V3.chuteG.traverse(o=>{ if(o.geometry) o.geometry.dispose(); }); V3.chuteG=null; }
  if (F.chute>0){
    const cr=Math.max(Math.sqrt(F.chute/Math.PI), rArm*1.2), cg=new THREE.Group();
    const stripes=canvasTex(256,64,(c)=>{ for(let i=0;i<8;i++){ c.fillStyle=i%2?'#ffffff':cssVar('--accent'); c.fillRect(i*32,0,32,64); } });
    const canopy=new THREE.Mesh(new THREE.SphereGeometry(cr,32,12,0,Math.PI*2,0,Math.PI*0.42),new THREE.MeshStandardMaterial({map:stripes,side:THREE.DoubleSide,roughness:.8}));
    canopy.castShadow=true; cg.add(canopy);
    const pts=[]; const rimY=cr*Math.cos(Math.PI*0.42), rimR=cr*Math.sin(Math.PI*0.42);
    for(let i=0;i<10;i++){ const a=i/10*Math.PI*2; pts.push(new THREE.Vector3(Math.cos(a)*rimR,rimY,Math.sin(a)*rimR), new THREE.Vector3(0,-cr*2.2,0)); }
    cg.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:V3.dark?0xdddddd:0x444444,transparent:true,opacity:.7})));
    cg.visible=false; V3.scene.add(cg); V3.chuteG=cg; V3.chuteR=cr;
  }
  // centre the model on its lowest point
  g.updateMatrixWorld(true); const box=new THREE.Box3();
  g.children.forEach(o=>{ if(!o.userData.skip) box.expandByObject(o); });
  V3.scene.add(g);
  g.rotation.order='YXZ';
  Object.assign(V3,{drone:g,props,leds,arrows,propMat,statusLed,size:rArm+D/2,lift:-box.min.y,D});
  V3.pm.size=Math.max(0.004,D*0.07);
  V3.pad.scale.setScalar(Math.max(V3.size*1.6, 0.12));
  const cell=[0.1,0.25,0.5,1,2,5].find(c=>c>=V3.size*1.2)||5;
  groundTextures(cell);
  const sc=V3.sun.shadow.camera, ext=V3.size*2.2; sc.left=-ext; sc.right=ext; sc.top=ext; sc.bottom=-ext; sc.updateProjectionMatrix();
  V3.sun.shadow.normalBias=V3.size*0.004;
}

/* ---- debris when a prop breaks ---- */
function spawnDebris(i){
  const p=V3.props[i]; if(!p) return; V3.debris=V3.debris||[];
  const o=new THREE.Vector3(); p.g.getWorldPosition(o);
  const mat=new THREE.MeshStandardMaterial({color:new THREE.Color(cssVar('--accent')),roughness:.5});
  for(let k=0;k<4;k++){
    const m=new THREE.Mesh(new THREE.BoxGeometry(V3.D*(0.12+Math.random()*0.18),V3.D*0.012,V3.D*0.06),mat); m.castShadow=true;
    m.position.copy(o); V3.scene.add(m);
    const a=Math.random()*Math.PI*2, sp=1.5+Math.random()*3;
    V3.debris.push({m, v:new THREE.Vector3(Math.cos(a)*sp+sim.vr, 1+Math.random()*2+sim.v, Math.sin(a)*sp-sim.vf), w:10+Math.random()*20, life:6});
  }
}

/* ---- camera input ---- */
function bindOrbit(cv){
  let drag=null;
  cv.addEventListener('pointerdown',e=>{ drag={x:e.clientX,y:e.clientY}; cv.setPointerCapture(e.pointerId); cv.classList.add('drag'); cv.focus({preventScroll:true}); V3.orbit.idle=0; });
  cv.addEventListener('pointermove',e=>{ if(!drag) return; const o=V3.orbit;
    o.vth=-(e.clientX-drag.x)*0.006; o.vph=-(e.clientY-drag.y)*0.005; o.th+=o.vth; o.ph=Math.max(0.2,Math.min(1.52,o.ph+o.vph)); drag={x:e.clientX,y:e.clientY}; o.idle=0; });
  const end=()=>{ drag=null; cv.classList.remove('drag'); }; cv.addEventListener('pointerup',end); cv.addEventListener('pointercancel',end);
  cv.addEventListener('wheel',e=>{ e.preventDefault(); V3.orbit.zoom=Math.max(0.3,Math.min(8,V3.orbit.zoom*Math.exp(e.deltaY*0.0012))); V3.orbit.idle=0; },{passive:false});
}
function spawn(dt){
  const thrN=sim.T/C.N; if (thrN<=0.0003 || !V3.props) return;
  const A=Math.PI*V3.D*V3.D/4, vi=Math.sqrt(thrN/(2*C.rho*A)), rate=(40+260*sim.thr/100)*(V3.low?0.4:1);
  V3.down.set(0,-1,0).applyQuaternion(V3.drone.quaternion);
  V3.props.forEach((p,pi)=>{ if (sim.broken.includes(pi)) return; let n=rate*dt; n=Math.floor(n)+(Math.random()<n%1?1:0);
    for(let k=0;k<n;k++){ const i=V3.pi=(V3.pi+1)%V3.NP, ang=Math.random()*6.283, rr=V3.D/2*Math.sqrt(Math.random())*0.95;
      V3.tmp.set(Math.cos(ang)*rr,0,Math.sin(ang)*rr); p.g.localToWorld(V3.tmp);
      V3.pos[i*3]=V3.tmp.x; V3.pos[i*3+1]=V3.tmp.y; V3.pos[i*3+2]=V3.tmp.z;
      const sp=vi*(0.6+Math.random()*0.6);
      V3.pv[i*3]=V3.down.x*sp+sim.vr*0.5; V3.pv[i*3+1]=V3.down.y*sp; V3.pv[i*3+2]=V3.down.z*sp-sim.vf*0.5; V3.plife[i]=0.3+Math.random()*0.4; } });
}
function update3D(dt){
  if (!V3.ok) return;
  if (!V3.drone || [C.N,S.prop.d*0.0254,S.prop.b,S.prop.p*0.0254,JSON.stringify(featuresSig()),V3.dark].join('|')!==V3.sig) buildDrone();
  const cv=V3.r.domElement, w=cv.clientWidth, h=cv.clientHeight, pr=V3.r.getPixelRatio();
  if (w&&h&&(cv.width!==Math.round(w*pr)||cv.height!==Math.round(h*pr))){ V3.r.setSize(w,h,false); V3.cam.aspect=w/h; V3.cam.updateProjectionMatrix(); }
  const d=V3.drone, air=sim.alt>0.02, t=performance.now()/1000;
  const wob=air?0.01:0;
  d.position.set(sim.x, sim.alt+V3.lift, sim.z);
  d.rotation.set(-sim.pitch+wob*Math.sin(t*7.1), -sim.yaw, -(sim.roll+sim.tumble)+wob*Math.sin(t*5.3+1));
  const fr=R.full&&R.full.rpm>0?Math.min(1,sim.rpm/R.full.rpm):0, blur=Math.min(1,fr*2.4);
  const vis=Math.min(sim.rpm/60*2*Math.PI,22);
  V3.props.forEach((p,i)=>{ const ok=!sim.broken.includes(i); p.blades.visible=ok; p.disc.visible=ok;
    p.blades.rotation.y+=p.dir*vis*dt; p.disc.rotation.z+=p.dir*vis*dt; p.disc.material.opacity=0.55*blur; });
  // paraşüt
  if (V3.chuteG){ const c=sim.chute; V3.chuteG.visible=c>0.01; if(c>0.01){ V3.chuteG.scale.setScalar(Math.max(0.05,c));
    V3.chuteG.position.set(d.position.x, d.position.y + V3.chuteR*2.2*c, d.position.z); V3.chuteG.rotation.set(0.05*Math.sin(t*1.3),t*0.3,0.05*Math.cos(t*1.1)); } }
  // kırık pervane parçaları
  for (let k=V3.debris.length-1;k>=0;k--){ const b=V3.debris[k]; b.life-=dt;
    if (b.m.position.y>0.002){ b.v.y-=G*dt; b.m.position.addScaledVector(b.v,dt); b.m.rotation.x+=b.w*dt; b.m.rotation.y+=b.w*0.7*dt; }
    if (b.m.position.y<=0.002){ b.m.position.y=0.002; b.v.set(0,0,0); }
    if (b.life<=0){ V3.scene.remove(b.m); b.m.geometry.dispose(); V3.debris.splice(k,1); } }
  V3.propMat.opacity=1-0.88*blur; V3.propMat.depthWrite = blur<0.5;
  // LEDs: steady front, strobing rear
  const strobe=(t%1.1)<0.07;
  V3.leds.forEach(l=>{ l.sp.material.opacity = (V3.dark?0.85:0.22) * (l.front?1:(strobe?1:0.25)); });
  V3.statusLed.material.color.setHex(((t*2)%1)<0.5?0x2f8bff:0x0b2a55);
  // thrust arrows
  const perG=sim.T/C.N/G*1000, needG=Math.max(1e-6,C.massKg*1000/C.N);
  V3.arrows.forEach(a=>{ a.visible=!!V3.arrows_on&&perG>0.01; if(a.visible){ const L=Math.max(V3.D*0.15,V3.D*0.9*perG/needG); a.setLength(L,Math.min(L*0.4,V3.D*0.25),V3.D*0.14); } });
  // particles
  spawn(dt);
  for(let i=0;i<V3.NP;i++){
    if (V3.plife[i]<=0){ if(V3.pos[i*3+1]>-900) V3.pos[i*3+1]=-999; continue; }
    V3.plife[i]-=dt; let x=V3.pos[i*3]+V3.pv[i*3]*dt, y=V3.pos[i*3+1]+V3.pv[i*3+1]*dt, z=V3.pos[i*3+2]+V3.pv[i*3+2]*dt;
    if (y<0.003){ y=0.003; const dx=x-sim.x, dz=z-sim.z, l=Math.hypot(dx,dz)||1, sp=Math.abs(V3.pv[i*3+1])*0.9+0.2; V3.pv[i*3]=dx/l*sp; V3.pv[i*3+2]=dz/l*sp; V3.pv[i*3+1]=0; }
    V3.pos[i*3]=x; V3.pos[i*3+1]=y; V3.pos[i*3+2]=z;
  }
  V3.pg.attributes.position.needsUpdate=true;
  V3.pm.color.set(V3.dark?0xbcd3e0:0x9fb3c1);
  // camera
  const o=V3.orbit; o.idle+=dt;
  if (o.idle>3 && !air && sim.thr===0) o.th+=dt*0.12;
  const base=V3.size*5.2*o.zoom*(1+1.6*sim.chute*(V3.chuteR?V3.chuteR/V3.size:0));
  const kf=Math.min(1,dt*8); V3.tgt.x+=(sim.x-V3.tgt.x)*kf; V3.tgt.z+=(sim.z-V3.tgt.z)*kf; V3.tgt.y=sim.alt+V3.lift+(V3.chuteR||0)*1.1*sim.chute;
  if (V3.camMode==='ground'){
    const gx=V3.size*7*o.zoom*Math.sin(o.th), gz=V3.size*7*o.zoom*Math.cos(o.th);
    V3.cam.position.set(gx, Math.max(V3.size*0.6,0.06), gz);
  } else {
    V3.cam.position.set(V3.tgt.x+base*Math.sin(o.ph)*Math.sin(o.th), Math.max(0.02,V3.tgt.y+base*Math.cos(o.ph)), V3.tgt.z+base*Math.sin(o.ph)*Math.cos(o.th));
  }
  V3.cam.lookAt(V3.tgt);
  const camDist=V3.cam.position.distanceTo(V3.tgt);
  V3.scene.fog.near=camDist*4+V3.size*20; V3.scene.fog.far=camDist*40+V3.size*400;
  { V3.scene.fog.near=Math.max(V3.scene.fog.near,140); V3.scene.fog.far=Math.max(V3.scene.fog.far,2400); }
  if (typeof istFrame==='function') istFrame(dt);
  V3.sky.position.copy(V3.cam.position); V3.sky.material.uniforms.ctr.value.copy(V3.cam.position);
  // sun + shadow follow the drone
  const sd=V3.size*12; V3.sun.target.position.copy(d.position); V3.sun.position.set(d.position.x+sd*0.45,d.position.y+sd,d.position.z+sd*0.3);
  const sc=V3.sun.shadow.camera; sc.near=sd*0.2; sc.far=sd*1.6+sim.alt*1.3+1; sc.updateProjectionMatrix();
  if (V3.visible) V3.r.render(V3.scene,V3.cam);
}

/* ---- performance mode ---- */
let noteT=null;
function stageNote(msg){ const n=$('stageNote'); n.textContent=tt(msg); n.hidden=false; clearTimeout(noteT); noteT=setTimeout(()=>n.hidden=true,4500); }
function setQuality(low, auto){
  if (!V3.ok) return;
  V3.low=low; V3.r.setPixelRatio(low?1:Math.min(2,window.devicePixelRatio||1)); V3.sun.castShadow=!low;
  $('perfBtn').setAttribute('aria-pressed',low);
  if (!auto){ try{ localStorage.setItem('itkilab-low',low?'1':'0'); }catch(e){} }
  stageNote(auto?'Akıcılık için hafif moda geçildi. Şimşek düğmesiyle geri alabilirsin.':low?'Hafif mod açık: gölgeler kapalı.':'Yüksek kalite açık.');
}
const perf={n:0,t:0,done:false};
function perfSample(dt){
  if (perf.done || !V3.ok || !show3D || !V3.visible || document.hidden) return;
  perf.n++; perf.t+=dt;
  if (perf.t>3.5){ perf.done=true; let pref=null; try{ pref=localStorage.getItem('itkilab-low'); }catch(e){}
    if (pref===null && perf.n/perf.t<32 && !V3.low) setQuality(true,true); }
}

/* ================= 2D force diagram ================= */
function drawSim(){
  const cv=$('sim'); const {ctx,w,h}=setupCanvas(cv);
  const ink=cssVar('--ink'), muted=cssVar('--muted'), acc=cssVar('--accent'), good=cssVar('--good'), bad=cssVar('--bad'), acc2=cssVar('--accent2');
  const sky=ctx.createLinearGradient(0,0,0,h); sky.addColorStop(0,cssVar('--sky-top')); sky.addColorStop(1,cssVar('--sky-hor')); ctx.fillStyle=sky; ctx.fillRect(0,0,w,h);
  const groundY=h-40, ppm=Math.max(10,Math.min(60,4/Math.max(0.05,V3.size||0.3))), camAlt=Math.max(0,sim.alt-(groundY-h*0.5)/ppm), Y=a=>groundY-(a-camAlt)*ppm;
  ctx.font='11px "JetBrains Mono", monospace'; ctx.textAlign='right'; ctx.textBaseline='middle';
  const st=ppm>30?1:ppm>15?2:5;
  for(let a=Math.floor(camAlt/st)*st; Y(a)>-10; a+=st){ const y=Y(a); if(y>groundY+1) continue; ctx.strokeStyle=muted; ctx.globalAlpha=.18; ctx.beginPath(); ctx.moveTo(52,y); ctx.lineTo(w-16,y); ctx.stroke(); ctx.globalAlpha=1; ctx.fillStyle=muted; ctx.fillText(a+' m',44,y); }
  const gy=Y(0); if(gy<h){ ctx.fillStyle=cssVar('--ground'); ctx.fillRect(0,gy,w,h-gy); }
  const ti=tiltInfo(), ang=sim.roll+sim.tumble;           // yandan görünüm: roll ekseni
  const cx=w/2, cy=Y(sim.alt)-12, pr=Math.min(140,w*0.22);
  const k=Math.min(h*0.32, 120)/Math.max(1,ti.Wg);        // g → piksel (ağırlık oku ~120 px)
  const arrow=(x0,y0,x1,y1,col,wd=3,dash)=>{ const a=Math.atan2(y1-y0,x1-x0), L=Math.hypot(x1-x0,y1-y0); if(L<3) return;
    ctx.strokeStyle=col; ctx.fillStyle=col; ctx.lineWidth=wd; ctx.setLineDash(dash||[]); ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1-Math.cos(a)*8,y1-Math.sin(a)*8); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x1-Math.cos(a)*10-Math.sin(a)*5,y1-Math.sin(a)*10+Math.cos(a)*5); ctx.lineTo(x1-Math.cos(a)*10+Math.sin(a)*5,y1-Math.sin(a)*10-Math.cos(a)*5); ctx.closePath(); ctx.fill(); };
  // gövde (gerçek açıyla)
  ctx.save(); ctx.translate(cx,cy); ctx.rotate(ang);
  ctx.fillStyle=ink; ctx.fillRect(-pr,-3,pr*2,6); ctx.beginPath(); ctx.roundRect?ctx.roundRect(-34,-12,68,24,6):ctx.rect(-34,-12,68,24); ctx.fill();
  [-pr,pr].forEach(x=>{ ctx.fillRect(x-8,-14,16,11); ctx.fillStyle=acc; ctx.globalAlpha=.35; ctx.beginPath(); ctx.ellipse(x,-16,Math.min(pr*0.8,60),3,0,0,7); ctx.fill(); ctx.globalAlpha=1; ctx.fillStyle=ink; });
  ctx.restore();
  // dikey referans çizgisi + açı yayı
  ctx.strokeStyle=muted; ctx.globalAlpha=.5; ctx.setLineDash([4,4]); ctx.lineWidth=1.2; ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(cx,cy-ti.Tg*k-20); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha=1;
  // itki vektörü ve bileşenleri (gövdenin merkezinden)
  const tx=Math.sin(ang)*ti.Tg*k, ty=-Math.cos(ang)*ti.Tg*k;
  const vOk = ti.vert >= ti.Wg*0.995;
  arrow(cx,cy,cx+tx,cy+ty,acc,4);
  arrow(cx,cy,cx,cy-ti.vert*k,vOk?good:bad,3,[6,4]);
  if (Math.abs(tx)>4) arrow(cx,cy-ti.vert*k,cx+tx,cy+ty,acc2,2.5,[6,4]);
  if (ti.deg>0.5){ const r=46; ctx.strokeStyle=ink; ctx.lineWidth=1.5; ctx.beginPath(); const a0=-Math.PI/2, a1=-Math.PI/2+ang; ctx.arc(cx,cy,r,Math.min(a0,a1),Math.max(a0,a1)); ctx.stroke();
    ctx.fillStyle=ink; ctx.font='700 13px "Source Sans 3", sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(`θ = ${fmt(ti.deg)}°`, cx-Math.sign(ang||1)*30+Math.sin(ang/2)*(r+10), cy-Math.cos(ang/2)*(r+14)); }
  // ağırlık
  arrow(cx,cy+14,cx,cy+14+ti.Wg*k,muted,3);
  // etiket kutusu
  const lines=[[`Toplam itki ${fmt(ti.Tg)} g`,acc],[`Dikey bileşen ${fmt(ti.vert)} g  (= itki × cos θ)`,vOk?good:bad],[`Yatay bileşen ${fmt(ti.horiz)} g  (= itki × sin θ)`,acc2],[`Ağırlık ${fmt(ti.Wg)} g`,muted],
    [vOk?'Dikey bileşen ağırlığı taşıyor':'Dikey bileşen ağırlıktan az: irtifa kaybeder',vOk?good:bad]];
  const mh=maxHoldTiltDeg(); if (mh>0) lines.push([`Tam gazda irtifa kaybetmeden en fazla ${fmt(mh)}° eğilebilir`,ink]); else if (R.full) lines.push(['Tam gazda bile hiç eğilemez',bad]);
  lines.forEach(l=>{ l[0]=tt(l[0]); });
  ctx.font='600 12px "Source Sans 3", sans-serif'; const bw=Math.max(...lines.map(l=>ctx.measureText(l[0]).width))+20, bh=lines.length*18+12, bx=w-bw-12, by=62;
  ctx.fillStyle=cssVar('--surface'); ctx.globalAlpha=.9; ctx.beginPath(); ctx.roundRect?ctx.roundRect(bx,by,bw,bh,10):ctx.rect(bx,by,bw,bh); ctx.fill(); ctx.globalAlpha=1;
  ctx.textAlign='left'; ctx.textBaseline='top'; lines.forEach(([t,c],i)=>{ ctx.fillStyle=c; ctx.fillText(t,bx+10,by+8+i*18); });
}
