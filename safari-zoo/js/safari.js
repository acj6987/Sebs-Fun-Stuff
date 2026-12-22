// The safari: terrain, the jeep with your hands on the wheel, walking, catching and caging animals.
const WS=640,HALF=WS/2,LIMIT=HALF-45;
const keys={};
const look={yaw:0,pitch:-.12,drag:null,idle:0};
let mode='car',world=null,safariScene=null;
const car={x:0,z:0,y:0,yaw:0,v:0,steer:0,g:null};
const me={x:0,z:0,y:0,vy:0,ground:true,bob:0,pack:[]};const PACK=5,MAXPACK=14;

function baseH(x,z){return 2.4*Math.sin(x*.012)*Math.cos(z*.010)+1.3*Math.sin(x*.029+z*.018)+.55*Math.sin(x*.071)*Math.sin(z*.063)+1.8*Math.sin(x*.004+1)*Math.cos(z*.005+.4)}
// Ocean Islands: deep sea everywhere, with sandy islands poking out
function seaH(x,z){let h=-7+baseH(x,z)*.5;
  for(const I of world.islands){const d=Math.hypot(x-I.x,z-I.z)/I.r;if(d<1.6){const top=1.6+baseH(x,z)*.6+Math.max(0,1-d/.55)*I.hill;h=Math.max(h,lerp(-7,top,1-sm(.62,1.55,d)))}}
  return h}
// where you stand or drive: on the sea floor in shallow water, floating or swimming in deep water
function HW(x,z){const h=H(x,z);return world.sea?Math.max(h,-1.15):h}
function H(x,z){if(world.flat)return 0;if(world.sea)return seaH(x,z);const W=world.walk;if(W&&(Math.abs(x-W.x)<W.w&&z>W.z0&&z<W.z1||Math.hypot(x-W.cx,z-W.cz)<W.cr))return W.y;let h=baseH(x,z);
  const d=Math.max(Math.abs(x),Math.abs(z));if(d>HALF-60)h+=world.c.hab==='savanna'?Math.min(38,Math.pow(d-(HALF-60),1.25)*.2):Math.pow(d-(HALF-60),1.5)*.09;
  for(const p of world.ponds){const dd=Math.hypot(x-p.x,z-p.z);if(dd<p.r*1.4){const t=p.lagoon?sm(p.r*.9,p.r*1.06,dd):sm(p.r*.75,p.r*1.4,dd);h=h*t+(p.lvl-(p.depth||.9))*(1-t)}}
  return h}
function inPond(x,z){return world.ponds.some(p=>Math.hypot(x-p.x,z-p.z)<p.r*.95)}
function addCol(c){const k=Math.floor(c.x/20)+','+Math.floor(c.z/20);if(!world.cols.has(k))world.cols.set(k,[]);world.cols.get(k).push(c)}
function collide(o,rad){
  const cx=Math.floor(o.x/20),cz=Math.floor(o.z/20);let hit=false;
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const L=world.cols.get((cx+i)+','+(cz+j));if(!L)continue;
    for(const c of L){const dx=o.x-c.x,dz=o.z-c.z,d=Math.hypot(dx,dz),m=c.r+rad;if(d<m&&d>.001){o.x=c.x+dx/d*m;o.z=c.z+dz/d*m;hit=true}}}
  return hit}
function keepIn(o){const b=world.bounds||{x0:-LIMIT,x1:LIMIT,z0:-LIMIT,z1:LIMIT};o.x=clamp(o.x,b.x0,b.x1);o.z=clamp(o.z,b.z0,b.z1)}
const nextFrame=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));

async function buildSafari(c,progress){
  const E=ENV[c.hab],r=rng(hash(c.id));
  const scene=new T.Scene();safariScene=scene;
  world={c,E,scene,ponds:[],cols:new Map(),animals:[],net:null,respawn:[],waters:[],sea:!!c.sea,maxAn:c.total||(c.sea?75:c.id==='africa'?65:50)};
  const skyKey=NATURE.skyFor(c.hab);if(progress)progress('Painting the sky…');await Promise.all([NATURE.loadSky(skyKey),NATURE.loadGround([c.hab]),NATURE.loadPlants()]);
  world.sky=NATURE.setupSky(R,scene,E,{sky:skyKey});
  if(c.sea){world.islands=[{x:0,z:0,r:72,hill:4}];
    for(let t=0;t<400&&world.islands.length<8;t++){const I={x:(r()-.5)*(WS-150),z:(r()-.5)*(WS-150),r:32+r()*45,hill:r()*9};
      if(world.islands.every(J=>Math.hypot(I.x-J.x,I.z-J.z)>(I.r+J.r)*1.55+20))world.islands.push(I)}}
  const np=c.sea?0:c.hab==='polar'?7:c.hab==='outback'?3:5;
  if(c.kingdom)world.ponds.push({x:0,z:-70,r:98,lvl:baseH(0,-70)-.35,depth:16,lagoon:1});
  for(let i=0;i<np;i++){const x=(r()-.5)*(WS-160),z=(r()-.5)*(WS-160);if(Math.hypot(x,z)<60){i--;continue}const rr=14+r()*22;world.ponds.push({x,z,r:rr,lvl:baseH(x,z)-.35})}
  progress('Shaping the land…');await nextFrame();
  // terrain
  const SZ=WS+560,seg=220,geo=new T.PlaneGeometry(SZ,SZ,seg,seg);geo.rotateX(-Math.PI/2);
  const pos=geo.attributes.position,cols=new Float32Array(pos.count*3),cg=new T.Color(E.ground),cp=new T.Color(E.patch),cr=new T.Color(E.rock),cs=new T.Color('#f4f7fa'),wet=new T.Color(E.patch).multiplyScalar(.55),tmp=new T.Color();
  for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i),h=H(x,z);pos.setY(i,h);
    const n=MESHER.fbm(x*.02,0,z*.02);tmp.copy(cg).lerp(cp,clamp((n-.35)*2.2,0,1));
    if(c.sea){if(h>2.4)tmp.lerp(new T.Color('#6a9a40'),sm(2.4,4.5,h)*.85);if(h<0)tmp.lerp(new T.Color('#1f7f8c'),sm(0,-6,h)*.85)}
    else{if(h>8)tmp.lerp(cr,sm(8,26,h));if(h>50&&c.hab!=='outback')tmp.lerp(cs,sm(50,85,h))}
    for(const p of world.ponds){const dd=Math.hypot(x-p.x,z-p.z);if(dd<p.r*1.35)tmp.lerp(c.hab==='polar'?cr:wet,(1-sm(p.r*.9,p.r*1.35,dd))*.8)}
    const j=.92+MESHER.noise3(x*.3,1,z*.3)*.16;cols.set([tmp.r*j*1.18,tmp.g*j*1.18,tmp.b*j*1.18],i*3)}
  geo.setAttribute('color',new T.BufferAttribute(cols,3));geo.computeVertexNormals();
  const gt=NATURE.groundTextures(c.hab),map=gt.map.clone(),nm=gt.normal.clone();map.needsUpdate=nm.needsUpdate=true;map.repeat.set(SZ/7,SZ/7);nm.repeat.set(SZ/7,SZ/7);
  const ground=new T.Mesh(geo,NATURE.photoGround(new T.MeshStandardMaterial({vertexColors:true,map,normalMap:nm,normalScale:new T.Vector2(.9,.9),roughness:c.hab==='polar'?.55:1,envMapIntensity:.6})));
  ground.receiveShadow=true;scene.add(ground);
  for(const p of world.ponds){const w=NATURE.waterMesh(p.r*1.1,E.water);w.position.set(p.x,p.lvl,p.z);scene.add(w);world.waters.push(w)}
  if(c.hab==='dino')addVolcano(scene);
  if(c.hab==='savanna')addKilimanjaro(world.sky);
  if(c.sea){const w=NATURE.waterMesh(WS*1.2,E.water);w.material.opacity=.5;w.material.side=T.DoubleSide;w.position.y=0;scene.add(w);world.waters.push(w);buildReef(scene,r);buildTreasure(scene,r)}
  progress('Growing trees…');await nextFrame();
  const types=NATURE.treeTypes(c.hab);
  const place=rr=>{const x=(rr()-.5)*(WS+380),z=(rr()-.5)*(WS+380);if(Math.hypot(x,z)<28||inPond(x,z))return null;
    if(c.sea)return H(x,z)>1.3?V(x,H(x,z),z):null;
    if(Math.max(Math.abs(x),Math.abs(z))>HALF+40&&rr()<.55)return null;const h=H(x,z);if(h>40&&rr()<sm(40,95,h))return null;return V(x,h,z)}; // trees thin out up the mountains
  const count={rainforest:2600,jungle:2000,woodland:2000,savanna:1500,outback:1300,polar:800,ocean:3000}[c.hab];
  {const tc=NATURE.scatter(scene,types,Math.round(count*QUALITY.trees),place,r);tc.forEach(addCol);world.berryTrees=tc.filter(t=>t.berry);if(world.berryTrees.length)addBerries(scene)}
  world.grass=NATURE.makeGrass(E,world.ponds,{half:HALF});if(world.grass)scene.add(world.grass);
  buildCar(scene);buildFootRig();scene.add(cam);buildHelpers(scene);
  sub.on=false;sub.g=null;plane.on=false;plane.g=null;plane.star=0;
  // build each animal shape once, showing progress
  // every curated animal comes each visit, plus a random mix of the extra ones (animals you haven't found yet come first)
  if(c.pool)world.pool=c.pool.slice(); // visiting a friend: the animals here are the ones your friend has
  else{const got=new Set(caughtList(c)),all=c.animals.map((a,i)=>c.id+':'+i).filter(k=>!SP[k].def.gone&&(!got.has(k)||SP[k].def.always)),ex=all.filter(k=>SP[k].def.x).sort(()=>Math.random()-.5).sort((a,b)=>(S.dex[a]?1:0)-(S.dex[b]?1:0));
   world.pool=all.filter(k=>!SP[k].def.x).concat(RANGER.pickTrip(c,ex,c.sea?16:22).sort(()=>Math.random()-.5))}
  const list=world.pool.map(k=>SP[k]).concat(S.cages.map(x=>SP[x.k]),[SP[rideKey()]],c.kingdom?[...new Set((S.park||[]).map(an=>an.k))].map(k=>SP[k]):[]);
  for(let i=0;i<list.length;i++){if(!ANIMALS.isBuilt(list[i])){progress('Waking up the animals… '+(i+1)+'/'+list.length);await nextFrame();ANIMALS.species(list[i])}}
  // pterodactyls circling high in the sky over Dino Zone
  if(!c.kingdom&&!c.friend)buildDNA(scene,c);else world.dnaVials=[];
  if(c.hab==='dino'){const fl=makeFlyers(scene,SP['dino:3'],10,{x:0,z:0},[60,240],[35,80],1.6),smoke=world.tick;world.flyers=fl;
    world.tick=(dt,time)=>{if(smoke)smoke(dt,time);updateFlyers(fl,dt,time,H)}}
  refreshCages();
  // one group of every kind of animal first, then extra ones
  if(c.kingdom){buildKingdom(scene);return}
  world.pool.forEach(k=>spawnAnimal(true,SP[k]));
  while(world.animals.length<world.maxAn)spawnAnimal(true);
  if(c.friend)FRIENDS.buildHomePortal(scene);else buildPotion(scene,c);
}

// Mount Kilimanjaro far away on the horizon, blue in the haze with snow on top
function addKilimanjaro(sky){
  const mk=(R0,h,top,seed)=>{const g=new T.CylinderGeometry(R0*top,R0,h,64,10);g.translate(0,h/2,0);const p=g.attributes.position,col=new Float32Array(p.count*3),c=new T.Color();
    for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),n=MESHER.fbm(Math.cos(a)*3+seed,y*.02,Math.sin(a)*3);
      const k=1+(n-.5)*.35*(1-y/h);p.setX(i,x*k);p.setZ(i,z*k);const snow=y/h>.8-(n-.5)*.25;
      c.set(snow?'#eef2f6':'#8597ab').lerp(new T.Color('#a9b6c4'),1-y/h);col.set([c.r,c.g,c.b],i*3)}
    g.setAttribute('color',new T.BufferAttribute(col,3));return new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,fog:false}))};
  const kibo=mk(420,210,.16,1);kibo.position.set(-160,-30,-830);sky.sky.add(kibo);
  const maw=mk(170,150,.08,7);maw.position.set(260,-30,-800);sky.sky.add(maw)}

/* ---------- flying reptiles that circle in the sky ---------- */
function makeFlyers(scene,sp,n,center,rr,alt,scale=1){
  const list=[];
  for(let i=0;i<n;i++){const inst=ANIMALS.make(sp);inst.g.scale.setScalar(scale);scene.add(inst.g);
    list.push({inst,cx:center.x+(Math.random()-.5)*rr[1],cz:center.z+(Math.random()-.5)*rr[1],r:rr[0]+Math.random()*(rr[1]-rr[0])*.5,
      alt:alt[0]+Math.random()*(alt[1]-alt[0]),a:Math.random()*6.28,spd:(9+Math.random()*5)*(Math.random()<.5?1:-1)})}
  return list;
}
function updateFlyers(list,dt,time,ground){
  for(const f of list){f.a+=f.spd/f.r*dt;const x=f.cx+Math.cos(f.a)*f.r,z=f.cz+Math.sin(f.a)*f.r;
    const vx=-Math.sin(f.a)*Math.sign(f.spd),vz=Math.cos(f.a)*Math.sign(f.spd);
    const low=Math.sin(time*.06+f.r*.37)>.7;f.cur=lerp(f.cur??f.alt,low?1.2:f.alt,Math.min(1,dt*.4));if(low&&f.cur<3){f.a-=f.spd/f.r*dt*.9}
    f.inst.g.position.set(x,ground(x,z)+f.cur+(low?0:Math.sin(time*.4+f.r)*4),z);f.inst.g.rotation.set(0,Math.atan2(vx,vz),-Math.sign(f.spd)*.25);
    // flap for a bit, then glide
    const flap=Math.sin(time*.5+f.r)>.2;ANIMALS.animate(f.inst,dt,0,time,{alt:flap?5:0});if(!flap)for(const w of['L','R'])f.inst.B['wing'+w].rotation.z=(w==='R'?1:-1)*-.15}
}

/* ---------- the volcano on Dino Island ---------- */
function addVolcano(scene){
  const vx=60,vz=-345,base=Math.min(H(vx,vz),H(vx,vz-60),H(vx,vz+60))-8,hgt=150;
  const geo=new T.CylinderGeometry(22,150,hgt,64,16,true),p=geo.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=MESHER.fbm(x*.03,y*.03,z*.03);const k=1+(n-.5)*.35;p.setX(i,x*k);p.setZ(i,z*k)}
  geo.computeVertexNormals();
  // glowing lava streams painted down the sides
  const [lc,lg]=NATURE.canvas(512);lg.fillStyle='#000';lg.fillRect(0,0,512,512);
  for(let i=0;i<9;i++){let x=Math.random()*512;const w=4+Math.random()*7;lg.strokeStyle=i%2?'#ff7a1a':'#ff3a08';lg.lineWidth=w;lg.beginPath();lg.moveTo(x,0);
    const end=180+Math.random()*330;for(let y=0;y<end;y+=12){x+=(Math.random()-.5)*10;lg.lineTo(x,y)}lg.stroke()}
  const lava=NATURE.toTex(lc,true);
  const cone=new T.Mesh(geo,new T.MeshStandardMaterial({color:'#3a3330',roughness:.95,map:NATURE.rockMat('#3a3330').map,emissive:'#ff5a14',emissiveMap:lava,emissiveIntensity:1.4}));cone.position.set(vx,base+hgt/2,vz);cone.receiveShadow=true;scene.add(cone);
  const lavaM=new T.MeshBasicMaterial({color:'#ff5a14',fog:false});
  const crater=new T.Mesh(new T.CircleGeometry(19,32),lavaM);crater.rotation.x=-Math.PI/2;crater.position.set(vx,base+hgt-3,vz);scene.add(crater);
  const glow=new T.PointLight('#ff7a30',2.2,700,1.5);glow.position.set(vx,base+hgt+15,vz);scene.add(glow);
  const [c,g]=NATURE.canvas(128);const gr=g.createRadialGradient(64,64,0,64,64,62);gr.addColorStop(0,'rgba(90,85,80,.75)');gr.addColorStop(1,'rgba(90,85,80,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);
  const sm=new T.SpriteMaterial({map:NATURE.toTex(c,true),transparent:true,depthWrite:false,fog:false});
  world.smoke=[];for(let i=0;i<18;i++){const sp=new T.Sprite(sm.clone());scene.add(sp);world.smoke.push({sp,t:i/18})}
  world.tick=dt=>{for(const q of world.smoke){q.t=(q.t+dt*.03)%1;const k=q.t;q.sp.position.set(vx+Math.sin(k*9)*12*k,base+hgt+k*170,vz+Math.cos(k*7)*10*k);q.sp.scale.setScalar(30+k*120);q.sp.material.opacity=1-k}};
}
/* ---------- the jeep ---------- */
const TS=1.7;
function buildCar(scene,opts={}){
  const g=new T.Group();scene.add(g);car.g=g;truckReset();
  const paint=new T.MeshPhysicalMaterial({color:S.shop.paint||'#c4843a',roughness:.38,metalness:.25,clearcoat:.7,clearcoatRoughness:.2});
  const dark=new T.MeshStandardMaterial({color:'#1f1d1b',roughness:.85}),trim=new T.MeshStandardMaterial({color:'#2e2924',roughness:.7});
  const seat=new T.MeshPhysicalMaterial({color:'#6e3f1f',roughness:.55,sheen:.4,sheenColor:new T.Color('#3a2010')});
  const chrome=new T.MeshStandardMaterial({color:'#e2e2e2',metalness:1,roughness:.18});
  const tyre=new T.MeshStandardMaterial({color:'#1a1918',roughness:.95});
  const A=(geo,m,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz);o.castShadow=o.receiveShadow=true;g.add(o);return o};
  const BX=new T.BoxGeometry(1,1,1),CY=new T.CylinderGeometry(1,1,1,20),SPH=new T.SphereGeometry(1,16,12);
  const rbox=(w,h,d,r)=>{const s=new T.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
    const e=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:3,curveSegments:6});e.translate(0,0,-d/2);return e};
  A(rbox(2,.55,4.1,.12),paint,0,.95,0,1,1,1);
  A(rbox(1.9,.3,1.25,.1),paint,0,1.3,-1.45,1,1,1);
  A(BX,dark,0,1.05,-2.12,1.7,.42,.06);for(let i=-3;i<=3;i++)A(BX,chrome,i*.2,1.06,-2.16,.05,.3,.02);
  A(rbox(1.9,.3,.3,.06),trim,0,1.5,-.72,1,1,1);
  A(BX,paint,-.98,1.35,.62,.06,.36,2.9);A(BX,paint,.98,1.35,.62,.06,.36,2.9);A(BX,paint,0,1.35,2.08,2,.36,.06);
  for(const x of[-.45,.45]){A(rbox(.6,.22,.6,.08),seat,x,1.35,.35,1,1,1);A(rbox(.6,.46,.14,.06),seat,x,1.66,.66,1,1,1)}
  A(rbox(1.7,.22,.6,.08),seat,0,1.35,1.42,1,1,1);A(rbox(1.7,.36,.14,.06),seat,0,1.62,1.72,1,1,1);
  A(BX,dark,-.93,1.95,-.85,.06,.86,.06);A(BX,dark,.93,1.95,-.85,.06,.86,.06);A(BX,dark,0,2.37,-.85,1.92,.07,.07);
  const glass=new T.Mesh(new T.PlaneGeometry(1.8,.78),new T.MeshPhysicalMaterial({color:'#dff2fa',transparent:true,opacity:.08,roughness:0,metalness:0,clearcoat:1,side:T.DoubleSide,depthWrite:false}));glass.position.set(0,1.95,-.85);g.add(glass);
  A(CY,chrome,-.92,1.95,1.05,.04,1.3,.04);A(CY,chrome,.92,1.95,1.05,.04,1.3,.04);A(CY,chrome,0,2.6,1.05,.04,1.84,.04,0,0,Math.PI/2);
  for(const x of[-.7,.7]){A(CY,chrome,x,1.3,-2.12,.15,.06,.15,Math.PI/2,0,0);A(SPH,new T.MeshStandardMaterial({color:'#fffbe6',emissive:'#fff2c0',emissiveIntensity:.6}),x,1.3,-2.15,.12,.12,.04)}
  A(CY,tyre,0,1.25,2.2,.42,.22,.42,Math.PI/2,0,0);
  for(const x of[-.62,-.3])A(CY,new T.MeshStandardMaterial({color:'#efe8d6',roughness:.3}),x,1.6,-.57,.07,.02,.07,1.2,0,0);
  car.wheels=[];car.front=[];
  const tread=new T.TorusGeometry(.4,.14,10,28);
  for(const[x,z]of[[-1.02,-1.4],[1.02,-1.4],[-1.02,1.4],[1.02,1.4]]){const wg=new T.Group();wg.position.set(x,.54,z);g.add(wg);
    const sp=new T.Group();wg.add(sp);const t=new T.Mesh(tread,tyre);t.rotation.y=Math.PI/2;t.castShadow=true;sp.add(t);
    const hub=new T.Mesh(CY,chrome);hub.scale.set(.33,.24,.33);hub.rotation.z=Math.PI/2;sp.add(hub);const rim=new T.Mesh(CY,dark);rim.scale.set(.4,.2,.4);rim.rotation.z=Math.PI/2;sp.add(rim);
    car.wheels.push(sp);if(z<0)car.front.push(wg)}
  // trailer with cages
  // safety cage over the cab, a strong front bumper and a long trailer with 8 cages
  const steel=new T.MeshStandardMaterial({color:'#2f3336',metalness:.8,roughness:.35});
  const bar=(a,b,r=.05)=>{const d=b.clone().sub(a),L=d.length(),m=new T.Mesh(CY,steel);m.scale.set(r,L,r);m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());m.castShadow=true;g.add(m)};
  for(const x of[-1,1]){bar(V(x*.95,1.3,-.9),V(x*.95,2.75,-.6));bar(V(x*.95,1.3,1.9),V(x*.95,2.75,1.9));bar(V(x*.95,2.75,-.6),V(x*.95,2.75,1.9));
    bar(V(x*.97,1.55,-.85),V(x*.97,1.55,1.9),.035);bar(V(x*.97,1.85,-.75),V(x*.97,1.85,1.9),.035)}
  bar(V(-.95,2.75,-.6),V(.95,2.75,-.6));bar(V(-.95,2.75,1.9),V(.95,2.75,1.9));for(const z of[.2,1])bar(V(-.95,2.75,z),V(.95,2.75,z),.035);
  bar(V(-1.05,.7,-2.35),V(1.05,.7,-2.35),.07);bar(V(-1.05,1.15,-2.35),V(1.05,1.15,-2.35),.06);for(const x of[-.7,0,.7])bar(V(x,.6,-2.35),V(x,1.2,-2.35),.05);
  for(const x of[-1,1])bar(V(x*1.05,.6,-2.35),V(x*1.05,1.15,-2.35),.06);
  const tr=new T.Group();tr.position.set(0,0,6.6);g.add(tr);car.trailer=tr;
  const wood=new T.MeshStandardMaterial({color:'#5b4632',roughness:.9});
  const TA=(geo,m,x,y,z,sx,sy,sz)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=o.receiveShadow=true;tr.add(o);return o};
  TA(BX,dark,0,.75,-4.4,.14,.14,1.4);TA(BX,wood,0,.8,0,2.3,.2,8.2);TA(BX,steel,-1.15,.95,0,.06,.25,8.2);TA(BX,steel,1.15,.95,0,.06,.25,8.2);
  for(const z of[-2.6,-1.3,1.3,2.6])for(const x of[-1.22,1.22]){const wg=new T.Group();wg.position.set(x,.54,z);tr.add(wg);const sp=new T.Group();wg.add(sp);const t=new T.Mesh(tread,tyre);t.rotation.y=Math.PI/2;sp.add(t);const rim=new T.Mesh(CY,steel);rim.scale.set(.4,.22,.4);rim.rotation.z=Math.PI/2;sp.add(rim);car.wheels.push(sp)}
  car.slots=[];car.pens=[];car.seats=[];
  if(opts.tour){
    // a safari passenger carriage: seats, a roof and big open windows to look out of
    const paintC=new T.MeshPhysicalMaterial({color:'#e8e2d0',roughness:.4,clearcoat:.5}),green=new T.MeshStandardMaterial({color:'#2f6a32',roughness:.6}),seatM=new T.MeshPhysicalMaterial({color:'#7a4a26',roughness:.55,sheen:.4});
    const glassM=new T.MeshPhysicalMaterial({color:'#dff2fa',transparent:true,opacity:.12,roughness:.02,clearcoat:1,side:T.DoubleSide,depthWrite:false});
    for(const x of[-1.12,1.12]){TA(BX,paintC,x,1.35,0,.08,.9,8);TA(BX,green,x,1.82,0,.1,.08,8.04)}
    TA(BX,paintC,0,1.35,3.98,2.3,.9,.08);TA(BX,paintC,0,1.35,-3.98,2.3,.9,.08);
    for(const z of[-3.95,-2,0,2,3.95])for(const x of[-1.12,1.12])TA(BX,steel,x,2.55,z,.08,1.5,.08);
    TA(BX,green,0,3.32,0,2.5,.1,8.3);TA(BX,paintC,0,3.4,0,2.2,.06,7.8);
    for(const x of[-1.13,1.13]){const gl=new T.Mesh(new T.PlaneGeometry(7.9,1.4),glassM);gl.rotation.y=Math.PI/2;gl.position.set(x,2.55,0);tr.add(gl)}
    for(const z of[-3,-1.5,0,1.5,3]){TA(BX,seatM,0,1.12,z,2,.16,.6);TA(BX,seatM,0,1.45,z+.32,2,.55,.1);for(const x of[-.55,.55])car.seats.push(V(x,1.2,z))}
    const sign=new T.Mesh(new T.PlaneGeometry(2,.4),new T.MeshStandardMaterial({map:typeof signTexture==='function'?signTexture(['SAFARI TOURS'],'#2f6a32'):null,color:'#ffffff'}));sign.position.set(0,3,4.03);tr.add(sign);
  }else if(S.shop.hayTruck){
    // a nice animal lorry: wooden sides, soft hay, no bars, 16 spaces
    const hay=new T.MeshStandardMaterial({color:'#e2c870',roughness:1}),slat=new T.MeshStandardMaterial({color:'#9a6a3a',roughness:.8});
    TA(BX,hay,0,.93,0,2.2,.08,8);for(const y of[1.15,1.55,1.95])for(const x of[-1.12,1.12])TA(BX,slat,x,y,0,.08,.22,8.1);for(const y of[1.15,1.55,1.95])for(const z of[-4.03,4.03])TA(BX,slat,0,y,z,2.3,.22,.08);
    for(let r=0;r<8;r++)for(const x of[-.55,.55]){const hold=new T.Group();hold.position.set(x,.97,-3.55+r*1.01);tr.add(hold);car.slots.push(hold)}
  }else{
  for(const z of[-3.4,-2.05,-.7])for(const x of[-.55,.55]){const cg=new T.Group();cg.position.set(x,.9,z);tr.add(cg);buildCage(cg);const hold=new T.Group();cg.add(hold);car.slots.push(hold)}
  for(const x of[-.56,.56]){const cg=new T.Group();cg.position.set(x,.9,2.2);tr.add(cg);buildCage(cg,1.06,1.35,3.6);const hold=new T.Group();cg.add(hold);car.pens.push(hold)}
  }
  // steering wheel + your hands
  const col=new T.Group();col.position.set(-.45,1.6,-.48);col.rotation.x=-.6;g.add(col);
  const cm=new T.Mesh(CY,dark);cm.scale.set(.03,.5,.03);cm.rotation.x=Math.PI/2;cm.position.z=-.25;col.add(cm);
  const sw=new T.Group();col.add(sw);car.sw=sw;
  sw.add(new T.Mesh(new T.TorusGeometry(.2,.022,12,40),new T.MeshPhysicalMaterial({color:'#1c1a18',roughness:.5,sheen:.3})));
  for(const a of[0,Math.PI,-Math.PI/2]){const s=new T.Mesh(BX,dark);s.position.set(Math.cos(a)*.1,Math.sin(a)*.1,0);s.scale.set(a===-Math.PI/2?.03:.2,a===-Math.PI/2?.2:.03,.015);sw.add(s)}
  const hub=new T.Mesh(CY,new T.MeshStandardMaterial({color:'#7a1a1a',roughness:.4}));hub.scale.set(.05,.03,.05);hub.rotation.x=Math.PI/2;hub.position.z=.01;sw.add(hub);
  const skin=new T.MeshPhysicalMaterial({color:'#d39a74',roughness:.5,sheen:.4,sheenColor:new T.Color('#ff9080')}),sleeve=new T.MeshPhysicalMaterial({color:'#5f6a40',roughness:.95,sheen:.6,sheenColor:new T.Color('#9aa070')});
  car.hands=[];car.arms=[];
  for(const a of[Math.PI*5/6,Math.PI/6]){const h=new T.Group();h.position.set(Math.cos(a)*.2,Math.sin(a)*.2,.02);h.rotation.z=a-Math.PI/2;sw.add(h);
    const P=(x,y,z,sx,sy,sz)=>{const o=new T.Mesh(SPH,skin);o.position.set(x,y,z);o.scale.set(sx,sy,sz);h.add(o)};
    P(0,0,.015,.048,.058,.042);for(let f=0;f<4;f++)P((f-1.5)*.021,.033,-.008,.0125,.024,.021);P(a>Math.PI/2?.038:-.038,-.018,.028,.017,.03,.015);
    car.hands.push(h);const arm=new T.Mesh(CY,sleeve);arm.scale.set(.05,1,.05);arm.castShadow=true;g.add(arm);const cuff=new T.Mesh(CY,skin);cuff.scale.set(.034,1,.034);g.add(cuff);car.arms.push([arm,cuff])}
  g.scale.setScalar(TS); // a ginormous safari truck
}
function buildCage(cg,w=.98,h=1.1,d=1.3){
  const bar=new T.MeshStandardMaterial({color:'#3b3d40',metalness:.8,roughness:.35});
  const B=new T.BoxGeometry(1,1,1),C=new T.CylinderGeometry(1,1,1,6);
  const add=(geo,m,x,y,z,sx,sy,sz)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;cg.add(o)};
  add(B,new T.MeshStandardMaterial({color:'#6b5136',roughness:.9}),0,.03,0,w,.06,d);add(B,bar,0,h,0,w,.05,d);
  for(const sx of[-1,1])for(const sz of[-1,1])add(B,bar,sx*w/2,h/2,sz*d/2,.05,h,.05);
  const nb=Math.round(d/.22);for(let i=1;i<nb;i++){const z=-d/2+i*d/nb;for(const sx of[-1,1])add(C,bar,sx*w/2,h/2,z,.012,h,.012)}
  for(let i=1;i<4;i++){const x=-w/2+i*w/4;for(const sz of[-1,1])add(C,bar,x,h/2,sz*d/2,.012,h,.012)}
}
function refreshCages(){
  car.caged=[];
  const put=(hold,c,bx,by,bz)=>{const a=ANIMALS.make(SP[c.k]);const k=Math.min(bx/(a.rad*2),by/a.h,bz/a.len);a.g.scale.setScalar(k);a.g.position.y=.06;hold.add(a.g);car.caged.push(a);return a};
  const small=S.cages.filter(c=>c.pen==null);
  car.slots.forEach((s,i)=>{while(s.children.length)s.remove(s.children[0]);if(small[i])put(s,small[i],.85,.95,S.shop.hayTruck?.9:1.15)});
  // the rest ride in your workers' trucks
  (car.helperHolds||[]).forEach((s,j)=>{while(s.children.length)s.remove(s.children[0]);const c=small[car.slots.length+j];if(c)put(s,c,.85,.95,.9)});
  car.pens.forEach((s,i)=>{while(s.children.length)s.remove(s.children[0]);
    S.cages.filter(c=>c.pen===i).forEach((c,j)=>{const a=put(s,c,.45,1.15,1);a.g.position.set(j%2?.24:-.24,.06,-1.15+Math.floor(j/2)*1.15)})});
  coins();
}
function setBetween(mesh,a,b){const d=b.clone().sub(a),L=d.length();mesh.position.copy(a).addScaledVector(d,.5);mesh.scale.y=L;mesh.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())}

/* ---------- the net you carry on foot ---------- */
let footRig,netRig;
function buildFootRig(){
  if(footRig){cam.add(footRig);return}
  footRig=new T.Group();footRig.position.set(.1,-.12,0);footRig.scale.setScalar(.8);cam.add(footRig);
  const skin=new T.MeshPhysicalMaterial({color:'#d39a74',roughness:.5,sheen:.4}),sleeve=new T.MeshPhysicalMaterial({color:'#5f6a40',roughness:.95,sheen:.6}),pole=new T.MeshStandardMaterial({color:'#8a6a3a',roughness:.6});
  const CY=new T.CylinderGeometry(1,1,1,12);
  footRig.userData.sleeve=sleeve;
  const s=new T.Mesh(CY,sleeve);s.position.set(.32,-.38,-.25);s.scale.set(.06,.5,.06);s.rotation.set(-1.1,0,.25);footRig.add(s);
  const h=new T.Mesh(new T.SphereGeometry(1,14,10),skin);h.position.set(.26,-.27,-.5);h.scale.set(.05,.06,.05);footRig.add(h);
  netRig=new T.Group();netRig.position.set(.26,-.27,-.5);netRig.rotation.set(-.75,0,-.25);footRig.add(netRig);
  const p=new T.Mesh(CY,pole);p.position.set(0,.25,-.1);p.scale.set(.018,.9,.018);p.rotation.x=-.35;netRig.add(p);
  const hoop=new T.Mesh(new T.TorusGeometry(.22,.012,6,24),new T.MeshStandardMaterial({color:'#3b3d40',metalness:.7,roughness:.3}));hoop.position.set(0,.7,-.28);hoop.rotation.x=.4;netRig.add(hoop);
  const bag=new T.Mesh(new T.ConeGeometry(.22,.35,12,1,true),new T.MeshBasicMaterial({color:'#e8dcc0',wireframe:true}));bag.position.set(0,.75,-.12);bag.rotation.x=.4+Math.PI;netRig.add(bag);
  footRig.traverse(o=>{o.castShadow=false;o.receiveShadow=false});footRig.visible=false;
}
function makeNetMesh(){
  const g=new T.Group();
  const hoop=new T.Mesh(new T.TorusGeometry(.9,.04,6,28),new T.MeshStandardMaterial({color:'#3b3d40',metalness:.7,roughness:.3}));hoop.rotation.x=Math.PI/2;g.add(hoop);
  g.add(new T.Mesh(new T.SphereGeometry(.9,12,8,0,Math.PI*2,0,Math.PI/2),new T.MeshBasicMaterial({color:'#efe4c8',wireframe:true})));
  world.scene.add(g);return g}

/* ---------- state icons over animals ---------- */
const ICON={};
function iconTex(txt,col){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
  g.fillStyle=col;g.beginPath();g.arc(64,64,56,0,7);g.fill();g.fillStyle='#fff';g.font='900 64px Nunito,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(txt,64,68);
  const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;return t}
function makeIcon(){if(!ICON.run){ICON.run=iconTex('!','#d4602f');ICON.tired=iconTex('Zz','#2f6fa8')}
  const s=new T.Sprite(new T.SpriteMaterial({map:ICON.run,depthTest:false,fog:false}));s.scale.set(.9,.9,1);s.visible=false;s.renderOrder=5;return s}

/* ---------- animals ---------- */
let grpId=1;
function spawnAnimal(initial,force){
  const c=world.c,list=(world.pool||c.animals.map((a,i)=>c.id+':'+i)).map(k=>SP[k]);
  const got=new Set(caughtList(c)),w=list.map(s=>s.def.mate||s.def.bornOnly||s.def.lagoon||got.has(s.k)&&!s.def.always?0:[0,7,3,1.2][s.r]*(s.def.unique?.3:1)),tot=w.reduce((a,b)=>a+b);
  if(force&&force.def.bornOnly)return;
  if(force&&!force.def.always&&caughtList(world.c).includes(force.k))return;
  if(force&&force.def.lagoon)return;
  if(sp0Unique(force))return;
  let k=Math.random()*tot,sp=force||list[0];if(!force)for(let i=0;i<list.length;i++){k-=w[i];if(k<0){sp=list[i];break}}
  if(sp0Unique(sp))return;
  // the two Mummy Dreams only ever appear together, and never again once they are yours
  let kinds=null;
  if(sp.def.mate){if(sp.def.male)return;kinds=[sp,SP[sp.def.mate]].filter(s=>!owns(s.k)&&!world.animals.some(a=>a.sp===s));if(!kinds.length)return}
  const okAt=(x,z)=>livesAt(sp,x,z);
  let x,z,tries=0;do{x=(Math.random()-.5)*2*(LIMIT-15);z=(Math.random()-.5)*2*(LIMIT-15);tries++}
  while(tries<(world.sea||sp.def.swim||sp.def.nearWater?300:50)&&(!okAt(x,z)||Math.hypot(x-me.x,z-me.z)<(initial?45:110)||Math.hypot(x-car.x,z-car.z)<(initial?45:110)));
  if(initial&&world.animals.length<4&&!world.sea&&!sp.def.swim&&!sp.def.nearWater){const a=Math.random()*6.28,d=45+Math.random()*30;x=Math.sin(a)*d;z=-Math.cos(a)*d}
  // the Mummy Dreams hide on the island furthest from where you start, tucked in among the trees
  if(kinds&&world.islands){const I=world.islands.slice().sort((p,q)=>Math.hypot(q.x,q.z)-Math.hypot(p.x,p.z))[0],a=Math.random()*6.28,d=I.r*.35*Math.random();x=I.x+Math.sin(a)*d;z=I.z+Math.cos(a)*d}
  // animals that live together come as a herd, pride or pack
  const hd=sp.def.herd,n=kinds?kinds.length:hd?hd[0]+Math.floor(Math.random()*(hd[1]-hd[0]+1)):1;
  const grp=n>1?{id:grpId++,members:[],fleeT:0}:null;
  for(let i=0;i<n;i++){
    const spi=kinds?kinds[i]:sp,m=ANIMALS.make(spi);world.scene.add(m.g);const icon=makeIcon();m.g.add(icon);icon.position.y=m.h+.7;
    const sp2=Math.max(2.5,m.rad*2.6);let ox=i?(Math.random()-.5)*sp2*2.4:0,oz=i?(Math.random()-.5)*sp2*2.4:0;if(!okAt(x+ox,z+oz))ox=oz=0;
    const a={sp:spi,x:x+ox,z:z+oz,ox,oz,vx:0,vz:0,yaw:Math.random()*6.3,t:0,state:'wander',stam:1,tired:0,alt:0,graze:0,m,icon,far:false,grp};
    if(grp)grp.members.push(a);world.animals.push(a);
  }
}
// fish stay in the deep water, land animals stay on the islands; turtles and the Sparkle Zebraffe go anywhere
function livesAt(sp,x,z){if(!world.sea){if(sp.def.swim)return inPond(x,z);if(sp.def.nearWater&&!world.ponds.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+25))return false;return sp.def.amph||!inPond(x,z)}const h=H(x,z),d=sp.def;return d.swim?(d.bottom?h<-1.2&&h>-9:h<-2.2):d.amph?true:h>.8}
function removeAnimal(a){world.scene.remove(a.m.g);if(a.blood){world.scene.remove(a.blood);a.blood=null}world.animals.splice(world.animals.indexOf(a),1);
  if(a.grp){a.grp.members=a.grp.members.filter(m=>m!==a)}world.respawn.push(10)}
// hunters chase their prey; if they catch it, it falls over and is gone
function startHunt(){
  if(world.c.kingdom)return;
  const px=mode==='car'?car.x:me.x,pz=mode==='car'?car.z:me.z;
  const preds=world.animals.filter(a=>a.sp.def.hunts&&a.state==='wander').sort(()=>Math.random()-.5);
  for(const p of preds){
    const prey=world.animals.filter(b=>p.sp.def.hunts.includes(b.sp.n)&&b.state==='wander'&&Math.hypot(b.x-p.x,b.z-p.z)<90).sort((u,v)=>Math.hypot(u.x-p.x,u.z-p.z)-Math.hypot(v.x-p.x,v.z-p.z))[0];
    if(!prey)continue;
    const team=p.grp?p.grp.members.filter(m=>m.state==='wander'):[p];
    // first they sneak up low in the grass, then they sprint
    for(const h of team){h.state='stalk';h.prey=prey;h.stalkT=25;h.pounceT=undefined}
    if(Math.hypot(p.x-px,p.z-pz)<120)toast('Shh! '+(team.length>1?'The '+p.sp.n.toLowerCase()+'s are':'A '+p.sp.n.toLowerCase()+' is')+' sneaking up on a '+prey.sp.n.toLowerCase()+'…');
    return}
}
function sprintAt(a,prey){const px=mode==='car'?car.x:me.x,pz=mode==='car'?car.z:me.z;
  for(const h of world.animals)if(h.prey===prey&&h.state==='stalk'){h.state='hunt';h.huntT=16}
  if(prey.state==='wander'){prey.state='chased';prey.hunter=a;prey.chT=16;if(prey.grp)prey.grp.fleeT=6;
    if(Math.hypot(a.x-px,a.z-pz)<120)toast('Look! The '+a.sp.n.toLowerCase()+' is chasing the '+prey.sp.n.toLowerCase()+'!')}}
function updateAnimals(dt,time){
  ANIMALS.furFrame();
  const px=mode==='car'?car.x:me.x,pz=mode==='car'?car.z:me.z;
  world.huntT=(world.huntT??6)-dt;if(world.huntT<=0){world.huntT=10+Math.random()*12;startHunt()}
  for(const a of world.animals){
    const d=Math.hypot(a.x-px,a.z-pz),r=a.sp.r,G=a.grp;
    if(G&&G.fleeT>0)G.fleeT-=dt/Math.max(1,G.members.length);
    if(a.state==='netted'){
      // netted animals follow you in a line, each one behind the one before
      const own=me.pack.includes(a)?me:world.asst,i=own.pack.indexOf(a),lead=i>0?own.pack[i-1]:own,gap=i>0?2.2+a.m.rad+lead.m.rad:3.2,td=Math.hypot(lead.x-a.x,lead.z-a.z);
      if((mode==='foot'||own!==me)&&td>gap){const s=Math.min(7,(td-gap+.2)*2.2);a.vx=(lead.x-a.x)/td*s;a.vz=(lead.z-a.z)/td*s}else{a.vx*=.8;a.vz*=.8}}
    else if(a.state==='caught'){a.vx=a.vz=0;a.dead=(a.dead||0)+dt;const alive=a.dead<HURT_T;
      a.m.g.rotation.z=Math.min(Math.PI/2,a.dead*2.5)+(alive?Math.sin(time*9+a.x)*.05*(1-a.dead/HURT_T)+Math.max(0,Math.sin(time*1.3))*.12*(1-a.dead/HURT_T):0);
      if(!a.blood){const m=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshStandardMaterial({color:'#5a0808',roughness:.25,metalness:.1,transparent:true,opacity:.92,depthWrite:false}));m.rotation.x=-Math.PI/2;m.renderOrder=1;world.scene.add(m);a.blood=m}
      const br=Math.max(1.2,a.m.rad*1.2)*(.45+Math.min(1,a.dead/HURT_T)*.75),off=a.m.h*.35;a.blood.scale.set(br,br*.8,1);a.blood.position.set(a.x+Math.cos(a.yaw)*off,H(a.x,a.z)+.04,a.z-Math.sin(a.yaw)*off);
      if(alive&&!a.saidDead&&a.dead>=HURT_T-.05){}
      if(!alive&&!a.saidDead){a.saidDead=1;if(a.ambTaken&&car.amb&&car.amb.job&&car.amb.job.a===a)car.amb.job.ph='back';if(Math.hypot(a.x-px,a.z-pz)<150)toast('💔 The '+a.sp.n+' died. Nobody got there in time.')}
      if(a.dead>HURT_T+32){leaveBones(a);continue}}
    else if(a.state==='stalk'){
      // creeping low through the grass towards the prey
      const q=a.prey;if(!q||!world.animals.includes(q)||q.state==='caught'||q.state==='netted'){a.state='rest';a.restT=4;a.vx=a.vz=0}
      else{const dx=q.x-a.x,dz=q.z-a.z,dd=Math.hypot(dx,dz)||1,s=a.sp.s*.9;a.vx=dx/dd*s;a.vz=dz/dd*s;a.graze=0;
        if(dd<28||(a.stalkT-=dt)<=0||q.state!=='wander')sprintAt(a,q)}}
    else if(a.state==='eat'){
      // eating their catch, heads down, until they are full
      const q=a.prey;a.graze=1;
      if(q&&q.dead<HURT_T&&Math.hypot(a.x-px,a.z-pz)<22){const dx=a.x-px,dz=a.z-pz,dd=Math.hypot(dx,dz)||1;a.state='wander';a.t=5;a.vx=dx/dd*a.sp.s*4;a.vz=dz/dd*a.sp.s*4;a.graze=0;a.prey=null;continue}
      if(q){const tx=q.x+a.ex,tz=q.z+a.ez,ex=tx-a.x,ez=tz-a.z,ed=Math.hypot(ex,ez);if(ed>.3){a.vx=ex/ed*Math.min(3,ed*2);a.vz=ez/ed*Math.min(3,ed*2)}else{a.vx=a.vz=0;a.yaw=Math.atan2(q.x-a.x,q.z-a.z)}}
      if((a.eatT-=dt)<=0||!q||!world.animals.includes(q)){a.state='rest';a.restT=20;a.vx=a.vz=0;a.prey=null}}
    else if(a.state==='hunt'){
      const q=a.prey;if(!q||!world.animals.includes(q)||q.state==='caught'||q.state==='netted'||(a.huntT-=dt)<=0){a.state='rest';a.restT=6;a.vx=a.vz=0}
      else{const dx=q.x-a.x,dz=q.z-a.z,dd=Math.hypot(dx,dz)||1,fs=Math.max(a.sp.s*4.2,10.5);a.vx=dx/dd*fs;a.vz=dz/dd*fs;
        // last few metres: a big pounce
        if(dd<5+a.m.rad&&!(a.pounceT>-1)){a.pounceT=.6}
        if(dd<1.4+a.m.rad*.6+q.m.rad*.6){q.state='caught';q.icon.visible=false;q.vx=q.vz=0;q.dead=0;
          // the rest of the herd runs off and finds a new leader
          if(q.grp){const G=q.grp;G.members=G.members.filter(m=>m!==q);G.fleeT=8;for(const m of G.members)if(m.state==='wander'||m.state==='chased'){const ex=m.x-q.x,ez=m.z-q.z,ed=Math.hypot(ex,ez)||1;m.state='flee';m.vx=ex/ed*9;m.vz=ez/ed*9}q.grp=null}
          if(Math.hypot(a.x-px,a.z-pz)<120)toast('The '+a.sp.n.toLowerCase()+' caught the '+q.sp.n.toLowerCase()+'! Now '+(a.grp?'they are':'it is')+' eating it.');
          let n=0;for(const h of world.animals)if(h.prey===q){const ang=n++*1.9+.5,r=q.m.rad+h.m.rad*.8+.4;h.state='eat';h.eatT=30+Math.random()*10;h.ex=Math.sin(ang)*r;h.ez=Math.cos(ang)*r;h.vx=h.vz=0;h.pounceT=undefined}}}}
    else if(a.state==='chased'){
      const h=a.hunter,dx=a.x-h.x,dz=a.z-h.z,dd=Math.hypot(dx,dz)||1,fs=Math.max(a.sp.s*2.6,7.6);a.vx=dx/dd*fs;a.vz=dz/dd*fs;
      if((a.chT-=dt)<=0||!world.animals.includes(h)||h.state!=='hunt'){a.state='wander';a.t=0}}
    else if(a.state==='follow'){
      // they smelled your food: they come to you and stay close, happy and calm
      const dx=px-a.x,dz=pz-a.z,dd=Math.hypot(dx,dz)||1,gap=4+a.m.rad;a.soar=dd>40;
      if(dd>gap){const s=Math.min(14,(dd-gap)*1.5+1);a.vx=dx/dd*s;a.vz=dz/dd*s;a.graze=0}else{a.vx*=.8;a.vz*=.8;a.graze=1}
      if((a.followT-=dt)<=0){a.state='wander';a.t=0;a.soar=0}}
    else if(a.state==='sleep'){a.vx*=.8;a.vz*=.8;a.graze=1;a.soar=0;if((a.sleepT-=dt)<=0&&(!G||G.members[0]===a)){for(const m of G?G.members:[a])if(m.state==='sleep'){m.state='wander';m.graze=0;m.t=0}}}
    else if(a.state==='rest'){a.vx*=.9;a.vz*=.9;if((a.restT-=dt)<=0){a.state='wander';a.graze=0}}
    else if(a.state==='tired'){a.tired-=dt;a.vx*=.9;a.vz*=.9;a.stam=Math.min(1,a.stam+dt*.2);if(a.tired<=0){a.state='wander';a.stam=1}}
    else{const scareR=(a.sp.def.mate?(mode==='car'?55:32):r===3?(mode==='car'?28:20):r===2?(mode==='car'?20:14):0)*(gear('treats')&&!a.sp.def.chase?.55:1);
      const herdRun=G&&G.fleeT>0&&r>=2;
      if(r>=2&&(d<scareR||herdRun)&&a.stam>0){if(G&&d<scareR)G.fleeT=3;
        const chase=a.sp.def.chase&&d>4;if(chase&&a.state!=='flee'&&mode==='foot')toast('ROAR! The '+a.sp.n+' is chasing you! Run back to the truck!');
        if(a.sp.def.mate&&a.state==='wander'&&d<scareR&&G&&G.members[0]===a)toast((a.sp.def.monthly?'🦅 The '+a.sp.n+' just flew away!':'✨ Something glittery just flew away!')+' Sneak up slowly…');
        a.state='flee';const fs=a.sp.def.mate?12:Math.max(a.sp.s*2.4,r===3?9.5:7)*(a.sp.def.chase?.62:1),dir=a.sp.def.chase?-1:1;a.vx=(a.x-px)/d*fs*dir;a.vz=(a.z-pz)/d*fs*dir;if(a.sp.def.chase&&d<4){a.vx*=.1;a.vz*=.1}
        if(a.sp.def.chase&&mode==='car'&&d<a.m.rad+5){a.hitT=(a.hitT||0)-dt;if(a.hitT<=0){a.hitT=2.5;truckHit(a.sp,a.m.len,a.x,a.z)}} // it smashes into your trucka.stam-=dt/(r===3?4.5:3.5);a.graze=0;
        if(a.stam<=0){a.state='tired';a.tired=a.sp.def.mate?15:6;if(d<45&&(!G||G.members[0]===a))toast('The '+a.sp.n+(G?'s are':' is')+' tired! Quick, throw your net!')}}
      else{if(a.state==='flee')a.state='wander';a.stam=Math.min(1,a.stam+dt*.15);
        const lead=G&&G.members[0];
        if(lead&&lead!==a){
          // herd members stay close to their leader
          const tx=lead.x+a.ox,tz=lead.z+a.oz,ex=tx-a.x,ez=tz-a.z,ed=Math.hypot(ex,ez);
          if(ed>1.2){const s=Math.min(a.sp.s*1.5,ed*.7);a.vx=ex/ed*s;a.vz=ez/ed*s;a.graze=0}else{a.vx*=.9;a.vz*=.9;a.graze=lead.graze}}
        else{a.t-=dt;if(a.t<=0){a.t=2+Math.random()*4;
          if(Math.random()<.4){a.vx=a.vz=0;a.soar=0;a.graze=a.m.A.graze?1:0}else{a.graze=0;const ang=Math.random()*6.283,s=a.sp.s*(.35+Math.random()*.5);a.vx=Math.sin(ang)*s;a.vz=Math.cos(ang)*s;
            // the Sparkle Zebraffe sometimes flies about
            a.soar=a.sp.def.soar&&Math.random()<.4;if(a.soar){a.vx*=2.5;a.vz*=2.5}}
          // the Mummy Dreams have lots of long naps together
          if(a.sp.def.mate&&Math.random()<.6){const T=30+Math.random()*40;for(const m of G?G.members:[a]){m.state='sleep';m.sleepT=T;m.vx=m.vz=0;m.soar=0}}}}}}
    // the Megalodon cruises round like a great white, then charges and smashes into the glass tunnel
    if(a.lagoon&&a.sp.def.gw&&world.lagoonDome&&world.walk){const D=world.lagoonDome,W=world.walk;a.mt=(a.mt??12)-dt;a.t=99;
      if(a.charge){const tz=clamp(a.z,W.z0,W.z1-6),dx=W.x-a.x,dz=tz-a.z,d=Math.hypot(dx,dz)||1;a.vx=dx/d*15;a.vz=dz/d*15;a.swimY=W.y+3;
        if(d<a.m.rad*.6+5){a.charge=0;a.mt=18+Math.random()*20;a.vx=-dx/d*8;a.vz=-dz/d*8;a.swimY=W.y+20;world.shake=1.2;
          if(Math.hypot(a.x-px,a.z-pz)<120)toast('💥 BANG!! The Megalodon smashed into the glass tunnel! The glass held… just!',5000);
          for(const v of world.walkers||[]){v.stop=0;v.dir=v.t>.5?1:-1;v.spd=.12;setTimeout(()=>{v.spd=.02+Math.random()*.02},4000)}}}
      else{const ang=Math.atan2(a.x-D.x,a.z-D.z)+.5,r=D.R*.6,dx=D.x+Math.sin(ang)*r-a.x,dz=D.z+Math.cos(ang)*r-a.z,d=Math.hypot(dx,dz)||1;a.vx=dx/d*6;a.vz=dz/d*6;
        if(a.mt<=0){a.charge=1;if(Math.hypot(a.x-px,a.z-pz)<120)toast('🦈 Uh oh… the Megalodon is swimming straight at the tunnel!',4000)}}}
    if(Math.abs(a.x)>LIMIT-5)a.vx=-Math.sign(a.x)*Math.abs(a.vx||1);
    if(Math.abs(a.z)>LIMIT-5)a.vz=-Math.sign(a.z)*Math.abs(a.vz||1);
    if(world.c.kingdom){if(a.z>GATE_Z-6)a.vz=-Math.abs(a.vz||1);
      if(a.pen){const q=a.pen,h=q.s/2-4;if(Math.abs(a.x-q.x)>h)a.vx=-Math.sign(a.x-q.x)*Math.abs(a.vx||1);if(Math.abs(a.z-q.z)>h)a.vz=-Math.sign(a.z-q.z)*Math.abs(a.vz||1);a.x=clamp(a.x,q.x-h-1,q.x+h+1);a.z=clamp(a.z,q.z-h-1,q.z+h+1)}
      if(!a.sp.def.swim)for(const p of world.ponds)if(p.lagoon&&Math.hypot(a.x-p.x,a.z-p.z)<p.r+10){const dx=a.x-p.x,dz=a.z-p.z,d=Math.hypot(dx,dz)||1;a.vx=dx/d*3;a.vz=dz/d*3}
      if(!a.pen)for(const q of world.paddocks||[])if(inPaddock(q,a.x,a.z,3)){const dx=a.x-q.x,dz=a.z-q.z;if(Math.abs(dx)>Math.abs(dz))a.vx=Math.sign(dx)*Math.abs(a.vx||2);else a.vz=Math.sign(dz)*Math.abs(a.vz||2)}}
    a.x+=a.vx*dt;a.z+=a.vz*dt;
    if(world.sea&&a.state!=='netted'&&!(a.sp.def.fly&&a.alt>1.5)){const d=a.sp.def,h=H(a.x,a.z);
      if(d.swim?h>-1.3:!d.amph&&h<-.3){a.x-=a.vx*dt;a.z-=a.vz*dt;a.vx=-a.vx;a.vz=-a.vz;a.t=Math.min(a.t,.6)}}
    // fish and frogs stay in the waterholes
    if(!world.sea&&a.sp.def.swim&&a.state!=='netted'&&a.state!=='caught'&&!inPond(a.x,a.z)){a.x-=a.vx*dt;a.z-=a.vz*dt;a.vx=-a.vx;a.vz=-a.vz;a.t=Math.min(a.t,.6);
      if(!inPond(a.x,a.z)){const p=world.ponds.reduce((b,q)=>Math.hypot(a.x-q.x,a.z-q.z)<Math.hypot(a.x-b.x,a.z-b.z)?q:b);a.vx=(p.x-a.x)*.5;a.vz=(p.z-a.z)*.5}}
    const spd=Math.hypot(a.vx,a.vz);
    if(spd>.15){const ty=Math.atan2(a.vx,a.vz);let dy=ty-a.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));a.yaw+=dy*Math.min(1,dt*5)}
    if(a.state!=='wander')a.soar=0;
    a.alt=lerp(a.alt,a.m.A.fly&&(a.state==='flee'||a.state==='chased'||a.soar)?7:0,Math.min(1,dt*1.5));
    if(a.pounceT>0){a.pounceT-=dt;a.alt=Math.sin((1-Math.max(0,a.pounceT)/.6)*Math.PI)*Math.max(1,a.m.h*.6);a.vx*=1.02;a.vz*=1.02}
    // stalking hunters crouch low
    a.sy0=a.sy0||a.m.inner.scale.y;a.m.inner.scale.y=lerp(a.m.inner.scale.y,a.sy0*(a.state==='stalk'?.8:1),Math.min(1,dt*4));
    let pitch=0;
    if(world.sea){const h=H(a.x,a.z),d=a.sp.def;
      if(d.swim){let y=d.bottom?h:-(d.dorsalS&&a.m.h>1?a.m.h*.7:a.m.h*.85); // lobsters and shrimps walk on the sea bed
        // dolphins leap out of the water
        if(d.jump&&a.state!=='netted'){a.jt=(a.jt||0)-dt;if(a.jt<-8&&spd>.4&&Math.random()<dt*.15)a.jt=1.3;if(a.jt>0){const q=(1.3-a.jt)/1.3;y+=Math.sin(q*Math.PI)*3.4;pitch=-Math.cos(q*Math.PI)*.7}}
        a.alt=Math.max(h,y)-h}
      else if(h<-a.m.h*.45&&a.alt<1&&!(d.dive&&(time+a.m.seed*5)%22<13))a.alt=Math.max(a.alt,-a.m.h*.45-h)}
    else if(a.sp.def.swim&&a.state!=='netted'){const p=world.ponds.find(p=>Math.hypot(a.x-p.x,a.z-p.z)<p.r*1.3);
      if(p&&p.lagoon){const D=world.lagoonDome,W=world.walk,dd=Math.hypot(a.x-D.x,a.z-D.z),top=Math.sqrt(Math.max(0,D.R*D.R-dd*dd))*.85-a.m.h,low=p.lvl-14;
        if(a.swimY==null||Math.random()<dt*.08)a.swimY=low+Math.random()*Math.max(1,top-low);
        let want=clamp(a.swimY,low,Math.max(low,top));if(W&&(Math.abs(a.x-W.x)<W.w+a.m.rad+3&&a.z>W.z0-14&&a.z<W.z1||Math.hypot(a.x-W.cx,a.z-W.cz)<W.cr+a.m.rad+3)&&!a.charge)want=Math.max(want,W.y+16);
        a.sy=a.sy==null?want:lerp(a.sy,want,Math.min(1,dt*.4));pitch=clamp((want-a.sy)*-.05,-.4,.4);a.alt=a.sy-H(a.x,a.z)}
      else if(p)a.alt=(p.lvl-a.m.h*.7)-H(a.x,a.z)}
    a.m.inner.rotation.x=pitch;
    // far animals: simpler model, very far: hidden
    const vis=d<260;a.m.g.visible=vis;if(!vis)continue;
    const far=d>50;if(far!==a.far){a.far=far;ANIMALS.setLOD(a.m,far)}ANIMALS.furTick(a.m,d);
    ANIMALS.animate(a.m,dt,a.state==='caught'?0:spd,time,{graze:a.graze,alt:a.alt});
    const g=a.m.g;g.position.set(a.x,H(a.x,a.z)+a.alt+(a.m.hop||0),a.z);g.rotation.y=a.yaw;
    const ic=a.icon;if(a.state==='flee'||a.state==='chased'){ic.visible=true;ic.material.map=ICON.run}else if(a.state==='tired'||a.state==='sleep'){ic.visible=true;ic.material.map=ICON.tired}else ic.visible=false;
    if(a.net){a.net.position.set(a.x,g.position.y+a.m.h*.45,a.z);const s=Math.max(a.m.rad,a.m.h*.6)*1.15;a.net.scale.set(s,s,s)}
  }
  updateBones(dt);
  if(!world.c.kingdom)world.respawn=world.respawn.map(t=>t-dt).filter(t=>t>0||(world.animals.length<world.maxAn-2&&spawnAnimal(false),false));
}

/* ---------- catching ---------- */
function aimTarget(){
  const f=V(0,0,-1).applyQuaternion(cam.quaternion);let best=null,bs=1e9;
  for(const a of world.animals){if(a.state==='netted'||a.state==='caught'||!a.m.g.visible)continue;
    const p=V(a.x,a.m.g.position.y+a.m.h*.5,a.z),d=p.clone().sub(cam.position),dist=d.length();if(dist>(gear('lens')?90:40))continue;
    const ang=f.angleTo(d.normalize());if(ang<.32){const sc=ang*30+dist;if(sc<bs){bs=sc;best={a,dist}}}}
  return best}
function toggleNet(){me.noNet=!me.noNet;if(netRig)netRig.visible=!me.noNet&&mode==='foot';setDriveUI();toast(me.noNet?'🎣 You put your net away. Press N to get it out again.':'🎣 You got your net out!')}
function throwNet(){
  if(!safari.running)return;if(world.c&&world.c.friend){toast('🌀 These animals belong to '+world.c.friend.name+'! Press G to ask for a swap.');return}
  if(me.noNet&&mode==='foot'&&!(world.zoo&&inLab())){toast('Your net is put away! Press N (or the NET button) to get it out.');return}if(mode==='plane'){planeCatch();return}
  if(!world.zoo&&(rescueHurt()||collectBones()))return;
  if(world.c.kingdom){toast('🦖 These are your own dinosaurs! They live free here in your Dino Kingdom.');return}
  if(mode==='car'){toast('Jump out of the truck first! Press E.');return}
  if(world.zoo){if(!labAction())zooCatch();return}
  if(grabDNA(8))return;
  if(mode==='foot'){const lf=landedFlyer();if(lf&&!aimTarget()){catchFlyer(lf.f,'with your net');return}}
  if(world.net)return;
  if(me.pack.length>=PACK){toast('You are already leading '+PACK+' animals! Take them to the cages first.');return}
  const t=aimTarget();
  if(!t){toast('Look right at an animal to aim your net');return}
  if(t.dist>(mode==='sub'?26:16)*(gear('net')?1.8:1)){toast('Too far away! Get closer to the '+t.a.sp.n);return}
  if(t.a.sp.def.mate&&Math.hypot(t.a.x-me.x,t.a.z-me.z)-t.a.m.rad>10){toast('💖 Creep up until you are 10 metres from the '+t.a.sp.n+', then throw!');return}
  const a=t.a,dur=.45,tx=a.x+a.vx*dur,tz=a.z+a.vz*dur;
  world.net={a,t:0,dur,start:cam.position.clone().add(V(.3,-.2,0).applyQuaternion(cam.quaternion)),end:V(tx,H(tx,tz)+a.alt+a.m.h*.5,tz),mesh:makeNetMesh()};
  netRig.visible=false;
}
function updateNet(dt){
  const n=world.net;if(!n)return;n.t+=dt;const p=Math.min(1,n.t/n.dur);
  n.mesh.position.lerpVectors(n.start,n.end,p);n.mesh.position.y+=Math.sin(p*Math.PI)*2;n.mesh.rotation.x+=dt*8;n.mesh.scale.setScalar(.4+p*.8);
  if(p<1)return;
  world.scene.remove(n.mesh);world.net=null;netRig.visible=!me.noNet;
  const a=n.a,ok=world.animals.includes(a)&&Math.hypot(a.x-n.end.x,a.z-n.end.z)<Math.max(1.6,a.m.rad*1.3)&&(a.alt<2.5||a.sp.def.swim||world.sea&&a.alt<6&&!a.soar&&a.state!=='flee');
  if(ok){const netOne=b=>{b.state='netted';b.vx=b.vz=0;b.alt=0;b.icon.visible=false;me.pack.push(b);
      const net=new T.Mesh(new T.SphereGeometry(1,16,12),new T.MeshBasicMaterial({color:'#efe4c8',wireframe:true}));world.scene.add(net);b.net=net;
      b.rope=new T.Line(new T.BufferGeometry().setFromPoints([V(0,0,0),V(0,0,0)]),new T.LineBasicMaterial({color:'#e8d9b0'}));b.rope.frustumCulled=false;world.scene.add(b.rope)};
    netOne(a);
    const mates=a.grp?a.grp.members.filter(m=>m!==a&&world.animals.includes(m)&&m.state!=='netted'&&m.state!=='caught'):[];
    mates.slice(0,MAXPACK-me.pack.length).forEach(netOne);
    if(mates.length)toast('You netted a '+a.sp.n+' and the whole '+(a.sp.def.hunts?'pack':'herd')+' comes with it! '+(mates.length+1)+' '+a.sp.n+'s. Lead them to the big pens on your truck.');
    else toast('You netted a '+a.sp.n+'! ('+me.pack.length+'/'+PACK+') '+(me.pack.length<PACK?'Catch more, or lead them to the cages on your truck.':'Now lead them to the cages on your truck.'))}
  else toast(a.state==='flee'?'Missed! It\'s too fast. Wait until it gets tired.':'Missed! Try again.');
  // the submarine sucks what it catches into its tank and sends it straight to your truck
  if(ok&&(mode==='sub'||me.pack.some(b=>b.sp.def.mate)))cageIt();
}
function trailerPos(){return car.trailer.localToWorld(V(0,0,0))}
function cageIt(own=me){
  if(!own.pack.length)return;
  const names=[],caged=[];let coinsWon=0,fresh=false;
  const store=(a,pen)=>{RANGER.caught(a.sp.k,!S.dex[a.sp.k]);if(!S.dex[a.sp.k])fresh=true;S.dex[a.sp.k]=(S.dex[a.sp.k]||0)+1;S.cages.push(Object.assign(pen==null?{uid:S.uid++,k:a.sp.k}:{uid:S.uid++,k:a.sp.k,pen},{h:[[Date.now(),'was caught in the '+(world.c.place||world.c.name)]]}));
    coinsWon+=Math.round(VALUE[a.sp.r]*RANGER.coinBonus());names.push(a.sp.n);caged.push(a);
    if(a.sp.n==='Blue'&&!S.blueBonus){S.blueBonus=1;S.coins+=1e10;S.shop.shuttles=(S.shop.shuttles||0)+800000;S.shop.workers=(S.shop.workers||0)+80000;
      setTimeout(()=>{coins();bigAlert('🦖💙','£10,000,000,000!','You caught <b>BLUE</b>!<br>+ 800,000 safari cars for visitors · + 80,000 zoo workers who guard and feed your animals',15000)},400)}};
  // whole herds and packs go into a big pen together
  const groups=new Map();for(const a of own.pack)if(a.grp){if(!groups.has(a.grp))groups.set(a.grp,[]);groups.get(a.grp).push(a)}
  for(const[g,list]of groups){if(list.length<2)continue;const used=new Set(S.cages.filter(c=>c.pen!=null).map(c=>c.pen));
    let pen=-1;for(let i=0;i<PENS;i++)if(!used.has(i)){pen=i;break}if(pen<0)break;
    list.slice(0,PEN_SIZE).forEach(a=>store(a,pen))}
  for(const a of own.pack)if(!caged.includes(a)&&(smallUsed()<CAGES||a.sp.def.mate))store(a,null);
  if(!caged.length){toast('The cages and pens are full! Drive to the zoo to empty them.');return}
  own.pack=own.pack.filter(a=>!caged.includes(a));
  for(const a of caged){world.scene.remove(a.net);world.scene.remove(a.rope);removeAnimal(a)}
  S.coins+=coinsWon;save();refreshCages();checkDream();caughtNow(caged.map(a=>a.sp.k));
  const count={};names.forEach(n=>count[n]=(count[n]||0)+1);
  toast((fresh?'NEW ANIMAL! ':'')+Object.entries(count).map(([n,c])=>c>1?c+' '+n+'s':n).join(', ')+' in the truck'+(own!==me?' (your assistant brought them)':'')+' · +'+coinsWon+' coins'+(own.pack.length?' · No room for '+own.pack.length+' more!':''));
  RANGER.afterCatch();
}
function releaseLeash(){if(!me.pack.length)return;for(const a of me.pack){world.scene.remove(a.net);a.net=null;world.scene.remove(a.rope);a.rope=null;a.state='wander'}
  toast(me.pack.length>1?'Your animals wriggled out of the nets!':'The '+me.pack[0].sp.n+' wriggled out of the net!');me.pack=[]}
function pressE(){
  if(!safari.running)return;if(mode==='plane'){toast(plane.star?'Press P to fly the Starfleet home first!':'Land the plane first! Press P.');return}
  if(mode==='sub'){const q=V(sub.x+Math.cos(sub.yaw)*3.5,0,sub.z-Math.sin(sub.yaw)*3.5);me.x=q.x;me.z=q.z;me.y=Math.max(H(me.x,me.z)+.3,sub.y-1);me.vy=0;
    look.yaw=sub.yaw+look.yaw;look.pitch=0;mode='foot';footRig.visible=true;netRig.visible=!me.noNet;setDriveUI();toast('🤿 You jumped out in your snorkel, mask and flippers! Space to swim up, Shift to dive, E by the submarine to get back in.',6000);return}
  if(mode==='foot'&&sub.on){
    if(Math.hypot(me.x-sub.x,me.z-sub.z)<9){if(me.pack.length)cageIt();mode='sub';footRig.visible=false;look.yaw=0;look.pitch=0;setDriveUI()}
    else toast('Swim back to your submarine to get in');return}
  if(mode==='car'){
    if(Math.abs(car.v)>3){toast('Slow down to jump out!');return}
    const p=car.g.localToWorld(V(-2.1,0,-.3));me.x=p.x;me.z=p.z;collide(me,.5);me.y=HW(me.x,me.z);me.vy=0;
    look.yaw=car.yaw+look.yaw;mode='foot';car.v=0;footRig.visible=true;netRig.visible=!me.noNet;placePets();setDriveUI();return}
  if(me.pack.length){const tp=trailerPos();if(Math.hypot(me.x-tp.x,me.z-tp.z)<7.5*TS){cageIt();return}}
  if(world.zoo&&(labAction()||eggAction()||pickEgg()))return;
  const tp=trailerPos();
  if(Math.hypot(me.x-car.x,me.z-car.z)<5.5*TS||Math.hypot(me.x-tp.x,me.z-tp.z)<5*TS){
    if(car.dead){toast('💥 This truck is wrecked! Hold on, the mechanic is bringing a new one…');return}
    if(me.pack.length)releaseLeash();dismount(true);if(world.zoo)eggsIntoTruck();mode='car';look.yaw=0;look.pitch=-.12;footRig.visible=false;setDriveUI()}
  else toast('Walk back to your truck to get in');
}
function jump(){if(mode==='foot'&&me.ground){me.vy=6.5;me.ground=false}else if(mode==='car')toast('Jump out of the truck first!')}
function setDriveUI(){$('#eBtn').firstChild.textContent=mode==='car'?'JUMP OUT':'GET IN';const rb=$('#rideBtn');if(rb){rb.hidden=mode!=='foot'||!!(world&&world.sea);rb.firstChild.textContent=me.mount?'GET OFF':rideKey()===DEFAULT_RIDE?'RIDE DINO':'RIDE '+SP[rideKey()].e}{const cb=$('#ridePick');if(cb)cb.hidden=!!(world&&world.sea)||mode==='sub'||mode==='plane'}$('#netBtn').hidden=mode==='car'||!!me.noNet;$('#netBtn').firstChild.textContent=world&&world.zoo?'CATCH':'THROW NET';const nt=$('#netToggle');nt.hidden=mode!=='foot';nt.firstChild.textContent=me.noNet?'🎣 GET NET':'🎣 PUT NET AWAY';$('#dnaBtn').hidden=!(world&&world.zoo&&mode==='foot');$('#foodBtn').hidden=!(world&&(world.zoo||mode==='foot'));$('#cross').hidden=mode==='car'||mode==='plane';
  const sea=!!(world&&world.sea),sb=$('#subBtn');sb.hidden=!(sea&&(mode==='car'||mode==='sub'));sb.firstChild.textContent=mode==='sub'?'BACK TO TRUCK':'SUBMARINE';
  $('#upBtn').hidden=$('#downBtn').hidden=!(mode==='sub'||mode==='plane'||sea&&mode==='foot');$('#jumpBtn').hidden=mode==='sub'||mode==='plane';
  const pb=$('#planeBtn');pb.hidden=!(world&&(world.zoo?mode!=='sub':mode==='car'||mode==='plane'));pb.firstChild.textContent=mode==='plane'?(plane.star?'FLY HOME':'LAND'):world&&world.zoo?'🚀 LAUNCH':'PLANE';$('#eBtn').hidden=mode==='plane';
  if(mode==='sub')$('#eBtn').firstChild.textContent='SNORKEL';else if(mode==='foot'&&sub.on)$('#eBtn').firstChild.textContent='GET IN SUB'}

/* ---------- your riding animal: it follows you and you can ride it. Pick it with CHOOSE ANIMAL TO RIDE ---------- */
const DEFAULT_RIDE='dino:0'; // your Velociraptor
const NO_RIDE={fish:1,seahorse:1,jelly:1,octo:1,star:1,squid:1,mermaid:1,person:1}; // swimmers and people can't be ridden on land
function rideKey(){return SP[S.ride]&&canRide(S.ride)?S.ride:DEFAULT_RIDE}
function canRide(k){const sp=SP[k];return!!sp&&!NO_RIDE[sp.def.plan]}
function makePet(k){const sp=SP[k],inst=ANIMALS.make(sp),dino=k===DEFAULT_RIDE;
  // little animals grow big enough to sit on (long thin ones, like snakes, only as far as 5 m long)
  const big=dino?1:Math.max(1,Math.min(1.3/Math.max(.01,inst.h),5/Math.max(.01,inst.len)));inst.g.scale.setScalar(big);world.scene.add(inst.g);
  const tag=makeIcon();tag.material=tag.material.clone();tag.material.map=iconTex(sp.e,'#8a2a14');tag.visible=true;tag.scale.setScalar(1.1/big);tag.position.y=inst.h+1/big;inst.g.add(tag);
  return{sp,inst,x:car.x,z:car.z,yaw:car.yaw,side:-1,fast:dino,spd:clamp(6+sp.s*4,7,17),saddle:inst.h*big*.8,fw:dino?.4:clamp(inst.len*big*.2,.3,1.6),tag}}
function ensurePets(){
  if(world.pets||world.sea)return;if(world.zoo&&!SP[S.ride])return; // in the zoo your ride only comes once you have chosen one
  world.pets=[makePet(rideKey())];
  // on safari your assistant comes along to help carry the animals you catch
  if(!world.zoo&&!world.asst){const ai=ANIMALS.make(personSp('staff'));world.scene.add(ai.g);world.asst={inst:ai,x:car.x,z:car.z,yaw:0,pack:[],state:'follow'}}
}
function placePets(){ensurePets();if(!world.pets)return;for(const p of world.pets){const q=car.g.localToWorld(V(p.side*3.5,0,-1));p.x=q.x;p.z=q.z;p.yaw=car.yaw+Math.PI}
  const a=world.asst;if(a&&a.state==='follow'){const q=car.g.localToWorld(V(2.6,0,-.5));a.x=q.x;a.z=q.z}}
function rideToggle(){
  if(!safari.running||mode==='sub'||mode==='plane')return;if(mode==='car'){toast('Jump out of the truck first, then press R to ride your '+SP[rideKey()].n+'!');return}
  if(me.mount){dismount();return}
  ensurePets();if(!world.pets){if(world.zoo){ridePicker();return}toast('No riding in the Deep Blue Sea! Your '+SP[rideKey()].n+' is waiting on land.');return}
  const p=world.pets.map(p=>[p,Math.hypot(p.x-me.x,p.z-me.z)]).sort((a,b)=>a[1]-b[1])[0];
  if(p[1]>9){toast('Walk closer to your '+p[0].sp.n+' to ride it');return}
  me.mount=p[0];p[0].tag.visible=false;me.x=p[0].x;me.z=p[0].z;toast('You jumped on your '+p[0].sp.n+'! Hold Shift to go even faster. Press R to get off.');setDriveUI();
}
function dismount(quiet){if(!me.mount)return;const p=me.mount;me.mount=null;p.tag.visible=true;me.x+=Math.cos(look.yaw)*2.5;me.z-=Math.sin(look.yaw)*2.5;if(!quiet)toast('You hopped off your '+p.sp.n+'.');setDriveUI()}
// choose which animal to ride: your Velociraptor, or any animal you have caught
function setRide(k){
  if(!canRide(k)||!world||world.sea)return;S.ride=k;save();
  if(me.mount){me.mount=null}for(const p of world.pets||[])world.scene.remove(p.inst.g);world.pets=null;ensurePets();
  const p=world.pets[0];
  if(mode==='foot'){p.x=me.x;p.z=me.z;p.yaw=look.yaw+Math.PI;me.mount=p;p.tag.visible=false;toast('You are riding your '+p.sp.n+'! Hold Shift to go faster. Press R to get off.',6000)}
  else{placePets();toast('Your '+p.sp.n+' is ready! Jump out of the truck and press R to ride it.',6000)}
  setDriveUI()}
let rideUI=null,rideFind='',rideKeys=[];
function closeRide(){if(rideUI)rideUI.hidden=true;RANGER.modal=false}
function ridePicker(){
  if(!safari.running||!world||mode==='sub'||mode==='plane')return;if(world.sea){toast('🐾 You can choose an animal to ride when you are back on land.');return}
  if(!rideUI){rideUI=document.createElement('div');rideUI.className='rgOver';rideUI.id='rideUI';document.body.appendChild(rideUI);
    rideUI.addEventListener('click',e=>{const b=e.target.closest('[data-ride],[data-close]');if(!b){if(e.target===rideUI)closeRide();return}const k=b.dataset.ride;closeRide();if(k)setRide(k)});
    rideUI.addEventListener('input',e=>{rideFind=e.target.value.toLowerCase();rideGrid()});
    addEventListener('keydown',e=>{if(rideUI.hidden)return;if(e.code==='Escape')closeRide();e.stopImmediatePropagation()},true)}
  const cur=rideKey();rideFind='';
  rideKeys=Object.keys(SP).filter(k=>(k===DEFAULT_RIDE||S.dex[k]||owns(k))&&canRide(k)).sort((a,b)=>(b===cur)-(a===cur)||SP[a].n.localeCompare(SP[b].n));
  rideUI.innerHTML=`<div class="rgBox" style="width:min(780px,94vw);text-align:left"><button class="rgX" data-close="1" aria-label="Close">×</button>
    <h2 style="margin:0 44px 4px 0">🐾 Choose an animal to ride</h2>
    <p style="margin:0 0 10px;font-weight:700">Tap an animal to ride it. You can ride your Velociraptor and every animal you have caught. Little animals grow big so you can sit on them!</p>
    <div class="rgTools"><input id="rideFind" placeholder="🔎 Find an animal…"><span id="rideCount"></span></div><div class="rgGrid" id="rideGrid"></div>
    ${rideKeys.length<4?'<p style="margin:12px 0 0;font-weight:700">🥅 Catch more animals on safari and they will show up here.</p>':''}</div>`;
  rideUI.hidden=false;RANGER.modal=true;rideGrid()}
function rideGrid(){const cur=rideKey(),h=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),list=rideKeys.filter(k=>!rideFind||SP[k].n.toLowerCase().includes(rideFind));
  $('#rideCount').textContent=rideKeys.length+(rideKeys.length===1?' animal':' animals')+' you can ride';
  $('#rideGrid').innerHTML=list.map(k=>`<button class="rgT r${SP[k].r}" data-ride="${k}"${k===cur?' style="background:#c9f0c0;border-color:#2f7a4a"':''}><span class="e">${SP[k].e}</span><span class="n">${h(SP[k].n)}</span><span class="s">${k===cur?'✅ your ride':''}</span></button>`).join('')||'<p style="padding:20px">No animals match.</p>'}
function updateAssistant(dt,time){
  const a=world.asst;if(!a)return;let tx,tz,spd=0;const tp=trailerPos();
  if(a.state==='follow'){
    // when you're leading animals far from the truck, your assistant comes to take them
    if(mode==='foot'&&me.pack.length&&Math.hypot(me.x-tp.x,me.z-tp.z)>25){tx=me.x;tz=me.z;
      if(Math.hypot(a.x-me.x,a.z-me.z)<4){a.pack=me.pack;me.pack=[];a.state='carry';toast('Your assistant took the '+(a.pack.length>1?a.pack.length+' animals':a.pack[0].sp.n)+' back to the truck. Keep catching!')}}
    else if(mode==='foot'){tx=me.x+Math.cos(look.yaw)*3.5+Math.sin(look.yaw)*3;tz=me.z-Math.sin(look.yaw)*3.5+Math.cos(look.yaw)*3}
    else{const q=car.g.localToWorld(V(2.6,0,-.5));a.x=q.x;a.z=q.z;a.inst.g.visible=false;return}}
  else{tx=tp.x;tz=tp.z;if(Math.hypot(a.x-tp.x,a.z-tp.z)<7.5*TS){cageIt(a);if(a.pack.length){for(const b of a.pack){world.scene.remove(b.net);b.net=null;world.scene.remove(b.rope);b.rope=null;b.state='wander'}a.pack=[]}a.state='follow'}}
  a.inst.g.visible=true;
  const dx=tx-a.x,dz=tz-a.z,d=Math.hypot(dx,dz);if(d>1.5){spd=Math.min(a.state==='carry'?7:9,d*1.5);a.x+=dx/d*spd*dt;a.z+=dz/d*spd*dt;const ty=Math.atan2(dx,dz);let dy=ty-a.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));a.yaw+=dy*Math.min(1,dt*6)}
  ANIMALS.animate(a.inst,dt,spd,time,{});a.inst.g.position.set(a.x,HW(a.x,a.z),a.z);a.inst.g.rotation.y=a.yaw;
  if(a.pack.length)ropes(a,V(a.x,HW(a.x,a.z)+1.2,a.z));
}
function updatePets(dt,time){
  updateAssistant(dt,time);
  if(!world.pets)return;
  world.pets.forEach((p,i)=>{
    let tx,tz,spd=0;
    if(me.mount===p){const ox=p.x,oz=p.z,fw=p.fw;p.x=me.x-Math.sin(look.yaw)*fw;p.z=me.z-Math.cos(look.yaw)*fw;spd=Math.hypot(p.x-ox,p.z-oz)/Math.max(dt,1e-3);p.yaw=look.yaw+Math.PI}
    else{
      // follow you, or run along behind the truck
      if(mode==='car'){const q=car.g.localToWorld(V(p.side*3.5,0,11));tx=q.x;tz=q.z}else{tx=me.x+Math.cos(look.yaw)*p.side*3.5+Math.sin(look.yaw)*3;tz=me.z-Math.sin(look.yaw)*p.side*3.5+Math.cos(look.yaw)*3}
      const dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz);
      if(d>60){p.x=tx;p.z=tz}else if(d>1.5){spd=Math.min(p.fast?23:21,d*1.6);p.x+=dx/d*spd*dt;p.z+=dz/d*spd*dt;const ty=Math.atan2(dx,dz);let dy=ty-p.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));p.yaw+=dy*Math.min(1,dt*5)}}
    ANIMALS.animate(p.inst,dt,spd,time,{});
    p.inst.g.position.set(p.x,HW(p.x,p.z)+(p.inst.hop||0),p.z);p.inst.g.rotation.y=p.yaw;
  });
}

/* ---------- moving ---------- */
function updateCar(dt){
  if(car.toss)truckToss(dt);const stuck=!!car.toss||car.dead; // thrown through the air, or wrecked: the controls do nothing
  const gas=stuck?0:keys.up?1:pad.gas,brk=stuck?0:keys.down?1:pad.brake,up=gas>.05,dn=brk>.05,turn=stuck?0:((keys.left?1:0)-(keys.right?1:0))||-pad.steer;
  const deep=world.sea&&H(car.x,car.z)<-.9,wet=deep||inPond(car.x,car.z)&&world.c.hab!=='polar',max=(deep?15:wet?7:world.zoo?34:21)*(gear('turbo')?1.35:1);
  if(up)car.v+=(car.v<0?16:8)*gas*dt;if(dn)car.v-=(car.v>0?16:7)*brk*dt;
  if(!up&&!dn)car.v*=Math.pow(.35,dt);
  car.v=clamp(car.v,-7,max);
  car.steer=lerp(car.steer,turn,Math.min(1,dt*6));
  car.yaw+=car.steer*1.05*dt*Math.min(1,Math.abs(car.v)/5)*Math.sign(car.v);
  car.x-=Math.sin(car.yaw)*car.v*dt;car.z-=Math.cos(car.yaw)*car.v*dt;
  keepIn(car);
  if(collide(car,1.7*TS)){if(Math.abs(car.v)>6)toast('Bump!');car.v*=-.25}
  const sy=Math.sin(car.yaw),cy=Math.cos(car.yaw);
  const hf=HW(car.x-sy*1.6*TS,car.z-cy*1.6*TS),hb=HW(car.x+sy*1.6*TS,car.z+cy*1.6*TS),hl=HW(car.x-cy*TS,car.z+sy*TS),hr=HW(car.x+cy*TS,car.z-sy*TS);
  car.y=(hf+hb+hl+hr)/4+(deep?Math.sin(performance.now()*.0016)*.08:0);
  const roll=car.roll||0; // rolled over by an animal: lift it so the roof, not the wheels, sits on the ground
  const g=car.g;g.position.set(car.x,car.y+(car.air||0)+(1-Math.cos(roll))*1.15*TS+Math.sin(performance.now()*.03)*.006*Math.min(1,Math.abs(car.v)),car.z);g.rotation.set(Math.atan2(hf-hb,3.2*TS),car.yaw,Math.atan2(hr-hl,2*TS)+roll,'YXZ');
  for(const w of car.wheels)w.rotation.x-=car.v*dt/.47;
  for(const f of car.front)f.rotation.y=car.steer*.45;
  car.sw.rotation.z=car.steer*1.6;
  g.updateMatrixWorld(true);
  car.hands.forEach((h,i)=>{const hp=g.worldToLocal(h.localToWorld(V(0,-.02,.04))),sh=V(-.45+(i?.24:-.24),1.42,.25);
    setBetween(car.arms[i][0],sh,hp.clone().lerp(sh,.25));setBetween(car.arms[i][1],hp.clone().lerp(sh,.28),hp)});
}
function updateFoot(dt){
  const turn=((keys.left?1:0)-(keys.right?1:0))||-pad.steer;look.yaw+=turn*2.2*dt;
  const mv=((keys.up?1:0)-(keys.down?1:0))||(pad.gas-pad.brake),run=keys.run||pad.run,spd=me.mount?(me.mount.fast?(run?22:16):me.mount.spd*(run?1.35:1)):(run?8:5.5)*(gear('shoes')?1.4:1);
  const deepW=world.sea&&!me.mount&&H(me.x,me.z)<-1.2,swim=deepW?.85:1;
  me.x-=Math.sin(look.yaw)*mv*spd*swim*dt;me.z-=Math.cos(look.yaw)*mv*spd*swim*dt;keepIn(me);collide(me,.5);
  const cl=o=>{const dx=me.x-o.x,dz=me.z-o.z,d=Math.hypot(dx,dz);if(d<o.r){me.x=o.x+dx/d*o.r;me.z=o.z+dz/d*o.r}};
  if(sub.on)cl({x:sub.x,z:sub.z,r:2.6});else{cl({x:car.x,z:car.z,r:2.1*TS});for(const z of[-3.2,-1.1,1.1,3.2]){const p=car.trailer.localToWorld(V(0,0,z));cl({x:p.x,z:p.z,r:1.5*TS})}}
  if(world.sea&&!me.mount&&H(me.x,me.z)<-1.2){const vy=(keys.rise||pad.rise?1:0)-(keys.run||keys.dive||pad.dive?1:0);me.y=clamp(me.y+vy*2.6*dt,H(me.x,me.z)+.2,-1.15);me.vy=0;me.ground=true}
  else{const gh=HW(me.x,me.z);me.vy-=18*dt;me.y+=me.vy*dt;if(me.y<=gh){me.y=gh;me.vy=0;me.ground=true}}
  if(mv&&me.ground)me.bob+=dt*spd*1.6;
  ropes(me,cam.localToWorld(V(.26,-.35,-.5)));
}
function ropes(own,hand){own.pack.forEach((a,i)=>{if(!a.rope)return;const pts=a.rope.geometry.attributes.position,lead=i?own.pack[i-1]:null,hp=lead?V(lead.x,lead.m.g.position.y+lead.m.h*.5,lead.z):hand;
    pts.setXYZ(0,hp.x,hp.y,hp.z);pts.setXYZ(1,a.x,a.m.g.position.y+a.m.h*.6,a.z);pts.needsUpdate=true});
}
function placeCamera(){
  if(mode==='plane'){const yaw=plane.yaw+look.yaw,back=V(Math.sin(yaw),0,Math.cos(yaw));
    const bk=plane.star?30:24;cam.position.set(plane.x+back.x*bk,plane.y+6-look.pitch*10,plane.z+back.z*bk);cam.lookAt(plane.x-back.x*10,plane.y+1,plane.z-back.z*10)}
  else if(mode==='sub'){const yaw=sub.yaw+look.yaw,back=V(Math.sin(yaw),0,Math.cos(yaw));
    cam.position.set(sub.x+back.x*11,sub.y+3.2-look.pitch*6,sub.z+back.z*11);cam.lookAt(sub.x-back.x*4,sub.y+.6,sub.z-back.z*4);underwater()}
  else if(mode==='car'){cam.position.copy(car.g.localToWorld(V(-.45,2.08,.42)));
    cam.quaternion.copy(car.g.quaternion).multiply(new T.Quaternion().setFromEuler(new T.Euler(look.pitch,look.yaw,0,'YXZ')))}
  else{cam.position.set(me.x,me.y+1.65+(me.mount?me.mount.saddle-.6:0)+Math.sin(me.bob)*(me.mount?.12:.05),me.z);cam.rotation.set(look.pitch,look.yaw,0,'YXZ');footRig.position.y=-.12+Math.sin(me.bob*2)*.01}
  const fx=mode==='car'?car.x:me.x,fz=mode==='car'?car.z:me.z;world.sky.follow(fx,H(fx,fz),fz);
  if(mode!=='sub')underwater();
  if(world.zoo)spaceSky();
  if(world.shake>0){cam.position.x+=(Math.random()-.5)*world.shake*.7;cam.position.y+=(Math.random()-.5)*world.shake*.7}
  const LD=world.lagoonDome;if(LD){const d=Math.hypot(cam.position.x-LD.x,cam.position.z-LD.z);if(d<LD.R-1&&cam.position.y<Math.sqrt(Math.max(0,LD.R*LD.R-d*d))+(world.ponds.find(p=>p.lagoon)||{lvl:0}).lvl){const f=world.scene.fog;f.color.set('#1e78b8');f.near=4;f.far=170;world.scene.background.set('#1e78b8')}}
}
const safari={running:false,
  frame(dt,time){
    // move in small steps so the jeep keeps full speed even when the computer draws few pictures a second
    const n=Math.min(8,Math.ceil(dt/(1/30))),h=dt/n;
    if(mode==='sub'){for(let i=0;i<n;i++)updateSub(h)}
    else if(mode==='plane'){for(let i=0;i<n&&mode==='plane';i++)updatePlane(h)}
    else if(mode==='car'){for(let i=0;i<n;i++)updateCar(h);if(!look.drag){look.idle+=dt;if(look.idle>2.5&&Math.abs(car.v)>2){look.yaw*=Math.pow(.2,dt);look.pitch=lerp(look.pitch,-.12,dt*2)}}}
    else{car.g.updateMatrixWorld(true);for(let i=0;i<n;i++)updateFoot(h)}
    updateHelpers();updateAmbulance(dt,time);updateAnimals(dt,time);updatePets(dt,time);truckTick(dt);placeCamera();updateNet(dt);if(world.treasure)updateTreasure(dt,time);if(world.dnaVials)updateDNA(time);if(world.potion)updatePotion(dt,time);updateSpecial(dt,time);
    for(const a of car.caged||[])ANIMALS.animate(a,dt,0,time,{});
    if(world.tick)world.tick(dt,time);
    if(world.grass)world.grass.userData.update(cam.position,time,world.scene.fog,world.sky.sunDir);
    for(const w of world.waters){w.userData.water.offset.x+=dt*.015;w.userData.water.offset.y+=dt*.01}
    POST.render(R,world.scene,cam,{sunDir:world.sky.sunDir,time});hud();
  }};

/* ---------- HUD ---------- */
let hudT=0;
function hud(){
  const tag=$('#tag'),pr=$('#prompt');let target=null;
  if(mode==='foot'||mode==='sub')target=aimTarget();
  else{let bd=gear('lens')?120:60;for(const a of world.animals){const d=Math.hypot(a.x-car.x,a.z-car.z);if(d<bd&&!(a.sp.def.mate&&d>22&&a.state!=='follow')){const v=V(a.x,a.m.g.position.y+a.m.h,a.z).project(cam);if(v.z<1&&Math.abs(v.x)<.8&&Math.abs(v.y)<.9){bd=d;target={a,dist:d}}}}}
  world.target=target;if(target)RANGER.spot(target.a.sp);
  $('#cross').classList.toggle('on',!!(target&&(mode==='foot'&&target.dist<=16||mode==='sub'&&target.dist<=26)));
  if(target){const a=target.a,v=V(a.x,a.m.g.position.y+a.m.h+.4,a.z).project(cam);
    tag.hidden=false;tag.style.left=((v.x+1)/2*innerWidth)+'px';tag.style.top=((1-v.y)/2*innerHeight)+'px';
    const st=a.state==='flee'?'<small>Running away! Let it get tired</small>':a.state==='tired'?'<small>Tired! Throw now!</small>':a.state==='netted'?'<small>In your net</small>':'';
    tag.innerHTML=`<span class="${a.sp.r===3?'r3':''}">${a.sp.n} · ${RAR[a.sp.r]}</span> · ${Math.round(target.dist)} m${RANGER.tagHint(a.sp)}${st}`}
  else tag.hidden=true;
  let msg;hurtIndicator();const hn=!world.zoo&&hurtNear();
  const bn=!world.zoo&&!hn&&bonesNear();
  if(hn)msg='🚑 Press <b>F</b> to save the hurt '+hn.sp.n+'!';
  else if(bn)msg='🦴 Press <b>F</b> to collect the '+bn.n+' bones';
  else   if(mode==='plane'&&plane.star)msg=plane.launchT>0?'🚀 Countdown… hold on tight!':plane.homing?'🛬 Autopilot: flying home to the Launch Room…':'🚀 <b>W</b> faster · <b>S</b> slower · <b>A D</b> turn · <b>Space</b> up to space · <b>Shift</b> down · <b>P</b> fly home · '+Math.round(plane.y)+' m high';
  else if(mode==='plane'){const t=planeTarget();msg=t?`Press <b>F</b> to catch the ${t.n}!`:'✈️ <b>W</b> faster · <b>S</b> slower · <b>A D</b> turn · <b>Space</b> up · <b>Shift</b> down · <b>F</b> catch · <b>P</b> land'}
  else if(mode==='sub')msg=target&&target.dist<=26?`Press <b>F</b> to catch the ${target.a.sp.n}!`:'🚢 <b>W</b> go · <b>A D</b> turn · <b>Space</b> up · <b>Shift</b> dive · <b>F</b> catch · <b>E</b> snorkel · <b>B</b> truck';
  else if(FRIENDS.hint())msg=FRIENDS.hint();
  else if(paddockHint())msg=paddockHint();
  else if(world.c.kingdom&&nearHatchery())msg='🥚 Press <b>G</b> to hatch Blue, Rexy or another famous dinosaur';
  else if(world.zoo)msg=labHint()||(nearArena(mode==='car'?car.x:me.x,mode==='car'?car.z:me.z)?(zoo.stage?'🎪 Press <b>G</b> to end the show':'🎪 Press <b>G</b> to put an animal from your truck on the stage'):'')||FRIENDS.zooHint()||dzHint()||barnHint()||foodHint()||eggHint()||(mode==='car'?'<b>W A S D</b> to drive · go through a doorway to drive inside a dome · <b>G</b> food':'Walk around · <b>Space</b> jump · <b>E</b> by the truck to get in');
  else if(mode==='car')msg=target&&target.dist<30?`A <b>${target.a.sp.n}</b>! Stop and press <b>E</b> to jump out`:'<b>W A S D</b> to drive · drag to look around · find an animal';
  else if(me.pack.length){const tp=trailerPos(),n=me.pack.length,nm=n>1?n+' animals':'the '+me.pack[0].sp.n;msg=Math.hypot(me.x-tp.x,me.z-tp.z)<7.5*TS?`Press <b>E</b> to put ${nm} in the cages`:`Leading <b>${nm}</b> (${n}/${PACK}) · catch more with <b>F</b> or walk back to the cages`}
  else if(world.sea&&H(me.x,me.z)<-1.2&&!target)msg='🤿 Swimming! <b>Space</b> up · <b>Shift</b> dive · <b>F</b> net · <b>E</b> by the '+(sub.on?'submarine':'truck')+' to get in';
  else if(mode==='foot'&&!target&&landedFlyer())msg='A <b>'+SP['dino:3'].n+'</b> has landed! Press <b>F</b> to throw your net';
  else msg=target?(target.dist<=16?`Press <b>F</b> to throw your net at the ${target.a.sp.n}`:`Walk closer to the ${target.a.sp.n}`):'Look at an animal · <b>F</b> net · <b>Space</b> jump · <b>E</b> by the truck to get in';
  if(pr.dataset.m!==msg){pr.innerHTML=msg;pr.dataset.m=msg}
  if((hudT++)%3)return;
  const c=$('#mm').getContext('2d'),W=280,k=W/2/90,cx=mode==='car'?car.x:me.x,cz=mode==='car'?car.z:me.z;
  c.save();c.clearRect(0,0,W,W);c.beginPath();c.arc(W/2,W/2,W/2,0,7);c.clip();
  c.fillStyle=world.sea?world.E.water:world.E.ground;c.fillRect(0,0,W,W);
  if(world.islands){c.fillStyle=world.E.ground;for(const I of world.islands){c.beginPath();c.arc(W/2+(I.x-cx)*k,W/2+(I.z-cz)*k,I.r*.95*k,0,7);c.fill()}}
  if(world.domes)for(const d of world.domes){c.fillStyle='rgba(220,240,255,.55)';c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.arc(W/2+(d.x-cx)*k,W/2+(d.z-cz)*k,d.r*k,0,7);c.fill();c.stroke()}
  if(world.zoo)for(const o of zoo.animals){c.fillStyle='#1d2116';c.beginPath();c.arc(W/2+(o.x-cx)*k,W/2+(o.z-cz)*k,5,0,7);c.fill()}
  c.fillStyle=world.E.water;for(const p of world.ponds){c.beginPath();c.arc(W/2+(p.x-cx)*k,W/2+(p.z-cz)*k,p.r*k,0,7);c.fill()}
  for(const a of world.animals){if(a.sp.def.mate&&a.state!=='follow')continue;c.fillStyle=a.sp.def.mate?'#ff4fa3':a.sp.r===3?'#ffc93c':a.sp.r===2?'#d4602f':'#1d2116';c.beginPath();c.arc(W/2+(a.x-cx)*k,W/2+(a.z-cz)*k,a.sp.r===3?9:7,0,7);c.fill();if(a.sp.r===3){c.strokeStyle='#fff';c.lineWidth=2;c.stroke()}}
  if(world.dnaVials){c.fillStyle='#2ad06a';c.strokeStyle='#fff';c.lineWidth=2;for(const v of world.dnaVials){c.beginPath();c.arc(W/2+(v.x-cx)*k,W/2+(v.z-cz)*k,6,0,7);c.fill();c.stroke()}}
  if(world.potion){const P=world.potion;c.fillStyle=P.open?'#ff3aa8':'#a02a7a';c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.arc(W/2+(P.x-cx)*k,W/2+(P.z-cz)*k,8,0,7);c.fill();c.stroke()}
  const arrow=(x,z,yaw,col)=>{c.save();c.translate(W/2+(x-cx)*k,W/2+(z-cz)*k);c.rotate(-yaw);c.fillStyle=col;c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.moveTo(0,-14);c.lineTo(10,10);c.lineTo(0,5);c.lineTo(-10,10);c.closePath();c.fill();c.stroke();c.restore()};
  if(!sub.on&&mode!=='plane')arrow(car.x,car.z,car.yaw,'#d38a2c');if(mode==='foot')arrow(me.x,me.z,look.yaw,'#2f6fa8');if(mode==='plane')arrow(plane.x,plane.z,plane.yaw,'#e02a2a');if(mode==='sub')arrow(sub.x,sub.z,sub.yaw,'#ffcf1f');
  c.restore();
}

/* ---------- the submarine that rides on your truck in the Deep Blue Sea ---------- */
const sub={on:false,g:null,x:0,y:-2,z:0,yaw:0,v:0,prop:null};
function subModel(){
  const g=new T.Group(),yel=new T.MeshPhysicalMaterial({color:'#ffcf1f',roughness:.3,metalness:.2,clearcoat:.8}),dark=new T.MeshStandardMaterial({color:'#2a2e33',metalness:.6,roughness:.4});
  const glass=new T.MeshPhysicalMaterial({color:'#9fe6ff',roughness:.02,metalness:.1,transmission:.4,transparent:true,opacity:.6,emissive:'#3ab8ff',emissiveIntensity:.35});
  const add=(geo,m,x,y,z,rx=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.rotation.x=rx;o.castShadow=true;g.add(o);return o};
  const body=new T.CapsuleGeometry(1.1,3.6,8,24);body.rotateX(Math.PI/2);add(body,yel,0,1.2,0);
  add(new T.CylinderGeometry(.55,.7,1.1,20),yel,0,2.6,.5);add(new T.CylinderGeometry(.06,.06,1,8),dark,.2,3.4,.6);add(new T.BoxGeometry(.1,.1,.4),dark,.2,3.9,.75);
  const dome=new T.SphereGeometry(.95,24,16,0,Math.PI*2,0,Math.PI/2);dome.rotateX(Math.PI/2);add(dome,glass,0,1.25,2.55);
  for(const sx of[-1,1])for(let i=0;i<3;i++){const z=1-i*1.1,r=add(new T.TorusGeometry(.28,.06,8,20),dark,sx*1.08,1.35,z);r.rotation.y=Math.PI/2;const w=add(new T.CircleGeometry(.26,16),glass,sx*1.09,1.35,z);w.rotation.y=sx*Math.PI/2}
  for(const sx of[-1,1]){add(new T.BoxGeometry(.9,.08,.6),yel,sx*1.3,1.1,-2);add(new T.SphereGeometry(.16,10,8),new T.MeshBasicMaterial({color:'#fffbe0'}),sx*.55,.75,2.75)}
  add(new T.BoxGeometry(.08,1.2,.7),yel,0,1.9,-2.2);
  const prop=new T.Group();prop.position.set(0,1.2,-3.05);g.add(prop);for(let i=0;i<3;i++){const b=new T.Mesh(new T.BoxGeometry(.12,.75,.05),dark);b.position.y=.35;const p=new T.Group();p.rotation.z=i*Math.PI*2/3;p.add(b);prop.add(p)}
  g.userData.prop=prop;return g;
}
function buildReef(scene,r){
  // coral and seaweed on the sea floor for the submarine to explore
  const kinds=[[new T.ConeGeometry(.5,2.2,6),['#ff6fa8','#ff8a3a','#b45aff','#ffd23a']],[new T.SphereGeometry(.9,10,8),['#ff5a7a','#ffa0d0','#7ad0ff']],[new T.CylinderGeometry(.05,.12,3.5,5),['#2f9a4a','#4ab85a']]];
  const m4=new T.Matrix4(),q=new T.Quaternion(),col=new T.Color();
  kinds.forEach(([geo,cols],ki)=>{if(ki<2)geo.translate(0,ki?.3:1.1,0);else geo.translate(0,1.75,0);const n=ki===2?900:500,im=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.7}),n);let j=0;
    for(let t=0;t<n*6&&j<n;t++){const x=(r()-.5)*WS*1.1,z=(r()-.5)*WS*1.1,h=H(x,z);if(h>-1.6||h<-7.5)continue;
      q.setFromEuler(new T.Euler((r()-.5)*.4,r()*6.28,(r()-.5)*.4));const s=.6+r()*1.2;m4.compose(V(x,h,z),q,V(s,s*(.7+r()*.8),s));im.setMatrixAt(j,m4);im.setColorAt(j,col.set(cols[Math.floor(r()*cols.length)]));j++}
    im.count=j;scene.add(im)});
}
// gold coins and treasure chests hidden under the sea and on the beaches
function buildTreasure(scene,r){
  world.treasure=[];
  const gold=new T.MeshStandardMaterial({color:'#ffd23a',metalness:1,roughness:.2,emissive:'#a87a10',emissiveIntensity:.5});
  const coinG=new T.CylinderGeometry(.55,.55,.12,24);coinG.rotateX(Math.PI/2);
  const wood=new T.MeshStandardMaterial({color:'#6a4426',roughness:.8});
  const put=(kind,test,n)=>{for(let t=0;t<n*40&&world.treasure.filter(q=>q.kind===kind).length<n;t++){const x=(r()-.5)*WS*1.1,z=(r()-.5)*WS*1.1,h=H(x,z);if(!test(h))continue;
    const g=new T.Group();g.position.set(x,h+.7,z);scene.add(g);
    if(kind==='chest'){const b=new T.Mesh(new T.BoxGeometry(1.6,.9,1),wood);b.position.y=-.2;b.castShadow=true;g.add(b);const lid=new T.Mesh(new T.CylinderGeometry(.5,.5,1.6,12,1,false,0,Math.PI),wood);lid.rotation.z=Math.PI/2;lid.position.y=.25;g.add(lid);
      for(let i=0;i<5;i++){const c=new T.Mesh(coinG,gold);c.position.set((i-2)*.25,.35,(i%2-.5)*.3);c.rotation.x=1.2;g.add(c)}}
    else{const c=new T.Mesh(coinG,gold);c.castShadow=true;g.add(c)}
    world.treasure.push({kind,g,x,y:h+.7,z,val:kind==='chest'?500:50})}};
  put('coin',h=>h<-1.8,30);put('coin',h=>h>.6&&h<2.2,12);put('chest',h=>h<-4,5);
}
function updateTreasure(dt,time){
  const p=mode==='sub'?V(sub.x,sub.y,sub.z):mode==='car'?V(car.x,car.y+1,car.z):V(me.x,me.y+1,me.z),reach=mode==='foot'?2.5:4.5;
  for(const q of world.treasure.slice()){if(q.kind==='coin')q.g.rotation.y=time*2+q.x;q.g.position.y=q.y+Math.sin(time*1.5+q.z)*.15;
    if(Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)<reach){world.scene.remove(q.g);world.treasure.splice(world.treasure.indexOf(q),1);S.coins+=q.val;save();coins();
      toast(q.kind==='chest'?'🏴‍☠️ You found a TREASURE CHEST! +500 coins!':'🪙 You found a gold coin! +50 ('+world.treasure.filter(t=>t.kind==='coin').length+' left to find)')}}
}
// hold out food and the Mummy Dreams come to you
function callDreams(){
  if(mode!=='foot'){toast('Jump out first, then press G to hold out food!');return}
  const f=truckFood(),said=[];
  // the Mummy Dreams love plants; if they are not here, they fly in straight away
  if(world.sea&&!DREAM.every(owns)){if(!world.animals.some(a=>a.sp.def.mate))spawnAnimal(true,SP[DREAM[0]]);
    const d=world.animals.filter(a=>a.sp.def.mate&&a.state!=='netted');if(d.length){if(f.hay>0)f.hay--;for(const a of d){a.state='follow';a.followT=90;a.vx=a.vz=0}said.push('💖💙 the Mummy Dreams')}}
  // animals that come for food: the Great White Seal Bear at sea, the Sub Ninja in Africa
  const lure={ocean:['ocean:17'],africa:['africa:9','africa:8']}[world.c.id]||[];
  for(const gk of lure){if(!world.animals.some(a=>a.sp.k===gk))spawnAnimal(true,SP[gk]);
    const g=world.animals.filter(a=>a.sp.k===gk&&a.state!=='netted');if(g.length){if(f.meat>0)f.meat--;for(const a of g){a.state='follow';a.followT=90;a.vx=a.vz=0;a.prey=null;a.soar=0}said.push(SP[gk].e+' the '+SP[gk].n)}}
  save();if(!said.length){toast('Nothing came for the food this time');return}
  toast('🍖🌾 You hold out some yummy food… '+said.join(' and ')+' smelled it and '+(said.length>1?'are':'is')+' coming to you! Catch them while they follow you!',7000);
}
function toggleSub(){
  if(!safari.running||!world.sea)return;
  if(mode==='sub'){
    // back to the truck
    // the submarine turns back into your truck, floating on the water
    world.scene.remove(sub.g);sub.on=false;car.g.visible=true;car.x=sub.x;car.z=sub.z;car.yaw=sub.yaw;car.v=0;mode='car';me.x=car.x;me.z=car.z;look.yaw=0;look.pitch=-.12;setDriveUI();toast('🚚 Your submarine turned back into your truck!');return}
  if(mode==='foot'&&sub.on){toast('Swim back to your submarine and press E to get in');return}
  if(mode!=='car'){toast('Get in your truck first, then turn it into a submarine!');return}
  if(H(car.x,car.z)>-1){toast('Drive the truck into the deep blue water, then turn it into a submarine!');return}
  if(!sub.g)sub.g=subModel();world.scene.add(sub.g);sub.on=true;car.g.visible=false;
  sub.x=car.x;sub.z=car.z;sub.yaw=car.yaw;sub.v=0;sub.y=-1.2;car.v=0;
  mode='sub';me.x=sub.x;me.z=sub.z;look.yaw=0;look.pitch=0;setDriveUI();
  toast('🚢 Your truck turned into a submarine! W to go, A D to turn, Space up, Shift dive, F to catch fish, E to jump out snorkelling!',7000);
}
function updateSub(dt){
  const gas=keys.up?1:pad.gas,brk=keys.down?1:pad.brake,turn=((keys.left?1:0)-(keys.right?1:0))||-pad.steer;
  if(gas>.05)sub.v+=6*gas*dt;if(brk>.05)sub.v-=6*brk*dt;if(gas<=.05&&brk<=.05)sub.v*=Math.pow(.4,dt);sub.v=clamp(sub.v,-4,11);
  sub.yaw+=turn*1.1*dt;
  const ox=sub.x,oz=sub.z;sub.x-=Math.sin(sub.yaw)*sub.v*dt;sub.z-=Math.cos(sub.yaw)*sub.v*dt;keepIn(sub);
  if(H(sub.x,sub.z)>sub.y-1.1){sub.x=ox;sub.z=oz;if(Math.abs(sub.v)>3)toast('Bonk! The submarine hit the sea floor.');sub.v*=-.3}
  const vy=(keys.rise||pad.rise?1:0)-(keys.run||keys.dive||pad.dive?1:0);sub.y=clamp(sub.y+vy*3.2*dt,H(sub.x,sub.z)+1.1,-.9);
  me.x=sub.x;me.z=sub.z;car.x=sub.x;car.z=sub.z;car.yaw=sub.yaw;
  const g=sub.g;g.position.set(sub.x,sub.y-1.2+Math.sin(performance.now()*.002)*.05,sub.z);g.rotation.set(0,sub.yaw+Math.PI,0);g.rotation.z=-turn*.12*Math.min(1,Math.abs(sub.v)/4);
  g.userData.prop.rotation.z+=sub.v*dt*3;
}
// the world turns deep blue when the camera goes under the water
function underwater(){
  const f=world.scene.fog,u=world.sea&&cam.position.y<-.05;if(!world.fog0)world.fog0={c:f.color.clone(),n:f.near,x:f.far,b:world.scene.background.clone()};
  if(u){const d=clamp(-cam.position.y/7,0,1);f.color.set('#1a7fa8').lerp(new T.Color('#06304f'),d);f.near=1;f.far=70-d*30;world.scene.background.copy(f.color)}
  else{f.color.copy(world.fog0.c);f.near=world.fog0.n;f.far=world.fog0.x;world.scene.background.copy(world.fog0.b)}
  world.sky.sky.visible=!u;const el=$('#under');if(el&&el.hidden===u)el.hidden=!u;
  const sn=world.sea&&mode==='foot'&&!me.mount&&H(me.x,me.z)<-.4,se=$('#snorkel');if(se&&se.hidden===sn)se.hidden=!sn;
  if(footRig&&footRig.userData.sleeve)footRig.userData.sleeve.color.set(world.sea?'#1d4f8a':'#5f6a40');
}

/* ---------- your truck turns into a plane to fly over the animals ---------- */
const plane={on:false,g:null,x:0,y:10,z:0,yaw:0,v:0};
function planeModel(){
  const g=new T.Group(),white=new T.MeshPhysicalMaterial({color:'#f6f6f4',roughness:.3,metalness:.2,clearcoat:.8}),red=new T.MeshStandardMaterial({color:'#e02a2a',roughness:.4}),dark=new T.MeshStandardMaterial({color:'#2a2e33',metalness:.6,roughness:.4});
  const glass=new T.MeshPhysicalMaterial({color:'#7fc8ff',roughness:.05,metalness:.2,emissive:'#2a6aa8',emissiveIntensity:.3});
  const add=(geo,m,x,y,z,sx=1,sy=1,sz=1)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;g.add(o);return o};
  const body=new T.CapsuleGeometry(1,7,8,20);body.rotateX(Math.PI/2);add(body,white,0,0,0);
  add(new T.SphereGeometry(.9,16,12),glass,0,.55,2.6,1,.7,1.3);
  add(new T.BoxGeometry(12,.18,2.2),white,0,-.1,.4);for(const sx of[-1,1])add(new T.BoxGeometry(1.4,.2,2.25),red,sx*5.4,-.1,.4);
  add(new T.BoxGeometry(4.2,.14,1.3),white,0,.3,-3.9);add(new T.BoxGeometry(.16,2.2,1.6),red,0,1.3,-4);
  add(new T.CylinderGeometry(1.02,1.02,.4,20),red,0,0,1.2,1,1,1).rotation.x=Math.PI/2;
  for(let i=0;i<4;i++)for(const sx of[-1,1])add(new T.CircleGeometry(.22,12),glass,sx*1.01,.3,1-i*1.2).rotation.y=sx*Math.PI/2;
  const prop=new T.Group();prop.position.set(0,0,4.6);g.add(prop);for(let i=0;i<3;i++){const b=new T.Mesh(new T.BoxGeometry(.18,1.8,.06),dark);b.position.y=.8;const p=new T.Group();p.rotation.z=i*Math.PI*2/3;p.add(b);prop.add(p)}
  add(new T.ConeGeometry(.3,.6,12),red,0,0,4.7).rotation.x=Math.PI/2;
  for(const sx of[-1,1]){add(new T.CylinderGeometry(.06,.06,1,6),dark,sx*1.4,-.9,.8);add(new T.CylinderGeometry(.3,.3,.2,12),dark,sx*1.4,-1.4,.8).rotation.z=Math.PI/2}
  g.userData.prop=prop;return g;
}
function togglePlane(){
  if(!safari.running)return;
  if(world.zoo){launchShip();return}
  if(mode==='plane'){
    // land: the plane turns back into your truck on the ground below
    world.scene.remove(plane.g);plane.on=false;car.g.visible=true;car.x=plane.x;car.z=plane.z;keepIn(car);collide(car,1.7*TS);car.yaw=plane.yaw;car.v=0;mode='car';me.x=car.x;me.z=car.z;look.yaw=0;look.pitch=-.12;setDriveUI();
    toast('🛬 You landed! Your plane turned back into your truck.');return}
  if(mode!=='car'){toast(mode==='sub'?'Turn the submarine back into your truck first (press B)':'Get in your truck first, then turn it into a plane!');return}
  if(!plane.g)plane.g=planeModel();world.scene.add(plane.g);plane.on=true;car.g.visible=false;
  plane.x=car.x;plane.z=car.z;plane.yaw=car.yaw;plane.y=HW(car.x,car.z)+3;plane.v=18;car.v=0;mode='plane';look.yaw=0;look.pitch=0;setDriveUI();
  toast('✈️ Your truck turned into a plane! W faster, S slower, A D to turn, Space to go up, Shift to go down. Press P to land.',7000);
}
function updatePlane(dt){
  if(plane.star){updateStar(dt);return}
  const gas=keys.up?1:pad.gas,brk=keys.down?1:pad.brake,turn=((keys.left?1:0)-(keys.right?1:0))||-pad.steer;
  if(gas>.05)plane.v+=14*gas*dt;if(brk>.05)plane.v-=14*brk*dt;plane.v=clamp(plane.v,12,55);
  plane.yaw+=turn*.8*dt;
  plane.x-=Math.sin(plane.yaw)*plane.v*dt;plane.z-=Math.cos(plane.yaw)*plane.v*dt;keepIn(plane);
  const vy=(keys.rise||pad.rise?1:0)-(keys.run||keys.dive||pad.dive?1:0);const ground=HW(plane.x,plane.z)+2.5;plane.y=clamp(plane.y+vy*12*dt,ground,220);
  me.x=car.x=plane.x;me.z=car.z=plane.z;me.y=plane.y-1;
  const g=plane.g,bank=-turn*.5;g.position.set(plane.x,plane.y+Math.sin(performance.now()*.002)*.15,plane.z);g.rotation.set(-vy*.2,plane.yaw+Math.PI,0,'YXZ');g.rotation.z=bank;
  g.userData.prop.rotation.z+=dt*(20+plane.v);
}

function catchFlyer(f,how){
  if(smallUsed()>=CAGES){toast('Your truck cages are full!');return}
  world.scene.remove(f.inst.g);world.flyers.splice(world.flyers.indexOf(f),1);const k='dino:3',fresh=!S.dex[k];RANGER.caught(k,fresh);S.dex[k]=(S.dex[k]||0)+1;S.cages.push({uid:S.uid++,k});S.coins+=VALUE[SP[k].r];save();refreshCages();
  toast((fresh?'NEW ANIMAL! ':'')+'You caught a '+SP[k].n+' '+how+'! It is in your truck.')}
// a pterodactyl that has landed, right in front of you
function landedFlyer(){const f0=V(0,0,-1).applyQuaternion(cam.quaternion);let best=null,bs=1e9;
  for(const f of world.flyers||[]){if(f.cur>5)continue;const p=f.inst.g.position.clone().add(V(0,1,0)),d=p.sub(cam.position),dist=d.length();if(dist>18)continue;const ang=f0.angleTo(d.normalize());if(ang<.45&&ang*30+dist<bs){bs=ang*30+dist;best={f,dist}}}
  return best}
// catch flying animals (like pterodactyls) from your plane
function planeTarget(){let best=null,bd=45;
  for(const f of world.flyers||[]){const p=f.inst.g.position,d=Math.hypot(p.x-plane.x,p.y-plane.y,p.z-plane.z);if(d<bd){bd=d;best={f,n:SP['dino:3'].n}}}
  for(const a of world.animals){if(a.state==='netted'||a.state==='caught')continue;const d=Math.hypot(a.x-plane.x,a.m.g.position.y-plane.y,a.z-plane.z);if(d<Math.min(bd,30)){bd=d;best={a,n:a.sp.n}}}
  return best}
function planeCatch(){
  const t=planeTarget();if(!t){toast('Fly close to a flying animal (or swoop down low) and press F to catch it!');return}
  if(t.f){catchFlyer(t.f,'from your plane');return}
  me.pack=[t.a];t.a.state='netted';cageIt();
}
function grabDNA(r){const v=(world.dnaVials||[]).find(v=>Math.hypot(v.x-me.x,v.z-me.z)<r);if(!v)return false;v.y=me.y-1;v.x=me.x;v.z=me.z;updateDNA(0);return true}
/* ---------- 🧬 DNA tubes to find on safari ---------- */
function buildDNA(scene,c){
  world.dnaVials=[];const ks=world.pool.filter(k=>!SP[k].def.bornOnly&&!SP[k].def.mate);
  const glass=new T.MeshPhysicalMaterial({color:'#e8fbff',roughness:.05,transmission:.5,transparent:true,opacity:.5}),cap=new T.MeshStandardMaterial({color:'#d8d8dc',metalness:.9,roughness:.2});
  for(let i=0,t=0;i<8&&t<400;t++){const x=(Math.random()-.5)*2*(LIMIT-20),z=(Math.random()-.5)*2*(LIMIT-20),h=H(x,z);if(world.sea?h<.8:inPond(x,z))continue;
    const blocked=[...world.cols.values()].some(L=>L.some(c=>Math.hypot(c.x-x,c.z-z)<c.r+4));if(blocked)continue;
    const k=ks[i%ks.length],g=new T.Group();g.position.set(x,h+1.2,z);scene.add(g);
    const liq=new T.MeshStandardMaterial({color:'#3af08a',emissive:'#2ad06a',emissiveIntensity:1.2});
    g.add(new T.Mesh(new T.CylinderGeometry(.28,.28,1.3,14),glass));const l=new T.Mesh(new T.CylinderGeometry(.22,.22,1,14),liq);l.position.y=-.1;g.add(l);const cp=new T.Mesh(new T.CylinderGeometry(.32,.32,.2,14),cap);cp.position.y=.75;g.add(cp);
    const lb=labelSprite('🧬 '+SP[k].n+' DNA','#1a7a4a');lb.position.y=1.9;g.add(lb);world.dnaVials.push({g,k,x,z,y:h+1.2});i++}
}
function updateDNA(time){
  const p=mode==='plane'?V(plane.x,plane.y,plane.z):mode==='sub'?V(sub.x,sub.y,sub.z):mode==='car'?V(car.x,car.y+1,car.z):V(me.x,me.y+1,me.z),reach=mode==='foot'?5:mode==='plane'?10:9;
  for(const v of world.dnaVials.slice()){v.g.rotation.y=time;v.g.position.y=v.y+Math.sin(time*2+v.x)*.2;
    if(Math.hypot(p.x-v.x,p.y-v.g.position.y,p.z-v.z)<reach){world.scene.remove(v.g);world.dnaVials.splice(world.dnaVials.indexOf(v),1);S.dna[v.k]=(S.dna[v.k]||0)+1;save();
      toast('🧬 You picked up '+SP[v.k].n+' DNA! It is in the DNA box on your truck. Mix it in the DNA Lab at your zoo!',5000)}}
}

/* ---------- ✅ catch them all: once you catch a kind of animal, it is gone from that place until you have caught every kind there ---------- */
function caughtList(c){return c&&S.caught&&S.caught[c.id]||[]}
function countable(c){return c.animals.map((a,i)=>c.id+':'+i).filter(k=>{const d=SP[k].def;return!d.bornOnly&&!d.mate&&!d.lagoon&&!d.always&&!d.gone})}
function caughtNow(ks){
  const c=world&&world.c;if(!c||c.kingdom||world.zoo||!CONT.includes(c))return;
  S.caught=S.caught||{};const got=S.caught[c.id]=S.caught[c.id]||[];
  const fresh=[...new Set(ks)].filter(k=>SP[k]&&SP[k].cont===c.id&&!got.includes(k)&&!SP[k].def.always);if(!fresh.length)return;got.push(...fresh);
  // the rest of that kind run away: you can't catch it here again until you've caught everything
  const held=new Set([...me.pack,...(world.asst?world.asst.pack:[])]);
  for(const a of world.animals.slice())if(fresh.includes(a.sp.k)&&a.state!=='caught'&&a.state!=='netted'&&!held.has(a)&&!a.lagoon){
    for(const h of world.animals)if(h.prey===a){h.state='wander';h.prey=null;h.t=3}removeAnimal(a)}
  const left=countable(c).filter(k=>!got.includes(k)).length;save();
  if(!left){S.caught[c.id]=[];S.wins=S.wins||{};S.wins[c.id]=(S.wins[c.id]||0)+1;S.coins+=20000;save();coins();
    setTimeout(()=>bigAlert('🏆','You caught them all!','Every kind of animal in <b>'+c.name+'</b> is caught! +20,000 coins. All the animals will come back next time you visit.',12000),800);return}
  setTimeout(()=>toast('✅ '+fresh.map(k=>SP[k].n).join(', ')+(fresh.length>1?' are':' is')+' caught! Gone from '+c.name+' until you catch every animal here. '+left+' kinds left to catch.',6500),3000)}

/* ---------- 🫐 juicy berries on the island trees, and Seb's made-up animals who are always there ---------- */
function addBerries(scene){
  const trees=world.berryTrees.slice().sort((p,q)=>Math.hypot(p.x,p.z)-Math.hypot(q.x,q.z)).slice(0,160);world.berryTrees=trees;
  const geo=new T.SphereGeometry(.24,10,8),cols=['#c8102e','#6a1b9a','#e8452a'];
  for(let ci=0;ci<3;ci++){const mat=new T.MeshStandardMaterial({color:cols[ci],emissive:cols[ci],emissiveIntensity:.25,roughness:.25}),list=[];
    for(const t of trees)for(let i=0;i<5;i++){const a=Math.random()*6.283,d=t.r*(.4+Math.random()*1.4);list.push(new T.Matrix4().makeTranslation(t.x+Math.sin(a)*d,t.top-.9-Math.random()*1.4,t.z+Math.cos(a)*d))}
    const im=new T.InstancedMesh(geo,mat,list.length);list.forEach((m,j)=>im.setMatrixAt(j,m));scene.add(im)}}
function updateSpecial(dt,time){
  // made-up animals live in their place at all times: if one is gone, another comes back
  world.alwaysT=(world.alwaysT||0)-dt;
  if(world.alwaysT<=0&&world.pool&&!world.c.kingdom){world.alwaysT=6;for(const k of world.pool)if(SP[k].def.always&&!world.animals.some(a=>a.sp.k===k&&a.state!=='caught'))spawnAnimal(false,SP[k])}
  // berry eaters walk to the trees and stretch up to eat the best berries at the top
  if(!world.berryTrees||!world.berryTrees.length)return;
  for(const a of world.animals){if(!a.sp.def.browse||a.state!=='wander')continue;
    if(a.berryT>0){a.berryT-=dt;a.vx=a.vz=0;a.graze=1;a.t=1;if(a.berryT<=0){a.graze=0;a.tree=null;a.berryWait=10+Math.random()*15}continue}
    if((a.berryWait=(a.berryWait||0)-dt)>0)continue;
    if(!a.tree){let best=null,bd=80;for(const t of world.berryTrees){const d=Math.hypot(t.x-a.x,t.z-a.z);if(d<bd){bd=d;best=t}}if(!best){a.berryWait=20;continue}a.tree=best}
    const t=a.tree,dx=t.x-a.x,dz=t.z-a.z,d=Math.hypot(dx,dz);
    if(d<t.r+a.m.rad+1.5){a.berryT=6+Math.random()*5;a.vx=a.vz=0}else{a.vx=dx/d*a.sp.s*.7;a.vz=dz/d*a.sp.s*.7;a.graze=0;a.t=1}}
}

/* ---------- 🧪 a healing potion in every place, guarded by animals: catch every guard to get it ---------- */
function buildPotion(scene,c){
  world.potion=null;if(c.kingdom||!CONT.includes(c)||(S.potionsGot||{})[c.id])return;
  let x,z,ok=false;for(let t=0;t<500&&!ok;t++){const a=Math.random()*6.283,d=70+Math.random()*90;x=Math.sin(a)*d;z=Math.cos(a)*d;
    if(Math.abs(x)>LIMIT-30||Math.abs(z)>LIMIT-30)continue;const h=H(x,z);if(world.sea?h>-3:inPond(x,z))continue; // out at sea it sits on a rock in the water, guarded by sea creatures
    ok=![...world.cols.values()].some(L=>L.some(q=>Math.hypot(q.x-x,q.z-z)<q.r+5))}
  if(!ok)return;
  const g=new T.Group(),y=world.sea?-1.6:H(x,z);g.position.set(x,y,z);scene.add(g);
  const glass=new T.MeshPhysicalMaterial({color:'#fff0fa',roughness:.05,transmission:.5,transparent:true,opacity:.55}),liq=new T.MeshStandardMaterial({color:'#ff3aa8',emissive:'#ff2a90',emissiveIntensity:1.4});
  const stone=new T.Mesh(new T.CylinderGeometry(1.4,1.7,1,16),NATURE.rockMat('#8a8478'));stone.position.y=.5;stone.castShadow=stone.receiveShadow=true;g.add(stone);
  const fl=new T.Group();fl.position.y=2.1;g.add(fl);
  fl.add(new T.Mesh(new T.SphereGeometry(.55,18,14),glass));const lq=new T.Mesh(new T.SphereGeometry(.45,18,14),liq);lq.position.y=-.05;fl.add(lq);
  const neck=new T.Mesh(new T.CylinderGeometry(.16,.2,.5,12),glass);neck.position.y=.65;fl.add(neck);const cork=new T.Mesh(new T.CylinderGeometry(.18,.15,.2,12),new T.MeshStandardMaterial({color:'#9a6a3a'}));cork.position.y=.95;fl.add(cork);
  const glow=new T.PointLight('#ff5ab8',2,12);glow.position.y=2.2;g.add(glow);
  // a shimmering shield keeps it safe while its guards are still free
  const field=new T.Mesh(new T.SphereGeometry(2.6,24,16),new T.MeshStandardMaterial({color:'#b8e0ff',emissive:'#6ab8ff',emissiveIntensity:.6,transparent:true,opacity:.28,depthWrite:false,side:T.DoubleSide}));field.position.y=1.8;g.add(field);
  const P=world.potion={g,fl,field,x,z,y,open:false,label:null,warnT:0};
  // the guards: the fiercest animals that live here (in Dino Zone, the dinosaurs)
  const n=c.id==='dino'?8:5,ok2=sp=>{const d=sp.def;return!d.unique&&!d.mate&&!d.bornOnly&&!d.lagoon&&!d.fly&&!d.soar&&livesAt(sp,x,z)};
  let cand=world.pool.map(k=>SP[k]).filter(ok2).sort(()=>Math.random()-.5);
  const fierce=sp=>sp.def.hunts||sp.def.chase||sp.def.home==='carnivore'?2:sp.def.plan==='theropod'||sp.def.heavy?1:0;
  cand.sort((a,b)=>fierce(b)-fierce(a));
  for(const sp of cand){if(world.animals.filter(a=>a.guard).length>=n)break;
    const before=world.animals.length;spawnAnimal(true,sp);let k=0;
    for(const a of world.animals.slice(before)){if(world.animals.filter(q=>q.guard).length>=n||++k>2){removeAnimal(a);continue}
      const an=Math.random()*6.283,d=5+Math.random()*7;a.x=x+Math.sin(an)*d;a.z=z+Math.cos(an)*d;a.guard=1}}
  setPotionLabel();
}
function potionGuards(){return world.animals.filter(a=>a.guard&&a.state!=='caught')}
function setPotionLabel(){const P=world.potion;if(!P)return;if(P.label)P.g.remove(P.label);const n=potionGuards().length;
  P.label=labelSprite(P.open?'🧪 Healing potion: grab it!':'🧪 Healing potion: catch its '+n+' guard'+(n>1?'s':''),P.open?'#a01a6a':'#5a2a7a');P.label.position.y=4.2;P.label.scale.multiplyScalar(1.4);P.g.add(P.label);P.shown=n}
function updatePotion(dt,time){
  const P=world.potion;P.fl.rotation.y=time;P.fl.position.y=2.1+Math.sin(time*2)*.15;
  const guards=potionGuards();
  // guards stay close and keep watch around the potion
  for(const a of guards)if(a.state==='wander'||a.state==='rest'){const dx=P.x-a.x,dz=P.z-a.z,d=Math.hypot(dx,dz);if(d>13){a.state='wander';a.vx=dx/d*a.sp.s*.9;a.vz=dz/d*a.sp.s*.9;a.graze=0;a.t=Math.max(a.t||0,.6)}}
  if(!P.open){P.field.material.opacity=.22+Math.sin(time*3)*.08;P.field.rotation.y=time*.3;
    if(!guards.length){P.open=true;P.g.remove(P.field);setPotionLabel();toast('🧪 You caught all the guards! The healing potion is free. Go and grab it!',6000)}
    else if(P.shown!==guards.length)setPotionLabel()}
  const p=mode==='plane'?V(plane.x,plane.y,plane.z):mode==='sub'?V(sub.x,sub.y,sub.z):mode==='car'?V(car.x,car.y+1,car.z):V(me.x,me.y+1,me.z),near=Math.hypot(p.x-P.x,p.z-P.z)<(mode==='foot'?4:8);
  if(near&&!P.open){if((P.warnT-=dt)<=0){P.warnT=6;toast('🛡️ The potion is protected! Catch all '+guards.length+' of its guards first.',4000)}}
  else if(near&&P.open){world.scene.remove(P.g);world.potion=null;S.potions=(S.potions||0)+1;S.potionsGot=S.potionsGot||{};S.potionsGot[world.c.id]=1;save();
    const got=CONT.filter(c=>S.potionsGot[c.id]).length;
    if(got>=CONT.length){S.coins+=50000;save();coins();bigAlert('🧪','Potion Master!','You found the healing potion in <b>every place in the world</b>! +50,000 coins',12000)}
    else toast('🧪 You got the healing potion from '+world.c.name+'! You have '+S.potions+'. When an animal is hurt, press 🧪 to heal it. ('+got+' of '+CONT.length+' places)',8000)}
}
// heal every hurt animal at once
function potionButton(el){let b=el.querySelector('.pot');
  if(!b){b=document.createElement('button');b.className='pot';b.style.cssText='margin-left:8px;border:0;border-radius:10px;background:#ff3aa8;color:#fff;font-weight:800;font-size:15px;padding:4px 10px;cursor:pointer';
    b.onclick=e=>{e.stopPropagation();useHealing()};el.appendChild(b)}
  b.style.display=S.potions>0?'':'none';b.textContent='🧪 Heal ('+(S.potions||0)+')'}
function useHealing(){const list=hurtAnimals();if(!list.length||!(S.potions>0))return;S.potions--;save();
  for(const a of list){a.state='wander';a.dead=0;a.t=2;a.m.g.rotation.z=0;if(a.icon)a.icon.visible=true;if(a.blood){world.scene.remove(a.blood);a.blood=null}
    for(const h of world.animals)if(h.prey===a){h.state='wander';h.prey=null;h.t=3}}
  toast('🧪 The healing potion made the '+[...new Set(list.map(a=>a.sp.n))].join(' and ')+' all better!'+(S.potions?' '+S.potions+' potion'+(S.potions>1?'s':'')+' left.':''),6000)}

/* ---------- worker trucks from the shop that follow you in a line ---------- */
function helperTruck(col,riders=0){
  const g=new T.Group(),paint=new T.MeshPhysicalMaterial({color:col,roughness:.35,clearcoat:.6}),dark=new T.MeshStandardMaterial({color:'#222',roughness:.8}),glass=new T.MeshStandardMaterial({color:'#2a3a48',roughness:.1,metalness:.4});
  const hay=new T.MeshStandardMaterial({color:'#e2c870',roughness:1}),slat=new T.MeshStandardMaterial({color:'#9a6a3a',roughness:.8});
  const B=(m,x,y,z,a,b,c)=>{const o=new T.Mesh(new T.BoxGeometry(a,b,c),m);o.position.set(x,y,z);o.castShadow=true;g.add(o);return o};
  B(paint,0,1.4,-2.6,2.3,1.9,1.8);B(glass,0,1.85,-3.52,2,.8,.05);B(dark,0,.75,0,2.4,.3,7.4);B(hay,0,.95,.9,2.2,.1,5);
  for(const x of[-1.12,1.12])for(const y of[1.2,1.6])B(slat,x,y,.9,.08,.22,5);for(const y of[1.2,1.6])B(slat,0,y,3.4,2.3,.22,.08);
  for(const[x,z]of[[-1.2,-2.5],[1.2,-2.5],[-1.2,2],[1.2,2]]){const w=new T.Mesh(new T.CylinderGeometry(.5,.5,.35,14),dark);w.rotation.z=Math.PI/2;w.position.set(x,.5,z);g.add(w)}
  const holds=[];for(let r=0;r<2;r++)for(const x of[-.55,.55]){const h=new T.Group();h.position.set(x,1,-.3+r*1.6);g.add(h);holds.push(h)}
  const d=ANIMALS.make(personSp('staff'));seat(d);d.g.position.set(-.5,1.25-.95*STAFF.s,-2.6);g.add(d.g);
  // workers riding along on the hay, ready to help
  for(let i=0;i<riders;i++){const w=ANIMALS.make(personSp(i%2?'security':'staff'));seat(w);w.g.position.set(i%2?.95:-.95,.95,-1+Math.floor(i/2)*1.4);w.g.rotation.y=i%2?-Math.PI/2:Math.PI/2;g.add(w.g)}
  g.scale.setScalar(TS*.85);return{g,holds};
}
function buildHelpers(scene){
  car.helpers=[];car.helperHolds=[];car.trail=[];if(car.amb&&car.amb.g.parent)car.amb.g.parent.remove(car.amb.g);car.amb=ambulanceModel();scene.add(car.amb.g);
  const n=Math.min(16,S.shop.helpers||0);if(!n)return;
  const cols=['#2f9a4a','#2a5bd7','#d8251f','#ff9a2a','#8a4ad8','#1aa8a8','#ff5fae','#c4843a'];
  const crew=S.shop.crew||0;for(let i=0;i<n;i++){const h=helperTruck(cols[i%cols.length],Math.min(6,Math.ceil(crew/n)));scene.add(h.g);car.helpers.push(h);car.helperHolds.push(...h.holds)}
  refreshCages();
}
function trailSpot(want){const t=car.trail||[];let d=0;for(let j=t.length-1;j>0;j--){d+=Math.hypot(t[j].x-t[j-1].x,t[j].z-t[j-1].z);if(d>=want)return t[j-1]}const b=V(Math.sin(car.yaw),0,Math.cos(car.yaw));return{x:car.x+b.x*want,z:car.z+b.z*want,yaw:car.yaw}}
function updateHelpers(){
  const t=car.trail=car.trail||[],last=t[t.length-1];
  if(!last||Math.hypot(car.x-last.x,car.z-last.z)>1){t.push({x:car.x,z:car.z,yaw:car.yaw});if(t.length>900)t.shift()}
  if(!car.helpers||!car.helpers.length)return;
  car.helpers.forEach((h,i)=>{const want=(i+1)*16;let d=0,p=null;
    for(let j=t.length-1;j>0;j--){d+=Math.hypot(t[j].x-t[j-1].x,t[j].z-t[j-1].z);if(d>=want){p=t[j-1];break}}
    if(!p){const b=V(Math.sin(car.yaw),0,Math.cos(car.yaw));p={x:car.x+b.x*want,z:car.z+b.z*want,yaw:car.yaw}}
    h.g.position.set(p.x,HW(p.x,p.z),p.z);h.g.rotation.y=p.yaw;h.g.visible=mode!=='plane'||true});
}

function sp0Unique(sp){return!!(sp&&sp.def.unique&&(owns(sp.k)||world.animals.some(a=>a.sp===sp)))}

/* ---------- 🦖 Dino Kingdom: your own giant dinosaur park next door, with giant gates ---------- */
const KINGDOM={id:'kingdom',name:'🦖 Dino Kingdom',place:'Your own giant dinosaur park',hab:'dino',kingdom:1,deco:['🦖','🌋','🦕'],animals:[]};
// every dinosaur you own moves out of the zoo and into the Kingdom
function transferDinos(){
  S.park=S.park||[];let n=0;const isDino=an=>SP[an.k]&&SP[an.k].cont==='dino';
  for(const list of[S.cages,S.holding,...S.areas.map(a=>a.animals),...S.areas.map(a=>a.barn||[])])for(const an of list.slice())if(isDino(an)&&!(list===S.cages&&SP[an.k].def.unique)){list.splice(list.indexOf(an),1);delete an.pen;S.park.push(an);n++}
  save();return n}
const GATE_Z=LIMIT-45;
function buildKingdom(scene){
  const wood=NATURE.barkMat(false),stone=NATURE.rockMat('#6a6458'),iron=new T.MeshStandardMaterial({color:'#2a2c30',metalness:.6,roughness:.4});
  const add=(geo,m,x,y,z,ry=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.rotation.y=ry;o.castShadow=o.receiveShadow=true;scene.add(o);return o};
  const y0=H(0,GATE_Z),gw=10,Ht=24;
  // two giant log pillars with burning torches, a beam and a big sign
  for(const sd of[-1,1]){add(new T.CylinderGeometry(1.6,2,Ht+4,14),wood,sd*(gw+2),y0+(Ht+4)/2-1,GATE_Z);
    const fire=add(new T.ConeGeometry(.9,2.6,10),new T.MeshBasicMaterial({color:'#ff8a1a'}),sd*(gw+2),y0+Ht+4,GATE_Z);fire.userData.fire=1;(world.fires=world.fires||[]).push(fire);
    const pl=new T.PointLight('#ff9a3a',2,40);pl.position.set(sd*(gw+2),y0+Ht+3,GATE_Z+2);scene.add(pl)}
  add(new T.BoxGeometry(gw*2+8,2.2,2.2),wood,0,y0+Ht-1,GATE_Z);
  const [c,g]=NATURE.canvas(1024,256);g.fillStyle='#3a1a0a';g.fillRect(0,0,1024,256);g.strokeStyle='#ffb43a';g.lineWidth=14;g.strokeRect(14,14,996,228);
  g.fillStyle='#ffcf5a';g.textAlign='center';g.textBaseline='middle';g.font='bold 130px "Lilita One","Arial Black",sans-serif';g.fillText('🦖 DINO KINGDOM',512,128);
  const sign=add(new T.PlaneGeometry(gw*2+4,6),new T.MeshStandardMaterial({map:NATURE.toTex(c,true),roughness:.7}),0,y0+Ht+3.2,GATE_Z+1.2);
  const back=sign.clone();back.rotation.y=Math.PI;back.position.z=GATE_Z-1.2;scene.add(back);
  // the giant doors swing open when you drive up
  world.gateDoors=[-1,1].map(sd=>{const pv=new T.Group();pv.position.set(sd*gw,y0,GATE_Z);scene.add(pv);
    const d=new T.Mesh(new T.BoxGeometry(gw,Ht-3,.8),wood);d.position.set(-sd*gw/2,(Ht-3)/2,0);d.castShadow=true;pv.add(d);
    for(const y of[3,Ht/2,Ht-6]){const b=new T.Mesh(new T.BoxGeometry(gw,.6,1),iron);b.position.set(-sd*gw/2,y,0);pv.add(b)}pv.userData.sd=sd;return pv});
  // a tall wall right across the park, with the gate in the middle
  const walls=[],posts=[];for(let x=-LIMIT-20;x<=LIMIT+20;x+=6){if(Math.abs(x)<gw+4)continue;const h=H(x,GATE_Z);const gm=new T.BoxGeometry(6.2,16,2.4);gm.translate(x,h+7,GATE_Z);walls.push(gm);addCol({x,z:GATE_Z,r:3.2})}
  add(NATURE.merge(walls),stone,0,0,0);
  // an electric fence all the way round: tall posts and humming wires
  const wires=[];const ring=LIMIT-2;for(const[ax,az,bx,bz]of[[-ring,-ring,ring,-ring],[ring,-ring,ring,ring],[ring,ring,-ring,ring],[-ring,ring,-ring,-ring]]){
    const L=Math.hypot(bx-ax,bz-az);for(let t=0;t<=L;t+=10){const x=ax+(bx-ax)*t/L,z=az+(bz-az)*t/L,h=H(x,z);const pg=new T.BoxGeometry(.6,13,.6);pg.translate(x,h+6.5,z);posts.push(pg)}
    for(let t=0;t<L;t+=10){const x0=ax+(bx-ax)*t/L,z0=az+(bz-az)*t/L,x1=ax+(bx-ax)*Math.min(L,t+10)/L,z1=az+(bz-az)*Math.min(L,t+10)/L,ln=Math.hypot(x1-x0,z1-z0),hh=(H(x0,z0)+H(x1,z1))/2;
      for(let y=2;y<=12;y+=2.5){const wg=new T.BoxGeometry(ln,.07,.07);wg.rotateY(-Math.atan2(z1-z0,x1-x0));wg.translate((x0+x1)/2,hh+y,(z0+z1)/2);wires.push(wg)}}}
  add(NATURE.merge(posts),iron,0,0,0);add(NATURE.merge(wires),new T.MeshStandardMaterial({color:'#c8ccd0',metalness:.8,roughness:.3,emissive:'#3a6aff',emissiveIntensity:.25}),0,0,0);
  buildPaddocks(scene);buildLagoon(scene);buildHatchery(scene);
  // visitors stand outside every paddock to see Blue and the others
  world.visitors=world.visitors||[];let vi=0;for(const q of world.paddocks)for(let i=0;i<6;i++){const x=q.x-15+i*6,z=q.z+q.s/2+10+(i%2)*2,v=ANIMALS.make(personSp(vi++%LOOKS.length));v.g.position.set(x,H(x,z),z);v.g.rotation.y=Math.PI;scene.add(v.g);world.visitors.push({inst:v,y:H(x,z),ph:Math.random()*6})}
  // security guards stand at the gate and at every paddock door
  world.guards=[];if((S.shop.workers||0)>0||(S.shop.crew||0)>0){const spots=[[-gw-5,GATE_Z+5],[gw+5,GATE_Z+5],...world.paddocks.flatMap(q=>[[q.x-8,q.z+q.s/2+5],[q.x+8,q.z+q.s/2+5]])];
    for(const[x,z]of spots){const gd=ANIMALS.make(personSp('security'));gd.g.position.set(x,H(x,z),z);gd.g.rotation.y=0;scene.add(gd.g);world.guards.push(gd)}}
  // you start just outside the gates
  car.x=0;car.z=LIMIT-15;car.yaw=0;me.x=car.x;me.z=car.z;
  // your dinosaurs roam free inside
  const r=rng(77);for(const an of(S.park||[]).slice(0,140)){const sp=SP[an.k];if(!sp)continue;let x,z,t=0;
    do{x=(r()-.5)*2*(LIMIT-25);z=-LIMIT+25+r()*(GATE_Z-30+LIMIT-25);t++}while(t<80&&world.ponds.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+(p.lagoon?14:2)));
    const m=ANIMALS.make(sp);scene.add(m.g);const icon=makeIcon();m.g.add(icon);icon.position.y=m.h+.7;
    const pen=world.paddocks.find(q=>q.n===sp.n);if(pen){x=pen.x+(r()-.5)*pen.s*.5;z=pen.z+(r()-.5)*pen.s*.5}else while(world.paddocks.some(q=>inPaddock(q,x,z,6))){x=(r()-.5)*2*(LIMIT-25);z=-LIMIT+25+r()*(GATE_Z-30+LIMIT-25)}
    world.animals.push({sp,own:an,pen,x,z,ox:0,oz:0,vx:0,vz:0,yaw:r()*6.3,t:r()*3,state:'wander',stam:1,tired:0,alt:0,graze:0,m,icon,far:false,grp:null})}
  const tick0=world.tick;world.tick=(dt,time)=>{if(tick0)tick0(dt,time);
    const px=mode==='car'?car.x:me.x,pz=mode==='car'?car.z:me.z,near=Math.hypot(px,pz-GATE_Z)<45;
    for(const d of world.gateDoors){const want=near?d.userData.sd*1.35:0;d.rotation.y+=(want-d.rotation.y)*Math.min(1,dt*1.2)}
    for(const gd of world.guards||[])ANIMALS.animate(gd,dt,0,time,{});
    for(const v of world.visitors||[])ANIMALS.animate(v.inst,dt,0,time,{});updateWalkers(dt,time);world.shake=Math.max(0,(world.shake||0)-dt*1.2);
    const LD=world.lagoonDome;if(LD){const nr=Math.hypot(px-LD.x,pz-(LD.z+LD.R))<28;LD.open+=((nr?1:0)-LD.open)*Math.min(1,dt*2.5);for(const d of LD.doors){const{sd,w}=d.userData;d.position.x=sd*(w/2+LD.open*w*.95)}}
    for(const d of world.padDoors||[]){const near=Math.hypot(px-d.x0,pz-(d.q.z+d.q.s/2))<30||inPaddock(d.q,px,pz,0);d.open+=((near?1:0)-d.open)*Math.min(1,dt*1.5);d.g.position.x=d.x0+d.open*(d.gw+1)}
    for(const f of world.fires||[])f.scale.set(1+Math.sin(time*13+f.position.x)*.15,1+Math.sin(time*17)*.2,1)};
}

// each famous dinosaur's own paddock, built like the ones in the films
const PADDOCKS=[{n:'Blue',x:-170,z:-170,s:46,kind:'raptor',title:'RAPTOR PADDOCK',sub:'Home of Blue'},
  {n:'Rexy',x:150,z:-160,s:84,kind:'rex',title:'T-REX PADDOCK',sub:'Danger! 10,000 volts'},
  {n:'Indominus Rex',x:-160,z:40,s:92,kind:'wall',title:'INDOMINUS REX',sub:'Paddock 11 · Keep out'},
  {n:'Indoraptor',x:170,z:60,s:46,kind:'cage',title:'INDORAPTOR',sub:'Top secret cage'}];
function inPaddock(q,x,z,m=0){return Math.abs(x-q.x)<q.s/2+m&&Math.abs(z-q.z)<q.s/2+m}
function buildPaddocks(scene){
  world.paddocks=[];world.padDoors=[];const owned=new Set((S.park||[]).map(an=>SP[an.k]&&SP[an.k].n));
  const concrete=new T.MeshStandardMaterial({color:'#8a8a84',roughness:.9}),iron=new T.MeshStandardMaterial({color:'#2a2c30',metalness:.6,roughness:.4}),yellow=new T.MeshStandardMaterial({color:'#e8b820',roughness:.6});
  const wire=new T.MeshStandardMaterial({color:'#c8ccd0',metalness:.8,roughness:.3,emissive:'#3a6aff',emissiveIntensity:.3}),glass=new T.MeshPhysicalMaterial({color:'#a8d0e0',roughness:.05,transparent:true,opacity:.35});
  for(const q of PADDOCKS){world.paddocks.push(q);const h=q.s/2,lists={c:[],i:[],w:[],y:[]};
    const bx=(L,a,b,c,x,y,z,ry=0)=>{const g=new T.BoxGeometry(a,b,c);if(ry)g.rotateY(ry);g.translate(x,y,z);L.push(g)};
    const Ht=q.kind==='wall'?16:q.kind==='raptor'?9:q.kind==='cage'?11:13;
    const sides=[[q.x-h,q.z-h,q.x+h,q.z-h],[q.x+h,q.z-h,q.x+h,q.z+h],[q.x+h,q.z+h,q.x-h,q.z+h],[q.x-h,q.z+h,q.x-h,q.z-h]];
    for(const[ax,az,bxx,bz]of sides){const L=Math.hypot(bxx-ax,bz-az),ry=-Math.atan2(bz-az,bxx-ax),gy=H((ax+bxx)/2,(az+bz)/2);
      const gwd=q.kind==='raptor'||q.kind==='cage'?10:18;for(let t=0;t<=L;t+=3){const x=ax+(bxx-ax)*t/L,z=az+(bz-az)*t/L;if(Math.abs(z-(q.z+h))<1&&Math.abs(x-q.x)<gwd/2+1)continue;addCol({x,z,r:1.8})}
      if(q.kind==='rex'){for(let t=0;t<=L;t+=8){const x=ax+(bxx-ax)*t/L,z=az+(bz-az)*t/L;bx(lists.i,.8,Ht,.8,x,H(x,z)+Ht/2,z)}
        for(let y=2;y<=Ht-1;y+=2)bx(lists.w,L,.12,.12,(ax+bxx)/2,gy+y,(az+bz)/2,ry)}
      else if(q.kind==='cage'){bx(lists.c,L,1.2,1,(ax+bxx)/2,gy+.6,(az+bz)/2,ry);for(let t=0;t<=L;t+=.9){const x=ax+(bxx-ax)*t/L,z=az+(bz-az)*t/L;bx(lists.i,.14,Ht,.14,x,H(x,z)+Ht/2,z)}}
      else{bx(lists.c,L+1.6,Ht,1.6,(ax+bxx)/2,gy+Ht/2,(az+bz)/2,ry);
        // a walkway with yellow railings along the top, so keepers can watch from above
        if(q.kind==='raptor'){const nx=Math.sin(-ry)*0,o=V(-(bz-az),0,bxx-ax).normalize().multiplyScalar(-1.6);bx(lists.c,L+3,.3,2.2,(ax+bxx)/2+o.x,gy+Ht-1.5,(az+bz)/2+o.z,ry);bx(lists.y,L+3,.1,.1,(ax+bxx)/2+o.x*1.6,gy+Ht-.4,(az+bz)/2+o.z*1.6,ry)}
        // the Indominus paddock has a glass viewing room on top
        if(q.kind==='wall'&&az===q.z+h)bx(lists.y,L*.3,3,4,(ax+bxx)/2,gy+Ht+1.5,(az+bz)/2,ry)}}
    if(q.kind==='cage'){const gy=H(q.x,q.z);bx(lists.i,q.s,.3,q.s,q.x,gy+Ht,q.z);for(let t=-h;t<=h;t+=3)bx(lists.i,q.s,.18,.18,q.x,gy+Ht+.1,q.z+t)}
    // big doors on the side facing the gate, with a sign above
    const gz=q.z+h,gy=H(q.x,gz),gw=q.kind==='raptor'||q.kind==='cage'?10:18;
    // a big sliding door: it slides open when you drive up to it
    {const dg=new T.Group();dg.position.set(q.x,gy,gz+1);scene.add(dg);const dm=new T.Mesh(new T.BoxGeometry(gw,Ht-1,1.2),iron);dm.position.y=(Ht-1)/2;dm.castShadow=true;dg.add(dm);
      for(const y of[2,Ht/2,Ht-3]){const st=new T.Mesh(new T.BoxGeometry(gw,.5,1.3),yellow);st.position.y=y;dg.add(st)}world.padDoors.push({g:dg,q,x0:q.x,gw,open:0})}
    for(const[L,m]of[[lists.c,concrete],[lists.i,iron],[lists.w,wire],[lists.y,yellow]])if(L.length){const o=new T.Mesh(NATURE.merge(L),m);o.castShadow=o.receiveShadow=true;scene.add(o)}
    if(q.kind==='wall'){const gw2=new T.Mesh(new T.BoxGeometry(q.s*.3-.4,2.6,3.6),glass);gw2.position.set(q.x,H(q.x,gz)+Ht+1.6,gz);scene.add(gw2)}
    const [c,g]=NATURE.canvas(1024,256);g.fillStyle=q.kind==='rex'||q.kind==='wall'?'#7a1a10':'#1a1a20';g.fillRect(0,0,1024,256);g.strokeStyle='#e8b820';g.lineWidth=14;g.strokeRect(12,12,1000,232);
    g.fillStyle='#ffcf5a';g.textAlign='center';g.textBaseline='middle';g.font='bold 96px "Lilita One","Arial Black",sans-serif';g.fillText(q.title,512,100);g.font='bold 52px Nunito,sans-serif';g.fillStyle='#fff';g.fillText(owned.has(q.n)?q.sub:'Empty · bring '+q.n+' here!',512,190);
    const sm=new T.MeshStandardMaterial({map:NATURE.toTex(c,true),roughness:.7}),sg=new T.Mesh(new T.PlaneGeometry(14,3.5),sm);sg.position.set(q.x,gy+Ht+(q.kind==='wall'?5:2.5),gz+1.8);scene.add(sg)}
}

// drive Blue (or another famous dinosaur) into its own paddock and press G to let it out
function paddockAt(x,z){return(world.paddocks||[]).find(q=>inPaddock(q,x,z,10))}
function paddockDrop(){
  const px=mode==='car'?car.x:me.x,pz=mode==='car'?car.z:me.z,q=paddockAt(px,pz);if(!q)return false;
  const c=S.cages.find(c=>SP[c.k].n===q.n);
  if(!c){toast(world.animals.some(a=>a.sp.n===q.n)?'🦖 '+q.n+' already lives here!':'🦖 This is '+q.n+"'s paddock. Catch "+q.n+' in the Dino Zone and bring '+(q.n==='Blue'?'her':'it')+' here in your truck!',6000);return true}
  S.cages.splice(S.cages.indexOf(c),1);delete c.pen;(S.park=S.park||[]).push(c);save();refreshCages();
  const sp=SP[c.k];if(!ANIMALS.isBuilt(sp))ANIMALS.species(sp);const m=ANIMALS.make(sp);world.scene.add(m.g);const icon=makeIcon();m.g.add(icon);icon.position.y=m.h+.7;
  world.animals.push({sp,own:c,pen:q,x:q.x,z:q.z-q.s*.2,ox:0,oz:0,vx:0,vz:0,yaw:0,t:1,state:'wander',stam:1,tired:0,alt:0,graze:0,m,icon,far:false,grp:null});
  bigAlert('🦖','Welcome home, '+q.n+'!',q.n+' is in the '+q.title.toLowerCase().replace(/^./,m=>m.toUpperCase())+' now.',7000);return true}
function paddockHint(){if(!world||!world.c.kingdom)return'';const px=mode==='car'?car.x:me.x,pz=mode==='car'?car.z:me.z,q=paddockAt(px,pz);if(!q)return'';
  return S.cages.some(c=>SP[c.k].n===q.n)?'Press <b>G</b> to let '+q.n+' out into '+(q.n==='Blue'?'her':'its')+' paddock':'🦖 '+q.title+(world.animals.some(a=>a.sp.n===q.n)?'':' · bring '+q.n+' here in your truck')}

// 🌊 the Sea Dome: a giant glass dome full of pure water, with a walkway into the middle to watch the sea giants
function buildLagoon(scene){
  const L=world.ponds.find(p=>p.lagoon);if(!L)return;const R=L.r+4;
  for(const w of world.waters)if(Math.abs(w.position.x-L.x)<1&&Math.abs(w.position.z-L.z)<1)w.visible=false;
  const wm=new T.MeshPhysicalMaterial({color:'#1a8ad8',transparent:true,opacity:.3,roughness:.1,side:T.DoubleSide,depthWrite:false});
  const bubble=new T.Mesh(new T.SphereGeometry(R-.6,48,24,0,Math.PI*2,0,Math.PI/2),wm);bubble.position.set(L.x,L.lvl,L.z);bubble.renderOrder=1;scene.add(bubble);
  const pit=new T.Mesh(new T.CylinderGeometry(R-.6,R-.6,16,48,1,true),wm);pit.position.set(L.x,L.lvl-8,L.z);pit.renderOrder=1;scene.add(pit);
  const floor=new T.Mesh(new T.CircleGeometry(R,48),new T.MeshStandardMaterial({color:'#3aa0b8',roughness:1}));floor.rotation.x=-Math.PI/2;floor.position.set(L.x,L.lvl-15.5,L.z);scene.add(floor);
  const dg=new T.Group();dg.position.set(L.x,L.lvl,L.z);scene.add(dg);world.lagoonDome={doors:buildDome(dg,R),x:L.x,z:L.z,R,open:0};
  const da=doorAng(R);for(let a=0;a<Math.PI*2;a+=1.8/R){const d=Math.atan2(Math.sin(a),Math.cos(a));if(Math.abs(d)<da)continue;addCol({x:L.x+Math.sin(a)*R,z:L.z+Math.cos(a)*R,r:1})}
  // the walkway: from the door to a round viewing platform in the middle, with glass sides
  const deckY=L.lvl+.6,wood=new T.MeshStandardMaterial({color:'#b8a07a',roughness:.85}),glass=new T.MeshPhysicalMaterial({color:'#cfefff',roughness:.05,transparent:true,opacity:.25,side:T.DoubleSide});
  const z0=L.z+12,z1=L.z+R+2,wW=7;world.walk={x:L.x,z0:L.z,z1,w:wW/2+.2,cx:L.x,cz:L.z,cr:13,y:deckY};
  const deck=new T.Mesh(new T.BoxGeometry(wW,.5,z1-z0),wood);deck.position.set(L.x,deckY-.25,(z0+z1)/2);deck.receiveShadow=true;scene.add(deck);
  const plat=new T.Mesh(new T.CylinderGeometry(13,13,.5,40),wood);plat.position.set(L.x,deckY-.25,L.z);plat.receiveShadow=true;scene.add(plat);
  const tg=new T.CylinderGeometry(wW/2+.3,wW/2+.3,z1-z0,32,1,true,-Math.PI/2,Math.PI);tg.rotateX(Math.PI/2);const tun=new T.Mesh(tg,glass);tun.position.set(L.x,deckY,(z0+z1)/2);tun.renderOrder=4;scene.add(tun);
  const view=new T.Mesh(new T.SphereGeometry(13.2,40,20,0,Math.PI*2,0,Math.PI/2),glass);view.position.set(L.x,deckY,L.z);view.renderOrder=4;scene.add(view);
  const rib=new T.MeshStandardMaterial({color:'#d8dde2',metalness:.6,roughness:.3});for(let z=z0;z<=z1;z+=6){const rg=new T.TorusGeometry(wW/2+.35,.12,6,24,Math.PI);const rb=new T.Mesh(rg,rib);rb.position.set(L.x,deckY,z);scene.add(rb)}
  // a sign above the door
  const [c,g]=NATURE.canvas(1024,256);g.fillStyle='#0a3a6a';g.fillRect(0,0,1024,256);g.strokeStyle='#ffcf3a';g.lineWidth=14;g.strokeRect(12,12,1000,232);
  g.fillStyle='#ffcf3a';g.textAlign='center';g.textBaseline='middle';g.font='bold 104px "Lilita One","Arial Black",sans-serif';g.fillText('🌊 THE SEA DOME',512,100);g.font='bold 50px Nunito,sans-serif';g.fillStyle='#fff';g.fillText('The biggest sea giants that ever lived!',512,192);
  const sg=new T.Mesh(new T.PlaneGeometry(22,5.5),new T.MeshStandardMaterial({map:NATURE.toTex(c,true),roughness:.7}));sg.position.set(L.x,deckY+20,L.z+R+.5);scene.add(sg);
  // visitors walking along the walkway and looking at the sea giants
  world.walkers=[];for(let i=0;i<18;i++){const v=ANIMALS.make(personSp(i%LOOKS.length));scene.add(v.g);world.walkers.push({inst:v,t:Math.random(),dir:Math.random()<.5?1:-1,side:(Math.random()-.5)*4,spd:.02+Math.random()*.02,stop:0})}
  // the sea giants
  const r=rng(31);for(const k of Object.keys(SP).filter(k=>SP[k].def.lagoon)){const sp=SP[k],n=sp.def.herd?sp.def.herd[0]:1;if(!ANIMALS.isBuilt(sp))ANIMALS.species(sp);
    for(let i=0;i<n;i++){const a2=r()*6.28,d=25+r()*(L.r*.55),x=L.x+Math.sin(a2)*d,z=L.z+Math.cos(a2)*d,m=ANIMALS.make(sp);scene.add(m.g);
      if(sp.def.len&&m.len){const f=sp.def.len/m.len;m.inner.scale.multiplyScalar(f);m.h*=f;m.len*=f;m.rad*=f}
      const icon=makeIcon();m.g.add(icon);icon.position.y=m.h+.7;
      world.animals.push({sp,x,z,ox:0,oz:0,vx:0,vz:0,yaw:r()*6.3,t:r()*3,state:'wander',stam:1,tired:0,alt:0,graze:0,m,icon,far:false,grp:null,lagoon:1})}}
}
function updateWalkers(dt,time){const W=world.walk;if(!W)return;
  for(const v of world.walkers||[]){if(v.stop>0){v.stop-=dt;ANIMALS.animate(v.inst,dt,0,time,{look:1})}else{v.t+=v.dir*v.spd*dt;if(v.t>1||v.t<0){v.dir*=-1;v.t=clamp(v.t,0,1)}if(Math.random()<dt*.15)v.stop=2+Math.random()*4;ANIMALS.animate(v.inst,dt,1.2,time,{})}
    const z=W.z1-2-(W.z1-2-W.z0)*v.t,x=W.x+v.side*(z<W.cz+W.cr?2.5:1);v.inst.g.position.set(x,W.y,z);v.inst.g.rotation.y=v.stop>0?Math.PI/2*Math.sign(v.side||1):v.dir>0?Math.PI:0}}

/* ---------- 🚑 saving hurt animals: a red arrow points to them, get there in time and press F ---------- */
const HURT_T=40;
function hurtAnimals(){return world.animals.filter(a=>a.state==='caught'&&(a.dead||0)<HURT_T)}
function hurtNear(){if(mode!=='foot')return null;return hurtAnimals().find(a=>Math.hypot(a.x-me.x,a.z-me.z)<a.m.rad+5)||null}
function rescueHurt(){
  const a=hurtNear();if(!a)return false;
  if(smallUsed()>=CAGES){toast('Your truck cages are full! Empty them at the zoo, then come back.');return true}
  S.cages.push({uid:S.uid++,k:a.sp.k,hurt:1,h:[[Date.now(),'was saved by you after being hurt in a hunt']]});S.coins+=100;save();coins();refreshCages();
  for(const h of world.animals)if(h.prey===a){h.state='wander';h.prey=null;h.t=3}
  removeAnimal(a);caughtNow([a.sp.k]);toast('🚑 You saved the hurt '+a.sp.n+'! It is in your truck. Take it to the 🩺 Animal Doctor at the zoo to make it better. +100 coins',7000);return true}
// the red arrow at the top of the screen pointing to the nearest hurt animal
function hurtIndicator(){
  let el=document.getElementById('hurtInd');
  if(!el){el=document.createElement('div');el.id='hurtInd';el.style.cssText='position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:30;background:#b01010;color:#fff;font-weight:800;font-size:16px;padding:6px 14px;border-radius:14px;box-shadow:0 4px 12px rgba(0,0,0,.35);display:flex;gap:10px;align-items:center;pointer-events:none';
    el.innerHTML='<span class="ar" style="display:inline-block;font-size:22px">⬆</span><span class="tx"></span>';document.body.appendChild(el)}
  const list=curView==='drive'&&safari.running&&world&&!world.zoo?hurtAnimals():[];
  if(!list.length){el.style.display='none';return}
  potionButton(el);
  const px=mode==='car'?car.x:me.x,pz=mode==='car'?car.z:me.z,a=list.sort((p,q)=>Math.hypot(p.x-px,p.z-pz)-Math.hypot(q.x-px,q.z-pz))[0];
  const f=V(0,0,-1).applyQuaternion(cam.quaternion),rel=Math.atan2(a.x-px,a.z-pz)-Math.atan2(f.x,f.z),d=Math.round(Math.hypot(a.x-px,a.z-pz));
  el.style.display='flex';el.querySelector('.ar').style.transform='rotate('+(-rel)+'rad)';
  el.querySelector('.tx').textContent='🩸 A '+a.sp.n+' is hurt! '+d+' m · '+Math.ceil(HURT_T-(a.dead||0))+' s left to save it'}

/* ---------- 🚑 the ambulance: 50 vets drive with you and race to save hurt animals ---------- */
function ambulanceModel(){
  const g=new T.Group(),white=new T.MeshPhysicalMaterial({color:'#f4f6f8',roughness:.35,clearcoat:.6}),red=new T.MeshStandardMaterial({color:'#d81e1e',roughness:.5}),dark=new T.MeshStandardMaterial({color:'#222',roughness:.8}),glass=new T.MeshStandardMaterial({color:'#2a3a48',roughness:.2});
  const B=(m,x,y,z,a,b,c)=>{const o=new T.Mesh(new T.BoxGeometry(a,b,c),m);o.position.set(x,y,z);o.castShadow=true;g.add(o);return o};
  B(white,0,1.35,-2.5,2.3,1.7,1.8);B(glass,0,1.75,-3.42,2,.7,.05);B(white,0,1.7,1,2.5,2.6,5.2);B(red,0,1.15,1,2.52,.3,5.22);B(dark,0,.65,0,2.4,.3,7.4);
  const [c,cg]=NATURE.canvas(128,128);cg.fillStyle='#fff';cg.fillRect(0,0,128,128);cg.fillStyle='#d81e1e';cg.fillRect(44,14,40,100);cg.fillRect(14,44,100,40);
  const cm=new T.MeshStandardMaterial({map:NATURE.toTex(c,true),roughness:.5});
  for(const[x,z,ry]of[[1.27,1,Math.PI/2],[-1.27,1,-Math.PI/2],[0,3.62,0]]){const p=new T.Mesh(new T.PlaneGeometry(1.5,1.5),cm);p.position.set(x,2.1,z);p.rotation.y=ry;g.add(p)}
  for(const[x,z]of[[-1.15,-2.5],[1.15,-2.5],[-1.15,2.3],[1.15,2.3]]){const w=new T.Mesh(new T.CylinderGeometry(.5,.5,.35,14),dark);w.rotation.z=Math.PI/2;w.position.set(x,.5,z);g.add(w)}
  // flashing lights on the roof
  const lights=[['#ff2020',-.5],['#2050ff',.5]].map(([col,x])=>{const m=new T.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:0});const o=new T.Mesh(new T.BoxGeometry(.7,.25,.4),m);o.position.set(x,2.35,-2.6);g.add(o);return m});
  const sg=new T.Mesh(new T.PlaneGeometry(2.2,.5),new T.MeshStandardMaterial({map:signTextureLite('🚑 50 VETS'),roughness:.6}));sg.position.set(0,2.45,3.62);g.add(sg);
  g.scale.setScalar(TS*.85);return{g,lights,x:car.x,z:car.z+40,yaw:car.yaw,job:null}}
function signTextureLite(t){const[c,g]=NATURE.canvas(256,64);g.fillStyle='#d81e1e';g.fillRect(0,0,256,64);g.fillStyle='#fff';g.font='bold 40px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(t,128,34);return NATURE.toTex(c,true)}
function updateAmbulance(dt,time){
  const A=car.amb;if(!A||!world)return;const px=mode==='car'?car.x:me.x,pz=mode==='car'?car.z:me.z;
  if(!A.job&&!world.zoo){const h=hurtAnimals().filter(a=>!a.ambTaken&&Math.hypot(a.x-px,a.z-pz)<220).sort((p,q)=>Math.hypot(p.x-px,p.z-pz)-Math.hypot(q.x-px,q.z-pz))[0];
    if(h){A.job={a:h,ph:'go'};h.ambTaken=1;toast('🚑 Nee-naw! Your 50 vets are racing to save the hurt '+h.sp.n+'!',5000)}}
  const drive=(tx,tz,spd)=>{const dx=tx-A.x,dz=tz-A.z,d=Math.hypot(dx,dz);if(d>.5){const st=Math.min(d,spd*dt);A.x+=dx/d*st;A.z+=dz/d*st;A.yaw=Math.atan2(-dx,-dz)}return d};
  const on=!!A.job;for(const[i,m]of A.lights.entries())m.emissiveIntensity=on?(Math.sin(time*14+i*Math.PI)>0?3:0):0;
  if(A.job){const j=A.job,a=j.a;
    if(j.ph==='go'){if(!world.animals.includes(a)||a.state!=='caught'||a.dead>=HURT_T)j.ph='back';else if(drive(a.x+3,a.z+3,24)<a.m.rad+3){j.ph='load';j.t=2.5}}
    else if(j.ph==='load'){j.t-=dt;if(j.t<=0){if(world.animals.includes(a)&&a.dead<HURT_T){
        S.holding.push({uid:S.uid++,k:a.sp.k,h:[[Date.now(),'was saved by your vets and made better at the Animal Doctor']]});S.coins+=100;save();coins();
        for(const h of world.animals)if(h.prey===a){h.state='wander';h.prey=null;h.t=3}removeAnimal(a);
        toast('🚑 Your vets saved the hurt '+a.sp.n+'! It is on its way to the Animal Doctor at your zoo to get better. +100 coins',7000)}j.ph='back'}}
    else{const p=trailSpot(((car.helpers||[]).length+1)*16);if(drive(p.x,p.z,26)<5)A.job=null}}
  else{const p=trailSpot(((car.helpers||[]).length+1)*16);A.x=p.x;A.z=p.z;A.yaw=p.yaw}
  A.g.position.set(A.x,HW(A.x,A.z),A.z);A.g.rotation.y=A.yaw;A.g.visible=!world.c.kingdom||true}

/* ---------- 🦴 bones: what is left after an animal has died and been eaten ---------- */
function leaveBones(a){
  const g=new T.Group(),bm=new T.MeshStandardMaterial({color:'#e8dfc8',roughness:.7}),L=Math.max(1,a.m.len),h=Math.max(.6,a.m.h),r=L*.035+.03;
  const sp=new T.Mesh(new T.CylinderGeometry(r,r*.6,L*.85,8),bm);sp.rotation.x=Math.PI/2;sp.position.y=r;g.add(sp);
  for(let i=0;i<7;i++){const rr=h*.22*(1-Math.abs(i-2)*.08);const rib=new T.Mesh(new T.TorusGeometry(rr,r*.35,6,14,Math.PI*.95),bm);rib.position.set(0,r,L*(.18-i*.055));rib.rotation.set(0,Math.PI/2,-Math.PI/2+(Math.random()-.5)*.3);g.add(rib)}
  const sk=new T.Mesh(new T.SphereGeometry(h*.14,12,10),bm);sk.scale.set(1,.8,1.6);sk.position.set(.1,h*.1,L*.48);g.add(sk);
  for(const s of[-1,1])for(const z of[.25,-.25]){const lb=new T.Mesh(new T.CylinderGeometry(r*.6,r*.5,h*.6,6),bm);lb.rotation.set(Math.PI/2,0,(Math.random()-.5)*1.2);lb.position.set(s*h*.3+(Math.random()-.5)*.3,r*.6,L*z+(Math.random()-.5)*.4);g.add(lb)}
  g.position.set(a.x,H(a.x,a.z)+.02,a.z);g.rotation.y=a.yaw;g.traverse(o=>{if(o.isMesh)o.castShadow=true});world.scene.add(g);
  const blood=a.blood;a.blood=null;if(blood)blood.material.color.set('#3a0606');
  (world.bones=world.bones||[]).push({g,blood,x:a.x,z:a.z,n:a.sp.n,t:0});removeAnimal(a)}
function updateBones(dt){for(const b of(world.bones||[]).slice()){b.t+=dt;if(b.t>300)removeBones(b)}}
function removeBones(b){world.scene.remove(b.g);if(b.blood)world.scene.remove(b.blood);world.bones.splice(world.bones.indexOf(b),1)}
function bonesNear(){if(mode!=='foot')return null;return(world.bones||[]).find(b=>Math.hypot(b.x-me.x,b.z-me.z)<4)||null}
function collectBones(){const b=bonesNear();if(!b)return false;removeBones(b);S.bones=(S.bones||0)+1;S.coins+=50;save();coins();
  toast('🦴 You collected the '+b.n+' bones! You have collected '+S.bones+' sets of bones. +50 coins',5000);return true}

/* ---------- 🥚 the Hatchery: hatch Blue, Rexy and the others, then drive them to their paddocks ---------- */
const HATCH={x:-70,z:GATE_Z-40};
function buildHatchery(scene){
  const g=new T.Group(),y=H(HATCH.x,HATCH.z);g.position.set(HATCH.x,y,HATCH.z);scene.add(g);
  const white=new T.MeshStandardMaterial({color:'#eef2f4',roughness:.5}),glass=new T.MeshPhysicalMaterial({color:'#bfe6ff',roughness:.05,transparent:true,opacity:.35}),roof=new T.MeshStandardMaterial({color:'#2a5a3a',roughness:.6});
  const B=(m,x,yy,z,a,b,c)=>{const o=new T.Mesh(new T.BoxGeometry(a,b,c),m);o.position.set(x,yy,z);o.castShadow=o.receiveShadow=true;g.add(o);return o};
  B(white,0,4,-8,24,8,.6);for(const sd of[-1,1])B(white,sd*12,4,0,.6,8,16);B(glass,0,4,8,24,8,.3);B(roof,0,8.3,0,25,.6,17);
  // warm incubators with eggs glowing under red lamps
  const eggM=new T.MeshStandardMaterial({color:'#f2ead8',roughness:.5}),lamp=new T.MeshStandardMaterial({color:'#ff5a2a',emissive:'#ff3a10',emissiveIntensity:1.5});
  for(let i=0;i<4;i++){B(white,-8+i*5.3,1,-2,4,2,4);for(let e=0;e<3;e++){const o=new T.Mesh(new T.SphereGeometry(.35,12,10),eggM);o.scale.y=1.3;o.position.set(-9+i*5.3+e*.9,2.4,-2);g.add(o)}B(lamp,-8+i*5.3,6.5,-2,3,.3,1)}
  const [c,cg]=NATURE.canvas(1024,256);cg.fillStyle='#2a5a3a';cg.fillRect(0,0,1024,256);cg.strokeStyle='#ffcf3a';cg.lineWidth=14;cg.strokeRect(12,12,1000,232);
  cg.fillStyle='#ffcf3a';cg.textAlign='center';cg.textBaseline='middle';cg.font='bold 110px "Lilita One","Arial Black",sans-serif';cg.fillText('🥚 HATCHERY',512,100);cg.font='bold 50px Nunito,sans-serif';cg.fillStyle='#fff';cg.fillText('Hatch Blue, Rexy & more · press G',512,192);
  const sg=new T.Mesh(new T.PlaneGeometry(14,3.5),new T.MeshStandardMaterial({map:NATURE.toTex(c,true),roughness:.7}));sg.position.set(0,10.5,8.4);g.add(sg);
  for(let x=-12;x<=12;x+=2){addCol({x:HATCH.x+x,z:HATCH.z-8,r:1.2});addCol({x:HATCH.x+x,z:HATCH.z+8,r:1.2})}for(let z=-8;z<=8;z+=2)for(const sd of[-1,1])addCol({x:HATCH.x+sd*12,z:HATCH.z+z,r:1.2})}
function nearHatchery(){const px=mode==='car'?car.x:me.x,pz=mode==='car'?car.z:me.z;return Math.abs(px-HATCH.x)<22&&Math.abs(pz-HATCH.z)<22}
function openHatchery(){
  const famous=Object.keys(SP).filter(k=>SP[k].def.unique&&SP[k].cont==='dino'&&!SP[k].def.lagoon);
  const items=famous.map(k=>{const have=owns(k)||S.cages.some(c=>c.k===k);return{label:SP[k].e+' '+SP[k].n,sub:have?'✅ already yours':'🥚 hatch',val:k,have}});
  pickPanel('🥚 Hatchery','Pick a famous dinosaur to hatch. The baby goes into your truck — then drive it into its paddock and press G!',items,k=>{
    if(owns(k)||S.cages.some(c=>c.k===k)){toast('🦖 You already have '+SP[k].n+'! There is only one in the whole world.');return}
    if(smallUsed()>=CAGES){toast('Your truck cages are full!');return}
    S.cages.push({uid:S.uid++,k,h:[[Date.now(),'hatched in your Hatchery']]});S.dex[k]=(S.dex[k]||0)+1;save();refreshCages();
    bigAlert('🐣',SP[k].n+' hatched!',SP[k].n+' is in your truck. Drive '+(SP[k].n==='Blue'?'her':'it')+' into '+(SP[k].n==='Blue'?'her':'its')+' paddock and press <b>G</b>!',8000)})}
