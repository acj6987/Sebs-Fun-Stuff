{
const $=id=>document.getElementById(id), rnd=(a,b)=>a+Math.random()*(b-a), shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const wait=ms=>new Promise(r=>setTimeout(r,ms));

/* ---------- saved stars ---------- */
const KEY='dinoWorld_v1';
let save={met:{},won:{},voice:true};
try{const s=JSON.parse(localStorage.getItem(KEY));if(s)save={...save,...s}}catch(e){}
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){}$('stars').textContent=Object.keys(save.met).length+Object.keys(save.won).length};
const MAX=ZONES.length*3*2;

/* ---------- voice and sounds ---------- */
let AC=null;
const audio=()=>{try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume()}catch(e){}};
function say(t,pitch=1){try{speechSynthesis.cancel();if(!save.voice)return;
  const u=new SpeechSynthesisUtterance(t.replace(/T\. rex/g,'T Rex'));u.rate=.92;u.pitch=pitch;
  const v=speechSynthesis.getVoices().filter(v=>v.lang.startsWith('en'));u.voice=v.find(x=>/GB/.test(x.lang)&&x.localService)||v[0]||null;
  talk=t.length*62/1000;speechSynthesis.speak(u)}catch(e){}}
function tone(f,d=.2,type='triangle',v=.16,to){if(!AC||!save.voice)return;const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(AC.destination);o.start();o.stop(t+d)}
function roar(size){if(!AC||!save.voice)return;const base=clamp(170-size*6,45,330),t=AC.currentTime,d=1;
  const o=AC.createOscillator(),l=AC.createOscillator(),lg=AC.createGain(),g=AC.createGain(),f=AC.createBiquadFilter();o.type='sawtooth';o.frequency.setValueAtTime(base,t);o.frequency.linearRampToValueAtTime(base*1.5,t+.25);o.frequency.exponentialRampToValueAtTime(base*.6,t+d);
  l.frequency.value=27;lg.gain.value=base*.35;l.connect(lg).connect(o.frequency);f.type='lowpass';f.frequency.value=900;g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.3,t+.12);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(f).connect(g).connect(AC.destination);o.start();l.start();o.stop(t+d);l.stop(t+d)}
const win=()=>[523,659,784,1047].forEach((f,i)=>setTimeout(()=>tone(f,.3),i*110));

/* ---------- 3D setup ---------- */
const renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));renderer.outputEncoding=THREE.sRGBEncoding;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const camera=new THREE.PerspectiveCamera(55,1,.1,700),clock=new THREE.Clock,ray=new THREE.Raycaster;
let scene,sun,zone=null,things=[],dinos=[],gates=[],R=34,talk=0,busy=false,focus=null,lights=[],anim=[];
const player=new THREE.Group;let yaw=0,camYaw=0,camPitch=.28,target=null,walkT=0;
{const mk=(g,c,x,y,z)=>{const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:C(c),roughness:.8}));m.position.set(x,y,z);m.castShadow=true;player.add(m);return m};
 const cyl=(a,b,h)=>new THREE.CylinderGeometry(a,b,h,14);
 mk(cyl(.15,.2,.42),'#e8532b',0,.72,0);mk(cyl(.2,.19,.16),'#c9a768',0,.48,0);mk(ball(.17,18,14),'#e9b48c',0,1.080,0);
 mk(cyl(.3,.3,.03),'#d8bc7c',0,1.170,0);mk(ball(.18,16,10),'#d8bc7c',0,1.190,0).scale.y=.8;mk(new THREE.BoxGeometry(.16,.32,.28),'#1c7a4d',-.22,.76,0);
 for(const z of[-.06,.06])mk(ball(.022,8,8),'#1a1209',.16,1.090,z);
 player.legs=[-.09,.09].map(z=>{const g=new THREE.Group;g.position.set(0,.45,z);for(const[gg,c,x,y]of[[cyl(.065,.055,.36),'#e9b48c',0,-.18],[new THREE.BoxGeometry(.2,.1,.12),'#5a3a1e',.03,-.4]]){const m=new THREE.Mesh(gg,new THREE.MeshStandardMaterial({color:C(c)}));m.position.set(x,y,0);m.castShadow=true;g.add(m)}player.add(g);return g});
 player.arms=[-.2,.2].map(z=>{const g=new THREE.Group;g.position.set(0,.88,z);const m=new THREE.Mesh(cyl(.05,.045,.36),new THREE.MeshStandardMaterial({color:C('#e9b48c')}));m.position.y=-.17;m.castShadow=true;g.add(m);player.add(g);return g})}

const hash=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v)};
function height(x,z){const d=Math.hypot(x,z),k=clamp((d-R*1.120)/(R*.9),0,1);const n=noise(x*.03+9,z*.03)*.7+noise(x*.09,z*.09)*.3;
  const hill=k*k*(3-2*k)*n*(zone?R*.5:26);
  return zone&&zone.id==='fly'?lerp(hill,-k*9,clamp(x/(R*.7)+.5,0,1)):hill}

const TREES={
 conifer(){const m=new Mesher;m.add(new THREE.CylinderGeometry(.14,.28,3,7),C('#6b4528'),M(0,1.5,0));for(let i=0;i<5;i++)m.add(cone(1.9-i*.34,1.9,9),p=>C(p.y-(2+i*1.2)>.2?'#2f8a58':'#1d6644'),M(0,2.5+i*1.2,0,0,i,0));return m.done()},
 cycad(){const m=new Mesher;m.add(new THREE.CylinderGeometry(.16,.3,2.6,8),p=>C(Math.sin(p.y*12)>0?'#80603a':'#5f4427'),M(0,1.3,0));for(let i=0;i<13;i++){const a=i/13*6.283,t=i%2?.15:.5;m.add(blade([[0,0],[.7,.55],[1.6,.5],[2.3,-.15],[1.5,.22],[.7,.25]],.28),C(i%2?'#4fae4a':'#2f8f45'),M(0,2.55,0,0,a,t*.6))}return m.done()},
 fern(){const m=new Mesher;for(let i=0;i<9;i++)m.add(blade([[0,0],[.3,.45],[.75,.5],[1.1,.15],[.7,.34],[.3,.25]],.16),C(i%2?'#5cbf4e':'#3a9a46'),M(0,0,0,0,i*.7,.15));return m.done()},
 rock(){const m=new Mesher,g=new THREE.IcosahedronGeometry(1,1),P=g.attributes.position;for(let i=0;i<P.count;i++){const k=.8+.35*hash(Math.round(P.getX(i)*9),Math.round(P.getY(i)*9)+Math.round(P.getZ(i)*9)*3);P.setXYZ(i,P.getX(i)*k,P.getY(i)*k*.7,P.getZ(i)*k)}g.deleteAttribute('normal');m.add(g,C('#8c8577'));return m.done()}
};
function scatter(type,n,r0,r1,s0,s1,tint){
  const g=TREES[type](),me=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,side:2,color:C(tint||'#ffffff')}),n),o=new THREE.Object3D;
  for(let i=0;i<n;i++){let x,z,t=0;do{const a=rnd(0,6.283),r=Math.sqrt(rnd(r0*r0,r1*r1));x=Math.cos(a)*r;z=Math.sin(a)*r}while(t++<20&&(zone&&zone.id==='fly'&&x>R*.9||!zone&&z<0&&Math.hypot(x,z)<R+3));
    const s=rnd(s0,s1);o.position.set(x,height(x,z)-.05,z);o.rotation.y=rnd(0,6);o.scale.setScalar(s);o.updateMatrix();me.setMatrixAt(i,o.matrix)}
  me.castShadow=type!=='fern';me.receiveShadow=true;me.frustumCulled=false;scene.add(me)}

function newScene(sky,ground){
  if(scene)scene.traverse(o=>{if(o.isMesh&&!isPlayer(o)){o.geometry.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{m.map&&m.map.dispose();m.dispose()})}});
  scene=new THREE.Scene;things=[];dinos=[];gates=[];lights=[];anim=[];focus=null;target=null;
  const far=R*4.5+60;scene.fog=new THREE.Fog(C(sky[1]),R*1.3,far);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(500,24,16),new THREE.ShaderMaterial({side:1,depthWrite:false,fog:false,uniforms:{a:{value:new THREE.Color(sky[0])},b:{value:new THREE.Color(sky[1])}},vertexShader:'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float h;uniform vec3 a,b;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(0.,.55,h)),1.);}'}));
  scene.add(dome);scene.add(new THREE.HemisphereLight(C(sky[1]),C(ground[1]),.75));
  sun=new THREE.DirectionalLight(C('#fff1d0'),1.25);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0006;sun.shadow.normalBias=.05;scene.add(sun,sun.target);
  const S=R*6,g=new THREE.PlaneGeometry(S,S,110,110);g.rotateX(-Math.PI/2);const P=g.attributes.position,col=[],a=C(ground[0]),b=C(ground[1]),c=new THREE.Color;
  for(let i=0;i<P.count;i++){const x=P.getX(i),z=P.getZ(i);P.setY(i,height(x,z));c.copy(a).lerp(b,clamp(noise(x*.13,z*.13)*.8+noise(x*.6,z*.6)*.4-.1,0,1));col.push(c.r,c.g,c.b)}
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();
  const me=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));me.receiveShadow=true;me.name='ground';scene.add(me);scene.ground=me;
  // clouds
  const cm=new THREE.MeshBasicMaterial({color:C('#ffffff'),transparent:true,opacity:.8,fog:false});
  for(let i=0;i<9;i++){const cl=new THREE.Group,a=rnd(0,6.28);for(let k=0;k<5;k++){const b=new THREE.Mesh(ball(1,10,8),cm);b.position.set((k-2)*9,rnd(-1,2),0);b.scale.set(rnd(8,12),rnd(3,5),5);cl.add(b)}cl.position.set(Math.cos(a)*330,rnd(95,160),Math.sin(a)*330);cl.lookAt(0,cl.position.y,0);scene.add(cl)}
  scene.add(player);
}
const isPlayer=o=>{while(o){if(o===player)return true;o=o.parent}return false};

function sign(text,color){const c=document.createElement('canvas');c.width=1024;c.height=256;const x=c.getContext('2d');x.fillStyle=color;x.fillRect(0,0,1024,256);x.strokeStyle='#ffd43b';x.lineWidth=20;x.strokeRect(18,18,988,220);
  let s=130;do{x.font=`${s-=4}px "Bowlby One",Impact,sans-serif`}while(x.measureText(text).width>920);x.textAlign='center';x.textBaseline='middle';x.fillStyle='#0008';x.fillText(text,512,138);x.fillStyle='#fff';x.fillText(text,512,130);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t}

function buildHub(){
  zone=null;R=30;newScene(['#2f9fd8','#d6f6ee'],['#63ad45','#3f8c3c']);
  ZONES.forEach((z,i)=>{const a=Math.PI/2*-1+(i-2)*.56,g=new THREE.Group;g.position.set(Math.cos(a)*25,0,Math.sin(a)*25);g.rotation.y=-a-Math.PI/2;scene.add(g);
    const std=c=>new THREE.MeshStandardMaterial({color:C(c),roughness:.85}),add=(ge,m,x,y,zz)=>{const q=new THREE.Mesh(ge,m);q.position.set(x,y,zz);q.castShadow=q.receiveShadow=true;g.add(q);return q},wood=std('#7a4c28'),dark=std('#553116');
    for(const s of[-1,1]){add(new THREE.CylinderGeometry(.5,.65,6.5,10),wood,s*4,3.25,0);add(new THREE.CylinderGeometry(.62,.62,.35,10),std(z.color),s*4,1.5,0);add(cone(.75,1.3,8),std('#f6edd2'),s*4,7.1,0);
      const d=new THREE.Group;d.position.set(s*3.5,0,0);g.add(d);for(let k=0;k<5;k++){const q=new THREE.Mesh(new THREE.BoxGeometry(.62,3.6+Math.sin(k)*.15,.2),k%2?wood:dark);q.position.set(-s*(.34+k*.68),1.85,0);q.castShadow=true;d.add(q)}for(const y of[.9,2.7]){const q=new THREE.Mesh(new THREE.BoxGeometry(3.4,.3,.32),std(z.color));q.position.set(-s*1.7,y,0);d.add(q)}(g.doors=g.doors||[]).push([d,s])}
    const beam=add(new THREE.CylinderGeometry(.38,.38,10,10),dark,0,6,0);beam.rotation.z=Math.PI/2;
    const sg=add(new THREE.BoxGeometry(7.4,1.85,.3),[wood,wood,wood,wood,new THREE.MeshStandardMaterial({map:sign(z.name,z.color),roughness:.7}),wood],0,5,.45);
    const st=makeDino(z.dinos[z.id==='fly'?0:z.id==='giant'?1:0],true),k=3.6/Math.max(st.L*.9,st.top);st.g.scale.setScalar(k);st.g.position.set(0,st.fly?8:6.35,0);st.g.rotation.y=.15;g.add(st.g);
    g.traverse(o=>{if(o.isMesh)o.userData.hit={gate:z}});gates.push({z,g,open:0});things.push(g)});
  // welcome dinosaur
  const d=addDino('gallimimus',8,9,7);d.friend=true;
  scatter('conifer',90,R+6,R*3,1.1,2.6);scatter('cycad',60,R+2,R*2,.9,1.8);scatter('fern',170,7,R*1.5,.5,1.2);scatter('rock',26,R*.9,R*2,.5,2);
  player.position.set(0,0,10);yaw=Math.PI/2;camYaw=Math.PI/2;
  ui();
}

function addDino(id,x,z,roam){const d=makeDino(id);d.home=[x,z];d.roam=roam;d.a=rnd(0,6);d.x=x;d.z=z;d.h=d.fly?6+Math.random()*5:0;d.y=d.h;d.walk=0;d.t=rnd(1,4);d.go=null;d.pose={jump:0,spin:0,stomp:0,roar:0};
  d.g.traverse(o=>o.userData.hit={dino:d});
  // big invisible tap area
  const hit=new THREE.Mesh(new THREE.BoxGeometry(d.L*.8,Math.max(1.2,d.fly?1.2:d.top),Math.max(1.2,d.fly?d.L:d.L*.25)),new THREE.MeshBasicMaterial({visible:false}));hit.position.y=d.fly?0:Math.max(1.2,d.top)/2;hit.userData.hit={dino:d};d.g.add(hit);
  d.g.position.set(x,d.y,z);scene.add(d.g);dinos.push(d);things.push(d.g);return d}

function buildZone(z){
  zone=z;R=z.R;newScene(z.sky,z.ground);
  z.dinos.forEach((id,i)=>{const a=-Math.PI/2+(i-1)*.95,r=R*(z.id==='giant'?.55:.38);const small=SPEC[id].L<3;addDino(id,Math.cos(a)*(small?8:r),Math.sin(a)*(small?8:r),small?4:R*.16)});
  const T={giant:[['conifer',150,R*1.05,R*2.4,2,4.5],['fern',200,8,R*1.4,.7,1.6],['cycad',40,R*.95,R*1.7,1.5,2.8]],
    fly:[['cycad',50,R*.95,R*2,.9,1.9],['rock',60,R*.9,R*1.7,1,4,'#e8c9a0'],['fern',60,6,R*1.3,.5,1]],
    meat:[['conifer',70,R*1.05,R*2.4,1,2.4,'#b98a6a'],['rock',80,R*.5,R*1.8,.5,3.2,'#9a7c74'],['fern',80,7,R*1.3,.5,1.1,'#cfae6a']],
    plant:[['cycad',110,R*.95,R*2.2,1,2.4],['conifer',60,R*1.1,R*2.4,1.5,3],['fern',320,5,R*1.5,.5,1.5]],
    omni:[['cycad',45,R*.9,R*2,1,2],['rock',60,R*.8,R*1.9,.6,3.2,'#f0b070'],['fern',90,6,R*1.3,.5,1,'#e8d070']]}[z.id];
  T.forEach(a=>scatter(...a));
  const water=(c,w,d,x,y,zz)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshStandardMaterial({color:C(c),roughness:.15,metalness:.25}));m.rotation.x=-Math.PI/2;m.position.set(x,y,zz);scene.add(m)};
  if(z.id==='fly')water('#3d7fc4',700,900,R*1.1+350,-.6,0);
  if(z.id==='meat'){const v=new THREE.Mesh(new THREE.CylinderGeometry(9,62,62,28,6,true),new THREE.MeshStandardMaterial({color:C('#4a3538'),roughness:1,flatShading:true}));v.position.set(-25,22,-R*3.1);scene.add(v);
    const lava=new THREE.MeshBasicMaterial({color:C('#ff6a1f'),fog:false}),l=new THREE.Mesh(ball(9,16,8),lava);l.scale.y=.5;l.position.set(-25,53,-R*3.1);scene.add(l);
    for(let i=0;i<14;i++){const s=new THREE.Mesh(ball(1,10,8),new THREE.MeshBasicMaterial({color:C('#55405a'),transparent:true,opacity:.55,fog:false}));scene.add(s);anim.push(t=>{const k=(t*.05+i/14)%1;s.position.set(-25+k*50,55+k*70,-R*3.1);s.scale.setScalar(5+k*17);s.material.opacity=.6*(1-k)})}}
  player.position.set(0,0,R*(z.id==='giant'?.55:.42));yaw=camYaw=Math.PI/2;ui();
  say(z.hello);
}

async function go(fn){if(busy)return;busy=true;close();$('fade').classList.add('on');await wait(380);fn();await wait(120);$('fade').classList.remove('on');busy=false}

/* ---------- buttons on screen ---------- */
function ui(){
  $('back').hidden=!zone;$('where').textContent=zone?zone.name:'Dinosaur park';
  const ch=$('chips');ch.innerHTML='';ch.hidden=!zone;
  if(zone)zone.dinos.forEach(id=>{const b=document.createElement('button');b.textContent=(save.met[id]?'★ ':'')+DINOS[id].name;b.onclick=()=>{audio();meet(dinos.find(d=>d.id===id))};ch.append(b)});
  store();
}
let near=null;
$('act').onclick=()=>{audio();if(!near)return;near.gate?gatePanel(near.gate):meet(near.dino)};
$('back').onclick=()=>{try{speechSynthesis.cancel()}catch(e){}game++;go(buildHub)};
const voiceLabel=()=>$('voice').textContent=save.voice?'Sound on':'Sound off';voiceLabel();
$('voice').onclick=()=>{save.voice=!save.voice;if(!save.voice)try{speechSynthesis.cancel()}catch(e){}voiceLabel();store()};
$('book').onclick=()=>{game++;book()};

let game=0; // goes up to stop any game that is still running
function panel(html,color){const p=$('panel');p.style.setProperty('--k',color||'var(--hot)');p.innerHTML=html;p.hidden=false;p.scrollTop=0;$('joy').hidden=$('act').hidden=true;$('chips').hidden=true;p.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{audio();ACT[b.dataset.a](b.dataset.v)})}
function close(){game++;$('panel').hidden=true;focus=null;lights.forEach(l=>scene.remove(l));lights=[];$('joy').hidden=false;$('chips').hidden=!zone;if(zone)ui()}
const ACT={close(){try{speechSynthesis.cancel()}catch(e){}close()},enter(id){const z=ZONES.find(z=>z.id===id),g=gates.find(g=>g.z===z);tone(180,.5,'sawtooth',.08,90);
   if(g){close();busy=true;g.opening=true;$('joy').hidden=true;setTimeout(()=>{busy=false;go(()=>buildZone(z))},750)}else go(()=>buildZone(z))},
  again(){factCard()},next(){fi=(fi+1)%4;factCard()},games(){gamesMenu()},facts(){factCard()},dance(){dance()},feed(){feed()},quiz(){quiz()},
  find(id){const z=ZONES.find(z=>z.dinos.includes(id));if(!busy)go(()=>buildZone(z)).then(()=>meet(dinos.find(d=>d.id===id)))}};

function gatePanel(z){
  panel(`<h2>${z.name}</h2><p>${z.hello}</p>
  <a class="tv" href="https://www.youtube.com/watch?v=${z.video.id}" target="_blank" rel="noopener"><svg viewBox="0 0 120 90" aria-hidden="true"><path d="M44 6L60 20L78 4" stroke="#ffd43b" stroke-width="4" fill="none"/><rect x="4" y="18" width="112" height="66" rx="12" fill="#a8642a"/><rect x="12" y="26" width="82" height="50" rx="8" fill="#bff0ff"/><circle cx="105" cy="38" r="5" fill="#ffd43b"/><circle cx="105" cy="54" r="5" fill="#ffd43b"/><path d="M12 64Q50 54 94 66V68Q94 76 86 76H20Q12 76 12 68Z" fill="#4fae4a"/><circle cx="53" cy="51" r="17" fill="#ff2b2b"/><path d="M47 42L63 51L47 60Z" fill="#fff"/></svg><div><b>Watch a video first: ${z.video.title}</b><span>By ${z.video.by}. Opens YouTube, so ask a grown-up.</span></div></a>
  <div class="row"><button class="hot" data-a="enter" data-v="${z.id}">Open the gate</button><button class="plain" data-a="close">Not yet</button></div>`,z.color);
  say(z.name+'. '+z.hello);
}

/* ---------- meeting a dinosaur ---------- */
let cur=null,fi=0;
const pitchOf=d=>clamp(1.5-d.L*.03,.5,1.5);
function meet(d){if(!d||busy)return;if(d.friend&&!zone){focus=d;cur=d;d.go=null;roar(d.L);
    panel(`<h2>Welcome to Dinosaur World!</h2><p>I am a Gallimimus. Walk up to a gate and tap it. Every gate has different animals inside. Can you win all ${MAX} stars?</p><div class="row"><button class="hot" data-a="close">Let's go!</button></div>`);say(`Welcome to Dinosaur World! I am a Gallimimus. Walk up to a gate and tap it. Every gate has different animals inside. Can you win all ${MAX} stars?`,1.3);return}
  cur=d;focus=d;fi=0;d.go=null;d.camA=null;roar(d.L);d.pose.roar=1;factCard(true)}
let seen={};
function factCard(first){const d=cur,i=DINOS[d.id];(seen[d.id]=seen[d.id]||new Set).add(fi);
  const isNew=seen[d.id].size===4&&!save.met[d.id];if(isNew){save.met[d.id]=1;store();setTimeout(win,200)}
  const s=i.size<1.9?i.size.toFixed(1):Math.round(i.size);
  panel(`<h2>${i.name}</h2><div class="meta"><span class="tag">${i.diet}</span>${i.fly?'Flying reptile, ':''}${s} metres ${i.fly?'from wing to wing':'long'}<br>Say it: ${i.say}</div><p class="fact">${i.facts[fi]}</p>${isNew?'<p>You heard all four facts. You win a star!</p>':''}
  <div class="row"><button data-a="next">Next fact (${fi+1}&nbsp;of&nbsp;4)</button><button class="hot" data-a="games">Play games</button><button class="plain" data-a="again">Say it again</button><button class="plain" data-a="close">Bye bye</button></div>`,zone.color);
  say((first?`Hello! I am ${i.name}. `:'')+i.facts[fi],pitchOf(d));
}
const wonKey=g=>zone.id+'-'+g;
function gamesMenu(){const st=g=>save.won[wonKey(g)]?' ★':'';
  panel(`<h2>Play with ${DINOS[cur.id].name}</h2><p>Which game shall we play?</p><div class="row"><button class="hot" data-a="dance">Dino dance${st('dance')}</button><button class="leaf" data-a="feed">Feeding time${st('feed')}</button><button data-a="quiz">True or false${st('quiz')}</button><button class="plain" data-a="facts">Back to facts</button></div>`,zone.color);say('Which game shall we play?',pitchOf(cur))}
function finish(g,text){const k=wonKey(g),n=!save.won[k];save.won[k]=1;store();win();cur.pose.jump=1;const all=Object.keys(save.won).length+Object.keys(save.met).length>=MAX;
  const msg=all?'You got every star in the park! You are a dinosaur champion!':text+(n?' You win a star!':'');
  panel(`<h2>Roarsome!</h2><p>${msg}</p><div class="row"><button class="hot" data-a="games">More games</button><button data-a="${g}">Play again</button><button class="plain" data-a="close">Explore</button></div>`,zone.color);say(msg,pitchOf(cur))}

/* dino dance: copy the moves */
const MOVES=[['stomp','Stomp','#d3301f','M10 4h9v14h9v9H10z'],['spin','Spin','#1d6fc2','M16 4a12 12 0 1 1-11 7l4 2a8 8 0 1 0 7-5v5L8 7l8-7z'],['jump','Jump','#178047','M16 2l12 13h-7v14H11V15H4z'],['roar','Roar','#8b36c4','M4 6l22-4-6 12 8 14-24-4 8-9z']];
async function dance(){const me=++game,d=cur;
  panel(`<h2>Dino dance</h2><p id="msg">Watch me dance, then copy my moves!</p><div class="moves">${MOVES.map(m=>`<button id="m-${m[0]}" style="background:${m[2]}"><svg viewBox="0 0 32 32" aria-hidden="true"><path fill="#fff" d="${m[3]}"/></svg>${m[1]}</button>`).join('')}</div><div class="dots" id="dots"></div><div class="row"><button class="plain" data-a="games">Stop dancing</button></div>`,zone.color);
  ['#ff3b6b','#3bd0ff','#ffe23b'].forEach((c,i)=>{const l=new THREE.PointLight(C(c),0,d.L*4+10);scene.add(l);lights.push(l)});
  say('Watch me dance, then copy my moves!',pitchOf(d));
  const msg=t=>{const e=$('msg');if(e)e.textContent=t};let expect=null;
  const doMove=(m,i)=>{const b=$('m-'+m);if(b){b.classList.add('lit');setTimeout(()=>b.classList.remove('lit'),330)}d.pose[m]=1;if(m==='roar')roar(d.L);else tone([196,262,392][i]||260,.3,'square',.1);if(m==='stomp')tone(75,.3,'sine',.5,35)};
  MOVES.forEach((m,i)=>$('m-'+m[0]).onclick=()=>{audio();if(expect)expect(m[0],i)});
  await wait(2600);const rounds=[2,3,4,5];let last=-1;
  for(let r=0;r<rounds.length;r++){const seq=Array.from({length:rounds[r]},()=>{let k;do{k=Math.random()*4|0}while(k===last);return last=k});
    for(let ok=false;!ok;){if(game!==me)return;expect=null;msg('Watch me…');$('dots').innerHTML='';await wait(700);
      for(const k of seq){if(game!==me)return;doMove(MOVES[k][0],k);await wait(820)}
      if(game!==me)return;msg('Your turn! Copy my moves.');$('dots').innerHTML=seq.map(()=>'<i></i>').join('');
      ok=await new Promise(res=>{let n=0;expect=(m,i)=>{doMove(m,i);const dot=$('dots').children[n];if(MOVES[seq[n]][0]===m){dot.className='y';if(++n===seq.length){expect=null;res(true)}}else{dot.className='n';expect=null;res(false)}}});
      if(game!==me)return;await wait(650);if(game!==me)return;
      if(ok){msg(['Good moves!','Brilliant!','Wow, amazing!','Superstar!'][r]);win()}else{msg('Nearly! Let\'s try that one again.');tone(220,.3,'triangle',.12,160)}
      await wait(1100)}}
  if(game===me){lights.forEach(l=>scene.remove(l));lights=[];finish('dance','What a dancer!')}}

/* feeding time */
function feed(){const me=++game,d=cur,i=DINOS[d.id];const list=shuffle([...i.yes,...i.no]);let n=0,res=[];
  const show=()=>{if(game!==me)return;const f=FOODS[list[n]];panel(`<h2>Feeding time</h2><div class="food">${f[1]}<p>${f[0]}!<br>Would ${i.name} eat this?</p></div><div class="dots">${list.map((_,k)=>`<i class="${res[k]||''}"></i>`).join('')}</div><div class="row"><button class="leaf" id="yum">Yum!</button><button class="hot" id="yuck">Yuck!</button><button class="plain" data-a="games">Stop</button></div>`,zone.color);game=me;
    say(f[0]+'! Would I eat this?',pitchOf(d));$('yum').onclick=()=>pick(true);$('yuck').onclick=()=>pick(false)};
  const pick=async v=>{audio();const id=list[n],eats=i.yes.includes(id),ok=v===eats,f=FOODS[id][0].toLowerCase();res[n]=ok?'y':'n';
    const t=(ok?'Right! ':'Oops! ')+(SILLY.includes(id)?`There was no such thing in dinosaur times. Yuck!`:eats?`Yum, I love ${f.startsWith('a ')?f:f}!`:`Yuck! I don't eat ${f}.`);
    eats?d.chew=1.6:d.shake=1;tone(ok?660:200,.3);
    panel(`<h2>${ok?'Yes!':'Not quite!'}</h2><p>${t}</p><div class="dots">${list.map((_,k)=>`<i class="${res[k]||''}"></i>`).join('')}</div><div class="row"><button class="hot" id="nx">${n+1<list.length?'Next food':'Finish'}</button></div>`,zone.color);say(t,pitchOf(d));
    $('nx').onclick=()=>{if(game!==me)return;n++;const g=res.filter(r=>r==='y').length;n<list.length?show():finish('feed',`My tummy is full! You got ${g} out of ${list.length}.`)}};
  show()}

/* true or false */
function quiz(){const me=++game,q=shuffle(zone.dinos.flatMap(id=>DINOS[id].quiz.map(x=>[...x,id])));let n=0,res=[];const dots=()=>`<div class="dots">${q.map((_,k)=>`<i class="${res[k]||''}"></i>`).join('')}</div>`;
  const show=()=>{const d=dinos.find(d=>d.id===q[n][3]);if(d){cur=focus=d}panel(`<h2>True or false?</h2><p class="fact">${q[n][0]}</p>${dots()}<div class="row"><button class="leaf" id="tr">True</button><button class="hot" id="fa">False</button><button class="plain" data-a="games">Stop</button></div>`,zone.color);say('True or false? '+q[n][0]);$('tr').onclick=()=>pick(true);$('fa').onclick=()=>pick(false)};
  const pick=v=>{audio();const ok=v===q[n][1];res[n]=ok?'y':'n';tone(ok?660:200,.3);if(ok)cur.pose.jump=1;else cur.shake=1;
    panel(`<h2>${ok?'You got it!':'Good try!'}</h2><p class="fact">${q[n][2]}</p>${dots()}<div class="row"><button class="hot" id="nx">${n+1<q.length?'Next one':'Finish'}</button></div>`,zone.color);say((ok?'You got it! ':'Good try! ')+q[n][2]);
    $('nx').onclick=()=>{if(game!==me)return;n++;const g=res.filter(r=>r==='y').length;n<q.length?show():finish('quiz',`You got ${g} out of ${q.length}. Clever explorer!`)}};
  show()}

function book(){const all=Object.keys(DINOS),n=Object.keys(save.met).length+Object.keys(save.won).length;focus=null;
  panel(`<h2>Dino book</h2><p>You have ${n} of ${MAX} stars. Hear all four facts to fill in a page. Tap a name to visit.</p><div class="book">${all.map(id=>`<button class="${save.met[id]?'':'no'}" data-a="find" data-v="${id}">${save.met[id]?'★ ':''}${DINOS[id].name}</button>`).join('')}</div><div class="row"><button class="hot" data-a="close">Close</button></div>`)}

/* ---------- walking and looking ---------- */
const joy={x:0,y:0},keys={};
{const j=$('joy'),k=j.firstElementChild;let id=null;const mv=e=>{const r=j.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/46,y=(e.clientY-r.top-r.height/2)/46;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}joy.x=x;joy.y=y;k.style.transform=`translate(${x*38}px,${y*38}px)`;target=null};
 j.onpointerdown=e=>{id=e.pointerId;try{j.setPointerCapture(id)}catch(e){}mv(e)};j.onpointermove=e=>{if(e.pointerId===id)mv(e)};j.onpointerup=j.onpointercancel=()=>{id=null;joy.x=joy.y=0;k.style.transform=''}}
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=1;if(e.key==='Escape'&&!$('panel').hidden)ACT.close()});addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=0});addEventListener('blur',()=>{for(const k in keys)keys[k]=0});
{const c=$('c');let p=null;c.onpointerdown=e=>{audio();p={x:e.clientX,y:e.clientY,m:0,id:e.pointerId}};
 c.onpointermove=e=>{if(!p||e.pointerId!==p.id)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.m+=Math.abs(dx)+Math.abs(dy);p.x=e.clientX;p.y=e.clientY;if(p.m>8){if(focus)focus.camA=(focus.camA??.75)-dx*.008;else{camYaw+=dx*.006;camPitch=clamp(camPitch+dy*.004,.05,.9)}}};
 c.onpointerup=c.onpointercancel=e=>{if(p&&p.m<=8&&e.type==='pointerup')tap(e.clientX,e.clientY);p=null}}
function tap(x,y){if(busy||!$('title').hidden||!$('panel').hidden)return;ray.setFromCamera(new THREE.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera);
  const h=ray.intersectObjects(things,true)[0];if(h){const u=h.object.userData.hit;if(u&&u.gate)return gatePanel(u.gate);if(u&&u.dino)return meet(u.dino)}
  const g=ray.intersectObject(scene.ground)[0];if(g)target=g.point}

const V=new THREE.Vector3,look=new THREE.Vector3,camPos=new THREE.Vector3(0,6,20),camLook=new THREE.Vector3;let snap=true,view=0;
function size(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}addEventListener('resize',size);size();

function stepDino(d,dt,t){
  const P=d.pose,f=focus===d,still=f||!!focus;
  for(const k in P)P[k]=Math.max(0,P[k]-dt*(k==='roar'?1.1:1.35));
  const s=k=>P[k]>0?Math.sin(P[k]*Math.PI):0;let mv=0;
  if(d.fly){ // circle in the sky, come down to talk
    if(!f){d.a+=dt*.16*(d.L<3?1.8:1);const r=d.roam*2+4,tx=d.home[0]+Math.cos(d.a)*r,tz=d.home[1]+Math.sin(d.a)*r,k=1-Math.exp(-dt*1.5);d.x+=(tx-d.x)*k;d.z+=(tz-d.z)*k;d.y+=((d.L<3?2.2+Math.sin(t)*.4:d.h)-d.y)*k;turn(d,-d.a-Math.PI/2,dt)}
    else d.y+=((d.L*.28+1)-d.y)*(1-Math.exp(-dt*2));
    d.U.uFlap.value=Math.sin(t*(d.L<3?9:f?4:2.6)+d.h)*(f?.8:.55);
  }else if(!still){d.t-=dt;if(!d.go&&d.t<0){const a=rnd(0,6.28),r=rnd(.3,1)*d.roam;d.go=[d.home[0]+Math.cos(a)*r,d.home[1]+Math.sin(a)*r]}
    if(d.go){const dx=d.go[0]-d.x,dz=d.go[1]-d.z,l=Math.hypot(dx,dz),sp=clamp(d.L*.11,.5,2);if(l<.4){d.go=null;d.t=rnd(2,6)}else{const e=turn(d,Math.atan2(-dz,dx),dt*.7);if(e<.6){d.x+=Math.cos(d.r)*sp*dt;d.z-=Math.sin(d.r)*sp*dt;mv=1;if(l<1.500&&e>.3)d.go=null}}}}
  d.walk=lerp(d.walk,mv,1-Math.exp(-dt*5));const rate=clamp(5-d.L*.13,1.5,6);d.ph=(d.ph||0)+dt*rate*d.walk;
  const st=s('stomp');d.legs.forEach((l,i)=>{l.me.rotation.z=Math.sin(d.ph+l.ph)*.32*d.walk+(i%2?0:st*.75);l.me.position.y=l.y+Math.max(0,Math.cos(d.ph+l.ph))*.05*l.y*d.walk+(i%2?0:st*.12*l.y)});
  d.shake=Math.max(0,(d.shake||0)-dt);d.chew=Math.max(0,(d.chew||0)-dt);
  const jump=s('jump'),talking=f&&talk>0?Math.abs(Math.sin(t*9))*.5:0;
  d.U.uT.value+=dt*(1+st);d.U.uJaw.value=Math.max(talking,s('roar')*1.1,d.chew>0?Math.abs(Math.sin(t*11))*.8:0);
  d.U.uNod.value=s('roar')*1.8+(talking?Math.sin(t*4)*.35:0)-(d.chew>0?1.2:0)-st*.5;
  d.g.position.set(d.x,d.y+jump*d.L*.16-(d.fly?st*d.L*.14:0),d.z);
  d.g.rotation.set(d.fly&&!f?-.2:0,(d.r||0)+(P.spin>0?(1-P.spin)**2*(3-2*(1-P.spin))*Math.PI*2:0)+Math.sin(d.shake*25)*.16*(d.shake>0?1:0),0);
}
function turn(d,a,dt){d.r=d.r||0;let e=((a-d.r+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;d.r+=clamp(e,-dt*1.3,dt*1.3);return Math.abs(e)}

function frame(){
  requestAnimationFrame(frame);if(!scene)return;const dt=Math.min(.05,clock.getDelta()),t=clock.elapsedTime;talk=Math.max(0,talk-dt);
  const open=$('panel').hidden&&$('title').hidden&&!busy;
  let x=joy.x+(keys.arrowright||keys.d?1:0)-(keys.arrowleft||keys.a?1:0),y=joy.y+(keys.arrowdown||keys.s?1:0)-(keys.arrowup||keys.w?1:0),mx=0,mz=0;
  if(open){if(x||y){target=null;const l=Math.min(1,Math.hypot(x,y)),a=Math.atan2(-y,x);const w=camYaw-Math.PI/2+a;mx=Math.cos(w)*l;mz=-Math.sin(w)*l;camYaw-=x*dt*1.1}
    else if(target){V.copy(target).sub(player.position);V.y=0;const l=V.length();if(l<.4)target=null;else{mx=V.x/l;mz=V.z/l}}}
  const sp=zone&&zone.id==='giant'?9:7,m=Math.hypot(mx,mz);
  if(m>.05){const a=Math.atan2(-mz,mx);let e=((a-yaw+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;yaw+=e*(1-Math.exp(-dt*12));player.position.x+=mx*sp*dt;player.position.z+=mz*sp*dt;
    const r=Math.hypot(player.position.x,player.position.z),mr=R*(zone?.98:.76);if(r>mr){player.position.x*=mr/r;player.position.z*=mr/r;target=null}}
  player.position.y=Math.abs(Math.sin(walkT))*.06*m;walkT+=dt*11*m;player.rotation.y=yaw;const sw=Math.sin(walkT)*.7*Math.min(1,m);player.legs[0].rotation.z=sw;player.legs[1].rotation.z=-sw;player.arms[0].rotation.z=-sw;player.arms[1].rotation.z=sw;
  dinos.forEach(d=>stepDino(d,dt,t));anim.forEach(f=>f(t));
  gates.forEach(g=>{g.open=lerp(g.open,g.opening?1:0,1-Math.exp(-dt*4));g.g.doors.forEach(([d,s])=>d.rotation.y=s*g.open*1.9)});
  lights.forEach((l,i)=>{const d=cur,a=t*2+i*2.1;l.intensity=2.2+Math.sin(t*7+i*2)*1.2;l.position.set(d.x+Math.cos(a)*d.L*.7,d.L*.5+2,d.z+Math.sin(a)*d.L*.7)});
  // what is close by?
  if(open){near=null;let best=zone?6:11;if(zone)dinos.forEach(d=>{const l=Math.hypot(d.x-player.position.x,d.z-player.position.z)-d.L*.5;if(l<best){best=l;near={dino:d}}});else{gates.forEach(g=>{const l=g.g.position.distanceTo(player.position);if(l<best){best=l;near={gate:g.z}}})}
    const a=$('act');a.hidden=!near;if(near){const tx=near.gate?'Visit '+near.gate.name.toLowerCase():'Say hello to '+DINOS[near.dino.id].name;if(a.textContent!==tx)a.textContent=tx}}
  // camera
  let want=0;
  if(!$('title').hidden){const a=Math.PI/2+Math.sin(t*.15)*.25;V.set(Math.cos(a)*22,5.5,Math.sin(a)*22);look.set(0,4.5,-14)}
  else if(focus){const d=focus,ph=$('panel').hidden?0:$('panel').offsetHeight;want=ph;const fr=Math.max(.3,(innerHeight-ph-60)/innerHeight),tf=Math.tan(camera.fov*Math.PI/360),H=d.fly?d.L*.5:d.top,ca=d.camA??.75;
    const W=d.fly?d.L*1.1:d.L*(.45+.5*Math.abs(Math.sin(ca))),dist=Math.max(W*.56/(tf*camera.aspect),H*.62/(tf*fr),1.5)+d.L*.22;const b=(d.r||0)+ca,cy=d.fly?d.y:H*.5,mid=d.fly?0:(d.front+d.back)/2;
    look.set(d.x+Math.cos(d.r||0)*mid,cy,d.z-Math.sin(d.r||0)*mid);V.set(look.x+Math.cos(b)*dist,Math.max(.5,cy+dist*.12),look.z-Math.sin(b)*dist)}
  else{const D=zone&&zone.id==='giant'?8:6.2;V.set(player.position.x-Math.cos(camYaw)*Math.cos(camPitch)*D,1.3+Math.sin(camPitch)*D,player.position.z+Math.sin(camYaw)*Math.cos(camPitch)*D);look.set(player.position.x+Math.cos(camYaw)*3,zone&&zone.id==='giant'?3.2:2,player.position.z-Math.sin(camYaw)*3)}
  const k=snap?1:1-Math.exp(-dt*4.5);camPos.lerp(V,k);camLook.lerp(look,k);snap=false;
  camera.position.copy(camPos);camera.position.y=Math.max(camera.position.y,height(camPos.x,camPos.z)+.5);camera.lookAt(camLook);
  view=lerp(view,want,k);view>1?camera.setViewOffset(innerWidth,innerHeight,0,view/2-20,innerWidth,innerHeight):camera.clearViewOffset();
  player.visible=!focus;
  if(focus)V.copy(focus.g.position).sub(camera.position);dinos.forEach(d=>{d.g.visible=!focus||d===focus||look.copy(d.g.position).sub(camera.position).dot(V)/V.length()>V.length()+focus.L*.4});if(focus)look.copy(camLook);
  const c=focus?look:player.position,e=focus?Math.max(4,focus.L*.8):zone&&zone.id==='giant'?45:30,sc=sun.shadow.camera;if(sc.right!==e){sc.left=sc.bottom=-e;sc.right=sc.top=e;sc.near=1;sc.far=e*6+40;sc.updateProjectionMatrix()}
  sun.target.position.set(c.x,0,c.z);sun.position.set(c.x+e*1.1,e*2+6,c.z+e*1.3);
  renderer.render(scene,camera);
}

/* ---------- start ---------- */
const start=async data=>{
  try{await Promise.race([document.fonts.load('60px "Bowlby One"'),wait(2500)])}catch(e){}
  buildHub();$('load').textContent='Meet dinosaurs, hear their facts and dance with them!';$('go').hidden=false;frame();
  $('go').onclick=()=>{audio();$('title').hidden=true;$('top').hidden=$('joy').hidden=false;meet(dinos[0])};
  const z=ZONES.find(z=>z.id===(data&&data.zone));if(z){$('title').hidden=true;$('top').hidden=$('joy').hidden=false;buildZone(z)}
};
const hot=window.claude&&window.claude.hot;
if(hot&&hot.snapshot)hot.snapshot(()=>({zone:zone?zone.id:''}));
hot&&hot.ready?hot.ready(start):start({});
}
