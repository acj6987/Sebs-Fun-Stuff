// Camera effects: soft shadows in creases, a glow around bright things, sunny haze and a gentle film look.
// The picture is first drawn into a hidden buffer with its depth, then finished here in a few quick passes.
const POST=(function(){
  const T=THREE,VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  let ok=null,rt=null,ao=null,chain=[],W=0,H=0,quad=null,scn=null,ocam=null,M=null,samples=0;
  const size=new T.Vector2(),tmp=new T.Vector3();
  const mat=(fs,u)=>new T.ShaderMaterial({vertexShader:VS,fragmentShader:'precision highp float;varying vec2 vUv;'+fs,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false,fog:false});
  const DEPTH=`uniform sampler2D tDepth;uniform vec4 uProj;// near, far, 1/P00, 1/P11
    uniform vec2 uRes;
    float viewZ(vec2 uv){float d=texture2D(tDepth,uv).x;return uProj.x*uProj.y/((uProj.y-uProj.x)*d-uProj.y);}
    // always measure from the middle of a depth dot, or flat walls seen from the side get stripes
    vec3 viewPos(vec2 uv){uv=(floor(uv*uRes)+.5)/uRes;float z=viewZ(uv);return vec3((uv*2.-1.)*uProj.zw*-z,z);}`;
  function build(R){
    scn=new T.Scene();ocam=new T.OrthographicCamera(-1,1,1,-1,0,1);quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;scn.add(quad);
    const N=QUALITY.post>1?14:9;
    M={
      // soft shadows where things meet (ambient occlusion), worked out from the depth picture
      ao:mat(DEPTH+`uniform vec2 uPx;uniform float uAspect;
        float ign(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
        void main(){vec3 p=viewPos(vUv);float dist=-p.z;
          if(dist>uProj.y*.6||dist>95.){gl_FragColor=vec4(1.,dist,0.,1.);return;}
          vec3 pr=viewPos(vUv+vec2(uPx.x,0.)),pl=viewPos(vUv-vec2(uPx.x,0.)),pu=viewPos(vUv+vec2(0.,uPx.y)),pd=viewPos(vUv-vec2(0.,uPx.y));
          vec3 dx=abs(pr.z-p.z)<abs(p.z-pl.z)?pr-p:p-pl,dy=abs(pu.z-p.z)<abs(p.z-pd.z)?pu-p:p-pd;
          vec3 n=normalize(cross(dx,dy));
          float rw=clamp(dist*.09,.22,.9),ruv=rw*.5/(uProj.w*dist);
          float a0=ign(gl_FragCoord.xy)*6.2831853,sum=0.;
          for(int i=0;i<${N};i++){float f=(float(i)+.5)/${N}.;float a=a0+f*${(N*2.4).toFixed(2)};float r=ruv*sqrt(f);
            vec2 o=vec2(cos(a)/uAspect,sin(a))*r;vec3 v=viewPos(vUv+o)-p;float d2=dot(v,v);
            sum+=max(0.,dot(n,v)-.14*sqrt(d2)-.008)/(d2+.0025)*smoothstep(rw*rw*1.6,rw*rw*.5,d2);}
          float occ=clamp(1.-sum*${(3.4/N).toFixed(4)}*rw,0.,1.);
          gl_FragColor=vec4(mix(occ,1.,smoothstep(55.,95.,dist)),dist,0.,1.);}`,
        {tDepth:{value:null},uProj:{value:new T.Vector4()},uRes:{value:new T.Vector2(1,1)},uPx:{value:new T.Vector2()},uAspect:{value:1}}),
      // keep only the very bright bits (sun, glints on water, shiny things)
      bright:mat(`uniform sampler2D tColor;uniform vec2 uPx;
        vec3 pick(vec2 uv){vec4 c=texture2D(tColor,uv);float l=dot(c.rgb,vec3(.2126,.7152,.0722));
          vec3 lit=c.rgb*smoothstep(3.2,8.,l);vec3 sky=c.rgb*pow(smoothstep(.72,1.,l),3.)*1.6;return min(mix(sky,lit,c.a),vec3(6.));}
        void main(){vec2 o=uPx*.5;gl_FragColor=vec4((pick(vUv+o)+pick(vUv-o)+pick(vUv+vec2(o.x,-o.y))+pick(vUv+vec2(-o.x,o.y)))*.25,1.);}`,
        {tColor:{value:null},uPx:{value:new T.Vector2()}}),
      down:mat(`uniform sampler2D tSrc;uniform vec2 uPx;
        void main(){vec3 c=texture2D(tSrc,vUv).rgb*4.;c+=texture2D(tSrc,vUv+uPx).rgb+texture2D(tSrc,vUv-uPx).rgb+texture2D(tSrc,vUv+vec2(uPx.x,-uPx.y)).rgb+texture2D(tSrc,vUv+vec2(-uPx.x,uPx.y)).rgb;
          gl_FragColor=vec4(c/8.,1.);}`,{tSrc:{value:null},uPx:{value:new T.Vector2()}}),
      up:mat(`uniform sampler2D tSrc,tAdd;uniform vec2 uPx;
        void main(){vec3 c=texture2D(tSrc,vUv+vec2(-uPx.x*2.,0.)).rgb+texture2D(tSrc,vUv+vec2(uPx.x*2.,0.)).rgb+texture2D(tSrc,vUv+vec2(0.,uPx.y*2.)).rgb+texture2D(tSrc,vUv+vec2(0.,-uPx.y*2.)).rgb;
          c+=(texture2D(tSrc,vUv+uPx).rgb+texture2D(tSrc,vUv-uPx).rgb+texture2D(tSrc,vUv+vec2(uPx.x,-uPx.y)).rgb+texture2D(tSrc,vUv+vec2(-uPx.x,uPx.y)).rgb)*2.;
          gl_FragColor=vec4(c/12.+texture2D(tAdd,vUv).rgb,1.);}`,{tSrc:{value:null},tAdd:{value:null},uPx:{value:new T.Vector2()}}),
      // put it all together: creases, haze towards the sun, glow, then the film look
      final:mat(DEPTH+`uniform sampler2D tColor,tAO,tBloom;uniform vec2 uAoPx;uniform mat4 uCamW;uniform vec3 uSun,uHaze,uSunCol;
        uniform float uExposure,uTime,uAO,uBloom,uHazeK,uGrain;
        vec3 RRT(vec3 v){vec3 a=v*(v+.0245786)-.000090537;vec3 b=v*(.983729*v+.4329510)+.238081;return a/b;}
        vec3 aces(vec3 c){c*=uExposure/.6;
          c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=RRT(c);
          c=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c;return clamp(c,0.,1.);}
        vec3 srgb(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(.41666))-.055,step(.0031308,c));}
        void main(){vec4 c=texture2D(tColor,vUv);float d=texture2D(tDepth,vUv).x;vec3 vp=viewPos(vUv);float dist=length(vp);
          vec3 wd=normalize(mat3(uCamW)*vp);float sa=max(dot(wd,uSun),0.);
          // soft shadow in creases: blur it a little but not across edges
          float occ=1.;
          if(uAO>0.){float zc=-vp.z,w=0.,s=0.;
            for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec4 a=texture2D(tAO,vUv+vec2(float(x),float(y))*uAoPx*1.3);float k=1./(1.+abs(a.g-zc)*24./zc*8.)+.0001;s+=a.r*k;w+=k;}
            occ=mix(1.,s/w,uAO);}
          vec3 lit=c.rgb*mix(vec3(occ),vec3(1.),vec3(.12,.1,.06)*(1.-occ));
          // warm haze that gets thicker far away and glows when you look towards the sun
          float hz=(1.-exp(-dist*uHazeK))*step(d,.99999);vec3 hc=mix(uHaze,uSunCol,pow(sa,5.)*.75);
          lit=mix(lit,hc,hz*(.09+.26*pow(sa,3.)));
          vec3 bloom=texture2D(tBloom,vUv).rgb*uBloom;
          vec3 scene=srgb(aces(lit+bloom));
          vec3 sky=srgb(c.rgb)+srgb(clamp(bloom,0.,1.))*.55+uSunCol*(pow(sa,48.)*.16+pow(sa,5.)*.05);
          vec3 o=mix(sky,scene,c.a);
          // film look: a touch more contrast and colour, darker corners, tiny grain
          o=mix(o,o*o*(3.-2.*o),.1);float l=dot(o,vec3(.299,.587,.114));o=mix(vec3(l),o,1.07);
          vec2 q=vUv-.5;o*=1.-dot(q,q)*.3;
          o+=(fract(sin(dot(gl_FragCoord.xy+uTime*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*uGrain;
          gl_FragColor=vec4(o,1.);}`,
        {tDepth:{value:null},uProj:{value:new T.Vector4()},uRes:{value:new T.Vector2(1,1)},tColor:{value:null},tAO:{value:null},tBloom:{value:null},uAoPx:{value:new T.Vector2()},
          uCamW:{value:new T.Matrix4()},uSun:{value:new T.Vector3(0,1,0)},uHaze:{value:new T.Color('#c8d4e0')},uSunCol:{value:new T.Color('#ffe9c4')},
          uExposure:{value:1},uTime:{value:0},uAO:{value:1},uBloom:{value:.42},uHazeK:{value:.0012},uGrain:{value:.014}})
    };
  }
  function target(w,h,o){const t=new T.WebGLRenderTarget(w,h,Object.assign({type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,generateMipmaps:false},o||{}));return t}
  function alloc(R){
    R.getDrawingBufferSize(size);const w=Math.max(8,size.x|0),h=Math.max(8,size.y|0),s=QUALITY.msaa!==undefined?QUALITY.msaa:QUALITY.post>1?4:2;
    if(w===W&&h===H&&s===samples&&rt)return;
    for(const t of[rt,ao,...chain])if(t)t.dispose();if(rt&&rt.depthTexture)rt.depthTexture.dispose();
    W=w;H=h;samples=s;
    const dt=new T.DepthTexture(w,h,T.UnsignedIntType);dt.minFilter=dt.magFilter=T.NearestFilter;
    rt=target(w,h,{depthBuffer:true,depthTexture:dt,samples:s});
    ao=target(Math.ceil(w/2),Math.ceil(h/2));ao.texture.minFilter=ao.texture.magFilter=T.LinearFilter;
    chain=[];let cw=Math.ceil(w/2),ch=Math.ceil(h/2);
    for(let i=0;i<5&&cw>8&&ch>8;i++){chain.push(target(cw,ch));cw=Math.ceil(cw/2);ch=Math.ceil(ch/2)}
    for(let i=0,n=chain.length;i<n-1;i++)chain.push(target(chain[i].width,chain[i].height)); // the way back up
  }
  function pass(R,m,to){quad.material=m;R.setRenderTarget(to);R.render(scn,ocam)}
  function supported(R){
    if(ok!==null)return ok;
    try{ok=!!(R.capabilities.isWebGL2&&R.extensions.has('EXT_color_buffer_float'));if(ok)build(R)}catch(e){ok=false}
    return ok;
  }
  // draw one finished picture. o: {sunDir, time, haze (0-1), ao (0-1)}
  function render(R,scene,cam,o){
    o=o||{};
    if(!QUALITY.post||!supported(R)){R.render(scene,cam);return}
    try{
      alloc(R);
      SKY_ALPHA.value=0;R.setRenderTarget(rt);R.render(scene,cam);SKY_ALPHA.value=1;
      const pe=cam.projectionMatrix.elements,proj=tmp;
      const n=chain.length?(chain.length+1)/2:0;
      M.ao.uniforms.uProj.value.set(cam.near,cam.far,1/pe[0],1/pe[5]);M.final.uniforms.uProj.value.copy(M.ao.uniforms.uProj.value);M.ao.uniforms.uRes.value.set(W,H);M.final.uniforms.uRes.value.set(W,H);
      const useAO=o.ao!==undefined?o.ao:QUALITY.ao!==undefined?QUALITY.ao:1;
      if(useAO>0){M.ao.uniforms.tDepth.value=rt.depthTexture;M.ao.uniforms.uPx.value.set(1/ao.width,1/ao.height);M.ao.uniforms.uAspect.value=W/H;pass(R,M.ao,ao)}
      // glow: shrink the bright bits again and again, then add them back together on the way up
      M.bright.uniforms.tColor.value=rt.texture;M.bright.uniforms.uPx.value.set(1/W,1/H);pass(R,M.bright,chain[0]);
      for(let i=1;i<n;i++){M.down.uniforms.tSrc.value=chain[i-1].texture;M.down.uniforms.uPx.value.set(1/chain[i-1].width,1/chain[i-1].height);pass(R,M.down,chain[i])}
      let src=chain[n-1];
      for(let i=n-2;i>=0;i--){const dst=chain[n+i];M.up.uniforms.tSrc.value=src.texture;M.up.uniforms.tAdd.value=chain[i].texture;M.up.uniforms.uPx.value.set(.5/src.width,.5/src.height);pass(R,M.up,dst);src=dst}
      const u=M.final.uniforms;u.tColor.value=rt.texture;u.tDepth.value=rt.depthTexture;u.tAO.value=ao.texture;u.tBloom.value=src.texture;
      u.uAoPx.value.set(1/ao.width,1/ao.height);u.uCamW.value.copy(cam.matrixWorld);u.uAO.value=useAO*.85;
      if(o.sunDir)u.uSun.value.copy(o.sunDir);u.uTime.value=(o.time||0)%100;u.uExposure.value=R.toneMappingExposure;
      if(scene.fog&&scene.fog.color)u.uHaze.value.copy(scene.fog.color).lerp(tmpC.set('#ffffff'),.15);
      u.uHazeK.value=.0012*(o.haze===undefined?1:o.haze);
      pass(R,M.final,null);
    }catch(e){SKY_ALPHA.value=1;console.warn('Camera effects switched off:',e);QUALITY.post=0;R.setRenderTarget(null);R.render(scene,cam)}
  }
  const tmpC=new T.Color();
  return{render,supported,get on(){return !!QUALITY.post&&ok!==false}};
})();
