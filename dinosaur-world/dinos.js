// Builds every dinosaur out of smooth tubes and simple shapes. Units are metres, +x is forwards.
const C=h=>new THREE.Color(h).convertSRGBToLinear();
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

class Mesher{
  constructor(){this.p=[];this.n=[];this.c=[];this.a=[]}
  // add geometry; color = Color or fn(pos,normal)->Color; extra = fn(pos)->[jaw,wing]
  add(g,color,m,extra){
    if(m)g.applyMatrix4(m);
    if(!g.attributes.normal)g.computeVertexNormals();
    const q=g.index?g.toNonIndexed():g,P=q.attributes.position,N=q.attributes.normal,v=new THREE.Vector3,n=new THREE.Vector3;
    for(let i=0;i<P.count;i++){
      v.fromBufferAttribute(P,i);n.fromBufferAttribute(N,i);
      this.p.push(v.x,v.y,v.z);this.n.push(n.x,n.y,n.z);
      const k=typeof color==='function'?color(v,n):color;this.c.push(k.r,k.g,k.b);
      const e=extra?extra(v):[0,0];this.a.push(e[0],e[1]);
    }
    return this;
  }
  done(){
    const g=new THREE.BufferGeometry,f=(n,a,s)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,s));
    f('position',this.p,3);f('normal',this.n,3);f('color',this.c,3);f('aA',this.a,2);return g;
  }
}
const M=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(sx,sy,sz));
const ball=(r=1,a=12,b=9)=>new THREE.SphereGeometry(r,a,b);
const cone=(r,h,s=8)=>new THREE.ConeGeometry(r,h,s);

// tube through points [x,y,radius,widthMultiplier]; z0 moves it sideways
function loft(pts,{z0=0,z1=z0,sides=14,sub=5}={}){
  const cr=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
  const R=[];
  for(let i=0;i<pts.length-1;i++)for(let s=0;s<sub+(i===pts.length-2?1:0);s++){
    const t=s/sub,g=k=>{const q=j=>{const p=pts[clamp(j,0,pts.length-1)];return p[k]===undefined?1:p[k]};return cr(q(i-1),q(i),q(i+1),q(i+2),t)};
    R.push([g(0),g(1),Math.max(.004,g(2)),g(3)]);
  }
  const pos=[],idx=[],n=R.length;
  R.forEach((r,i)=>{
    const a=R[Math.max(0,i-1)],b=R[Math.min(n-1,i+1)];let tx=b[0]-a[0],ty=b[1]-a[1];const l=Math.hypot(tx,ty)||1;tx/=l;ty/=l;
    for(let s=0;s<sides;s++){const o=s/sides*Math.PI*2,u=Math.cos(o)*r[2],w=Math.sin(o)*r[2]*r[3];pos.push(r[0]-ty*u,r[1]+tx*u,lerp(z0,z1,i/(n-1))+w)}
  });
  for(let i=0;i<n-1;i++)for(let s=0;s<sides;s++){const a=i*sides+s,b=i*sides+(s+1)%sides,c=a+sides,d=b+sides;idx.push(a,b,c,b,d,c)}
  for(const e of [0,n-1]){const k=pos.length/3;pos.push(R[e][0],R[e][1],e?z1:z0);for(let s=0;s<sides;s++){const a=e*sides+s,b=e*sides+(s+1)%sides;e?idx.push(k,a,b):idx.push(k,b,a)}}
  const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  // outward facing check
  g.setIndex(idx);g.computeVertexNormals();
  const N=g.attributes.normal,P=g.attributes.position,m=(n>>1)*sides;
  const r=R[n>>1],dot=(P.getX(m)-r[0])*N.getX(m)+(P.getY(m)-r[1])*N.getY(m)+(P.getZ(m)-lerp(z0,z1,.5))*N.getZ(m);
  if(dot<0){for(let i=0;i<idx.length;i+=3)[idx[i],idx[i+1]]=[idx[i+1],idx[i]];g.setIndex(idx);g.computeVertexNormals()}
  return g;
}
// flat blade from outline points [x,y]
function blade(pts,d=.06){const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1])));const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});g.translate(0,0,-d/2);g.deleteAttribute('uv');return g}

/* spec: spine[], skin, belly, mark, stripe frequency, head{at,s,type}, legs[{x,y,z,r,type}], arms, extras(mesher,api) */
const SPEC={
 argentinosaurus:{skin:'#8a7f9c',belly:'#d8cdd6',mark:'#5d5474',f:.9,L:33,
  spine:[[-17,3.4,.06],[-12.5,3.9,.3],[-8,5.2,.85],[-4,6.4,1.9],[0,6.9,2.55],[3.6,7.2,2.3],[6.2,8.300,1.35],[8.500,10.200,.85],[11,12.200,.65],[13.4,13.500,.55],[14.6,13.700,.5]],
  head:{at:[14.500,13.650],s:1.7,type:'long'},legs:[[-3,6,1.5,.95,'post'],[3.800,6.300,1.5,.85,'post']]},
 brachiosaurus:{skin:'#5f9a72',belly:'#dbe6b0',mark:'#37694f',f:1.2,L:22,
  spine:[[-9.5,2.700,.05],[-7,3.1,.25],[-4.500,3.900,.65],[-2,4.700,1.4],[.5,5.300,1.75],[2.700,6.200,1.500],[4.100,7.900,.85],[5,9.900,.55],[5.900,11.600,.45],[6.700,12.300,.42]],
  head:{at:[6.600,12.250],s:1.25,type:'long',crest:1},legs:[[-2,4.300,1,.6,'post'],[2.600,5.600,1.05,.58,'post']]},
 diplodocus:{skin:'#b58a4e',belly:'#f0dcae',mark:'#7c5a30',f:1.3,L:26,
  spine:[[-14,1.5,.03],[-10.500,1.900,.1],[-7,2.700,.3],[-4,3.600,.75],[-1,4,1.4],[1.500,3.900,1.350],[3.600,4.100,.8],[6,4.900,.5],[8.500,5.700,.38],[10.600,6.100,.33]],
  head:{at:[10.500,6.050],s:1,type:'long'},legs:[[-1.800,3.700,.85,.5,'post'],[1.900,3.400,.85,.44,'post']],spikes:.3},
 trex:{skin:'#9c5232',belly:'#ecc89a',mark:'#55281c',f:3,L:12,
  spine:[[-6.400,3.300,.05],[-4.400,3.250,.26],[-2.200,3.200,.6],[0,3.150,.92],[1.400,3.250,1],[2.500,3.800,.72],[3.200,4.350,.58],[3.800,4.600,.55]],
  head:{at:[3.600,4.550],s:1.75,type:'rex'},legs:[[0,3,.62,.36,'run']],arms:[2,2.950,.55,.55]},
 velociraptor:{skin:'#b9793c',belly:'#f6e6c4',mark:'#4b2c1c',f:22,L:2,
  spine:[[-1.050,.62,.01],[-.7,.6,.03],[-.35,.56,.065],[0,.54,.12],[.2,.57,.13],[.34,.7,.08],[.42,.84,.065],[.5,.9,.065]],
  head:{at:[.48,.89],s:.25,type:'rex',slim:1},legs:[[0,.52,.09,.05,'run',1]],feathers:1},
 spinosaurus:{skin:'#4b7480',belly:'#e6dcb8',mark:'#284650',f:2.600,L:14,
  spine:[[-7.400,2.100,.06],[-5,2.200,.28],[-2.600,2.350,.62],[0,2.450,.95],[1.900,2.600,.95],[3.300,3.200,.6],[4.300,3.750,.45],[5,3.900,.4]],
  head:{at:[4.850,3.850],s:1.8,type:'croc'},legs:[[-.3,2.300,.65,.34,'run']],arms:[2.400,2.300,.6,1.25],
  more(m,s){const o=[];for(let i=0;i<=14;i++){const t=i/14;o.push([lerp(-2.300,3.100,t),lerp(2.800,3.300,t)+Math.pow(Math.sin(t*Math.PI),.6)*1.900])}
   m.add(blade([[-2.300,2.600],...o,[3.100,3.100]],.1),p=>C(p.y>4.700?'#e2502e':(Math.sin(p.x*7)>.2?'#c8432c':'#f0a04a')));
   m.add(blade([[-7.400,2.100],[-6.600,3.050],[-5,3],[-3.400,2.700],[-3.400,2],[-5,1.500],[-6.700,1.500]],.06),C('#3a5f6a'))}},
 triceratops:{skin:'#6f8f4b',belly:'#e3dcae',mark:'#44622e',f:2.500,L:8.500,
  spine:[[-4.200,1,.05],[-3.200,1.350,.25],[-1.900,1.850,.75],[-.2,2.050,1.120,1.050],[1.400,1.950,1],[2.300,1.950,.7],[2.800,1.950,.6]],
  head:{at:[2.500,1.900],s:1.900,type:'beak',deep:1},legs:[[-1.300,1.700,.7,.34,'post'],[1.300,1.600,.72,.32,'post']],
  more(m,s){const fr=new THREE.SphereGeometry(1.250,20,8,0,Math.PI*2,0,1.150);m.add(fr,p=>C(Math.hypot(p.y-2.700,p.z)>.95?'#e8743a':'#8fae5c'),M(2.750,2.550,0,0,0,.65,1,.32,1));
   for(let i=-5;i<=5;i++){const a=i/5*1.900;m.add(cone(.1,.28,6),C('#f6edd2'),M(2.300-Math.cos(a)*.35,2.620+Math.cos(a)*1.050,Math.sin(a)*1.180,a,0,.4))}
   for(const z of[-1,1])m.add(loft([[3.300,2.350,.17],[3.900,2.750,.13],[4.550,2.900,.02]],{z0:z*.38,z1:z*.55,sides:9}),C('#f6edd2'));
   m.add(loft([[4.050,2.150,.15],[4.250,2.420,.08],[4.350,2.620,.01]],{sides:8}),C('#f6edd2'))}},
 stegosaurus:{skin:'#a7873c',belly:'#eadfae',mark:'#6b5422',f:2.500,L:8.500,
  spine:[[-4.300,1.500,.05],[-3,1.750,.28],[-1.700,2.150,.75],[-.2,2.350,1.150,.85],[1.200,1.900,.9,.85],[2.300,1.400,.48],[3.100,1.250,.3],[3.500,1.200,.26]],
  head:{at:[3.400,1.180],s:.75,type:'beak'},legs:[[-.9,2,.6,.3,'post'],[1.300,1.500,.55,.24,'post']],
  more(m){for(let i=0;i<14;i++){const t=i/13,x=lerp(2.600,-3.300,t),h=.35+Math.sin(t*Math.PI)*1,y=x>1.200?lerp(1.750,2.550,(2.600-x)/1.400):x>-1?3.300-(x-.1)**2*.35:lerp(1.950,2.950,(x+3.300)/2.300),z=i%2?.2:-.2;
   m.add(blade([[-.16*h,-.25],[-.42*h,h*.5],[0,h*1.150],[.42*h,h*.5],[.16*h,-.25]],.08),p=>C(p.y>y+h*.6?'#ef6a33':'#d98b3f'),M(x,y,z,z*.9,0,.0))}
   for(const z of[-1,1])for(const x of[-3.700,-4.050])m.add(cone(.07,.8,7),C('#f6edd2'),M(x,1.750,z*.33,z*1.200,0,.4))}},
 ankylosaurus:{skin:'#7a6a52',belly:'#d9c79e',mark:'#54462f',f:2,L:7,
  spine:[[-3.500,.85,.12],[-2.500,.95,.2],[-1.600,1.150,.5,1.300],[-.2,1.300,.82,1.500],[1.200,1.250,.72,1.500],[2,1.200,.42,1.200],[2.500,1.200,.36,1.100]],
  head:{at:[2.300,1.150],s:.95,type:'beak',wide:1.500},legs:[[-1,1,.75,.25,'post'],[1,1,.75,.24,'post']],
  more(m){m.add(ball(1),C('#4a3d29'),M(-3.700,.85,0,0,0,0,.45,.26,.55));
   for(let x=-1.700;x<1.900;x+=.48)for(let k=-3;k<=3;k++){const a=k*.42,r=Math.sin(clamp((x+2.600)/4.800,0,1)*Math.PI),w=.82*r+.12;m.add(cone(.13,.2,6),C(Math.abs(k)===3?'#f1dfb0':'#c2a878'),M(x,1.270+Math.cos(a)*w,Math.sin(a)*w*1.500,a,0,0))}
   for(const z of[-1,1])m.add(cone(.12,.4,6),C('#f1dfb0'),M(2.400,1.450,z*.45,z*1.100,0,.5))}},
 gallimimus:{skin:'#d09a4a',belly:'#fbf0d0',mark:'#8a5522',f:6,L:6,
  spine:[[-3,1.900,.02],[-2,1.850,.1],[-1,1.800,.24],[0,1.800,.42],[.7,1.900,.4],[1.150,2.250,.2],[1.450,2.750,.13],[1.750,3.100,.12]],
  head:{at:[1.700,3.080],s:.48,type:'bird'},legs:[[0,1.750,.26,.13,'run']],arms:[.8,1.700,.26,.6],feathers:1},
 oviraptor:{skin:'#2f8f94',belly:'#f4e2b8',mark:'#1b4f63',f:20,L:1.800,
  spine:[[-.85,.75,.015],[-.5,.68,.05],[-.2,.63,.1],[.05,.62,.15],[.22,.67,.14],[.33,.8,.07],[.4,.95,.055],[.47,1.030,.055]],
  head:{at:[.45,1.020],s:.2,type:'bird',deep:1},legs:[[0,.6,.1,.055,'run']],feathers:1,
  more(m){m.add(blade([[.44,1.060],[.43,1.170],[.5,1.210],[.58,1.170],[.6,1.060]],.03),C('#f0562d'));
   for(let i=-3;i<=3;i++)m.add(blade([[0,0],[-.28,.05],[-.3,-.02]],.01),C(i%2?'#f0a23a':'#1b4f63'),M(-.72,.74,0,i*.35,i*.16,0))}},
 deinocheirus:{skin:'#8c6a8f',belly:'#eedcc0',mark:'#543c5c',f:2.400,L:11,
  spine:[[-5.300,3,.06],[-3.600,2.900,.3],[-1.800,2.950,.75],[0,3.100,1.200],[1.500,3.200,1.050],[2.500,3.900,.55],[3.100,4.800,.38],[3.700,5.300,.34]],
  head:{at:[3.600,5.250],s:1.300,type:'duck'},legs:[[0,2.800,.72,.4,'run']],arms:[1.900,2.700,.7,2.200],
  more(m){const o=[];for(let i=0;i<=10;i++){const t=i/10;o.push([lerp(-2,1.700,t),lerp(3.400,3.900,t)+Math.sin(t*Math.PI)*1.100])}
   m.add(blade([[-2,3.200],...o,[1.700,3.600]],.3),p=>C(p.y>4.600?'#e9a43c':'#8c6a8f'));
   for(let i=-3;i<=3;i++)m.add(blade([[0,0],[-1.200,.3],[-1.250,-.1]],.03),C(i%2?'#e9a43c':'#543c5c'),M(-5,3,0,i*.3,i*.16,0))}},
 pteranodon:{skin:'#c96f3b',belly:'#fff0d4',mark:'#7c3a1f',f:5,L:6.500,fly:1,
  spine:[[-.75,0,.03],[-.5,0,.13],[-.1,0,.23],[.3,.05,.21],[.55,.16,.11],[.8,.32,.1]],
  head:{at:[.75,.32],s:1.100,type:'spear'},wing:['#e58a4a','#f7c27c'],
  more(m){m.add(blade([[.75,.3],[.1,.95],[-.05,.95],[.5,.5],[.75,.48],[1.050,.45]],.05),C('#e0382b'))}},
 quetzalcoatlus:{skin:'#5a78b8',belly:'#f4ecd6',mark:'#2f4680',f:3,L:10.500,fly:1,
  spine:[[-1.100,0,.04],[-.7,0,.2],[-.1,0,.34],[.45,.05,.3],[.9,.3,.15],[1.700,.8,.13],[2.500,1.200,.14]],
  head:{at:[2.400,1.200],s:1.900,type:'spear'},wing:['#3f5ea6','#9cb6e8'],
  more(m){m.add(blade([[2.400,1.350],[2.500,1.850],[2.900,1.800],[3.200,1.380]],.06),C('#f0a53a'))}},
 rhamphorhynchus:{skin:'#4f9a5a',belly:'#f5efc8',mark:'#235c38',f:14,L:1.800,fly:1,
  spine:[[-.95,0,.008],[-.6,0,.013],[-.3,0,.03],[-.05,0,.075],[.1,.02,.07],[.2,.07,.045],[.27,.1,.045]],
  head:{at:[.25,.1],s:.26,type:'spear',teeth:1},wing:['#3f8a4f','#b9de8a'],
  more(m){m.add(blade([[-1.120,0],[-1,.1],[-.85,0],[-1,-.1]],.01),C('#f2683a'))}}
};

function wingGeo(S,side){
  const ss=S/2,u=[0,.15,.35,.55,.8,1],lead=[.05,.16,.14,.1,-.04,-.2],trail=[-.13,-.15,-.15,-.13,-.16,-.21],P=[],I=[],n=4;
  u.forEach((t,i)=>{for(let j=0;j<=n;j++){P.push(lerp(lead[i],trail[i],j/n)*S*.8,Math.sin(j/n*Math.PI)*.012*S,side*(t*ss))}});
  for(let i=0;i<u.length-1;i++)for(let j=0;j<n;j++){const a=i*(n+1)+j,b=a+1,c=a+n+1,d=c+1;side>0?I.push(a,b,c,b,d,c):I.push(a,c,b,b,c,d)}
  const g=new THREE.BufferGeometry;g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g;
}

function makeDino(id,statue){
  const s=SPEC[id],m=new Mesher,skin=C(s.skin),belly=C(s.belly),mark=C(s.mark),out=new THREE.Color;
  const paint=(p,n)=>{const st=Math.sin(p.x*s.f+Math.sin(p.y*s.f*.7+p.z*s.f*.5)*1.300);
    out.copy(skin);if(n.y>-.1)out.lerp(mark,clamp(st*1.600-.3,0,.85)*clamp(n.y+.55,0,1));out.lerp(belly,clamp(-n.y*1.700-.15,0,1));return out};
  m.add(loft(s.spine,{sides:18,sub:7}),paint);
  // head
  const h=s.head,[hx,hy]=h.at,q=h.s,w=h.wide||1;
  const T={rex:[[[-.1,0,.26],[.15,.08,.32],[.45,.08,.27],[.75,.02,.21],[1,-.03,.12]],[[0,-.16,.2],[.35,-.24,.16],[.7,-.24,.12],[.93,-.2,.07]]],
   croc:[[[-.1,0,.2],[.12,.05,.23],[.4,.02,.15],[.75,-.03,.1],[1.050,-.04,.1],[1.120,-.06,.05]],[[0,-.13,.14],[.4,-.17,.09],[1.050,-.18,.07]]],
   long:[[[-.1,0,.25],[.12,.08,.3],[.45,.03,.24],[.8,-.05,.22],[.98,-.08,.13]],[[0,-.16,.18],[.45,-.22,.15],[.88,-.24,.11]]],
   beak:[[[-.15,0,.3],[.15,.08,.33],[.5,.02,.25],[.8,-.08,.16],[1,-.24,.05]],[[0,-.16,.22],[.45,-.26,.16],[.85,-.3,.07]]],
   bird:[[[-.15,0,.25],[.15,.1,.32],[.45,.05,.22],[.8,-.02,.11],[1,-.07,.03]],[[0,-.12,.18],[.45,-.15,.11],[.92,-.14,.03]]],
   duck:[[[-.1,0,.24],[.15,.1,.27],[.5,0,.17],[.85,-.08,.13,1.900],[1.050,-.1,.07,2.300]],[[0,-.14,.17],[.5,-.22,.1],[.98,-.22,.05,2.300]]],
   spear:[[[-.1,0,.1],[.1,.04,.14],[.3,.03,.1],[.65,0,.055],[1,-.03,.008]],[[0,-.05,.08],[.35,-.06,.05],[.95,-.06,.008]]]}[h.type];
  const slim=h.slim?.75:1,map=a=>a.map(p=>[hx+p[0]*q,hy+p[1]*q,p[2]*q*(h.deep?1.080:1)*slim,(p[3]||.9)*w]);
  const beak=C({beak:'#e9d9a8',bird:'#f0b24a',duck:'#e9b04a',spear:'#f2c04e'}[h.type]||s.skin),isB=beak&&!'rexcroclong'.includes(h.type);
  const tip=h.type==='spear'?.3:h.type==='beak'?.72:.5;
  m.add(loft(map(T[0]),{sides:14,sub:5}),(p,n)=>isB&&p.x>hx+q*tip?beak:paint(p,n));
  const jaw=p=>[Math.max(0,p.x-hx-.02*q),0];
  m.add(loft(map(T[1]),{sides:12,sub:5}),(p,n)=>isB&&p.x>hx+q*tip?beak:(n.y>.5?C('#b23a48'):paint(p,n)),null,jaw);
  const er=h.type==='rex'?.055:h.type==='spear'?.035:.07,ex=h.type==='spear'?.12:.24,ey=h.type==='spear'?.07:h.type==='croc'?.14:.19,ez=(h.type==='spear'?.115:h.type==='croc'?.17:.245)*w*slim;
  for(const z of[-1,1]){m.add(ball(er*q),C('#ffe27a'),M(hx+ex*q,hy+ey*q,z*ez*q));m.add(ball(er*q*.62),C('#14100c'),M(hx+(ex+.022)*q,hy+(ey+.005)*q,z*(ez+er*.6)*q));
   if('rexcroclong'.includes(h.type))m.add(ball(er*q*1.500),paint,M(hx+(ex-.01)*q,hy+(ey+er*1.300)*q,z*ez*.95*q,0,0,-.2,1.300,.5,.8))}
  if(h.type==='rex'||h.type==='croc'||h.teeth)for(const z of[-1,1])for(let i=0;i<8;i++){const t=.36+i*.08,sp=h.type==='spear',l=(h.type==='rex'?.11:sp?.07:.075)*q,wz=(h.type==='rex'?lerp(.19,.1,i/7)*slim:sp?.03:.085)*q;
   m.add(cone(l*.24,l,5),C('#fffbe8'),M(hx+t*q,hy+(h.type==='rex'?-.15:sp?-.04:-.13)*q,z*wz,Math.PI))}
  if(h.crest)m.add(ball(.24*q),paint,M(hx+.25*q,hy+.28*q,0,0,0,-.3,1.300,.9,.7));
  // arms
  if(s.arms){const[ax,ay,az,l]=s.arms;for(const z of[-1,1]){const e=[ax+.2*l,ay-.5*l],ha=[ax+.75*l,ay-.72*l];
   m.add(loft([[ax-.05,ay+.1*l,.17*l**.5*.7],[e[0],e[1],.12*l**.5*.8],[ha[0],ha[1],.07*l**.5]],{z0:z*az,z1:z*az*1.150,sides:9}),paint);
   for(const k of[-1,0,1])m.add(cone(.035*l**.5*1.300,.3*l**.6,5),C('#2a2018'),M(ha[0]+.1*l**.6,ha[1]-.08*l,z*az*1.150+k*.07*l**.5,0,0,-2.200))}}
  if(s.feathers){const L=s.L,[,hy0,hz0]=s.legs[0];for(const z of[-1,1])for(let i=0;i<5;i++)m.add(blade([[0,0],[-.13*L,-.03*L],[-.15*L,-.055*L],[-.02*L,-.03*L]],.004*L),i%2?mark:C('#fbf0d0'),M((.14-i*.018)*L,hy0+(.05-i*.012)*L,z*(hz0+.035*L+i*.003*L),z*.25,0,-.15*i));
   for(let i=0;i<6;i++){const p=s.spine[s.spine.length-1-(i>>1)];m.add(blade([[0,0],[-.05*L,.025*L],[-.055*L,.005*L]],.003*L),i%2?C('#f0562d'):mark,M(p[0]-i*.006*L,p[1]+p[2]*.9,0,0,0,.35-i*.05))}}
  if(s.spikes)for(let i=0;i<22;i++){const t=i/21,x=lerp(-9,7.500,t);let k=s.spine.findIndex(p=>p[0]>x);const a=s.spine[k-1],b=s.spine[k],f=(x-a[0])/(b[0]-a[0]);m.add(cone(.09,.4,5),mark,M(x,lerp(a[1]+a[2],b[1]+b[2],f)+.1,0))}
  if(s.more)s.more(m,s);
  if(s.wing){const c1=C(s.wing[0]),c2=C(s.wing[1]),S=s.L;for(const z of[-1,1]){
    m.add(wingGeo(S,z),p=>out.copy(c2).lerp(c1,clamp(Math.abs(Math.sin(p.z/S*22))*.5+.1+Math.abs(p.z)/S,0,1)),M(.06*S,.01*S,0),p=>[0,Math.abs(p.z)]);
    // arm bone on the front edge
    const u=[0,.15,.35,.55,.8,1],ld=[.05,.16,.14,.1,-.04,-.2];for(let i=0;i<5;i++){const a=new THREE.Vector3(ld[i]*S*.8+.06*S,.012*S,z*u[i]*S/2),b=new THREE.Vector3(ld[i+1]*S*.8+.06*S,.012*S,z*u[i+1]*S/2),d=b.clone().sub(a),g=new THREE.CylinderGeometry(.008*S*(1-i*.14),.008*S*(1.100-i*.14),d.length(),7);
     g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize())));g.translate((a.x+b.x)/2,a.y,(a.z+b.z)/2);m.add(g,mark,null,p=>[0,Math.abs(p.z)])}
    m.add(loft([[-.07*S,-.01*S,.012*S],[-.13*S,-.03*S,.008*S],[-.17*S,-.03*S,.005*S]],{z0:z*.02*S,z1:z*.04*S,sides:7}),paint)}}

  const U={uT:{value:Math.random()*9},uNod:{value:0},uJaw:{value:0},uFlap:{value:0},uSway:{value:1},uL:{value:s.L*(s.fly?.16:1)}};
  const mat=statue?new THREE.MeshStandardMaterial({color:C('#d9a520'),metalness:.45,roughness:.4,side:2}):new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78,side:2});
  if(!statue)mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
    sh.vertexShader='attribute vec2 aA;uniform float uT,uNod,uJaw,uFlap,uSway,uL;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    float far=smoothstep(.1,.5,abs(position.x)/uL);
    transformed.y-=aA.x*uJaw*.5;
    transformed.y+=uFlap*aA.y*.45+max(0.,-uFlap)*aA.y*.1;
    if(aA.y<.0001){transformed.z+=sin(uT*1.3+position.x/uL*3.)*far*uL*.045*uSway*(position.x<0.?1.6:.7);
    transformed.y+=(position.x>0.?uNod*far*uL*.09:sin(uT*.9)*far*uL*.012);}`)};
  const g=new THREE.Group,body=new THREE.Mesh(m.done(),mat);body.castShadow=true;body.receiveShadow=true;body.frustumCulled=false;g.add(body);
  const legs=[];
  (s.legs||[]).forEach(([x,y,z,r,type,claw],li)=>{for(const sd of[-1,1]){const lm=new Mesher,l=y;
    if(type==='post'){lm.add(loft([[0,r*.5,r*1.050],[.02*l,-.25*l,r*1.020],[(li?-.05:.06)*l,-.52*l,r*.72],[0,-.82*l,r*.6],[0,-.985*l,r*.82]],{sides:12}),(p,n)=>{out.copy(skin).lerp(mark,clamp(-p.y/l*.5,0,.4));return out});
      for(let k=-1;k<=1;k++)lm.add(ball(r*.24,8,6),C('#efe4c8'),M(r*.68*Math.cos(k*.6),-l+r*.16,r*.7*Math.sin(k*.7)))}
    else{lm.add(loft([[-.02*l,.1*l,r*1.300],[.06*l,-.18*l,r*1.450],[.15*l,-.42*l,r*.85],[-.02*l,-.62*l,r*.58],[-.12*l,-.76*l,r*.42],[0,-.95*l,r*.45],[.06*l,-.98*l,r*.3]],{sides:12}),paint);
      for(let k=-1;k<=1;k++){const a=k*.45;lm.add(loft([[0,-.955*l,r*.36],[.13*l,-.96*l,r*.27],[.22*l,-.985*l,r*.1]],{sides:8,sub:3}),paint,M(0,0,0,0,-a,0));lm.add(cone(r*.13,r*.55,6),C('#2a2018'),M(Math.cos(a)*.245*l,-.975*l,Math.sin(a)*.245*l,0,-a,-1.700))}
      if(claw)lm.add(cone(r*.25,r*1.500,6),C('#1d1611'),M(.07*l,-.87*l,-sd*r*.5,0,0,-.5))}
    const me=new THREE.Mesh(lm.done(),statue?mat:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,side:2}));me.position.set(x,y,sd*z);me.castShadow=true;me.receiveShadow=true;g.add(me);
    legs.push({me,ph:(sd>0?0:Math.PI)+(li?Math.PI*.6:0),y})}});
  let top=0,front=0,back=0;const P=body.geometry.attributes.position;for(let i=0;i<P.count;i++){top=Math.max(top,P.getY(i));front=Math.max(front,P.getX(i));back=Math.min(back,P.getX(i))}
  return {g,U,legs,top,front,back,L:s.L,fly:!!s.fly,id};
}
