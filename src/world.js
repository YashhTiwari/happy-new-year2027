import * as T from 'three'
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js'

const frag=`
uniform float t,z,boost; uniform vec2 res;
float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1)),f.x),f.y),f.z);}
void main(){
 vec2 uv=(gl_FragCoord.xy-.5*res)/min(res.x,res.y*1.5);
 float a=-.22+sin(t*.07)*.04; uv=mat2(cos(a),sin(a),-sin(a),cos(a))*uv;
 vec3 p=vec3(sin(t*.06)*.6,1.55,-z), f=normalize(-p), r=normalize(cross(f,vec3(0,1,0))), u=cross(r,f);
 vec3 d=normalize(f*1.25+r*uv.x+u*uv.y), c=vec3(0), halo=vec3(0); float alpha=1., hit=0.;
 vec3 hv=cross(p,d); float L=dot(hv,hv);
 for(int i=0;i<180;i++){
  float R=length(p); if(R<1.){hit=1.;break;} if(R>32.)break;
  float s=clamp(.08*(R-.6),.025,.9);
  d=normalize(d-1.5*L*p/pow(R,5.)*s); vec3 q=p+d*s;
  if(p.y*q.y<0.){
   vec3 x=mix(p,q,p.y/(p.y-q.y)); float k=length(x.xz), edge=8.+boost*4.;
   if(k>2.1&&k<edge){
    float an=atan(x.z,x.x)+t*.25*(1.+boost)+boost*4.+7./k;
    vec3 w=vec3(cos(an)*1.6,sin(an)*1.6,k*3.2);
    float warp=n(w*1.7+vec3(0,0,t*.15));
    float s1=n(w+warp*1.4), s2=n(w*vec3(1.5,1.5,3.1)+warp*2.);
    float streak=pow(s1,2.5)*1.8+pow(s2,5.)*2.2+.08;
    float fade=smoothstep(2.1,2.6,k)*(1.-smoothstep(edge*.5,edge,k));
    vec3 col=mix(vec3(1.,.6,.82),vec3(1.,.07,.48),smoothstep(2.3,3.8,k));
    col=mix(col,vec3(.28,.05,.75),smoothstep(3.8,7.,k));
    float doppler=1.+.65*(-x.x/k);
    c+=col*streak*fade*alpha*doppler*doppler*(1.9/k)*(1.+boost*.5);
    alpha*=1.-clamp(fade*(.25+streak*.5),0.,.9);
   }
  }
  halo+=vec3(.55,.08,.6)*alpha*s*.006/pow(max(R-.8,.4),3.);
  p=q;
 }
 if(hit<.5){
  c+=halo;
  vec3 g=floor(d*230.); c+=alpha*step(.995,h(g))*mix(vec3(.6,.6,1),vec3(1,.8,.9),h(g+2.))*h(g+1.);
  c+=alpha*vec3(.045,.008,.075)*pow(n(d*3.),3.);
 }
 if(hit<.5)c+=vec3(1.,.45,.75)*exp(-pow((sqrt(L)-2.65)*6.,2.))*.4;
 c=c*(1.35+boost*.1); c=c/(1.+c*.55); c=clamp(c,0.,1.);
 gl_FragColor=vec4(pow(c,vec3(2.)),1);
}`

export function createWorld(canvas,p,still){
 let gl; try{gl=new T.WebGLRenderer({canvas,antialias:true})}catch{canvas.hidden=true;return}
 const small=innerWidth<700, scene=new T.Scene(), cam=new T.PerspectiveCamera(45,1,.1,100)
 cam.position.z=12; scene.background=new T.Color('#08031a')
 const rnd=(a=1)=>(Math.random()-.5)*2*a, sm=T.MathUtils.smoothstep
 const mat=(color,glow=.12)=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:glow,roughness:.65,side:T.DoubleSide})
 const add=(parent,geo,m,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);parent.add(o);return o}

 const u={t:{value:0},z:{value:13},boost:{value:0},res:{value:new T.Vector2()}}
 const holeScene=new T.Scene()
 add(holeScene,new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:u,fragmentShader:frag,vertexShader:'void main(){gl_Position=vec4(position,1);}'}))

 scene.add(new T.HemisphereLight('#ffe4f2','#24104a',1.6))
 const key=new T.DirectionalLight('#ffd7a0',2);key.position.set(4,5,6);scene.add(key)

 const dustGeo=new T.BufferGeometry().setFromPoints(Array.from({length:small?500:1400},()=>new T.Vector3(rnd(16),rnd(10),rnd(8)-3)))
 const dust=new T.Points(dustGeo,new T.PointsMaterial({color:'#ffc978',size:.04,transparent:true,opacity:.8,blending:T.AdditiveBlending,depthWrite:false}));scene.add(dust)

 const dot=document.createElement('canvas');dot.width=dot.height=64
 const dc=dot.getContext('2d'),gr=dc.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'#fff');gr.addColorStop(1,'#fff0');dc.fillStyle=gr;dc.fillRect(0,0,64,64)
 const soft=new T.CanvasTexture(dot);dust.material.map=soft;dust.material.size=.08
 const near=new T.Points(new T.BufferGeometry().setFromPoints(Array.from({length:small?18:36},()=>new T.Vector3(rnd(6),rnd(6),6+rnd(2)))),new T.PointsMaterial({map:soft,color:'#ffb6d9',size:.22,transparent:true,opacity:.35,blending:T.AdditiveBlending,depthWrite:false}));scene.add(near)
 // butterflies
 const wingShape=new T.Shape()
 wingShape.moveTo(0,.05);wingShape.bezierCurveTo(.2,.8,1,.9,.95,.45);wingShape.bezierCurveTo(.9,.1,.5,.02,.2,0)
 wingShape.bezierCurveTo(.8,-.1,.75,-.7,.4,-.65);wingShape.bezierCurveTo(.15,-.6,.02,-.25,0,-.05)
 const wing=new T.ShapeGeometry(wingShape,16), body=new T.CapsuleGeometry(.04,.5,4,8), spot=new T.CircleGeometry(.09,12)
 const mats=['#ff77b7','#b99cff','#fff0fa','#ffc75f'].map(c=>mat(c,.45)), dark=mat('#3b1738'), pale=mat('#fff4d6',.7)
 const flies=Array.from({length:small?28:65},(_,i)=>{
  const g=new T.Group(), inner=new T.Group();g.add(inner);add(inner,body,dark)
  const wings=[1,-1].map(side=>{const h=new T.Group(), s=new T.Group();s.scale.x=side;add(s,wing,mats[i%4]);add(s,spot,pale,.62,.42,.01);add(s,spot,pale,.42,-.4,.01).scale.setScalar(.6);h.add(s);inner.add(h);return h})
  inner.rotation.set(-.5,rnd(.5),rnd(.5));g.scale.setScalar(.2+Math.random()*.55);scene.add(g)
  return {g,wings,x:rnd(small?4:10),y:rnd(6),z:rnd(5)-1,s:Math.random()*9}
 })

 const N=10,trail=new Float32Array(flies.length*N*3),trailGeo=new T.BufferGeometry()
 trailGeo.setAttribute('position',new T.BufferAttribute(trail,3))
 const trails=new T.Points(trailGeo,new T.PointsMaterial({map:soft,color:'#ff9fd0',size:.09,transparent:true,opacity:.5,blending:T.AdditiveBlending,depthWrite:false}));trails.frustumCulled=false;scene.add(trails)
 // fireworks
 const bursts=Array.from({length:5},(_,i)=>{
  const dirs=Array.from({length:160},()=>new T.Vector3().randomDirection().multiplyScalar(2+rnd(.4)))
  const o=new T.Points(new T.BufferGeometry().setFromPoints(dirs),new T.PointsMaterial({color:['#ff5cab','#ffd27a','#c3a6ff'][i%3],size:.09,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
  o.position.set((i-2)*(small?1.3:3.2),i%2?2.5:-1.5,-5);scene.add(o);return o
 })

 // bouquet
 const bouquet=new T.Group();scene.add(bouquet)
 const leafy=(base,tip,pointed)=>{const g=new T.PlaneGeometry(1,1,12,14), a=g.attributes.position, col=[], A=new T.Color(base), B=new T.Color(tip), C=new T.Color()
  for(let i=0;i<a.count;i++){const x=a.getX(i), v=a.getY(i)+.5
   const w=pointed?Math.sin(Math.PI*v)*.55+.02:Math.sin(Math.PI*(.08+v*.8))*(.55+v*.55)
   a.setXYZ(i,x*w,v-(pointed?0:x*x*v*.3),pointed?Math.abs(x)*w*.45+v*v*.2:x*x*w*1.1+v*v*.25-Math.pow(v,5)*.3)
   C.copy(A).lerp(B,Math.pow(v,1.3)*(.85+Math.abs(x)*.3));col.push(C.r,C.g,C.b)}
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();return g}
 const silk=(o)=>new T.MeshPhysicalMaterial({roughness:.5,sheen:.7,sheenColor:new T.Color('#ffd0e4'),side:T.DoubleSide,...o})
 const veined=silk({vertexColors:true}), leafMat=silk({vertexColors:true,roughness:.45,sheen:.2})
 const pink=leafy('#8e1746','#ff8fba'), blush=leafy('#c2326d','#ffc4da'), white=leafy('#d9b98c','#fffaf2'), leaf=leafy('#153d2a','#5f9e66',true)
 const ball=new T.SphereGeometry(1,8,6), green=mat('#2f6b45',.04), gold=mat('#ffc84d',.35), cream=mat('#fff4e2',.2), lilac=mat('#9b78e0',.18), lilac2=mat('#c3a8f5',.18)
 const many=(parent,m,count,place)=>{const o=new T.InstancedMesh(ball,m,count), d=new T.Object3D()
  for(let k=0;k<count;k++){place(d,k);d.updateMatrix();o.setMatrixAt(k,d.matrix)}parent.add(o);return o}
 const flowers=[], stems=[]
 const spots=[[0,1.75,.95,0],[-1.15,1.3,.6,3],[1.2,1.4,.6,0],[-.65,2.55,.35,3],[.7,2.5,.4,0],[-1.8,2.15,-.1,1],[1.85,2.2,-.1,1],[.05,3.25,-.3,1],[-1.35,3.1,-.5,2],[1.4,3.15,-.5,2],[-2.3,1.3,-.2,2],[2.3,1.35,-.2,2]]
 spots.forEach(([x,y,z,type],i)=>{
  const f=new T.Group(), petals=[]
  if(type!==2){
   const rose=type!==1
   const rows=rose?[[3,.34,.06],[4,.42,.14],[5,.5,.3],[6,.6,.55],[7,.7,.85],[8,.76,1.15]]:[[7,.72,1.2],[6,.56,.85]]
   rows.forEach(([count,size,angle],row)=>{for(let k=0;k<count;k++){
    const turn=new T.Group();turn.rotation.y=k/count*Math.PI*2+row*.9+rnd(.1)
    const o=add(turn,rose?(type===0?pink:blush):white,veined,0,row*-.015,.04);o.scale.set(size*(rose?1:.65),size,size);f.add(turn);petals.push([o,angle+rnd(.07),row])}})
   if(!rose)many(f,gold,30,(d,k)=>{const r=Math.sqrt(k/30)*.2;d.position.set(Math.cos(k*2.4)*r,.14-r*.3,Math.sin(k*2.4)*r);d.scale.setScalar(.035)})
   for(let k=0;k<5;k++){const turn=new T.Group();turn.rotation.y=k*1.256;const o=add(turn,leaf,leafMat,0,-.04,.05);o.scale.set(.2,.55,.3);o.rotation.x=1.9;f.add(turn)}
  } else for(const [dx,len] of [[-.22,1],[0,1.35],[.22,.9]]){
   const sp=new T.Group();sp.position.x=dx;sp.rotation.z=-dx;f.add(sp)
   add(sp,new T.CylinderGeometry(.012,.018,len,5),green,0,len/2-.5,0)
   for(const [m,off] of [[lilac,0],[lilac2,1]])many(sp,m,32,(d,k)=>{const q=(k+off*.5)/32, an=k*2.4+off*2, r=.11*(1-q*.75);d.position.set(Math.cos(an)*r,q*len-.35,Math.sin(an)*r);d.scale.set(.04,.07*(1-q*.4),.04)})
  }
  const end=new T.Vector3(x,y,z), from=new T.Vector3((i%2?1:-1)*(small?.6+i%3*.9:1.5+i%4*1.6),(i%3-1)*2.6+rnd(.6),rnd(1.5))
  const tilt=new T.Euler(.75+z*.15,i*1.3*0,-x*.2);bouquet.add(f);flowers.push({f,petals,end,from,tilt})
  const curve=new T.CatmullRomCurve3([new T.Vector3(-x*.18,-2.9,-z*.2),new T.Vector3(x*.03,-1.6,z*.08),new T.Vector3(x*.45,.3,z*.5),end])
  stems.push(add(bouquet,new T.TubeGeometry(curve,30,.035,6),green))
 })
 const fill=new T.Group();bouquet.add(fill)
 const sprigs=Array.from({length:34},()=>{const an=rnd(1.7), r=1.3+Math.random()*1.2;return new T.Vector3(Math.sin(an)*r,1.3+Math.cos(an)*r*.95,rnd(.6)-.35)})
 sprigs.forEach(v=>add(fill,new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(0,-1.2,0),new T.Vector3(v.x*.2,v.y*.6,v.z),v),12,.008,4),green))
 many(fill,cream,340,(d,k)=>{d.position.copy(sprigs[k%34]).add(new T.Vector3(rnd(.17),rnd(.17),rnd(.17)));d.scale.setScalar(.028+Math.random()*.022)})
 for(let k=0;k<30;k++){const an=-1.9+k/29*3.8+rnd(.1), l=add(fill,leaf,leafMat,Math.sin(an)*.8,.7+Math.cos(an)*.6,-.45+rnd(.3));l.scale.set(.7,1.2+rnd(.35),.7);l.rotation.set(rnd(.4),rnd(.5),-an)}
 const wrap=new T.Group();bouquet.add(wrap)
 const cone=(r,hgt,color,y,start,len,op)=>{const g=new T.CylinderGeometry(r,.3,hgt,72,16,true,start,len), q=g.attributes.position
  for(let i=0;i<q.count;i++){const up=q.getY(i)/hgt+.5, an=Math.atan2(q.getX(i),q.getZ(i)), fold=1+Math.sin(an*11)*.07*up;q.setX(i,q.getX(i)*fold);q.setY(i,q.getY(i)+(Math.abs(Math.sin(an*3.5))-.5)*.6*up*up);q.setZ(i,q.getZ(i)*.68*fold)}
  g.computeVertexNormals();add(wrap,g,silk({color,transparent:op<1,opacity:op,roughness:.7}),0,y,0)}
 cone(2,3.6,'#f3d9c6',-1,1.2,3.9,1);cone(1.85,3.2,'#f2a7c6',-1.2,-1.9,3.8,1);cone(2.15,3.3,'#d9c2ff',-1.2,1.6,3.1,.45)
 const ribbon=new T.Group();bouquet.add(ribbon);const satin=silk({color:'#b81f63',roughness:.24,metalness:.35,sheen:1})
 const strip=(pts,w,closed)=>{const c=new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v)),closed), N=60, pos=[], idx=[]
  for(let i=0;i<=N;i++){const v=c.getPoint(i/N);pos.push(v.x,v.y-w,v.z,v.x,v.y+w,v.z+.02);if(i<N){const k=i*2;idx.push(k,k+2,k+1,k+1,k+2,k+3)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return add(ribbon,g,satin)}
 const band=add(ribbon,new T.CylinderGeometry(.73,.67,.3,64,1,true),satin,0,-1.75,0);band.scale.z=.7
 for(const d of [-1,1]){
  strip([[0,-1.72,.57],[d*.45,-1.4,.72],[d*.85,-1.55,.75],[d*.55,-1.95,.7]],.13,true)
  strip([[0,-1.78,.58],[d*.3,-2.25,.82],[d*.25,-2.75,.75],[d*.6,-3.25,.9]],.11)}
 add(ribbon,ball,satin,0,-1.74,.62).scale.set(.17,.16,.12)
 const falling=Array.from({length:small?14:28},(_,i)=>{const o=add(scene,i%3?blush:white,veined);o.scale.setScalar(.16+Math.random()*.1);return {o,x:rnd(small?3:6),y:Math.random()*10,z:rnd(2.5),s:Math.random()*6}})
 const spark=new T.Points(new T.BufferGeometry().setFromPoints(Array.from({length:220},()=>new T.Vector3().randomDirection().multiplyScalar(2.4+Math.random()*1.8))),new T.PointsMaterial({color:'#ffdca0',size:.045,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));scene.add(spark)
 const glow=new T.PointLight('#ffb3d1',0,14);glow.position.set(0,1,3);scene.add(glow)

 const composer=new EffectComposer(gl), pass=new RenderPass(scene,cam)
 const bloom=new UnrealBloomPass(new T.Vector2(256,256),.45,.5,.72);composer.addPass(pass);composer.addPass(bloom);composer.addPass(new OutputPass())
 const resize=()=>{const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio,small?1:1.5)
  gl.setPixelRatio(dpr);gl.setSize(w,h,false);composer.setPixelRatio(dpr);composer.setSize(w,h);u.res.value.set(w*dpr,h*dpr);cam.aspect=w/h;cam.updateProjectionMatrix()}
 resize();addEventListener('resize',resize)

 const d={...p},vis={fly:0,bloom:0};let last=0,tick=0
 gl.setAnimationLoop(ms=>{
  const dt=Math.min((ms-last)/1000,.05);last=ms;tick++
  for(const k in d)d[k]=T.MathUtils.damp(d[k],p[k],6,dt)
  const t=still?4:ms/1000, top=id=>document.getElementById(id).getBoundingClientRect().top
  const inHole=top('notes')>innerHeight*.35, inFly=top('fly')<innerHeight*.6, inWish=top('wish')<innerHeight*.5, inBloom=top('bloom')<innerHeight*.5
  vis.fly=T.MathUtils.damp(vis.fly,inFly&&!inBloom?1:0,4,dt);vis.bloom=T.MathUtils.damp(vis.bloom,inBloom?1:0,4,dt)
  near.position.y=Math.sin(t*.2)*.8;near.rotation.z=Math.sin(t*.07)*.1;trails.visible=vis.fly>.5&&!still
  u.t.value=t;u.boost.value=sm(d.hole,.15,1);u.z.value=26-d.hole*15+Math.sin(t*.15)*.5
  pass.scene=inHole?holeScene:scene
  dust.rotation.y=Math.sin(t*.05)*.2;dust.position.y=(t*.05)%1
  flies.forEach((b,i)=>{
   b.g.visible=vis.fly>.01&&(inWish||i/flies.length<.2+d.fly);b.g.scale.setScalar((.2+(b.s/9)*.55)*vis.fly)
   const flap=Math.sin(t*(7+b.s%3)+b.s)*1.05;b.wings[0].rotation.y=-flap;b.wings[1].rotation.y=flap
   let x=b.x+Math.sin(t*.4+b.s)*1.3, y=b.y+Math.sin(t*.7+b.s*2)*.7, z=b.z+(i%5?0:d.fly*9)
   if(inWish){const g=sm(d.wish,.1,.8), an=i/flies.length*Math.PI*2+t*.08
    x=T.MathUtils.lerp(x,Math.cos(an)*(small?2.8:7.2),g);y=T.MathUtils.lerp(y,Math.sin(an)*(small?4.3:3.7),g);z=T.MathUtils.lerp(z,-1,g)}
   b.g.position.set(x,y,z)
   if(tick%3===0){const o=i*N*3;trail.copyWithin(o+3,o,o+(N-1)*3);trail.set(b.g.visible?[x,y,z]:[0,0,99],o)}
  })
  trailGeo.attributes.position.needsUpdate=true
  bursts.forEach((o,i)=>{o.visible=inWish&&!inBloom&&!still;const k=(t*.35+i*.21)%1;o.scale.setScalar(.1+Math.sqrt(k));o.material.opacity=1-k})
  bouquet.visible=spark.visible=inBloom
  const q=still?1:d.bloom, gather=sm(q,.36,.54), done=sm(q,.86,.95), flash=Math.sin(Math.PI*sm(q,.85,1))
  flowers.forEach(({f,petals,end,from,tilt},i)=>{
   const open=sm(q,.07+i*.022,.2+i*.022), bud=sm(q,.01+i*.022,.08+i*.022)
   f.position.lerpVectors(from,end,gather);f.position.y+=Math.sin(t+i)*.14*(1-gather)
   f.rotation.set(tilt.x+Math.sin(t*.9+i)*.05,tilt.y,tilt.z+Math.sin(t*.7+i*2)*.05)
   f.scale.setScalar((.65+.25*open)*(i?1:1.08)*bud*vis.bloom+.0001);petals.forEach(([o,angle,row])=>o.rotation.x=T.MathUtils.lerp(-.12+row*.03,angle,sm(open,row*.07,.65+row*.07)))})
  stems.forEach(st=>{st.visible=q>.48;const n=st.geometry.index.count;st.geometry.setDrawRange(0,Math.floor(n*sm(q,.48,.6)/3)*3)})
  const fl=sm(q,.54,.66);fill.visible=fl>0;fill.scale.setScalar(fl+.001)
  const w=sm(q,.62,.76);wrap.visible=w>0;wrap.scale.set(2-w,w,2-w);wrap.position.y=-2.8*(1-w);wrap.rotation.y=(1-w)*1.2
  const rb=sm(q,.73,.87);ribbon.visible=rb>0;ribbon.scale.set(rb,1,rb);ribbon.rotation.y=(1-rb)*Math.PI*4
  const fit=Math.min(1,cam.aspect*1.25)*.95;bouquet.scale.setScalar(fit);bouquet.position.y=.45+Math.sin(t*.8)*.08
  bouquet.rotation.y=done*Math.sin(t*.35)*.55
  falling.forEach(a=>{a.o.visible=inBloom&&q>.2&&!still;a.o.position.set(a.x+Math.sin(t*.6+a.s)*.6,5-((a.y+t*.45)%10),a.z);a.o.rotation.set(t*.5+a.s,t*.3,a.s+t*.4)})
  spark.rotation.y=t*.08;spark.material.opacity=.25+.6*done;glow.intensity=inBloom?flash*30+done*5:0
  bloom.strength=inHole?.22:inBloom?.25+flash*.5:.45
  const burst=still?0:inHole?sm(d.hole,.86,1):inFly?0:1-sm(innerHeight*.35-top('notes'),0,innerHeight*.5)
  u.boost.value=sm(d.hole,.1,1);canvas.style.filter=burst>0?`brightness(${1+burst*1.6}) saturate(${1+burst*.4})`:''
  cam.position.x=Math.sin(t*.12)*.4;cam.position.z=12-(inBloom?0:d.fly*2);cam.lookAt(0,0,0)
  composer.render()
 })
 return {dispose(){gl.setAnimationLoop(null);removeEventListener('resize',resize)
  ;[scene,holeScene].forEach(s=>s.traverse(o=>{o.geometry?.dispose();o.material?.dispose()}));composer.dispose();soft.dispose();gl.dispose()}}
}
