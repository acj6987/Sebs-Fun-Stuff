// ☠️ The Deadly Zone, and animals that can smash your truck.
//
// Part 1: a fenced-off corner of the zoo, past the Show Arena, with 18 strong cages. You choose which of your
//         meat-eaters live there, and every kind gets a cage of its own.
// Part 2: your truck has health. Hunters in the domes and chasing dinosaurs on safari can dent it, throw it over
//         and wreck it. A new truck is brought to you after a wreck.

/* ---------- part 1: the Deadly Zone ---------- */
const DZ={x0:428,dx:22.5,n:9,size:22,zs:[17,-19],H:6.5,gate:400,show:6,laneZ:-1,laneW:14}; // the lane is wide enough to turn the truck round
const DZ_MAX=DZ.n*2;
function dzSlot(i){const row=i<DZ.n?0:1;return{x:DZ.x0+(i%DZ.n)*DZ.dx,z:DZ.zs[row],row}}
// meat-eaters that live on land
function isDeadly(sp){const d=sp.def,i=d.info;return!d.swim&&d.plan!=='person'&&!d.mate&&!!(d.hunts||d.chase||sp.hab==='carnivore'||i&&(i.diet==='meat'||i.diet==='carrion'))}
function dzList(){return S.deadly||(S.deadly=[])}
// the kinds living there, in the order they moved in: each one gets the next cage
function dzKinds(){const ks=[];for(const an of dzList())if(!ks.includes(an.k))ks.push(an.k);return ks.slice(0,DZ_MAX)}
function nearDeadly(x,z){return x>DZ.gate-20&&x<DZ.x0+(DZ.n-1)*DZ.dx+DZ.size/2+8&&z>-36&&z<30}

function buildDeadly(){
  const g=new T.Group();zoo.scene.add(g);zoo.dz=g;const S2=DZ.size/2,H=DZ.H,xEnd=DZ.x0+(DZ.n-1)*DZ.dx+S2+2,m4=new T.Matrix4();
  // the lane down the middle
  const pv=zoo.pave||(zoo.pave=pavingTexture()),pm=pv.map.clone(),pn=pv.normal.clone();pm.needsUpdate=pn.needsUpdate=true;pm.repeat.set((xEnd-DZ.gate+10)/4,DZ.laneW/4);pn.repeat.copy(pm.repeat);
  const lane=new T.Mesh(new T.PlaneGeometry(xEnd-DZ.gate+10,DZ.laneW),new T.MeshStandardMaterial({map:pm,normalMap:pn,roughness:.9}));lane.rotation.x=-Math.PI/2;lane.position.set((xEnd+DZ.gate-10)/2,.045,DZ.laneZ);lane.receiveShadow=true;g.add(lane);
  // bars, rails, posts and floors for every cage, drawn in one go each
  const bars=[],rails=[],posts=[],floors=[];
  for(let i=0;i<DZ_MAX;i++){const s=dzSlot(i);floors.push([s.x,s.z]);
    for(const[sx,sz]of[[-1,-1],[1,-1],[1,1],[-1,1]])posts.push([s.x+sx*S2,s.z+sz*S2]);
    for(const[ax,az,bx,bz]of[[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]]){
      const x0=s.x+ax*S2,z0=s.z+az*S2,x1=s.x+bx*S2,z1=s.z+bz*S2;rails.push([x0,z0,x1,z1]);
      for(let t=.6;t<DZ.size;t+=.6)bars.push([x0+(x1-x0)*t/DZ.size,z0+(z1-z0)*t/DZ.size]);
      for(let t=0;t<=DZ.size;t+=1.6)zoo.cols.push({x:x0+(x1-x0)*t/DZ.size,z:z0+(z1-z0)*t/DZ.size,r:.9})}}
  const steel=new T.MeshStandardMaterial({color:'#2c3036',metalness:.75,roughness:.35}),conc=new T.MeshStandardMaterial({color:'#8a8478',roughness:.9}),warn=new T.MeshStandardMaterial({color:'#c8a020',roughness:.6});
  const bg=new T.CylinderGeometry(.07,.07,H,5,1,true);bg.translate(0,H/2,0);const bim=new T.InstancedMesh(bg,steel,bars.length);bars.forEach(([x,z],i)=>bim.setMatrixAt(i,m4.makeTranslation(x,0,z)));bim.castShadow=true;g.add(bim);
  const rim=new T.InstancedMesh(new T.BoxGeometry(1,.16,.16),steel,rails.length*3);let j=0;
  for(const[a,b,c,d]of rails)for(const y of[.25,H*.55,H-.1]){m4.compose(V((a+c)/2,y,(b+d)/2),new T.Quaternion().setFromAxisAngle(V(0,1,0),Math.atan2(-(d-b),c-a)),V(DZ.size,1,1));rim.setMatrixAt(j++,m4)}
  g.add(rim);
  const pg=new T.BoxGeometry(.7,H+.8,.7);pg.translate(0,(H+.8)/2,0);const pim=new T.InstancedMesh(pg,conc,posts.length);posts.forEach(([x,z],i)=>pim.setMatrixAt(i,m4.makeTranslation(x,0,z)));pim.castShadow=true;g.add(pim);
  const fg=new T.PlaneGeometry(DZ.size,DZ.size);fg.rotateX(-Math.PI/2);const fim=new T.InstancedMesh(fg,new T.MeshStandardMaterial({color:'#b09a72',roughness:1}),floors.length);floors.forEach(([x,z],i)=>fim.setMatrixAt(i,m4.makeTranslation(x,.05,z)));fim.receiveShadow=true;g.add(fim);
  // a yellow warning stripe along the lane side of every cage
  const wim=new T.InstancedMesh(new T.BoxGeometry(DZ.size,.5,.2),warn,DZ_MAX);for(let i=0;i<DZ_MAX;i++){const s=dzSlot(i);wim.setMatrixAt(i,m4.makeTranslation(s.x,1.3,s.z+(s.row?1:-1)*(S2+.05)))}g.add(wim);
  // the gateway
  for(const z of[DZ.laneZ-8.5,DZ.laneZ+8.5]){const p=new T.Mesh(new T.BoxGeometry(2,9,2),conc);p.position.set(DZ.gate,4.5,z);p.castShadow=true;g.add(p);zoo.cols.push({x:DZ.gate,z,r:1.5})}
  const beam=new T.Mesh(new T.BoxGeometry(1.4,1.4,19),steel);beam.position.set(DZ.gate,9.4,DZ.laneZ);beam.castShadow=true;g.add(beam);
  const sm=new T.MeshStandardMaterial({map:signTexture(['☠️ DEADLY ZONE','The most dangerous animals in the zoo'],'#8a1a14'),roughness:.7});
  for(const sd of[-1,1]){const sg=new T.Mesh(new T.PlaneGeometry(12,3.6),sm);sg.position.set(DZ.gate+sd*.75,11.6,DZ.laneZ);sg.rotation.y=sd*Math.PI/2;g.add(sg)}
  const back=new T.Mesh(new T.BoxGeometry(.5,4,12.4),steel);back.position.set(DZ.gate,11.6,DZ.laneZ);g.add(back);
  zoo.dzAreas=[...Array(DZ_MAX)].map((_,i)=>{const s=dzSlot(i);return{pen:'barn',deadly:1,slot:i,x:s.x,z:s.z,R0:2,b:{x0:s.x-8,x1:s.x+8,z0:s.z-8,z1:s.z+8},area:{animals:[],hab:'pen'},food:[],pond:{x:0,z:0,r:0}}});
  zoo.dzSignMats=new Map();
}
// grass does not grow on the lane or in the cages
function dzMask(g,X,Z,k){const xEnd=DZ.x0+(DZ.n-1)*DZ.dx+DZ.size/2+2;g.fillRect(X(DZ.gate-10),Z(-31),(xEnd-DZ.gate+10)*k,60*k)}
function dzSignMat(lines,bg){const key=lines.join('|')+bg;let m=zoo.dzSignMats.get(key);if(!m){m=new T.MeshStandardMaterial({map:signTexture(lines,bg),roughness:.7});zoo.dzSignMats.set(key,m)}return m}
// put the animals in their cages, with a name sign on each one (called whenever the zoo's animals are set out)
function dzSync(){
  if(!zoo.dz||!zoo.dzAreas)return;if(zoo.dzSigns)zoo.dz.remove(zoo.dzSigns);const g=new T.Group();zoo.dzSigns=g;zoo.dz.add(g);
  const kinds=dzKinds(),S2=DZ.size/2,geo=zoo.dzSignGeo||(zoo.dzSignGeo=new T.PlaneGeometry(9,2.8));
  zoo.dzAreas.forEach((P,i)=>{const k=kinds[i],s=dzSlot(i),all=k?dzList().filter(an=>an.k===k):[];P.area.animals=all;P.k=k||null;
    const sg=new T.Mesh(geo,k?dzSignMat([SP[k].e+' '+SP[k].n,'⚠️ DANGER · ×'+all.length],'#8a1a14'):dzSignMat(['Empty cage','Room for one more kind'],'#5a5a58'));
    sg.position.set(s.x,DZ.H+1.9,s.z+(s.row?1:-1)*(S2+.1));sg.rotation.y=s.row?0:Math.PI;g.add(sg);
    let len=2;
    all.slice(0,DZ.show).forEach(an=>{const o=addZooAnimal(an,P,s.x+(Math.random()-.5)*7,s.z+(Math.random()-.5)*7,Math.random()*6.28);len=Math.max(len,o.inst.len)});
    // long animals keep further back from the bars
    const half=S2-clamp(len*.5,2.5,10);P.b={x0:s.x-half,x1:s.x+half,z0:s.z-half,z1:s.z+half}})}
// when you come close they rush to the bars and snarl at you
function dzWatch(o,px,pz,dt){const dd=Math.hypot(o.x-px,o.z-pz);if(dd>45)return;o.tx=px;o.tz=pz;o.t=2;o.hunting=1;o.pile=null;
  if(dd<24){zoo.dzRoar=(zoo.dzRoar||0)-dt;if(zoo.dzRoar<=0){zoo.dzRoar=7+Math.random()*5;world.shake=Math.max(world.shake||0,.5);
    toast((SP[o.an.k].cont==='dino'?'🦖 ROAR!! The ':'😾 GRRR! The ')+SP[o.an.k].n+' wants to get you, but the bars are too strong!',3500)}}}
function dzHint(){const px=mode==='car'?car.x:me.x,pz=mode==='car'?car.z:me.z;return nearDeadly(px,pz)?'☠️ The Deadly Zone · press <b>G</b> to choose which meat-eaters live here':''}

/* the panel where you choose who lives in the Deadly Zone */
function dzCount(k){let n=0;for(const a of S.areas)n+=a.animals.filter(x=>x.k===k).length+(a.barn||[]).filter(x=>x.k===k).length;return n}
function dzMoveIn(k,quiet){
  const kinds=dzKinds();if(!kinds.includes(k)&&kinds.length>=DZ_MAX){if(!quiet)toast('☠️ Every cage in the Deadly Zone is taken! Send one kind home first.');return 0}
  let n=0,kept=0;
  for(const a of S.areas)for(const list of[a.animals,a.barn||[]])for(const an of list.slice())if(an.k===k){if(an.preg){kept++;continue}list.splice(list.indexOf(an),1);delete an.wait;dzList().push(an);hist(an,'moved into the Deadly Zone');n++}
  if(!quiet){if(n)toast('☠️ '+(n>1?n+' '+SP[k].n+'s were':'The '+SP[k].n+' was')+' locked up in the Deadly Zone, in a cage of '+(n>1?'their':'its')+' own!'+(kept?' The mum who is having a baby stays in her dome for now.':''),6000);
    else if(kept)toast('That mum is about to have her baby, so she stays in her dome for now!')}
  return n}
function dzMoveOut(k){
  const out=dzList().filter(an=>an.k===k);if(!out.length)return;S.deadly=dzList().filter(an=>an.k!==k);let made=false;
  for(const an of out){const d=S.areas.find(a=>a.hab===SP[k].hab);if(d)d.animals.push(an);else{S.holding.push(an);made=true}hist(an,'went home from the Deadly Zone')}
  if(made){autoHome();S.areas.forEach((a,i)=>{if(!zoo.areas.has(a.id))buildArea(a,i)});rebuildPaths()}
  toast('🏡 The '+SP[k].n+(out.length>1?'s went':' went')+' home to '+(out.length>1?'their':'its')+' dome.',5000)}
function dzAfter(){save();syncZooAnimals();if(curView==='zoo'&&typeof renderZooUI==='function')renderZooUI();dzRender()}
function dzRender(){
  const el=document.getElementById('dzPanel');if(!el||el.hidden)return;const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const inZone=dzKinds(),cnt={};for(const an of dzList())cnt[an.k]=(cnt[an.k]||0)+1;
  const home=[...new Set(S.areas.flatMap(a=>[...a.animals,...(a.barn||[])].map(an=>an.k)))].filter(k=>SP[k]&&isDeadly(SP[k])).sort((a,b)=>SP[a].n.localeCompare(SP[b].n));
  document.getElementById('dzInfo').innerHTML=inZone.length||home.length?'Choose which of your meat-eaters live in the Deadly Zone. Every kind gets a strong cage of its own. <b>'+inZone.length+' of '+DZ_MAX+'</b> cages are used.'
    :'You have no meat-eaters yet. Bring home lions, tigers, wolves, eagles or meat-eating dinosaurs, then lock them up here!';
  document.getElementById('dzList').innerHTML=(home.length>1?`<button class="all" data-all="1"><span>☠️ All my meat-eaters</span><b>LOCK THEM ALL UP</b></button>`:'')+
    inZone.map(k=>`<button data-out="${k}" style="border-color:#8a1a14;background:#ffe2de"><span>${SP[k].e} ${esc(SP[k].n)} ×${cnt[k]}</span><b style="color:#8a1a14">☠️ IN THE ZONE · send home</b></button>`).join('')+
    home.map(k=>`<button data-in="${k}"><span>${SP[k].e} ${esc(SP[k].n)} ×${dzCount(k)}${inZone.includes(k)?' more':''}</span><b style="color:#b8741a">🔒 LOCK UP</b></button>`).join('')}
function dzOpen(){
  let el=document.getElementById('dzPanel');
  if(!el){const st=document.createElement('style');st.textContent='#dzPanel{position:fixed;inset:0;z-index:55;display:grid;place-items:center;background:rgba(40,10,10,.6)}#dzPanel .dnaBox{background:var(--paper,#fdf3dc);color:var(--ink,#222);border-radius:22px;padding:18px 20px;width:min(580px,92vw);max-height:86vh;overflow:auto;text-align:center}#dzPanel h2{margin:0 0 6px}#dzInfo{margin:0;font-weight:700}#dzList{display:flex;flex-direction:column;gap:8px;margin:12px 0}#dzList button{display:flex;justify-content:space-between;align-items:center;gap:10px;border:3px solid #b8741a;background:#fff;border-radius:14px;padding:10px 14px;font:inherit;font-weight:800;font-size:17px;color:#222;text-align:left;cursor:pointer}#dzList button.all{background:#ffe9b8}#dzList b{flex:none}';document.head.appendChild(st);
    el=document.createElement('div');el.id='dzPanel';el.hidden=true;el.innerHTML='<div class="dnaBox"><h2>☠️ The Deadly Zone</h2><p id="dzInfo"></p><div id="dzList"></div><button class="act blue" id="dzClose">Close</button></div>';document.body.appendChild(el);
    el.addEventListener('click',e=>{if(e.target===el||e.target.id==='dzClose'){el.hidden=true;return}const b=e.target.closest('#dzList button');if(!b)return;
      if(b.dataset.in){dzMoveIn(b.dataset.in);dzAfter()}
      else if(b.dataset.out){dzMoveOut(b.dataset.out);dzAfter()}
      else if(b.dataset.all){let n=0,full=false;for(const k of[...new Set(S.areas.flatMap(a=>[...a.animals,...(a.barn||[])].map(an=>an.k)))])if(SP[k]&&isDeadly(SP[k])){const got=dzMoveIn(k,true);n+=got;if(!got&&dzKinds().length>=DZ_MAX)full=true}
        toast(n?'☠️ '+n+' meat-eater'+(n>1?'s were':' was')+' locked up in the Deadly Zone!'+(full?' The cages are all full now, so some stayed in their domes.':''):'No more meat-eaters could move in.',6000);dzAfter()}})}
  el.hidden=false;dzRender();
  // from the zoo view, fly the camera over to have a look
  if(curView==='zoo'&&zoo.cam&&zoo.cam.w){const w=zoo.cam.w;w.tx=DZ.x0+(DZ.n-1)*DZ.dx/2;w.tz=DZ.laneZ;w.dist=230;w.pitch=.8}}
// a button for it next to "Release animals" in the zoo view
function dzInit(){const r=document.getElementById('relOpen');if(!r||document.getElementById('dzOpen'))return;const b=document.createElement('button');b.className='act';b.id='dzOpen';b.style.cssText='background:#8a1a14;box-shadow:0 5px 0 #4a0a08';b.textContent='☠️ Deadly Zone';b.onclick=dzOpen;r.parentNode.insertBefore(b,r.nextSibling)}
dzInit();

/* ---------- part 2: animals can smash your truck ---------- */
function truckReset(){car.hp=100;car.toss=null;car.dead=0;car.roll=0;car.air=0;car.calm=0;car.safe=0;smokeOff();truckHud()}
// an animal `size` metres long hits the truck from (ax,az). Big animals throw it over; at no health it is wrecked.
function truckHit(sp,size,ax,az){
  if(mode!=='car'||car.toss||car.dead||car.safe>0||!safari.running)return false;
  const big=size>=5,dmg=Math.round(clamp(size*3.2,7,40)*(gear('armor')?.5:1));car.hp=Math.max(0,(car.hp==null?100:car.hp)-dmg);car.calm=0;
  const dx=car.x-ax,dz=car.z-az,d=Math.hypot(dx,dz)||1,dead=car.hp<=0,ic=sp.cont==='dino'?'🦖':'💥';
  world.shake=big?2.2:1.2;
  if(big||dead){const push=big?10:4;car.toss={t:0,dur:dead&&big?2:1.5,vx:dx/d*push,vz:dz/d*push,h:big?5.5:1.6,turns:dead?(big?1.5:.25):1,dead};car.v=0;
    toast(dead?'💥 CRASH!! The '+sp.n+' smashed your truck to bits!':ic+' WHOA!! The '+sp.n+' threw your truck right over!',4500)}
  else{car.v*=-.5;toast(ic+' BANG! The '+sp.n+' hit your truck! Drive away, quick!',3000)}
  truckHud();return true}
// flying through the air (called from updateCar while the truck is being thrown)
function truckToss(dt){const t=car.toss;t.t+=dt;const k=Math.min(1,t.t/t.dur),e=k*k*(3-2*k);
  car.x+=t.vx*dt*(1-k);car.z+=t.vz*dt*(1-k);keepIn(car);collide(car,1.7*TS);car.v=0;car.steer=0;
  car.air=Math.sin(k*Math.PI)*t.h;car.roll=t.turns*2*Math.PI*e;
  if(k>=1){car.toss=null;car.air=0;world.shake=1.8;if(t.dead)truckWreck();else{car.roll=0;toast('😮‍💨 Phew! Your truck landed back on its wheels. '+Math.round(car.hp)+'% left. Get out of there!',3500)}}}
function truckWreck(){
  car.dead=1;car.hp=0;car.newT=gear('mech')?3:9;car.v=0;
  // you scramble out of the wreck
  me.x=car.x-Math.cos(car.yaw)*3.6;me.z=car.z+Math.sin(car.yaw)*3.6;collide(me,.5);me.y=HW(me.x,me.z);me.vy=0;
  look.yaw=car.yaw+look.yaw;look.pitch=0;mode='foot';footRig.visible=true;netRig.visible=!me.noNet;
  if(typeof dinoTour!=='undefined'&&dinoTour.on)endDinoTour();
  placePets();setDriveUI();smokeOn();truckHud();
  toast('💥 Your truck is wrecked! Run! The mechanic is bringing you a new one…',6000)}
// the mechanic brings a new truck: by the dome door if you were inside a dome, or right next to you
function truckNew(){
  const A=world.zoo&&typeof domeAt==='function'?domeAt(car.x,car.z):null;let where;
  if(A&&A.door){const ox=A.door.x-A.x,oz=A.door.z-A.z,d=Math.hypot(ox,oz)||1;car.x=A.door.x+ox/d*16;car.z=A.door.z+oz/d*16;car.yaw=Math.atan2(ox,oz);where='outside the dome door'}
  else{car.x=me.x+Math.cos(look.yaw)*5;car.z=me.z-Math.sin(look.yaw)*5;car.yaw=look.yaw;where='right next to you'}
  keepIn(car);collide(car,1.7*TS);car.dead=0;car.roll=0;car.air=0;car.hp=100;car.v=0;car.safe=12;car.y=HW(car.x,car.z);
  car.g.position.set(car.x,car.y,car.z);car.g.rotation.set(0,car.yaw,0,'YXZ');car.g.updateMatrixWorld(true);smokeOff();truckHud();
  toast('🔧 The mechanic brought you a brand new truck! It is waiting '+where+'. Press E next to it to get in.',7000)}
// every frame while you are out driving
function truckTick(dt){
  if(car.hp==null)truckReset();
  if(car.safe>0)car.safe-=dt;
  if(car.dead){car.newT-=dt;smokeTick(dt);if(car.newT<=0)truckNew();return}
  // dents get hammered out by themselves when nobody has hit you for a while
  if(car.hp<100&&!car.toss){car.calm+=dt;if(car.calm>8){const b=Math.floor(car.hp/5);car.hp=Math.min(100,car.hp+dt*5);if(Math.floor(car.hp/5)!==b||car.hp>=100)truckHud()}}}
function truckHud(){
  let el=document.getElementById('truckHp');
  if(!el){const d=document.getElementById('drive');if(!d)return;el=document.createElement('div');el.id='truckHp';el.hidden=true;
    el.style.cssText='position:absolute;left:50%;bottom:calc(64px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);white-space:nowrap;background:rgba(20,24,20,.82);color:#fff;border-radius:999px;padding:7px 14px;font-weight:800;font-size:15px;display:flex;gap:8px;align-items:center;z-index:6;pointer-events:none';
    el.innerHTML='<span id="truckHpT">🚙</span><i style="display:block;width:130px;height:12px;background:#ffffff30;border-radius:999px;overflow:hidden"><b id="truckHpB" style="display:block;height:100%;border-radius:999px"></b></i>';d.appendChild(el)}
  const hp=car.hp==null?100:car.hp,show=car.dead||hp<100;el.hidden=!show;if(!show)return;
  document.getElementById('truckHpT').textContent=car.dead?'💥 Truck wrecked! New one coming…':'🚙 Truck '+Math.round(hp)+'%';
  const b=document.getElementById('truckHpB');b.style.width=hp+'%';b.style.background=hp>60?'#4ac86a':hp>30?'#f0b020':'#e8442a'}
/* smoke pouring out of the wreck */
let smoke=null;
function smokeOn(){smokeOff();if(!world||!world.scene)return;
  const [c,g]=NATURE.canvas(64),gr=g.createRadialGradient(32,32,2,32,32,30);gr.addColorStop(0,'rgba(40,40,40,.9)');gr.addColorStop(1,'rgba(40,40,40,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);
  const tex=NATURE.toTex(c,true),grp=new T.Group();grp.position.set(car.x,HW(car.x,car.z)+1.2,car.z);world.scene.add(grp);
  const puffs=[...Array(12)].map((_,i)=>{const s=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,opacity:0}));grp.add(s);return{s,t:i/12*3,x:(Math.random()-.5)*1.6,z:(Math.random()-.5)*3}});
  smoke={grp,puffs,tex,scene:world.scene}}
function smokeTick(dt){if(!smoke)return;for(const p of smoke.puffs){p.t+=dt;if(p.t>3){p.t-=3;p.x=(Math.random()-.5)*1.6;p.z=(Math.random()-.5)*3}const k=p.t/3;p.s.position.set(p.x+k*1.5,k*7,p.z);p.s.scale.setScalar(1.5+k*4.5);p.s.material.opacity=Math.sin(k*Math.PI)*.75}}
function smokeOff(){if(!smoke)return;smoke.scene.remove(smoke.grp);for(const p of smoke.puffs)p.s.material.dispose();smoke.tex.dispose();smoke=null}
