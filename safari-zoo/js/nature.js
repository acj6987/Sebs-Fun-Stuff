// Sky, sunlight, ground, swaying grass, trees, rocks and water. Shared by the safari and the zoo.
const NATURE=(function(){
const texCache={};
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h||w;return[c,c.getContext('2d')]}
function toTex(c,srgb=true,rep=1){const t=new T.CanvasTexture(c);if(srgb)t.encoding=T.sRGBEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rep,rep);t.anisotropy=8;return t}
function normalFrom(c,strength){
  const S=c.width,g=c.getContext('2d'),d=g.getImageData(0,0,S,S).data,h=new Float32Array(S*S);
  for(let i=0;i<S*S;i++)h[i]=(d[i*4]+d[i*4+1]+d[i*4+2])/765;
  const [o,og]=canvas(S),img=og.createImageData(S,S);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){
    const l=h[y*S+(x-1+S)%S],r=h[y*S+(x+1)%S],u=h[((y-1+S)%S)*S+x],dn=h[((y+1)%S)*S+x];
    const nx=(l-r)*strength,ny=(u-dn)*strength,len=Math.hypot(nx,ny,1),k=(y*S+x)*4;
    img.data[k]=(nx/len*.5+.5)*255;img.data[k+1]=(ny/len*.5+.5)*255;img.data[k+2]=255/len*.5+127;img.data[k+3]=255}
  og.putImageData(img,0,0);return o;
}

/* ---------- sky and light ---------- */
function skyMaterial(E,sunDir){
  return new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,
    uniforms:{zen:{value:new T.Color(E.zen)},hor:{value:new T.Color(E.hor)},sunDir:{value:sunDir},sunCol:{value:new T.Color('#fff0d0')}},
    vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform vec3 zen;uniform vec3 hor;uniform vec3 sunDir;uniform vec3 sunCol;varying vec3 vD;
      void main(){vec3 d=normalize(vD);float h=d.y;
        vec3 col=mix(hor,zen,pow(clamp(h,0.,1.),.42));
        if(h<0.)col=hor*.92;
        float s=max(dot(d,normalize(sunDir)),0.);
        col+=sunCol*(pow(s,5.)*.18+pow(s,48.)*.45);
        col+=sunCol*smoothstep(.99955,.9998,s)*6.;
        col=mix(col,hor*1.02,exp(-max(h,0.)*18.)*.45);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`});
}
function cloudTexture(){
  if(texCache.cloud)return texCache.cloud;const[c,g]=canvas(256,128),r=rng(3);
  for(let i=0;i<60;i++){const x=40+r()*176,y=50+r()*40-Math.abs(x-128)*.15,rad=18+r()*30;const gr=g.createRadialGradient(x,y,0,x,y,rad);
    gr.addColorStop(0,'rgba(255,255,255,.55)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,256,128)}
  return texCache.cloud=toTex(c,true);
}
/* ---------- real photo skies (Poly Haven, CC0): the sun is in the middle of each picture ---------- */
const SKIES={partly:{el:.835,hor:'#a1a4b3'},clear:{el:.749,hor:'#c7cfd9'},clouds:{el:.751,hor:'#c3cbc8'}};
const HAB_SKY={savanna:'partly',woodland:'partly',dream:'partly',rainforest:'clouds',jungle:'clouds',dino:'clouds',outback:'clear',polar:'clear',ocean:'partly'};
const skyTex={};
function skyFor(hab){return HAB_SKY[hab]||'partly'}
function loadSky(key){
  if(skyTex[key]!==undefined)return Promise.resolve(skyTex[key]);
  return new Promise(res=>new T.TextureLoader().load('sky/'+key+'.jpg',t=>{t.encoding=T.sRGBEncoding;t.generateMipmaps=false;t.minFilter=T.LinearFilter;t.wrapS=T.RepeatWrapping;res(skyTex[key]=t)},undefined,()=>res(skyTex[key]=null)));
}
function photoSkyMaterial(tex,az,tint){
  return new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,
    uniforms:{map:{value:tex},az:{value:az},tint:{value:new T.Color(tint||'#ffffff')},skyA:SKY_ALPHA},
    vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D map;uniform float az,skyA;uniform vec3 tint;varying vec3 vD;
      void main(){vec3 d=normalize(vD);float u=fract((atan(d.z,d.x)-az)/6.2831853+.5);float el=asin(clamp(d.y,-1.,1.));
        float v=clamp((el+.2618)/1.8326,.002,.998);gl_FragColor=vec4(texture2D(map,vec2(u,v)).rgb*tint,skyA); // alpha 0 tells the camera effects "this is sky"
        #include <encodings_fragment>
      }`});
}
// sky dome, clouds, sun light and image-based lighting for the scene
function setupSky(R,scene,E,opts={}){
  const key=opts.sky,photo=key&&skyTex[key]&&!opts.noPhoto?skyTex[key]:null;
  if(photo){E._fog0=E._fog0||E.fog;E._hor0=E._hor0||E.hor;const h=new T.Color(SKIES[key].hor);
    E.fog='#'+new T.Color(E._fog0).lerp(h,.65).getHexString();E.hor='#'+new T.Color(E._hor0).lerp(h,.65).getHexString()}
  else if(E._fog0){E.fog=E._fog0;E.hor=E._hor0}
  const el=photo?SKIES[key].el:E.sunEl,az=opts.az||.9,sunDir=V(Math.cos(el)*Math.cos(az),Math.sin(el),Math.cos(el)*Math.sin(az)).normalize();
  const tint=E===ENV.polar?'#eef6ff':E===ENV.outback?'#fff2e4':E===ENV.dino?'#f4f0e4':'#ffffff';
  const skyMat=()=>photo?photoSkyMaterial(photo,az,tint):skyMaterial(E,sunDir);
  const sky=new T.Mesh(new T.SphereGeometry(950,48,24),skyMat());sky.renderOrder=-10;scene.add(sky);
  const cl=new T.Group();sky.add(cl);const cm=new T.SpriteMaterial({map:cloudTexture(),fog:false,depthWrite:false,transparent:true,opacity:.95});
  const r=rng(hash(E.zen));
  for(let i=0;i<(photo?0:opts.clouds??26);i++){const s=new T.Sprite(cm);const a=r()*6.28,d=300+r()*500;s.position.set(Math.cos(a)*d,180+r()*160,Math.sin(a)*d);s.scale.set(220+r()*200,90+r()*60,1);cl.add(s)}
  scene.fog=new T.Fog(E.fog,opts.fogNear||110,opts.fogFar||620);scene.background=new T.Color(E.hor);
  // environment light from the sky
  const pm=new T.PMREMGenerator(R),es=new T.Scene();es.add(new T.Mesh(new T.SphereGeometry(50,32,16),skyMat()));
  const gnd=new T.Mesh(new T.CircleGeometry(48,32),new T.MeshBasicMaterial({color:E.ground}));gnd.rotation.x=-Math.PI/2;gnd.position.y=-2;es.add(gnd);
  scene.environment=pm.fromScene(es,.02,.1,200).texture;pm.dispose();
  const sun=new T.DirectionalLight('#fff1dc',2.0);sun.castShadow=true;sun.shadow.mapSize.set(QUALITY.shadow,QUALITY.shadow);
  const sc=sun.shadow.camera;sc.left=sc.bottom=-75;sc.right=sc.top=75;sc.near=1;sc.far=500;sun.shadow.bias=-.0003;sun.shadow.normalBias=.04;
  scene.add(sun);scene.add(sun.target);
  scene.add(new T.HemisphereLight(E.zen,E.ground,.25));
  return{sky,sun,sunDir,follow(x,y,z){sky.position.set(x,y,z);sun.position.set(x+sunDir.x*200,y+sunDir.y*200,z+sunDir.z*200);sun.target.position.set(x,y,z)}};
}

/* ---------- ground ---------- */
/* ---------- real photo ground (ambientCG, CC0), kept as detail on top of each place's own colours ---------- */
const GROUND_FOR={savanna:'savanna',rainforest:'rainforest',jungle:'jungle',woodland:'woodland',outback:'outback',polar:'polar',ocean:'ocean',dino:'dino',carnivore:'dino',dream:'woodland'};
const gPhoto={};
function loadGround(habs){
  const want=[...new Set(habs.map(h=>GROUND_FOR[h]).filter(Boolean))].filter(g=>gPhoto[g]===undefined);
  const ld=f=>new Promise(res=>new T.TextureLoader().load('ground/'+f+'.jpg',res,undefined,()=>res(null)));
  return Promise.all(want.map(g=>Promise.all([ld(g),ld(g+'_n')]).then(([m,n])=>{if(!m||!n){gPhoto[g]=null;return}
    m.encoding=T.sRGBEncoding;for(const t of[m,n]){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.userData.photo=2.2}gPhoto[g]={map:m,normal:n}})));
}
// the photo is used at two sizes and blended, so you can't see it repeating across the hills
function photoGround(mat){
  const m=mat.map;if(!m||!m.userData||!m.userData.photo)return mat;const k=m.userData.photo.toFixed(2),k2=(m.userData.photo*.23).toFixed(3);
  mat.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader
    .replace('#include <map_fragment>',`vec4 tA=texture2D(map,vUv*${k});vec4 tB=texture2D(map,vUv*${k2}+vec2(.37,.71));diffuseColor*=mix(tA,tB,.42);`)
    .replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replace('texture2D( normalMap, vUv )',`mix(texture2D(normalMap,vUv*${k}),texture2D(normalMap,vUv*${k2}+vec2(.37,.71)),.42)`))};
  mat.customProgramCacheKey=()=>'pground'+k;return mat;
}
function groundTextures(hab){
  if(GROUND_FOR[hab]&&gPhoto[GROUND_FOR[hab]])return gPhoto[GROUND_FOR[hab]];
  if(texCache['g'+hab])return texCache['g'+hab];
  const S=512,[c,g]=canvas(S),r=rng(hash(hab));
  const tone=(l,a)=>`rgba(${l},${l},${l},${a})`;
  g.fillStyle='#d8d8d8';g.fillRect(0,0,S,S);
  for(let i=0;i<500;i++){const x=r()*S,y=r()*S,rad=10+r()*40;const gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,tone(r()<.5?170:245,.25));gr.addColorStop(1,tone(200,0));g.fillStyle=gr;g.fillRect(x-rad,y-rad,rad*2,rad*2)}
  if(hab==='polar'){for(let i=0;i<5000;i++){g.fillStyle=tone(r()<.5?235:205,.5);g.fillRect(r()*S,r()*S,2,2)}}
  else if(hab==='outback'){for(let i=0;i<9000;i++){g.fillStyle=tone(r()<.5?140:250,.6);const s=1+r()*3;g.beginPath();g.arc(r()*S,r()*S,s,0,7);g.fill()}
    for(let i=0;i<260;i++){g.fillStyle=tone(120+r()*120|0,.9);g.beginPath();g.ellipse(r()*S,r()*S,3+r()*5,2+r()*4,r()*3,0,7);g.fill()}}
  else{const n=hab==='savanna'?16000:20000;
    for(let i=0;i<n;i++){const x=r()*S,y=r()*S,l=4+r()*12,a=(r()-.5)*.8;g.strokeStyle=tone(r()<.5?120:255,.45);g.lineWidth=1+r();g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.sin(a)*l,y-Math.cos(a)*l);g.stroke()}
    for(let i=0;i<1400;i++){g.fillStyle=tone(110,.35);g.beginPath();g.arc(r()*S,r()*S,1+r()*2,0,7);g.fill()}}
  return texCache['g'+hab]={map:toTex(c,true),normal:toTex(normalFrom(c,hab==='polar'?2:5),false)};
}
function rockTextures(){
  if(texCache.rock)return texCache.rock;const S=256,[c,g]=canvas(S),r=rng(9);
  g.fillStyle='#b8b8b8';g.fillRect(0,0,S,S);
  for(let i=0;i<4000;i++){const l=110+r()*140|0;g.fillStyle=`rgba(${l},${l},${l},.35)`;g.fillRect(r()*S,r()*S,1+r()*4,1+r()*3)}
  for(let i=0;i<40;i++){g.strokeStyle='rgba(60,60,60,.5)';g.lineWidth=1;g.beginPath();let x=r()*S,y=r()*S;g.moveTo(x,y);for(let j=0;j<6;j++){x+=(r()-.5)*40;y+=(r()-.5)*40;g.lineTo(x,y)}g.stroke()}
  return texCache.rock={map:toTex(c,true),normal:toTex(normalFrom(c,4),false)};
}
function waterNormal(){
  if(texCache.water)return texCache.water;const S=256,[c,g]=canvas(S),r=rng(4);
  g.fillStyle='#808080';g.fillRect(0,0,S,S);
  for(let i=0;i<300;i++){const x=r()*S,y=r()*S,rad=6+r()*24;const gr=g.createRadialGradient(x,y,0,x,y,rad);const l=r()<.5?40:220;gr.addColorStop(0,`rgba(${l},${l},${l},.35)`);gr.addColorStop(1,'rgba(128,128,128,0)');g.fillStyle=gr;g.fillRect(x-rad,y-rad,rad*2,rad*2)}
  return texCache.water=toTex(normalFrom(c,3),false,6);
}
function waterMesh(r,col){
  const n=waterNormal().clone();n.needsUpdate=true;n.repeat.set(r/6,r/6);
  const m=new T.Mesh(new T.CircleGeometry(r,48),new T.MeshStandardMaterial({color:col,roughness:.04,metalness:.15,normalMap:n,normalScale:new T.Vector2(.35,.35),transparent:true,opacity:.93,envMapIntensity:1.2}));
  m.rotation.x=-Math.PI/2;m.receiveShadow=true;m.userData.water=n;return m;
}

/* ---------- grass that sways in the wind, follows the camera and sits on the hills ---------- */
const HGLSL=`uniform vec4 uPonds[8];uniform int uNP;uniform float uFlat;uniform float uHalf;
float baseH(vec2 p){return 2.4*sin(p.x*.012)*cos(p.y*.010)+1.3*sin(p.x*.029+p.y*.018)+.55*sin(p.x*.071)*sin(p.y*.063)+1.8*sin(p.x*.004+1.)*cos(p.y*.005+.4);}
float groundH(vec2 p,out float wet){wet=0.;if(uFlat>.5)return 0.;float h=baseH(p);float d=max(abs(p.x),abs(p.y));if(d>uHalf-60.)h+=pow(d-(uHalf-60.),1.5)*.09;
  for(int i=0;i<8;i++){if(i>=uNP)break;vec4 q=uPonds[i];float dd=length(p-q.xy);if(dd<q.z*1.4){float t=smoothstep(q.z*.75,q.z*1.4,dd);h=h*t+(q.w-.9)*(1.-t);}if(dd<q.z*1.12)wet=1.;}
  return h;}`;
function makeGrass(E,ponds,opts={}){
  const N=Math.round((opts.count||E.grassN)*QUALITY.grass*(QUALITY.grassThin||1));if(!N||!E.grass)return null;
  const tile=opts.tile||84,r=rng(77);
  const blade=new T.PlaneGeometry(1,1,1,4);blade.translate(0,.5,0);
  const geo=new T.InstancedBufferGeometry();geo.index=blade.index;geo.attributes.position=blade.attributes.position;geo.attributes.uv=blade.attributes.uv;
  const off=new Float32Array(N*3);for(let i=0;i<N;i++){off[i*3]=(r()-.5)*tile;off[i*3+1]=(r()-.5)*tile;off[i*3+2]=r()}
  geo.setAttribute('aOff',new T.InstancedBufferAttribute(off,3));geo.instanceCount=N;
  const pu=[];for(let i=0;i<8;i++){const p=ponds[i];pu.push(p?new T.Vector4(p.x,p.z,p.r,p.lvl):new T.Vector4(0,0,0,0))}
  const mat=new T.ShaderMaterial({side:T.DoubleSide,
    uniforms:{uPonds:{value:pu},uNP:{value:Math.min(8,ponds.length)},uFlat:{value:opts.flat?1:0},uHalf:{value:opts.half||320},
      uCam:{value:V(0,0,0)},uThin:{value:QUALITY.grassThin?1/Math.sqrt(QUALITY.grassThin):1},uSunV:{value:V(0,1,0)},uTile:{value:tile},uTime:{value:0},uH:{value:E.grassH*(opts.hScale||1)},
      uBase:{value:new T.Color(E.grass[0])},uTip:{value:new T.Color(E.grass[1])},uSun:{value:V(0,1,0)},
      uFogCol:{value:new T.Color(E.fog)},uFogNear:{value:110},uFogFar:{value:620},uMaskTex:{value:opts.maskTex||null},uMaskOn:{value:opts.maskTex?1:0},uMaskRect:{value:opts.maskRect||V(0,0,1)}},
    vertexShader:HGLSL+`attribute vec3 aOff;uniform float uThin;uniform vec3 uCam;uniform float uTile;uniform float uTime;uniform float uH;uniform vec3 uBase;uniform vec3 uTip;uniform sampler2D uMaskTex;uniform float uMaskOn;uniform vec3 uMaskRect;
      varying vec3 vCol;varying float vFog;varying float vY;varying float vLit;
      float h21(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
      uniform vec3 uSunV;
      void main(){
        vec2 wp=mod(aOff.xy-uCam.xz+uTile*.5,uTile)-uTile*.5+uCam.xz;
        float rnd=aOff.z,wet;float g=groundH(wp,wet);
        float dist=length(wp-uCam.xz);
        float clump=.35+1.05*vn(wp*.16);float hgt=uH*(.45+.8*fract(rnd*13.7))*clump*smoothstep(uTile*.5,uTile*.32,dist)*(1.-wet);
        if(uMaskOn>.5){vec2 mu=(wp-uMaskRect.xy)/uMaskRect.z;if(mu.x>0.&&mu.x<1.&&mu.y>0.&&mu.y<1.)hgt*=step(.5,texture2D(uMaskTex,vec2(mu.x,1.-mu.y)).r);}
        float w=(.05+.05*fract(rnd*7.1))*(1.-position.y*.92)*uThin;
        float rot=rnd*6.283;vec3 p=vec3(cos(rot)*position.x*w/1.,position.y*hgt,sin(rot)*position.x*w);
        float wind=sin(uTime*1.6+wp.x*.12+wp.y*.08)*.6+sin(uTime*3.3+rnd*30.)*.25;
        float bend=position.y*position.y*hgt*.32*(wind+.6);
        p.x+=bend;p.z+=bend*.3;p.y-=bend*bend*.15;
        vec3 world=vec3(wp.x,g,wp.y)+p;
        float dry=vn(wp*.05+7.3);vec3 tip=mix(uTip,uTip*vec3(1.12,1.,.78),dry)*mix(vec3(1.),vec3(.86,1.05,.8),step(.82,fract(rnd*5.3)));
        vec3 c=mix(uBase*.42,tip,pow(position.y,.75))*(.78+.4*fract(rnd*3.7));
        vec3 bn=vec3(-sin(rot),0.,cos(rot));vLit=abs(dot(bn,uSunV))*.55+.45;
        vCol=c;vY=position.y;
        vec4 mv=viewMatrix*vec4(world,1.);vFog=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform vec3 uFogCol;uniform float uFogNear;uniform float uFogFar;uniform vec3 uSun;varying vec3 vCol;varying float vFog;varying float vY;varying float vLit;
      void main(){vec3 c=vCol*(.5+.65*max(uSun.y,0.)*(.55+.45*vY)*vLit);
        c=mix(c,uFogCol,smoothstep(uFogNear,uFogFar,vFog));gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`});
  const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;
  mesh.userData.update=(cam,time,fog,sunDir)=>{WIND.value=time;mat.uniforms.uCam.value.copy(cam);mat.uniforms.uTime.value=time;if(fog){mat.uniforms.uFogNear.value=fog.near;mat.uniforms.uFogFar.value=fog.far}if(sunDir){mat.uniforms.uSun.value.copy(sunDir);mat.uniforms.uSunV.value.copy(sunDir)}};
  return mesh;
}

/* ---------- trees and plants built from branches and leafy sprays ---------- */
// real photo leaves and bark (Poly Haven, CC0). Each leaf picture is a leafy twig with its stem at the bottom middle.
const PLANT_LEAVES=['broad','bush','dry','bamboo','euca','acacia','pine','blossom','palm','fern'],plantTex={};let plantsAsked=null;
const WIND={value:0};
function loadPlants(){
  if(plantsAsked)return plantsAsked;
  const ld=(f,k,srgb,rep)=>new Promise(res=>new T.TextureLoader().load('plants/'+f,t=>{if(srgb)t.encoding=T.sRGBEncoding;t.anisotropy=4;t.wrapS=t.wrapT=rep?T.RepeatWrapping:T.ClampToEdgeWrapping;plantTex[k]=t;res()},undefined,()=>res()));
  return plantsAsked=Promise.all([...PLANT_LEAVES.map(k=>ld(k+'.webp',k,1,0)),...['bark','bark_dark','bark_pale'].map(k=>ld(k+'.jpg',k,1,1)),...['bark_n','bark_dark_n'].map(k=>ld(k+'.jpg',k,0,1))]);
}
function leafTexture(kind){
  if(plantTex[kind])return plantTex[kind];
  if(texCache['leaf'+kind])return texCache['leaf'+kind];
  const tall=kind==='palm'||kind==='fern';const[c,g]=canvas(tall?128:256,tall?512:256),r=rng(hash(kind)),W=c.width,Hh=c.height;
  const pal={broad:['#3f6a28','#4f7d30','#2f5a20','#5f8a38'],acacia:['#6a7f34','#7c903c','#5a6e2c'],pine:['#22451f','#2c5426','#1a3a1a'],bamboo:['#5f8f30','#78a840','#4a7a28'],
    blossom:['#f2b6c8','#f7c8d6','#e898b0','#fff0f4'],euca:['#7b8a60','#8a9a6c','#6a7a54'],palm:['#3f7a2a','#4f8a32','#2f6a22'],fern:['#3a7a2a','#4a8a30'],bush:['#4a6a2a','#5a7a30','#3a5a22'],dry:['#8a7a40','#9a8a48','#7a6a38']}[kind];
  const leaf=(x,y,l,w,a,col)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=col;g.beginPath();g.ellipse(0,0,w,l,0,0,7);g.fill();g.strokeStyle='rgba(0,0,0,.18)';g.lineWidth=.8;g.beginPath();g.moveTo(0,-l);g.lineTo(0,l);g.stroke();g.restore()};
  if(kind==='palm'||kind==='fern'){g.strokeStyle='#5a6a2a';g.lineWidth=4;g.beginPath();g.moveTo(W/2,Hh);g.lineTo(W/2,8);g.stroke();
    for(let y=Hh-10;y>10;y-=7){const l=(kind==='palm'?55:45)*Math.sin((Hh-y)/Hh*Math.PI*.95+.15);for(const s of[-1,1])leaf(W/2+s*l*.5,y,4,l*.5,s*(1.25+r()*.1),pal[r()*pal.length|0])}}
  else if(kind==='pine'){for(let i=0;i<160;i++){const x=20+r()*(W-40),y=20+r()*(Hh-40);g.strokeStyle=pal[r()*3|0];g.lineWidth=2.5;for(let j=0;j<18;j++){const a=r()*6.28,l=8+r()*16;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}}}
  else if(kind==='bamboo'||kind==='euca'){for(let i=0;i<260;i++){leaf(20+r()*(W-40),20+r()*(Hh-40),18+r()*12,3+r()*2,r()*6.28,pal[r()*pal.length|0])}}
  else if(kind==='blossom'){for(let i=0;i<260;i++){const x=16+r()*(W-32),y=16+r()*(Hh-32),cc=pal[r()*4|0];for(let j=0;j<5;j++){g.fillStyle=cc;g.beginPath();g.arc(x+Math.cos(j*1.256)*3,y+Math.sin(j*1.256)*3,3,0,7);g.fill()}}}
  else{const n=kind==='acacia'?1100:kind==='bush'||kind==='dry'?520:480,sz=kind==='acacia'?7:kind==='bush'||kind==='dry'?10:12;
    for(let i=0;i<n;i++){const a=r()*6.28,d=Math.pow(r(),.7)*(W*.44);leaf(W/2+Math.cos(a)*d,Hh/2+Math.sin(a)*d,sz*(.7+r()*.6),sz*.45,r()*6.28,pal[r()*pal.length|0])}}
  const t=toTex(c,true);t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.minFilter=T.LinearMipmapNearestFilter;return texCache['leaf'+kind]=t;
}
function barkTexture(light){
  if(light==='dark'&&plantTex.bark_dark&&plantTex.bark_dark_n)return{map:plantTex.bark_dark,normal:plantTex.bark_dark_n};
  if(plantTex.bark&&plantTex.bark_n&&(light!==true||plantTex.bark_pale))return{map:light===true?plantTex.bark_pale:plantTex.bark,normal:plantTex.bark_n};
  light=light===true;
  const key='bark'+(light?1:0);if(texCache[key])return texCache[key];const[c,g]=canvas(128,256),r=rng(light?5:6);
  g.fillStyle=light?'#d8d2c6':'#6a5240';g.fillRect(0,0,128,256);
  for(let i=0;i<60;i++){g.strokeStyle=light?'rgba(90,80,70,.4)':'rgba(30,20,12,.5)';g.lineWidth=1+r()*3;let x=r()*128;g.beginPath();g.moveTo(x,0);for(let y=0;y<=256;y+=16){x+=(r()-.5)*6;g.lineTo(x,y)}g.stroke()}
  if(light)for(let i=0;i<40;i++){g.fillStyle='rgba(40,35,30,.6)';g.fillRect(r()*128,r()*256,6+r()*14,2)}
  return texCache[key]={map:toTex(c,true),normal:toTex(normalFrom(c,3),false)};
}
const matCache={};
function leafMat(kind){if(matCache[kind])return matCache[kind];
  const map=leafTexture(kind),photo=!!plantTex[kind];
  const m=new T.MeshStandardMaterial({map,alphaTest:photo?.4:.3,side:T.DoubleSide,roughness:1,metalness:0,envMapIntensity:.45});
  // leaves flutter in the wind, stay full when far away, and glow a little when the sun is behind them
  m.onBeforeCompile=sh=>{sh.uniforms.uWind=WIND;
    sh.vertexShader='uniform float uWind;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      #ifdef USE_INSTANCING
        float wph=instanceMatrix[3].x*.37+instanceMatrix[3].z*.23;
      #else
        float wph=0.;
      #endif
      float wk=uv.y*uv.y;transformed.x+=(sin(uWind*1.9+wph+position.y*.9)*.05+sin(uWind*4.3+position.z*2.1+wph)*.018)*wk;
      transformed.z+=sin(uWind*1.6+wph*1.3+position.x*.8)*.045*wk;transformed.y+=sin(uWind*2.6+wph+position.x*1.7)*.02*wk;`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      {vec2 lq=vUv*512.;float lod=max(0.,.5*log2(max(dot(dFdx(lq),dFdx(lq)),dot(dFdy(lq),dFdy(lq)))));diffuseColor.a*=1.+lod*.32;}`)
      .replace('#include <normal_fragment_begin>',T.ShaderChunk.normal_fragment_begin.replace('normal = normal * faceDirection;',''))
      .replace('#include <output_fragment>',`#if NUM_DIR_LIGHTS > 0
        outgoingLight+=diffuseColor.rgb*directionalLights[0].color*pow(max(dot(-normalize(vViewPosition),directionalLights[0].direction),0.),3.)*.22;
        outgoingLight+=diffuseColor.rgb*directionalLights[0].color*.075; // light that filters through the crown
      #endif
      #include <output_fragment>`)};
  m.userData.depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map,alphaTest:photo?.4:.3,side:T.DoubleSide});return matCache[kind]=m}
function barkMat(light){const k='bark'+(light==='dark'?2:light?1:0);if(matCache[k])return matCache[k];const t=barkTexture(light);return matCache[k]=new T.MeshStandardMaterial({map:t.map,normalMap:t.normal,roughness:.95})}
function solidMat(col,o={}){const k=col+JSON.stringify(o);return matCache[k]||(matCache[k]=new T.MeshStandardMaterial(Object.assign({color:col,roughness:.9},o)))}

function merge(list){
  let n=0;const parts=list.map(g=>{const ng=g.index?g.toNonIndexed():g;n+=ng.attributes.position.count;return ng});
  const pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2);let o=0;
  for(const g of parts){pos.set(g.attributes.position.array,o*3);nor.set(g.attributes.normal.array,o*3);if(g.attributes.uv)uv.set(g.attributes.uv.array,o*2);o+=g.attributes.position.count}
  const out=new T.BufferGeometry();out.setAttribute('position',new T.BufferAttribute(pos,3));out.setAttribute('normal',new T.BufferAttribute(nor,3));out.setAttribute('uv',new T.BufferAttribute(uv,2));
  out.computeBoundingSphere();return out;
}
function limb(list,a,b,r1,r2,seg=7){
  const d=b.clone().sub(a),len=d.length();const g=new T.CylinderGeometry(r2,r1,len,seg,1,true);
  const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*len/2);
  g.translate(0,len/2,0);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));g.translate(a.x,a.y,a.z);list.push(g);
}
function cards(list,center,count,spread,size,r,o={}){
  for(let i=0;i<count;i++){
    const p=center.clone().add(V((r()-.5)*2*spread.x,(r()-.5)*2*spread.y,(r()-.5)*2*spread.z));
    const g=new T.PlaneGeometry(size*(o.w||1),size*(o.h||1));
    if(o.flat)g.rotateX(-Math.PI/2+(r()-.5)*.6);else g.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(r()*6.28,r()*6.28,r()*6.28)));
    if(o.droop){g.translate(0,size*(o.h||1)/2,0);g.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(o.droop,o.yaw?o.yaw():r()*6.28,0,'YXZ')))}
    g.translate(p.x,p.y,p.z);
    // normals point away from the crown centre so the canopy is lit like a ball of leaves
    const pa=g.attributes.position,na=g.attributes.normal;const cc=o.lightCenter||center;
    for(let j=0;j<pa.count;j++){const v=V(pa.getX(j)-cc.x,(pa.getY(j)-cc.y)*1.3,pa.getZ(j)-cc.z).normalize();na.setXYZ(j,v.x,v.y+.25,v.z)}
    list.push(g);
  }
}
// a smooth bendy branch through a list of points, getting thinner along the way
function tube(list,pts,rad,seg=8,urep=1){
  const n=pts.length,pos=[],nor=[],uv=[],idx=[];let t=pts[1].clone().sub(pts[0]).normalize();
  const u=(Math.abs(t.y)<.9?V(0,1,0):V(1,0,0)).cross(t).normalize(),v=t.clone().cross(u).normalize(),q=new T.Quaternion();let len=0;
  for(let i=0;i<n;i++){
    const tn=(i<n-1?pts[i+1].clone().sub(pts[i]):pts[i].clone().sub(pts[i-1])).normalize();
    if(i>0){len+=pts[i].distanceTo(pts[i-1]);const ax=t.clone().cross(tn),sn=ax.length();if(sn>1e-5){q.setFromAxisAngle(ax.multiplyScalar(1/sn),Math.asin(Math.min(1,sn)));u.applyQuaternion(q);v.applyQuaternion(q)}t=tn}
    for(let j=0;j<=seg;j++){const a=j/seg*6.2832,c=Math.cos(a),sn=Math.sin(a),dx=u.x*c+v.x*sn,dy=u.y*c+v.y*sn,dz=u.z*c+v.z*sn;
      pos.push(pts[i].x+dx*rad[i],pts[i].y+dy*rad[i],pts[i].z+dz*rad[i]);nor.push(dx,dy,dz);uv.push(j/seg*urep,len*.5)}}
  for(let i=0;i<n-1;i++)for(let j=0;j<seg;j++){const a=i*(seg+1)+j,b=a+seg+1;idx.push(a,a+1,b,b,a+1,b+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);list.push(g);
}
// one leafy spray: its stem sits at 'base' and it reaches out along 'dir'. cc is the middle of the crown, used to light the leaves softly.
function spray(list,base,dir,w,h,roll,cc,o={}){
  const segs=o.segs||1,bend=o.bend||0,d=dir.clone().normalize(),sd=(Math.abs(d.y)>.97?V(1,0,0):V(0,1,0).cross(d)).normalize();if(roll)sd.applyAxisAngle(d,roll);
  const pos=[],nor=[],uv=[],idx=[];let p=base.clone();
  for(let i=0;i<=segs;i++){
    for(const k of[-.5,.5]){const x=p.x+sd.x*w*k,y=p.y+sd.y*w*k,z=p.z+sd.z*w*k;pos.push(x,y,z);uv.push(k+.5,i/segs);
      const nv=V(x-cc.x,(y-cc.y)*1.3,z-cc.z).normalize();nor.push(nv.x,nv.y+.25,nv.z)}
    if(i<segs){p=p.clone().addScaledVector(d,h/segs);if(bend)d.applyAxisAngle(sd,bend/segs).normalize()}}
  for(let i=0;i<segs;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);list.push(g);
}
// grow a trunk that splits into branches again and again; returns the twig ends so leaves can be put on them
function grow(r,o){
  const b=[],tips=[],LQ=QUALITY.leaf||1;
  const rec=(p0,dir,len,rad,depth)=>{
    const last=depth>=o.levels,n=depth===0?(o.trunkSeg||5):last?2:3,pts=[p0],rr=[rad],d=dir.clone();let p=p0;
    const endR=last?Math.max(.012,rad*.3):rad*(o.taper||.62),k=depth===0?(o.bend0===undefined?o.bend*.35:o.bend0):o.bend;
    for(let i=1;i<=n;i++){d.x+=(r()-.5)*k;d.z+=(r()-.5)*k;d.y+=(r()-.5)*k*.5+(depth?(o.up||0)*.12:0);d.normalize();p=p.clone().addScaledVector(d,len/n);pts.push(p);rr.push(rad+(endR-rad)*i/n)}
    if(depth===0&&o.flare!==0){rr[0]*=o.flare||1.5;rr[1]*=1.06}
    tube(b,pts,rr,depth===0?(o.seg||(LQ<1?7:9)):depth===1?5:last?3:4,depth===0?Math.max(1,Math.round(rad*5)):1);
    if(last){tips.push({pts,d});return}
    const kn=Math.max(2,Math.round(o.kids[depth]*(depth?1:Math.min(1,.5+LQ*.5)))),f=depth===0?(o.fork===undefined?.55:o.fork):.4,az0=r()*6.28;
    for(let i=0;i<kn;i++){
      const t=f+(1-f)*(i/(kn-1)),fi=Math.min(n-.001,t*n),i0=Math.floor(fi),u=fi-i0,q=pts[i0].clone().lerp(pts[i0+1],u),pr=rr[i0]+(rr[i0+1]-rr[i0])*u;
      const d0=pts[i0+1].clone().sub(pts[i0]).normalize(),side=(Math.abs(d0.y)>.97?V(1,0,0):V(0,1,0).cross(d0)).normalize().applyAxisAngle(d0,az0+i*2.4+(r()-.5)*.6);
      const top=o.leader&&depth===0&&i===kn-1,tilt=(o.spread[0]+r()*(o.spread[1]-o.spread[0]))*(top?.2:1);
      rec(q,d0.clone().applyAxisAngle(side,tilt).normalize(),len*(o.lenK||.62)*(.85+r()*.3),Math.min(pr*.85,rad*(o.radK||.55)),depth+1)}
  };
  rec(V(0,-.2,0),V((r()-.5)*(o.lean||.12),1,(r()-.5)*(o.lean||.12)).normalize(),o.trunk,o.r,0);
  return{b,tips};
}
// put leafy sprays along the end twigs
function leafTips(l,tips,r,o){
  const nn=Math.max(1,Math.round(o.n*(QUALITY.leaf||1))),segs=(QUALITY.leaf||1)<1?1:2;
  for(const t of tips){const m=t.pts.length;
    for(let i=0;i<nn;i++){const f=nn===1?1:.3+.7*i/(nn-1),fi=Math.min(m-1.001,f*(m-1)),i0=Math.floor(fi),p=t.pts[i0].clone().lerp(t.pts[i0+1],fi-i0),out=p.clone().sub(o.cc).normalize();
      const d=t.d.clone().multiplyScalar(1-(o.out||.5)).addScaledVector(out,o.out||.5).add(V((r()-.5)*.9,(r()-.5)*.7-(o.droop||0),(r()-.5)*.9)).normalize(),sz=o.size*(.8+r()*.4);
      const roll=r()*6.28;spray(l,p,d,sz*(o.w||1),sz*(o.h||1),roll,o.cc,{segs,bend:o.cbend===undefined?.4:o.cbend});
      if((QUALITY.leaf||1)>=1)spray(l,p,d,sz*(o.w||1),sz*(o.h||1),roll+1.57,o.cc,{segs:1})}}
}
function rockGeo(seed,flat){
  const g=new T.IcosahedronGeometry(1,3),p=g.attributes.position,s=seed*7.3;
  for(let i=0;i<p.count;i++){const v=V(p.getX(i),p.getY(i),p.getZ(i));const n=MESHER.fbm(v.x*1.4+s,v.y*1.4,v.z*1.4)*.7+MESHER.noise3(v.x*4+s,v.y*4,v.z*4)*.15;
    v.multiplyScalar(.75+n*.6);v.y*=flat||.7;if(v.y<-.1)v.y*=.4;p.setXYZ(i,v.x,v.y,v.z)}
  g.computeVertexNormals();return g;
}
function rockMat(col){const k='rock'+col;if(matCache[k])return matCache[k];const t=rockTextures();return matCache[k]=new T.MeshStandardMaterial({color:col,map:t.map,normalMap:t.normal,roughness:.95})}

// a tree type = list of [geometry, material] parts; scattered later with instancing
function treeTypes(hab){
  if(hab==='carnivore')hab='dino';
  const r=rng(hash(hab)+1),out=[];
  const T2=(w,parts,o={})=>out.push(Object.assign({w,parts},o));
  const bark=barkMat(false),pale=barkMat(true),dark=barkMat('dark'),LQ=QUALITY.leaf||1,N=n=>Math.max(2,Math.round(n*LQ));
  const out2=(b,l,barkM,kind)=>l.length?[[merge(b),barkM],[merge(l),leafMat(kind)]]:[[merge(b),barkM]];
  // the flat-topped thorn tree of the savanna
  const acacia=()=>{const b=[],l=[],lean=V((r()-.5)*.5,0,(r()-.5)*.5),fork=V(lean.x,2.5+r()*.5,lean.z);
    tube(b,[V(0,-.2,0),V(lean.x*.2,.9,lean.z*.2),V(lean.x*.7,1.8,lean.z*.7),fork],[.4,.3,.27,.24],LQ<1?7:9,2);
    const ends=[],k=N(5),top=5+r()*.5,cc=V(lean.x,3.4,lean.z);
    for(let i=0;i<k;i++){const a=i*6.283/k+r()*.5,R=2.5+r()*1.1,dx=Math.cos(a),dz=Math.sin(a),y=top-r()*.5;
      const mid=V(fork.x+dx*R*.45,fork.y+(y-fork.y)*.72,fork.z+dz*R*.45),end=V(fork.x+dx*R,y,fork.z+dz*R);
      tube(b,[fork.clone(),V(fork.x+dx*R*.2,fork.y+(y-fork.y)*.4,fork.z+dz*R*.2),mid,end],[.17,.13,.1,.05],5);ends.push([end,a]);
      for(const sdir of[-1,1]){const a2=a+sdir*(.5+r()*.3),e2=V(mid.x+Math.cos(a2)*R*.55,y+.1+r()*.3,mid.z+Math.sin(a2)*R*.55);tube(b,[mid.clone(),mid.clone().lerp(e2,.5).setY(mid.y+(e2.y-mid.y)*.75),e2],[.07,.05,.025],3);ends.push([e2,a2])}}
    for(const[e,a]of ends)for(let j=0;j<N(3);j++){const a2=a+(r()-.5)*2.6;spray(l,V(e.x-Math.cos(a2)*.5,e.y+.05+r()*.3,e.z-Math.sin(a2)*.5),V(Math.cos(a2),(r()-.5)*.3,Math.sin(a2)),2.1+r()*.6,2.1+r()*.6,(r()-.5)*.5,cc,{segs:LQ<1?1:2,bend:.25})}
    for(let j=0;j<N(8);j++){const a2=r()*6.28,d=r()*1.2;spray(l,V(fork.x+Math.cos(a2)*d,top+.1+r()*.3,fork.z+Math.sin(a2)*d),V(Math.cos(a2),(r()-.5)*.25,Math.sin(a2)),2.4,2.4,(r()-.5)*.4,cc,{segs:LQ<1?1:2,bend:.2})}
    return out2(b,l,bark,'acacia')};
  const broad=(h,crown,kind='broad',barkM=bark,o={})=>{const cc=V(0,h*.72,0),t=grow(r,Object.assign({trunk:h*.5,r:h*.045,levels:2,kids:[5,3],spread:[.6,1.05],bend:.4,up:.7,lenK:.62*(crown/h)/.62,fork:.5,leader:1},o)),l=[];
    leafTips(l,t.tips,r,{n:4,size:crown*.36,cc,out:.55,droop:o.droop||0});
    // a few sprays in the middle so you can't see straight through the crown
    for(let i=0;i<N(14);i++){const a=r()*6.28,d=r()*crown*.3,p=V(Math.cos(a)*d,h*(.6+r()*.34),Math.sin(a)*d);spray(l,p,V(Math.cos(a)*.7,(r()-.3)*1.2,Math.sin(a)*.7),crown*.4,crown*.4,r()*6.28,cc,{segs:1,bend:.3})}
    return out2(t.b,l,barkM,kind)};
  const giant=()=>{const cc=V(0,17,0),t=grow(r,{trunk:15,r:1,levels:2,kids:[6,3],spread:[.85,1.3],bend:.4,bend0:.06,up:.5,lenK:.4,fork:.78,flare:1.25,trunkSeg:6,seg:LQ<1?8:11,leader:1}),l=[];
    for(let i=0;i<5;i++){const a=i*1.26+r()*.3;tube(t.b,[V(Math.cos(a)*2,-.3,Math.sin(a)*2),V(Math.cos(a)*1.25,.5,Math.sin(a)*1.25),V(Math.cos(a)*.7,3.4,Math.sin(a)*.7)],[.3,.3,.12],4)}
    leafTips(l,t.tips,r,{n:4,size:3.4,cc,out:.55});
    for(let i=0;i<N(10);i++){const a=r()*6.28,d=r()*2.5;spray(l,V(Math.cos(a)*d,15+r()*4,Math.sin(a)*d),V(Math.cos(a)*.6,.4+r()*.8,Math.sin(a)*.6),3.4,3.4,r()*6.28,cc,{segs:1,bend:.3})}
    return out2(t.b,l,bark,'broad')};
  const palm=()=>{const b=[],l=[],pts=[],rad=[];let p=V(0,-.2,0);const dir=V(.1,1,0).normalize();
    for(let i=0;i<8;i++){pts.push(p.clone());rad.push(i===0?.34:.25-i*.012);p=p.clone().addScaledVector(dir,1.2);dir.x+=.035;dir.normalize()}
    tube(b,pts,rad,LQ<1?6:8,2);const top=pts[pts.length-1],cc=top.clone().setY(top.y-1.2),k=N(14);
    for(let i=0;i<k;i++){const yaw=i*2.4+r()*.3,el=i<k*.45?.9+r()*.4:.15+r()*.5;
      spray(l,top,V(Math.cos(yaw)*Math.cos(el),Math.sin(el),Math.sin(yaw)*Math.cos(el)),1.3,4.2+r()*.8,0,cc,{segs:LQ<1?3:5,bend:el>.8?1.5+r()*.4:1.1+r()*.4})}
    return out2(b,l,pale,'palm')};
  const pine=()=>{const b=[],l=[],cc=V(0,5,0);tube(b,[V(0,-.2,0),V(.03,3,0),V(-.03,7,.03),V(0,11.2,0)],[.4,.3,.19,.04],LQ<1?6:8,2);
    const tiers=N(9);for(let k=0;k<tiers;k++){const f=k/tiers,y=2+f*8.6,len=3.6*(1-f*.86)+.5,nb=k<tiers-2?N(6):4;
      for(let i=0;i<nb;i++){const yaw=i*6.283/nb+k*.9+r()*.3;spray(l,V(Math.cos(yaw)*.1,y+r()*.3,Math.sin(yaw)*.1),V(Math.cos(yaw),-.12-r()*.2+f*.5,Math.sin(yaw)),len*.95,len,(r()-.5)*.7,V(0,y-2.5,0),{segs:LQ<1?1:3,bend:.45})}}
    for(let i=0;i<3;i++)spray(l,V(0,10.2,0),V((r()-.5)*.3,1,(r()-.5)*.3),1.3,1.9,i*2.1,V(0,8,0),{segs:1});
    return out2(b,l,dark,'pine')};
  const bamboo=()=>{const b=[],l=[],cc=V(0,3,0);for(let i=0;i<N(9);i++){const a=r()*6.28,d=r()*1.1,h=7+r()*5,x=Math.cos(a)*d,z=Math.sin(a)*d,lean=V((r()-.5)*1.4,0,(r()-.5)*1.4),pts=[],rad=[];
      const at=y=>V(x+lean.x*(y/h)*(y/h),y,z+lean.z*(y/h)*(y/h));
      for(let y=-.2;y<h;y+=h/5){pts.push(at(y));rad.push(.075-.04*y/h)}pts.push(at(h));rad.push(.02);tube(b,pts,rad,5);
      for(let y=h*.45;y<h;y+=1.1){const p=at(y);for(let j=0;j<2;j++){const yaw=r()*6.28;spray(l,p,V(Math.cos(yaw),.25+r()*.5,Math.sin(yaw)),1.5,1.5,r()*6.28,cc,{segs:1,bend:.3})}}
      spray(l,at(h-.2),V(lean.x*.5,1,lean.z*.5),1.5,1.6,r()*6.28,cc,{segs:1})}
    return[[merge(b),solidMat('#8aa84a',{roughness:.5})],[merge(l),leafMat('bamboo')]]};
  const bush=(kind='bush',s=1)=>{const l=[],cc=V(0,-.3*s,0);for(let i=0;i<N(13);i++){const a=i*2.4+r()*.5,el=.25+r()*1.1;
      spray(l,V(Math.cos(a)*.15*s,.05,Math.sin(a)*.15*s),V(Math.cos(a)*Math.cos(el),Math.sin(el),Math.sin(a)*Math.cos(el)),1.25*s,(1.15+r()*.5)*s,r()*6.28,cc,{segs:LQ<1?1:2,bend:.5})}
    return[[merge(l),leafMat(kind)]]};
  const fern=()=>{const l=[],cc=V(0,-.4,0);for(let i=0;i<N(10);i++){const yaw=i*2.4+r()*.3,el=.75+r()*.45;
      spray(l,V(0,.03,0),V(Math.cos(yaw)*Math.cos(el),Math.sin(el),Math.sin(yaw)*Math.cos(el)),.55,1.7+r()*.3,0,cc,{segs:LQ<1?2:4,bend:1.2+r()*.4})}return[[merge(l),leafMat('fern')]]};
  const dead=()=>{const t=grow(r,{trunk:2.6,r:.2,levels:2,kids:[3,2],spread:[.5,1],bend:.5,up:.5,lenK:.6,fork:.6,flare:1.3});return[[merge(t.b),pale]]};
  const mound=()=>{const g=new T.ConeGeometry(1,3.4,9,6);g.translate(0,1.7,0);const p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setX(i,p.getX(i)*(1+MESHER.noise3(p.getX(i)*3,y*2,p.getZ(i)*3)*.3));p.setZ(i,p.getZ(i)*(1+MESHER.noise3(p.getZ(i)*3,y*2,1)*.3))}g.computeVertexNormals();return[[g,rockMat('#a8683c')]]};
  const rock=(col,big,flat)=>[[rockGeo(r()*10,flat),rockMat(col)]];
  // a fat old baobab tree with stubby branches
  const baobab=()=>{const b=[],l=[],cc=V(0,5.5,0);tube(b,[V(0,-.3,0),V(0,.6,0),V(.05,2,0),V(0,3.4,.05),V(0,4.6,0),V(0,5.4,0)],[1.85,1.55,1.42,1.3,1.05,.7],LQ<1?10:14,4);
    for(let i=0;i<7;i++){const a=i*.9+r()*.4,d=1.8+r()*1.2,m=V(Math.cos(a)*d*.5,5.9+r()*.3,Math.sin(a)*d*.5),e=V(Math.cos(a)*d,6.6+r()*1.3,Math.sin(a)*d);
      tube(b,[V(Math.cos(a)*.3,4.9,Math.sin(a)*.3),m,e],[.34,.2,.08],5);
      for(const sd2 of[-1,1]){const a2=a+sd2*(.6+r()*.4),e2=V(e.x+Math.cos(a2)*.9,e.y+.3+r()*.5,e.z+Math.sin(a2)*.9);tube(b,[e.clone(),e2],[.07,.02],3);
        spray(l,e2,V(Math.cos(a2),.6,Math.sin(a2)),1.2,1.2,r()*6.28,cc,{segs:1});spray(l,e,V(Math.cos(a2+1),.9,Math.sin(a2+1)),1.1,1.1,r()*6.28,cc,{segs:1})}}
    return[[merge(b),solidMat('#8c7a6c',{roughness:.95})],[merge(l),leafMat('bush')]]};
  const E=ENV[hab];
  if(hab==='savanna'){T2(5,acacia(),{s:[.8,1.3],col:.5});T2(1.5,acacia(),{s:[.6,1],col:.4});T2(3,bush('dry',1.2),{s:[.8,1.5]});T2(1,mound(),{s:[.7,1.2],col:.9});T2(2,rock(E.rock),{s:[.6,1.8],col:1});T2(.4,rock(E.rock),{s:[3,6],col:4});T2(.6,dead(),{s:[.8,1.2],col:.3});T2(.45,baobab(),{s:[1,1.5],col:1.6})}
  if(hab==='rainforest'){T2(4,giant(),{s:[.8,1.2],col:1.1});T2(4,broad(9,6),{s:[.8,1.3],col:.5});T2(3,palm(),{s:[.8,1.2],col:.4});T2(6,fern(),{s:[.8,1.6]});T2(4,bush('broad',1.3),{s:[.8,1.5]});T2(1,rock('#5b6650'),{s:[.6,1.6],col:1})}
  if(hab==='jungle'){T2(5,bamboo(),{s:[.8,1.2],col:.9});T2(3,broad(8,5),{s:[.8,1.2],col:.5});T2(1.2,broad(6,4.5,'blossom'),{s:[.8,1.2],col:.4});T2(3,bush('bamboo',1),{s:[.8,1.4]});T2(1.5,rock(E.rock),{s:[.6,1.8],col:1})}
  if(hab==='woodland'){T2(5,pine(),{s:[.8,1.5],col:.5});T2(3,broad(9,6.5),{s:[.8,1.3],col:.6});T2(1,broad(8,4,'broad',pale),{s:[.8,1.2],col:.35});T2(3,bush('bush',1.1),{s:[.8,1.4]});T2(2,rock(E.rock),{s:[.6,1.8],col:1});T2(2,fern(),{s:[.6,1]})}
  if(hab==='outback'){T2(2.5,broad(7,4.4,'euca',pale,{droop:.5,spread:[.5,.9]}),{s:[.8,1.3],col:.4});T2(5,bush('dry',.8),{s:[.6,1.3]});T2(3,rock(E.rock,0,.6),{s:[.6,2.5],col:1.2});T2(.5,rock(E.rock,0,.5),{s:[5,9],col:5});T2(1,dead(),{s:[.8,1.2],col:.3})}
  if(hab==='dream'){T2(5,broad(7,5,'blossom'),{s:[.8,1.3],col:.4});T2(3,palm(),{s:[.8,1.3],col:.4});T2(3,bush('broad',1.2),{s:[.8,1.4]});T2(1,rock(E.rock),{s:[.6,1.6],col:1})}
  if(hab==='ocean'){T2(7,palm(),{s:[.8,1.4],col:.4,berry:1});T2(1.5,broad(7,5,'blossom'),{s:[.7,1.1],col:.4,berry:1});T2(3,bush('broad',1.1),{s:[.7,1.3]});T2(2,rock(E.rock),{s:[.6,2],col:1});T2(.4,rock(E.rock,0,.6),{s:[3,6],col:4})}
  if(hab==='dino'){T2(4,giant(),{s:[.9,1.3],col:1.1});T2(5,palm(),{s:[.6,1.3],col:.4});T2(8,fern(),{s:[1,2.2]});T2(3,bush('broad',1.5),{s:[.8,1.6]});T2(2,rock('#4a4440'),{s:[.8,2.5],col:1.2});T2(.4,rock('#3a3430',0,.6),{s:[4,8],col:5})}
  if(hab==='polar'){const ice=new T.MeshPhysicalMaterial({color:'#cfe9f7',roughness:.08,clearcoat:1,transparent:true,opacity:.92});
    const block=()=>{const g=rockGeo(r()*10,.9);return[[g,ice]]};
    const spire=()=>{const g=new T.ConeGeometry(1.4,5,7,3);g.translate(0,2.5,0);g.computeVertexNormals();return[[g,ice]]};
    const snow=()=>{const g=rockGeo(r()*10,.35);return[[g,solidMat('#f6f9fb',{roughness:.7})]]};
    T2(4,block(),{s:[.8,2.4],col:1.2});T2(3,snow(),{s:[2,4]});T2(1.5,rock(E.rock),{s:[.6,1.6],col:1});T2(1,spire(),{s:[.8,1.8],col:1.2});T2(.4,rock('#e8f0f6',0,.6),{s:[5,9],col:5})}
  return out;
}
// place many copies of each tree type with instancing; returns collider list
function scatter(scene,types,count,place,r){
  const tot=types.reduce((a,t)=>a+t.w,0),mats=types.map(()=>[]),cols=[];
  for(let i=0;i<count;i++){let k=r()*tot,ti=0;while((k-=types[ti].w)>0&&ti<types.length-1)ti++;const t=types[ti];
    const p=place(r);if(!p)continue;const s=t.s[0]+r()*(t.s[1]-t.s[0]);
    mats[ti].push(new T.Matrix4().compose(V(p.x,p.y-.15,p.z),new T.Quaternion().setFromAxisAngle(V(0,1,0),r()*6.28),V(s,s*(.9+r()*.2),s)));
    if(t.col){if(t.berry&&t.top==null)t.top=Math.max(...t.parts.map(([g])=>(g.computeBoundingBox(),g.boundingBox.max.y)));
      cols.push(t.berry?{x:p.x,z:p.z,r:t.col*s,berry:1,top:p.y-.15+t.top*s}:{x:p.x,z:p.z,r:t.col*s})}}
  types.forEach((t,ti)=>{if(!mats[ti].length)return;
    for(const[geo,mat]of t.parts){const im=new T.InstancedMesh(geo,mat,mats[ti].length);mats[ti].forEach((m,j)=>im.setMatrixAt(j,m));
      if(mat.alphaTest){const rc=rng(ti*31+7),c=new T.Color();for(let j=0;j<mats[ti].length;j++){const v=.9+rc()*.3;im.setColorAt(j,c.setRGB(v*(.94+rc()*.14),v,v*(.86+rc()*.16)))}}
      im.castShadow=true;im.receiveShadow=true;if(mat.userData.depth)im.customDepthMaterial=mat.userData.depth;scene.add(im)}});
  return cols;
}
return{setupSky,loadSky,skyFor,loadGround,loadPlants,tube,spray,photoGround,groundTextures,waterMesh,makeGrass,treeTypes,scatter,rockGeo,rockMat,barkMat,solidMat,leafMat,merge,limb,cards,canvas,toTex,normalFrom};
})();
