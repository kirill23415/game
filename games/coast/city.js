import {landmarks} from './landmarks.js';
import {T,pi,V,texture,lit,flat,unit,quad,mesh,box,rod,face,group,batch,rgb} from '../south/shape.js';
import {xs,zs,trees,blocks,houses,ramps,rng} from '../south/world.js';

const rnd=rng(167),pick=a=>a[Math.floor(rnd()*a.length)];
const white=0xffffff;
function grain(c,w,h,s){
 const a=c.getImageData(0,0,w,h),d=a.data;
 for(let i=0;i<d.length;i+=4){const v=(rnd()+rnd()-1)*s;d[i]+=v;d[i+1]+=v;d[i+2]+=v}
 c.putImageData(a,0,0)
}
function asphalt(){
 return texture(512,2048,(c,w,h)=>{
  c.fillStyle='#57585c';c.fillRect(0,0,w,h);
  for(let i=0;i<750;i++){
   c.fillStyle=rnd()<.5?'#bda09110':'#16162915';c.fillRect(rnd()*w,rnd()*h,2+rnd()*50,1+rnd()*50)
  }
  for(let i of [30,96,158,215,295,352,415,475]){
   let g=c.createLinearGradient(i-24,0,i+24,0);g.addColorStop(0,'#251e3600');g.addColorStop(.5,'#190f2842');g.addColorStop(1,'#251e3600');c.fillStyle=g;c.fillRect(i-24,0,48,h)
  }
  for(let i=0;i<45;i++){
   let x=rnd()*w,y=rnd()*h;c.beginPath();c.moveTo(x,y);for(let j=0;j<17;j++)c.lineTo(x+=rnd()*15-6,y+=rnd()*20-6);c.strokeStyle='#10082c70';c.lineWidth=rnd()*1.3;c.stroke();
  }
  for(let i of [0,1]){
   if(i){c.translate(w,h);c.rotate(pi)}
   c.fillStyle='#fff0d5';c.fillRect(8,0,4,h);
   for(let j=0;j<14;j++)c.fillRect(127,84+j*140,4,66);
   c.fillStyle='#ffd268';c.fillRect(248,0,5,h);
   c.fillStyle='#e5dccb';for(let j=0;j<8;j++)c.fillRect(16+j*31,14,18,63);c.fillRect(11,h-93,227,7);
   for(let j of [60,184]){
    c.beginPath();c.moveTo(j,h-213);c.lineTo(j+20,h-174);c.lineTo(j+6,h-181);c.lineTo(j+6,h-136);c.lineTo(j-6,h-136);c.lineTo(j-6,h-181);c.lineTo(j-20,h-174);c.closePath();c.fill()
   }
   c.fillStyle='#282434';c.beginPath();c.arc(101,880,13,0,pi*2);c.fill();c.strokeStyle='#8c8591';c.lineWidth=2;c.stroke()
  }
  grain(c,w,h,42)
 })
}
function facade(glass,port){
 return texture(512,512,(c,w,h)=>{
  c.fillStyle=port?'#746f77':glass?'#45677e':'#fff5ea';c.fillRect(0,0,w,h);
  const rows=4,cols=glass?8:4;
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
   let x=i*w/cols,y=j*h/rows,b=glass?2:17,l=glass?6:19;
   if(port) {c.fillStyle='#ffffff25';c.fillRect(x,y,6,128);if(j!==0)continue}
   const g=c.createLinearGradient(0,y,0,y+128);
   if(rnd()<.12){g.addColorStop(0,'#fff4c7');g.addColorStop(1,pick(['#ffaf59','#dca28d','#bc7865']))}
   else{g.addColorStop(0,pick(['#80bcd1','#b9d9e3','#546886','#94bacc']));g.addColorStop(1,pick(['#153956','#294259','#395366']))}
   c.fillStyle=g;c.fillRect(x+b,y+l,w/cols-2*b,128-l*2);
   c.fillStyle='#101228a0';c.fillRect(x+b,y+l,w/cols-2*b,7);c.fillRect(x+w/cols/2-1,y+l,3,128-2*l);
   c.fillStyle='#ffffff44';c.fillRect(x+b,y+l+8,w/cols-2*b,3);
   if(!glass){c.fillStyle='#ffffff';c.fillRect(x+b-3,y+128-l,w/cols-2*b+6,5);c.fillStyle='#513e5455';c.fillRect(x+b-3,y+133-l,w/cols-2*b+6,5)}
  }
  grain(c,w,h,12)
 },true)
}
function label(word,col){
 const map=texture(768,120,(c,w,h)=>{c.scale(.75,.75);w=1024;h=160;
  c.fillStyle='#211a34';c.fillRect(0,0,w,h);c.textBaseline='middle';c.textAlign='center';c.font='italic 900 112px Arial';c.shadowBlur=0;c.fillStyle=c.shadowColor=col;c.fillText(word,w/2,86,970);c.shadowBlur=0;c.fillStyle='#fff4dc';c.fillText(word,w/2,83,970);
  c.fillStyle=col;c.fillRect(0,6,w,5);c.fillRect(0,h-11,w,5)
 });return flat(rgb(white).multiplyScalar(2.1),{map})
}
// Precompute the sunlight footprint once. Roads and sidewalks evaluate it in world space.
function ground(){
 const map=texture(2048,2048,(c,w,h)=>{
  c.fillStyle='white';c.fillRect(0,0,w,h);c.translate(w/2,h/2);c.scale(2,2);
  c.shadowColor='#2738508c';c.shadowBlur=4;c.fillStyle='#a2abbc';
  for(let b of houses){
   let x=b.x-b.w/2,z=b.z-b.d/2,r=b.h*.57,s=b.h*.62;
   c.beginPath();c.moveTo(x,z);c.lineTo(x+b.w,z);c.lineTo(x+b.w+r,z+s);
   c.lineTo(x+b.w+r,z+b.d+s);c.lineTo(x+r,z+b.d+s);c.lineTo(x,z+b.d);c.fill()
  }
  c.shadowBlur=1.6;c.fillStyle=c.strokeStyle='#96a1aa';
  for(let [x,z,r] of trees){
   const h=6.4+6*r;
   c.beginPath();c.moveTo(x,z);c.lineTo(x+.57*h,z+.62*h);c.lineWidth=.43;c.stroke();
   c.save();c.translate(x+.57*h,z+.62*h);
   for(let j=0;j<10;j++){c.rotate(2.4);c.beginPath();c.ellipse(2,0,2.45,.38,0,0,Math.PI*2);c.fill()}
   c.restore()
  }
 });
 map.flipY=false;
 return m=>{
  m.onBeforeCompile=sh=>{
   sh.uniforms.floorShadow={value:map};
   sh.vertexShader='varying vec2 terrainUV;\n'+sh.vertexShader.replace('#include <project_vertex>',`
    vec4 wp=vec4(transformed,1.);
    #ifdef USE_INSTANCING
    wp=instanceMatrix*wp;
    #endif
    terrainUV=(modelMatrix*wp).xz/1024.+.5;
    #include <project_vertex>`);
   sh.fragmentShader='varying vec2 terrainUV;uniform sampler2D floorShadow;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight*=mix(vec3(1.),texture2D(floorShadow,terrainUV).rgb,.84);
    #include <opaque_fragment>`)
  };
  return m
 }
}
function atmosphere(scene){
 const sun={value:new T.Vector3()},haze={value:new T.Color()},zenith={value:new T.Color()},amber={value:new T.Color()},night={value:0};
 const vtx='varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
 const sky=mesh(scene,new T.SphereGeometry(1280,40,18),new T.ShaderMaterial({depthWrite:false,side:T.BackSide,uniforms:{sun,haze,zenith,amber,night},vertexShader:vtx,
 fragmentShader:`uniform vec3 sun,haze,zenith,amber;uniform float night;varying vec3 ray;
 float hash(vec2 p){vec3 v=fract(vec3(p.xyx)*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
  vec3 d=normalize(ray);float y=max(d.y,.001);float r=distance(d,sun);
  vec2 uv=d.xz/(.13+y)*vec2(1.68,2.6);
  float f=.55*n(uv)+.26*n(uv*2.3)+.13*n(uv*4.6)+.06*n(uv*9.);
  vec3 col=mix(haze,zenith,pow(smoothstep(.0,.76,y),.29));
  col=mix(col,mix(haze,amber,.29),smoothstep(.43,.77,f)*.76);
  col+=amber*(.4*exp(-r*2.9)+.58*exp(-r*10.)+2.3*(1.-smoothstep(.031,.033,r)));
  col+=smoothstep(.998,1.,hash(floor(vec2(atan(d.x,d.z),asin(d.y))*390.)))*smoothstep(.16,.6,y)*night;
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }`}));
 sky.renderOrder=12;sky.frustumCulled=false;
 const t={value:0};
 const sea=mesh(scene,new T.PlaneGeometry(4000,4000),new T.ShaderMaterial({uniforms:{sun,t,haze,amber,night},
 vertexShader:'varying vec3 v;void main(){v=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}',
 fragmentShader:`uniform vec3 sun,haze,amber; uniform float t,night;varying vec3 v;
 void main(){
  vec3 eye=normalize(cameraPosition-v);vec2 u=v.xz;
  float w=sin(u.x*1.6+u.y*.77+sin(u.y+t)-t)*cos(u.y*2.56+t+sin(u.x*2.1))+.33*sin(u.y*9.+u.x*3.14-t*2.);
  float f=sin(u.y*3.+sin(u.x*.6+t)+t)*cos(u.y*2.7-t+sin(u.x*1.3));
  vec3 normal=normalize(vec3(w*.16,1.,f*.13));vec3 ref=reflect(-eye,normal);
  float g=max(0.,dot(ref,sun));
  float edge=abs(u.x-469.);float ripple=sin(edge*2.8+w*.55+t*2.);
  vec3 col=mix(vec3(.014,.34,.4),vec3(.009,.10,.21),smoothstep(0.,49.,edge));
  col*=max(.06,1.-night*.91)*(.9+.31*w);
  col+=amber*max(0.,.22*pow(g,16.)+1.4*pow(g,380.));
  col=mix(col,haze,smoothstep(.75,1.,1.-eye.y)*.74);
  col+=haze*smoothstep(.42,.96,ripple)*(1.-smoothstep(0.,9.,edge));
  gl_FragColor=vec4(col,1.);
  #include <colorspace_fragment>
 }`}));
 sea.renderOrder=8;sea.rotation.x=-pi/2;sea.position.y=-.19;
 const profiles=[[0xa7d5ec,0x1d75bb,0xfff0d8,.41],[0xffc596,0x595190,0xff9949,.129],[0x354c68,0x060b22,0x819cac,.47]];
 return (cam,time,mode)=>{
  const [a,b,c,y]=profiles[mode];t.value=time;haze.value.set(a);zenith.value.set(b);amber.value.set(c);night.value=mode===2?1:0;
  sun.value.set(.36,y,-1).normalize();sky.position.copy(cam.position)
 }
}
export function city(scene){
 const wet=ground();
 const sky=atmosphere(scene);
 scene.fog=new T.FogExp2(0xf2afaa,.0054);
 const ambient=new T.HemisphereLight(0xffefff,0xe2a7c0,1.72),sun=new T.DirectionalLight(0xffddaa,2.7);
 scene.add(ambient,sun,sun.target);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
 Object.assign(sun.shadow.camera,{left:-65,right:65,top:65,bottom:-65,near:5,far:360});sun.shadow.normalBias=.06;sun.shadow.bias=-.00022;sun.shadow.camera.updateProjectionMatrix();
 const src=group(),base=lit(white),emit=flat(white),tint=(obj,c)=>{obj.tint=c;return obj},B=(c,...a)=>tint(box(src,base,...a),c),L=(c,...a)=>{const o=tint(box(src,emit,...a),c);o.castShadow=false;return o};
 const twilight={value:0};
 const road=wet(lit(white,{map:asphalt()}));
 const junction=lit(white,{map:texture(512,512,(c,w,h)=>{c.fillStyle='#555658';c.fillRect(0,0,w,h);grain(c,w,h,39)})});
 wet(junction);
 const store=lit(white,{map:texture(512,256,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#232035');g.addColorStop(.38,'#674963');g.addColorStop(.85,'#9d695e');g.addColorStop(1,'#241c2b');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  for(let i=0;i<8;i++){c.fillStyle='#ffd5a6';c.fillRect(i*64+9,44,44,3);c.fillStyle='#302339';c.fillRect(i*64,0,6,h)}
  for(let i=0;i<36;i++){c.fillStyle=pick(['#453045','#916674','#34243c']);c.fillRect(rnd()*w,122+rnd()*55,6+rnd()*35,150)}
  c.fillStyle='#1c162b';c.fillRect(0,116,w,7);c.fillRect(0,221,w,6);
  grain(c,w,h,10)
 })});
 const pavement=texture(512,512,(c,w,h)=>{c.fillStyle='#b9adac';c.fillRect(0,0,w,h);c.strokeStyle='#6c5d68';for(let i=0;i<8;i++)for(let j=0;j<8;j++)c.strokeRect(i*64,j*64,64,64);grain(c,w,h,35)},true);
 pavement.repeat.set(45,39);
 face(scene,wet(lit(0xaabbce,{map:pavement}),true),-4,0,0,882,770,0,-pi/2);
 const sand=texture(512,512,(c,w,h)=>{c.fillStyle='#ffe5b7';c.fillRect(0,0,w,h);grain(c,w,h,43)},true);
 sand.repeat.set(2,38);face(scene,wet(lit(white,{map:sand})),451,.015,0,36,770,0,-pi/2);
 for(let x of xs)for(let z of zs){
  face(src,junction,x,.028,z,20,20,0,-pi/2);
  if(z<360)face(src,road,x,.028,z+60,20,100,0,-pi/2);
  if(x<420)face(src,road,x+60,.028,z,20,100,pi/2,-pi/2);
  for(const i of [-1,1]){
   if(z<360)B(0x8794ab,x+i*10.15,.08,z+60,.3,.18,99).castShadow=false;
   if(x<420)B(0x8794ab,x+60,.08,z+i*10.15,99,.18,.3).castShadow=false
  }
  for(let j of [-1,1]){
   const u=x-11*j,v=z+11*j;
   B(0x373342,u,3.35,v,.17,6.7,.17);B(0x373342,u+j*3.4,6.65,v,7,.16,.16);B(0x292538,u+j*6,6,v,.53,1.33,.45);
   L(j===1?0x72ffb4:0xff3952,u+j*6,j===1?5.6:6.36,v+j*.23,.23,.22,.08);
   if(x===420&&j<0)continue;
   for(let k of [34,78]){
    const q=z+k;if(z===360||(x===420&&j>0&&q===34))continue;
    B(0x4d4657,u,3.9,q,.11,7.8,.11);B(0x4d4657,u+j*1.2,7.74,q,2.5,.14,.14);L(0xffedb3,u+j*2.4,7.63,q,1.15,.14,.37)
   }
  }
 }
 for(const b of blocks)if(b.park){
  for(let s of [-1,1])for(let j of [-1,1])B(0x688d55,b.x+s*24,-.04,b.z+j*24,40,.19,40).castShadow=false
 }
 emit.color.multiplyScalar(1.25);
 const words=['OCEANA','PAPAYA','MOTEL   LUNA','CORAL  CLUB','WAVE  FM','DOCK  8','RADIO   97.4','CINEMA','GAS   24','BLISS','DINER','MIEL','SPORT','HOTEL  SOL','MOJO'];
 const labels=Object.fromEntries(words.map((s,i)=>[s,label(s,i%2?'#ff5895':'#49eaf9')]));
 const mats=['glass','deco','port'].map((s,i)=>{
  const map=facade(!i,i===2);
  const m=lit(white,{map});
  // Window pitch in world units, including on towers of different heights.
  m.onBeforeCompile=shader=>{
  shader.uniforms.twilight=twilight;shader.fragmentShader='uniform float twilight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   float windowLight=smoothstep(.075,.4,diffuseColor.r-diffuseColor.b);
   outgoingLight+=vec3(.87,.53,.26)*windowLight*(.36+.53*twilight);
   #include <opaque_fragment>
  `);shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
   #ifdef USE_INSTANCING
   vec3 extent=abs(mat3(instanceMatrix)*vec3(1.));
   vMapUv=uv*vec2(floor((abs(normal.z)>.5?extent.x:extent.z)/13.+.5),max(1.,floor(extent.y/13.+.5)));
   #endif`)};
  return m
 });
 store.emissiveMap=store.map;store.emissive.set(0x919fba);store.emissiveIntensity=.78;
 for(let b of houses){
  const {x,z,w,d,h,face:f,style:s}=b,glass=s==='glass',port=s==='port',accent=pick([0xcd5735,0xfea538,0x0faaab,0xca8554]),paint=glass?pick([0xc6eaff,0xffc7dd,0xb7bbdc]):pick([0xf5d9bb,0xdadbcf,0xe0ebeb,0xe99b88,0xd1c8b5,0x83c2bf]),side=x+f*w*.5;
  tint(box(src,mats[glass?0:port?2:1],x,(h+4)/2,z,w,h-4,d),paint);
  B(0x595864,x,2,z,w-.32,4,d-.32);
  B(paint,x,h+.24,z,w+.55,.48,d+.55);
  B(0x857c85,x-4,h+1.1,z+3,w*.34,2,d*.3);
  // Recessed entrances on the street-facing side of every building.
  B(0x142c42,side+f*.61,1.78,z,.46,3.56,3.55);
  for(const j of [-1,1]){
   B(0x12615f,side+f*.86,1.4,z+j*.71,.09,2.78,1.35);
   B(0xe2d9bd,side+f*.95,1.27,z+j*.16,.12,.72,.07);
   L(0x69ffdc,side+f*.93,1.52,z+j*1.52,.082,3.04,.078)
  }
  L(0x61ffcf,side+f*.94,3.17,z,.1,.17,3.1);
  L(0x48ffce,side+f*1.52,.105,z,1.24,.035,3.1);
  if(!port){
   B(paint,x,4,z,w+1.7,.55,d+1.7);
   L(accent,x,3.75,z,w+1.8,.12,d+1.8);
   for(let j=-2;j<=2;j++){
    B(paint,side,1.95,z+j*d*.235,.95,3.9,.88);
    if(j<2){
     face(src,store,side,1.82,z+(j+.5)*d*.235,d*.222,3.5,f*pi/2);
     for(let sign of [-1,1])face(src,store,x+(j+.5)*w*.238,1.8,z+sign*d*.5,w*.216,3.45,sign===1?0:pi)
    }
   }
   if(glass){
    for(let i of [-1,1])for(let j of [-1,1])B(0x776273,x+i*w*.495,h/2,z+j*d*.495,1.1,h,1.1);
    L(accent,x,h-.35,z,w+.12,.3,d+.12)
   }else{
    for(let y=7.2;y<h-.4;y+=3.23)B(paint,side,y,z,2,.19,d+.22);
    for(let o of [-1,1])B(paint,side,2+h/2,z+o*d*.39,1.34,h-2,1.34)
   }
  }
  if(b.east){
   const badge=label('ВОСТОК   /   152','#62ffdf');
   face(src,badge,side+1.05,5.26,z,9.1,1.45,pi/2);
   for(const j of [-1,1]){
    L(0x7affe1,x+j*w*.5,h/2,z-d*.5-.62,.22,h,.25);
    L(0xffc757,side+.68,h/2,z+j*d*.5,.23,h,.22)
   }
   for(let i=1;i<10;i++){
    B(0x132945,x,h*i/10,z,w+1.3,2.5,d+1.3);
    L(0x75fce7,x,h*i/10+1.26,z,w+1.4,.29,d+1.4)
   }
   L(0xffae3c,x,h-.9,z,w+1.35,.54,d+1.35)
  }
  if((b.sign||rnd()<.63)&&!b.east){
   const name=b.sign||pick(words.slice(7));
   face(src,labels[name],side+f*1.06,5.65,z,15,2.4,f*pi/2);
   if(b.sign){
    for(let j of [-1,1])L(0xff70b2,side+f*.98,5.6,z+j*8.3,.25,11.2,.36);
    B(0x282134,side+f*.38,1.7,z,1,3.4,3.2)
   }
  }
  if(b.sign?.includes('RADIO')||b.sign?.includes('WAVE')){
   B(0xf39188,x,h+14,z,.48,28,.48);for(let u=0;u<6;u++)B(0xffdddf,x,h+u*4+2,z,4-u*.53,.3,.6);L(0xff3644,x,h+28,z,.7,.7,.7)
  }
 }
 // Layered cutout pinnae on curved fronds, with a single instanced canopy material.
 const palmMap=texture(512,180,(c,w,h)=>{
  c.fillStyle='#718348';c.fillRect(0,88,505,4);
  for(let i=0;i<115;i++)for(let j of [-1,1]){
   const k=i/115,x=k*476,y=90+j*(Math.sin(k*pi)**.6*72+7)*(.68+rnd()*.32);
   c.beginPath();c.moveTo(x,90);c.quadraticCurveTo(x+14,y,x+37,y+j*9);c.quadraticCurveTo(x+19,y-j*12,x+10,90);
   c.fillStyle=pick(['#a3bd5f','#5e874a','#66804a','#486941','#9bab53']);c.fill()
  }
 });
 const leaf=lit(white,{map:palmMap,alphaTest:.35,side:T.DoubleSide});
 const geo=new T.PlaneGeometry(1,1,6,1),pos=geo.attributes.position;
 for(let i=0;i<pos.count;i++){let t=pos.getX(i)+.5,r=pos.getY(i);pos.setXYZ(i,t,Math.sin(t*2.94)*.28-t*t*.15-Math.abs(r)*.07,r)}
 geo.computeVertexNormals();
 const trunk=new T.CylinderGeometry(.14,.29,1,7);
 for(let [x,z,r] of trees){
  const h=6.4+6*r,k=1.1*r-.55;
  tint(mesh(src,trunk,base,x+k/2,h*.5,z,1,h,1),0x735345).rotation.z=-k/h;
  for(let i=0;i<10;i++){
   const size=3+rnd()*1.7;
   const l=mesh(src,geo,leaf,x+k,h,z,size,size,1.45);
   l.rotation.set(0,i*2.4+r*4,(i%3)*.37-.3,'YXZ')
  }
 }
 for(let i=0;i<53;i++){
  let z=-370+i*14,x=447+rnd()*12;
  tint(mesh(src,trunk,base,x,1.2,z,.23,2.4,.23),0x72605e);
  if(!i)city.parasol=new T.ConeGeometry(2.25,.84,10);
  tint(mesh(src,city.parasol,base,x,2.51,z),pick([0xee6153,0x59e0d5,0xffbd58,0xffffdb]));
  B(0xffffe3,x+1.5,.33,z,2,.25,.76);
  if(i%5===0){B(0xe3957d,438,1,z,3.2,2,3);B(0x48b4b7,438,2.2,z,3.6,.32,3.4)}
 }
 for(let i=0;i<56;i++){
  const x=i%2?-502-rnd()*60:-500+rnd()*837,z=i%2?-530+rnd()*1060:(i%4===0?1:-1)*(465+rnd()*60);
  const h=rnd()*98+12;
  tint(box(src,mats[0],x,h/2,z,29,h,28),0xb0cbd8)
 }
 // The western ferry terminal and its ship are visible from the last race gate.
 B(0x846956,-450,.02,-120,17,.42,28);
 for(let i=-3;i<=3;i++){
  B(0x382634,-449,.4,-120+4*i,16,.19,.23);
  B(0xf1dbb5,-444,.72,-120+4*i,.26,1.48,.26)
 }
 B(0x282645,-471,.8,-120,20,3.35,62);
 B(0xe96141,-471,2.26,-120,20.7,.68,62.45);
 B(0xffeddb,-471,4.8,-120,19.9,4.8,58);
 B(0x434461,-471,7,-120,18.8,2.4,55);
 B(0xffddc3,-471,8.48,-120,19.5,.8,56);
 B(0x51566e,-471,10.1,-125,17,3.2,39);
 B(0xffdfc7,-471,11.95,-125,18.5,.79,40);
 for(let i=-7;i<=7;i++){
  B(0x242035,-460.9,4.3,-120+i*3.4,.3,1.32,1.92);
  L(0xffd580,-461.53,7.1,-120+i*3.4,.14,1.43,2.81);
  if(Math.abs(i)<6)L(0xffd399,-462.4,10.25,-125+i*3.4,.15,1.48,2.9)
 }
 for(let z of [-116,-128]){B(0xe6514e,-471,14.6,z,5,6,4);B(0x252139,-471,17.8,z,5.17,1.66,4.2)}
 for(let z of [-284,-210,-168]){
  for(let x of [-440,-433])B(0xc88449,x,13,z,1.02,26,1.18);
  B(0xcc7e38,-442,25.5,z,39,1.8,2.5);
  B(0x573f43,-454,20,z,.16,10,.16);B(0x403144,-454,15,z,.68,.95,.65)
 }
 // Tiered reflecting pools by the radio park.
 for(let [r,h,col] of [[5.5,.18,0xdfba9d],[5.1,.24,0x56d7d7],[2.2,.52,0xffe4bd],[1.94,.57,0x66e9ee],[.76,.88,0xffdfc7]]){
  tint(mesh(src,new T.CylinderGeometry(r,r,h,28),base,120,h/2,60),col)
 }
 for(let j=0;j<9;j++){
  const a=j*2*pi/9;
  for(let k=0;k<8;k++){
   const t=k/8,u=(k+1)/8;
   const arc=v=>[120+Math.sin(a)*v*4,.8+9*v*(1-v)-v*.55,60+Math.cos(a)*v*4];
   tint(rod(src,emit,arc(t),arc(u),.041),0xb3fffe).castShadow=false
  }
 }
 for(const p of ramps){
  const xdir=p.x!==300&&p.x!==-180;
  const ramp=B(0x353a49,p.x,1,p.z,xdir?9:6,.4,xdir?6:9);
  if(xdir)ramp.rotation.z=.22;else ramp.rotation.x=.22;
  for(let j=-3;j<=3;j+=1.5){
   const stripe=L(0xffb45f,p.x+(xdir?j:0),1.22+j*.224,p.z+(xdir?0:-j),xdir?.28:6,.04,xdir?6:.28);stripe.rotation.copy(ramp.rotation)
  }
 }
 landmarks(scene,src,B,L);
 const lights=['SCARLET','WEST COAST','DRIVE IN','OCEAN VIEW','BRISA'];
 for(let i=0;i<lights.length;i++){
  const x=420,z=230-i*120;
  const mat=label(lights[i],'#ffe5a2');
  B(0x59554a,x-12,6,z,.32,12,.34);
  B(0x59554a,x-12,10,z-4,.32,.32,8);
  face(src,mat,x-12,10.3,z-3,10,1.67,Math.PI*.5)
 }
 // Group palms into groves so offscreen trees are culled before drawing.
 const groves=group();
 const fronds=src.children.filter(o=>o.geometry===geo||o.geometry===trunk);
 src.children=src.children.filter(o=>o.geometry!==geo&&o.geometry!==trunk);
 for(const o of fronds){o.parent=null;groves.add(o)}
 // Keep the skyline in a few batches. Small street details are clipped by district.
 const tiles=group(scene),bits=group();
 for(const o of [...src.children])if(o.material===base||o.material===emit||o.material===store)bits.add(o);
 batch(tiles,groves,114);batch(tiles,bits,135);batch(scene,src);
 for(const m of tiles.children)m.computeBoundingSphere();
 let lastArea=V(-9999,0,0),lastLevel=-1;
 let lastX=-1000,lastZ=-1000;
 const moods=[[0xb8d6df,0xd9eeff,0xffdaba,1.9,2.49,0xffe5c4],[0xeaa985,0xe2deff,0xf9a387,1.47,2.35,0xffae67],[0x1d3852,0x76acfc,0xb393b4,1.1,.71,0x98c6ff]];
 return (cam,t,p,mode,quality)=>{
  if(lastLevel!==quality||Math.abs(lastArea.x-p.x)+Math.abs(lastArea.z-p.z)>12){
   lastArea.set(p.x,0,p.z);lastLevel=quality;
   for(const m of tiles.children){
    const b=m.boundingSphere;
    m.visible=lastArea.distanceToSquared(b.center)<([137,224,326][quality]+b.radius)**2
   }
  }
  twilight.value=mode*.5;
  sky(cam,t,mode);
  const [haze,blue,ground,fill,key,light]=moods[mode];
  scene.fog.color.set(haze);
  const density=quality===0?.0062:mode===2?.0048:.00385;
  const panorama=p.seat?Math.min(1,Math.max(0,(p.y-6)/32)):0;
  scene.fog.density=p.y>400?.00124:density+((mode===2?.0041:.00332)-density)*panorama;
  ambient.color.set(blue);ambient.groundColor.set(ground);ambient.intensity=fill;
  sun.intensity=key;sun.color.set(light);
  if(Math.hypot(p.x-lastX,p.z-lastZ)>12){
   lastX=p.x;lastZ=p.z;sun.position.set(p.x-78,141,p.z-96);sun.target.position.set(p.x,0,p.z);sun.shadow.needsUpdate=true
  }
 }
}
