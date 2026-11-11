/* HoverLab · istanbul.js
 * Uçuş mekânı: Boğaz kıyısında stilize bir İstanbul sahnesi. Gerçek harita verisi kullanılmaz; her şey
 * basit geometrilerle, gerçek ölçekte (metre) çizilir: kıyı parkı ve rıhtım, Boğaz, karşı kıyıda tepeler ve evler,
 * asma köprü, kubbeli camiler, taş kule, adacıkta kule, vapurlar ve martılar. init3D() sırasında kurulur.
 * © 2026 HoverLab. Tüm hakları saklıdır. */
'use strict';

const IST = {g:null, water:null, ferries:[], gulls:[], mats:null, t:0};
const IST_SHORE=-30, IST_FAR=-760;   // yakın ve karşı kıyının z konumu (m)
// Karşı kıyının yükseltisi: kıyıdan içeri doğru yükselen, dalgalı tepeler
function istHill(x,z){
  const d=Math.max(0, IST_FAR-z);                       // kıyıdan içeri uzaklık
  const rise=Math.min(1, d/260);
  return rise*rise*(55 + 28*Math.sin(x/170) + 18*Math.sin(x/63+1.3) + 10*Math.cos(z/90));
}
function istRnd(seed){ let s=seed; return ()=>{ s=(s*16807)%2147483647; return s/2147483647; }; }
function buildIstanbul(scene){
  const g=new THREE.Group(); scene.add(g);
  const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c, roughness:.85, metalness:0, ...o});
  const mats={stone:M(0xd8d2c4), stone2:M(0xc9b79c), lead:M(0x7f8c99,{roughness:.6,metalness:.2}), white:M(0xf4f1ea), roof:M(0xb5502f),
    steel:M(0xd6dbe0,{roughness:.5,metalness:.3}), cable:M(0x5d646c,{roughness:.6,metalness:.4}), dark:M(0x2a2f36), hull:M(0xf7f7f2), band:M(0x1f2a36),
    funnel:M(0xd9a441), green:M(0x4f7d48,{flatShading:true}), green2:M(0x3f6b3c,{flatShading:true}), trunk:M(0x6b4f3a), quay:M(0xbdb5a6), rock:M(0x8a8478,{flatShading:true}),
    hill:M(0x6f8f5a,{flatShading:true}), lamp:M(0x2b2f33), glow:new THREE.MeshBasicMaterial({color:0xffe2a0}), gull:M(0xffffff,{roughness:.7})};
  IST.mats=mats;
  const add=(geo,mat,x,y,z,parent=g)=>{ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); parent.add(m); return m; };

  /* ---- Boğaz ---- */
  const wTex=canvasTex(256,256,(c,w)=>{ c.fillStyle='#808080'; c.fillRect(0,0,w,w); const r=istRnd(3);
    for (let i=0;i<140;i++){ c.strokeStyle=`rgba(255,255,255,${0.08+r()*0.18})`; c.lineWidth=1+r()*1.5; const x=r()*w, y=r()*w, l=8+r()*26; c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x+l/2,y-2,x+l,y); c.stroke(); } }, false);
  wTex.wrapS=wTex.wrapT=THREE.RepeatWrapping; wTex.repeat.set(160,60);
  const water=add(new THREE.PlaneGeometry(4000,1500), new THREE.MeshStandardMaterial({color:0x2a7aa3, map:wTex, roughness:.62, metalness:0, polygonOffset:true, polygonOffsetFactor:-6, polygonOffsetUnits:-6}), 0, 0.15, IST_SHORE-750);
  water.rotation.x=-Math.PI/2; water.receiveShadow=true; IST.water=water;

  /* ---- Yakın kıyı: rıhtım, korkuluk, banklar, fenerler, ağaçlar ---- */
  add(new THREE.BoxGeometry(4000,0.7,4), mats.quay, 0, 0.0, IST_SHORE+2);
  add(new THREE.BoxGeometry(4000,0.12,0.25), mats.dark, 0, 1.05, IST_SHORE+0.3);
  const posts=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.04,0.04,1,6), mats.dark, 120), m4=new THREE.Matrix4();
  for (let i=0;i<120;i++){ m4.makeTranslation(-180+i*3, 0.55, IST_SHORE+0.3); posts.setMatrixAt(i,m4); } g.add(posts);
  for (let x=-72; x<=72; x+=16){
    const lp=new THREE.Group(); add(new THREE.CylinderGeometry(0.07,0.1,4,8), mats.lamp, 0,2,0, lp); add(new THREE.SphereGeometry(0.22,12,8), mats.glow, 0,4.1,0, lp);
    lp.position.set(x,0,IST_SHORE+3.2); g.add(lp);
    const b=new THREE.Group(); add(new THREE.BoxGeometry(1.6,0.08,0.45), mats.trunk, 0,0.45,0, b); add(new THREE.BoxGeometry(1.6,0.45,0.08), mats.trunk, 0,0.7,0.22, b);
    [-0.7,0.7].forEach(dx=>add(new THREE.BoxGeometry(0.06,0.45,0.4), mats.lamp, dx,0.22,0, b)); b.position.set(x+8,0,IST_SHORE+3.4); g.add(b);
  }
  const rt=istRnd(11);
  for (let i=0;i<26;i++){ const a=rt()*Math.PI*2, r=14+rt()*55, x=Math.cos(a)*r, z=Math.max(IST_SHORE+8, Math.sin(a)*r), h=5+rt()*5, t=new THREE.Group();
    if (Math.hypot(x-62,z+12)<22) continue;   // uçak sayfasının kalkış alanı açık kalsın
    add(new THREE.CylinderGeometry(0.15,0.25,h*0.5,7), mats.trunk, 0,h*0.25,0, t);
    const cr=add(new THREE.IcosahedronGeometry(h*0.36,1), i%2?mats.green:mats.green2, 0,h*0.62,0, t); cr.scale.y=0.85; t.position.set(x,0,z); g.add(t); }
  // arkadaki apartmanlar (kamera döndürülünce şehir hissi)
  const rb=istRnd(5), nB=110, aGeo=new THREE.BoxGeometry(1,1,1), apt=new THREE.InstancedMesh(aGeo, M(0xffffff), nB), aCol=[0xf1e7d6,0xe8d9c3,0xf6f1e8,0xd9c6ad,0xe3c9a8,0xcfd6dc];
  for (let i=0;i<nB;i++){ const w=10+rb()*14, d=10+rb()*12, h=9+rb()*22, x=-420+(i%22)*40+rb()*12, z=90+Math.floor(i/22)*38+rb()*10;
    m4.compose(new THREE.Vector3(x,h/2,z), new THREE.Quaternion(), new THREE.Vector3(w,h,d)); apt.setMatrixAt(i,m4); apt.setColorAt(i,new THREE.Color(aCol[i%aCol.length])); }
  g.add(apt);

  /* ---- Karşı kıyı: tepeler ve evler ---- */
  const hg=new THREE.PlaneGeometry(4000,1100,80,26); hg.rotateX(-Math.PI/2);
  const hp=hg.attributes.position; for (let i=0;i<hp.count;i++){ const x=hp.getX(i), z=hp.getZ(i)+IST_FAR-550; hp.setY(i, Math.max(0.05, istHill(x,z))); hp.setZ(i,z); }
  hg.computeVertexNormals(); add(hg, mats.hill, 0,0,0);
  add(new THREE.BoxGeometry(4000,1.2,6), mats.quay, 0,0.2,IST_FAR-1);
  const rh=istRnd(9), nH=520, house=new THREE.InstancedMesh(aGeo, M(0xffffff), nH), roof=new THREE.InstancedMesh(new THREE.ConeGeometry(0.75,1,4), mats.roof, nH);
  const hCol=[0xf6f1e8,0xf0e2c8,0xe9d2b4,0xf3dfd2,0xdfe6e3,0xf2d9a6];
  let hi=0; const q=new THREE.Quaternion(), qr=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI/4);
  for (let tries=0; hi<nH && tries<5000; tries++){
    const x=-1500+rh()*3000, z=IST_FAR-8-rh()*420;
    if (Math.abs(x+380)<40 || (Math.abs(x+40)<70 && z<IST_FAR-60 && z>IST_FAR-170)) continue;   // köprü ayağı ve cami avlusu boş kalsın
    const y=istHill(x,z), w=7+rh()*8, d=7+rh()*8, h=6+rh()*(z>IST_FAR-60?14:9);
    m4.compose(new THREE.Vector3(x,y+h/2,z), q, new THREE.Vector3(w,h,d)); house.setMatrixAt(hi,m4); house.setColorAt(hi,new THREE.Color(hCol[hi%hCol.length]));
    m4.compose(new THREE.Vector3(x,y+h+1.6,z), qr, new THREE.Vector3(Math.max(w,d)*0.95,3.2,Math.max(w,d)*0.95)); roof.setMatrixAt(hi,m4); hi++;
  }
  house.count=roof.count=hi; g.add(house); g.add(roof);
  const rf=istRnd(21), nT=260, tree=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0), mats.green2, nT);
  for (let i=0;i<nT;i++){ const x=-1500+rf()*3000, z=IST_FAR-20-rf()*500, s=3+rf()*4; m4.compose(new THREE.Vector3(x,istHill(x,z)+s*0.8,z), q, new THREE.Vector3(s,s*1.1,s)); tree.setMatrixAt(i,m4); }
  g.add(tree);

  /* ---- Asma köprü ---- */
  const BX=-380, deckY=64, topY=165, tz=[-150, IST_FAR+130], bw=33;
  const deck=add(new THREE.BoxGeometry(bw,3,Math.abs(IST_FAR-200-60)), mats.steel, BX,deckY,(60+IST_FAR-200)/2);   // yaklaşma viyadükleri dahil
  add(new THREE.BoxGeometry(bw+1,0.6,Math.abs(IST_FAR-260)), mats.dark, BX,deckY+1.8,(60+IST_FAR-200)/2);
  [[60,0],[IST_FAR-200,istHill(BX,IST_FAR-200)]].forEach(([z,y0])=>add(new THREE.BoxGeometry(bw*0.8,Math.max(2,deckY-y0),8), mats.stone, BX,Math.min(y0,deckY-2)+Math.max(2,deckY-y0)/2,z));
  tz.forEach(z=>{ [-1,1].forEach(s=>add(new THREE.BoxGeometry(5,topY,6), mats.steel, BX+s*(bw/2-1),topY/2,z));
    [deckY+6, 112, topY-4].forEach(y=>add(new THREE.BoxGeometry(bw+2,4,5), mats.steel, BX,y,z)); });
  // ana kablolar: kuleler arasında parabol, yanlarda ankraja düz
  const cablePts=s=>{ const pts=[], x=BX+s*(bw/2-1), z0=tz[0], z1=tz[1], sag=topY-deckY-6;
    pts.push(new THREE.Vector3(x,deckY+2,60));
    for (let i=0;i<=40;i++){ const u=i/40, z=z0+(z1-z0)*u; pts.push(new THREE.Vector3(x, topY-sag*4*u*(1-u), z)); }
    pts.push(new THREE.Vector3(x,deckY+2,IST_FAR-200)); return pts; };
  const hangers=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18,0.18,1,5), mats.cable, 2*40);
  let ni=0;
  [-1,1].forEach(s=>{ const pts=cablePts(s), curve=new THREE.CatmullRomCurve3(pts,false,'catmullrom',0.05);
    add(new THREE.TubeGeometry(curve,220,0.9,6,false), mats.cable, 0,0,0);
    for (let i=1;i<40;i++){ const p=pts[i+1], len=p.y-deckY-1.5; if (len<1) continue;
      m4.compose(new THREE.Vector3(p.x,deckY+1.5+len/2,p.z), q, new THREE.Vector3(1,len,1)); hangers.setMatrixAt(ni++,m4); } });
  hangers.count=ni; g.add(hangers);
  // köprü ışıkları (gece görünür)
  const bl=new THREE.InstancedMesh(new THREE.SphereGeometry(0.6,6,4), mats.glow, 60);
  for (let i=0;i<60;i++){ m4.makeTranslation(BX+(i%2?1:-1)*(bw/2), deckY+3, 50-i*((60-IST_FAR+200)/60)); bl.setMatrixAt(i,m4); } g.add(bl);

  /* ---- Camiler ---- */
  const mosque=(x,z,k,minarets)=>{ const mg=new THREE.Group(), y0=istHill(x,z);
    add(new THREE.BoxGeometry(46*k,4,46*k), mats.stone, 0,2,0, mg);
    add(new THREE.BoxGeometry(38*k,18*k,38*k), mats.stone, 0,4+9*k,0, mg);
    add(new THREE.CylinderGeometry(15*k,15.5*k,6*k,24), mats.stone, 0,4+18*k+3*k,0, mg);
    const dome=add(new THREE.SphereGeometry(15*k,32,12,0,Math.PI*2,0,Math.PI/2), mats.lead, 0,4+24*k,0, mg);
    add(new THREE.CylinderGeometry(0.3*k,0.5*k,7*k,6), mats.funnel, 0,4+24*k+15*k+3*k,0, mg);
    for (let a=0;a<4;a++){ const sd=add(new THREE.SphereGeometry(10*k,24,8,0,Math.PI,0,Math.PI/2), mats.lead, Math.sin(a*Math.PI/2)*19*k, 4+18*k, Math.cos(a*Math.PI/2)*19*k, mg); sd.rotation.y=a*Math.PI/2-Math.PI/2; }
    [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([sx,sz])=>{ add(new THREE.BoxGeometry(9*k,6*k,9*k), mats.stone, sx*14*k,4+18*k+3*k,sz*14*k, mg);
      add(new THREE.SphereGeometry(4.5*k,16,8,0,Math.PI*2,0,Math.PI/2), mats.lead, sx*14*k,4+24*k,sz*14*k, mg); });
    const mpos = minarets===4 ? [[1,1],[1,-1],[-1,1],[-1,-1]] : [[1,1],[-1,1]];
    mpos.forEach(([sx,sz])=>{ const mn=new THREE.Group(), H=60*k;
      add(new THREE.CylinderGeometry(1.5*k,1.9*k,H,12), mats.white, 0,H/2,0, mn);
      [0.55,0.78].forEach(f=>add(new THREE.CylinderGeometry(2.7*k,2.3*k,1.2*k,14), mats.white, 0,H*f,0, mn));
      add(new THREE.ConeGeometry(1.7*k,11*k,12), mats.lead, 0,H+5.5*k,0, mn);
      mn.position.set(sx*27*k,0,sz*27*k); mg.add(mn); });
    mg.position.set(x,y0,z); g.add(mg); return mg; };
  mosque(-40, IST_FAR-110, 1, 4);
  mosque(330, IST_FAR-70, 0.65, 2);

  /* ---- Taş kule (tepe üstünde) ---- */
  { const x=-230, z=IST_FAR-210, y0=istHill(x,z), tw=new THREE.Group();
    add(new THREE.CylinderGeometry(9,10,44,24), mats.stone2, 0,22,0, tw);
    add(new THREE.CylinderGeometry(10.6,10.6,1.2,24), mats.stone, 0,40,0, tw);
    const win=new THREE.InstancedMesh(new THREE.BoxGeometry(1.2,2.2,0.6), mats.dark, 16);
    for (let i=0;i<16;i++){ const a=i/16*Math.PI*2; m4.compose(new THREE.Vector3(Math.sin(a)*9.2,(i%2?30:36),Math.cos(a)*9.2), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),a), new THREE.Vector3(1,1,1)); win.setMatrixAt(i,m4); }
    tw.add(win); add(new THREE.ConeGeometry(9.6,16,24), mats.lead, 0,52,0, tw);
    tw.position.set(x,y0,z); g.add(tw); }

  /* ---- Adacıkta kule ---- */
  { const ig=new THREE.Group();
    add(new THREE.CylinderGeometry(15,18,3,9), mats.rock, 0,0.6,0, ig);
    add(new THREE.BoxGeometry(14,6,10), mats.white, 2,4.6,0, ig); add(new THREE.BoxGeometry(14.6,0.6,10.6), mats.roof, 2,7.9,0, ig);
    add(new THREE.CylinderGeometry(2.6,2.9,15,12), mats.white, -6,9.5,0, ig);
    add(new THREE.CylinderGeometry(2,2,2.4,12), M(0x9fc8d8,{roughness:.2,metalness:.3}), -6,18.2,0, ig);
    add(new THREE.ConeGeometry(2.6,4,12), mats.lead, -6,21.4,0, ig);
    ig.position.set(-150,0,-330); g.add(ig); }

  /* ---- Vapurlar ---- */
  const ferry=()=>{ const f=new THREE.Group();
    add(new THREE.BoxGeometry(32,3,8), mats.hull, 0,1.5,0, f); add(new THREE.BoxGeometry(32.2,0.8,8.2), mats.band, 0,0.6,0, f);
    add(new THREE.BoxGeometry(22,3,7), mats.hull, 0,4.5,0, f); add(new THREE.BoxGeometry(22.2,0.9,7.2), mats.band, 0,5,0, f);
    add(new THREE.BoxGeometry(12,2.4,6), mats.hull, 0,7.2,0, f); add(new THREE.CylinderGeometry(0.9,1,3.4,10), mats.funnel, 0,9.5,0, f);
    g.add(f); return f; };
  IST.ferries=[[-260,4.2,-1],[-470,3.4,1],[-620,5,-1]].map(([z,v,dir],i)=>{ const f=ferry(); f.position.set(-500+i*420,0,z); return {m:f, v:v*dir}; });

  /* ---- Martılar ---- */
  const wingG=new THREE.BoxGeometry(0.55,0.03,0.18);
  for (let i=0;i<14;i++){ const b=new THREE.Group(), body=add(new THREE.BoxGeometry(0.12,0.1,0.38), mats.gull, 0,0,0, b);
    const L=new THREE.Group(), Rw=new THREE.Group(); add(wingG, mats.gull, -0.28,0,0, L); add(wingG, mats.gull, 0.28,0,0, Rw); b.add(L); b.add(Rw);
    g.add(b); IST.gulls.push({b, L, R:Rw, cx:-60+Math.random()*120, cz:-70+Math.random()*60, r:8+Math.random()*25, h:9+Math.random()*28, w:(0.12+Math.random()*0.15)*(i%2?1:-1), p:Math.random()*7}); body.castShadow=false; }
  IST.g=g; istTheme();
  return g;
}
function istTheme(){
  if (!IST.g) return; const dark=V3.dark;
  IST.water.material.color.setHex(dark?0x15384d:0x2a7aa3);
  IST.mats.hill.color.setHex(dark?0x2f4430:0x6f8f5a);
  IST.mats.glow.color.setHex(dark?0xffd27a:0xfff3d6);
}
function istFrame(dt){
  if (!IST.g || !IST.g.visible) return;
  IST.t+=dt; const t=IST.t;
  IST.water.material.map.offset.set(t*0.004, t*0.0025);
  IST.ferries.forEach(f=>{ f.m.position.x+=f.v*dt; if (f.m.position.x>900) f.m.position.x=-900; if (f.m.position.x<-900) f.m.position.x=900; f.m.rotation.y = f.v>0?0:Math.PI; f.m.position.y=Math.sin(t*0.9+f.m.position.z)*0.15; });
  IST.gulls.forEach(s=>{ const a=t*s.w+s.p; s.b.position.set(s.cx+Math.cos(a)*s.r, s.h+Math.sin(t*0.5+s.p)*1.5, s.cz+Math.sin(a)*s.r); s.b.rotation.y=-a+(s.w>0?0:Math.PI);
    const f=Math.sin(t*7+s.p)*0.5; s.L.rotation.z=f; s.R.rotation.z=-f; });
}
