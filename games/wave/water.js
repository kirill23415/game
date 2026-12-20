import {T,texture,mesh} from '../south/shape.js';
import {islands,rng} from './ocean.js';
const palettes=[
 ['#167eca','#abebfc','#fff6c3','#026089','#14c6c4','#59f5d6',.47,1],
 ['#1a6fa9','#ffdda2','#ffcc70','#12426a','#159aa6','#53e2cc',.2,.95],
 ['#2d659e','#b9d6e8','#fff4da','#06385b','#0b8896','#5adcca',.39,.95],
 ['#564f89','#ffac71','#ffb142','#173352','#55759c','#edba89',.12,.92],
 ['#134573','#849eae','#d4effa','#05253e','#006078','#269a9e',.21,.62]
];
const noiseGL=`
uniform sampler2D grain;
uniform vec3 skyTop, horizon, sun, sunTint;
uniform float clock, storm;
float n(vec2 p){return texture2D(grain,p/256.).r;}
vec3 sky(vec3 d){
 float h=max(d.y,0.);
 vec3 col=mix(horizon,skyTop,pow(smoothstep(-.024,1.,h),.32));
 vec2 uv=d.xz/(.14+h)*1.4+clock*vec2(.009,.003);
 float v=.54*n(uv)+.27*n(uv*2.13)+.125*n(uv*4.71)+.064*n(uv*10.57)+.03*n(uv*24.56);
 float f=smoothstep(.42-storm*.13,.69,v);
 float glow=max(dot(d,sun),0.);
 vec3 mist=mix(vec3(.96,.99,1.),sunTint,pow(glow,5.));
 vec3 shade=mix(horizon*.77,vec3(.20,.29,.37),storm);
 col=mix(col,mix(shade,mist,smoothstep(.43,.78,v)*(.9-.33*storm)+.08),f*smoothstep(.01,.18,h));
 col+=sunTint*(pow(glow,8.)*.16+pow(glow,100.)*.42+pow(glow,560.)*.72+smoothstep(.9994,.9997,glow)*1.5)*(1.-storm*.72);
 return col;
}`;
function dataNoise(){
 const r=rng(224),buf=new Uint8Array(256*256*4);
 for(let i=0;i<buf.length;i++)buf[i]=r()*256;
 const t=new T.DataTexture(buf,256,256);
 t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipMapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t
}
function depths(){
 const t=texture(1536,1536,c=>{
  c.scale(.6,.6);c.translate(1280,1280);c.fillStyle='#000';c.fillRect(-1280,-1280,2560,2560);
  c.globalCompositeOperation='lighten';
  for(const {x,z,r} of islands){
   const l=r+54,g=c.createRadialGradient(x,z,0,x,z,l);
   g.addColorStop(0,'white');g.addColorStop(.85*r/l,'white');g.addColorStop((r+1)/l,'#dfdfdf');g.addColorStop((r+7)/l,'#969696');g.addColorStop(1,'black');
   c.fillStyle=g;c.fillRect(x-l,z-l,l*2,l*2)
  }
 });
 t.flipY=false;t.colorSpace=T.NoColorSpace;return t
}
export function water(scene,renderer,cam){
 const C=x=>new T.Color(x),u=value=>({value});
 const mirror=new T.WebGLRenderTarget(640,360,{type:T.UnsignedByteType});
 const other=cam.clone(),eye=new T.Vector3(),facing=new T.Vector3();
 const uniforms={clock:u(0),sun:u(new T.Vector3()),storm:u(0),grain:u(dataNoise()),depths:u(depths()),mirror:u(mirror.texture),sampleMirror:u(true),boat:u(new T.Vector4()),trail:u(new T.Vector4()),projector:u(new T.Matrix4())};
 const names=['skyTop','horizon','sunTint','blue','mid','aqua'];
 for(const name of names)uniforms[name]=u(C(0));
 const globe=mesh(scene,new T.SphereGeometry(2450,32,20),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms,
  vertexShader:`varying vec3 d;
  void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:noiseGL+`varying vec3 d;
  void main(){
   gl_FragColor=vec4(sky(normalize(d)),1.);
   #include <colorspace_fragment>
  }`
 }));
 globe.frustumCulled=false;globe.renderOrder=-100;
 const geo=new T.PlaneGeometry(2,2,168,168);geo.rotateX(-Math.PI/2);
 const pos=geo.attributes.position;
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i),r=Math.max(Math.abs(x),Math.abs(z)),m=62+1680*Math.pow(r,4.2);
  pos.setXYZ(i,x*m,0,z*m)
 }
 const sea=mesh(scene,geo,new T.ShaderMaterial({
  uniforms,side:T.DoubleSide,
  vertexShader:`
  uniform float clock,storm;
  uniform mat4 projector;
  varying vec3 vWorld;
  varying vec2 grad;
  varying vec4 refl;
  void main(){
   vec3 p=(modelMatrix*vec4(position,1.)).xyz;
   vec3 theta=vec3(dot(p.xz,vec2(.115,.16)),dot(p.xz,vec2(.28,-.15)),dot(p.xz,vec2(.32,.41)))+vec3(1.8,2.3,-2.78)*clock;
   vec3 amp=vec3(.27,.16,.075)*(1.+storm*.52);
   float fade=1.-smoothstep(65.,220.,length(p.xz-cameraPosition.xz));
   p.y=dot(amp,sin(theta))*fade;
   vec3 slope=amp*cos(theta);
   grad=vec2(dot(slope,vec3(.115,.28,.32)),dot(slope,vec3(.16,-.15,.41)));
   vWorld=p;
   refl=projector*vec4(p.x,0.,p.z,1.);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,
  fragmentShader:noiseGL+`
  uniform vec3 blue,mid,aqua;
  uniform vec4 boat,trail;
  uniform sampler2D depths,mirror;
  uniform bool sampleMirror;
  varying vec3 vWorld;varying vec2 grad;varying vec4 refl;
  void main(){
   vec2 p=vWorld.xz;
   vec3 toEye=cameraPosition-vWorld;float d=length(toEye);vec3 eye=toEye/d;
   vec2 f=vec2(clock*.5,-clock*.28);
   vec2 a=texture2D(grain,(p*vec2(1.7,2.6)+f)/256.).gb-.5;
   vec2 b=texture2D(grain,(p*vec2(5.,9.)+f*3.)/256.).gb-.5;
   vec2 w=grad+(a*.16+b*.095)*(1.+.3*storm);
   vec3 N=normalize(vec3(-w.x,1.,-w.y));
   vec3 R=reflect(-eye,N);
   float shore=texture2D(depths,p/2560.+.5).r;
   float diffuse=.65+n(p*.065)*.32+.11*vWorld.y;
   vec3 col=mix(blue,mid,clamp(shore*1.8+.1+.32*n(p*.023),0.,1.));
   col=mix(col,aqua,smoothstep(.29,.97,shore))*(diffuse+w.y);
   vec2 screen=refl.xy/refl.w*.5+.5;
   vec3 env=mix(horizon,skyTop,smoothstep(0.,.68,R.y));
   if(sampleMirror&&screen.x>=0.&&screen.x<=1.)env=texture2D(mirror,clamp(screen+vec2(w.x,-w.y)*.14,.002,.998)).rgb;
   float fres=.08+.74*pow(1.-max(0.,dot(eye,N)),4.);
   col=mix(col,env,fres*(1.-.56*shore));
   float glint=clamp(dot(R,sun),0.,1.);
   col+=sunTint*(pow(glint,41.)*.21+pow(glint,450.)*1.54+pow(glint,2100.)*3.7)*(1.-storm*.8);
   float foam=smoothstep(.61,1.,shore+.2*a.x+vWorld.y*.14);
   foam+=smoothstep(.47,.76,shore)*.39*smoothstep(.65,.95,n(p*2.+f));
   vec2 delta=p-boat.xy;
   vec2 local=vec2(dot(delta,vec2(boat.w,boat.z)),dot(delta,vec2(-boat.z,boat.w)));
   float back=max(0.,local.y),side=abs(local.x+trail.y*back*back*.016);
   float pattern=n(p*2.3+f*2.)*.48+n(p*.75-f)*.52;
   float crest=abs(side-1.45-back*.272);
   float edge=1.-smoothstep(.22,.68+back*.17,crest);
   float jet=1.-smoothstep(.85,1.65+back*.29,side);
   foam+=trail.x*(edge*(1.-smoothstep(3.,34.,back))*smoothstep(-2.7,.3,local.y)+jet*smoothstep(2.,4.,local.y)*(1.-smoothstep(3.,22.,back)))*(.13+1.05*pattern)*(.74+.48*n(p*3.-f));
   col*=1.-.68*(1.-smoothstep(.76,1.42,length(local/vec2(2.28,4.4))))*trail.z;
   col=mix(col,vec3(.88,.99,1.),clamp(foam,0.,1.));
   col=mix(col,horizon,1.-exp(-d*d*.0000021));
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
  }`
 }));
 sea.frustumCulled=false;
 const sun=new T.DirectionalLight(0xfff3d7,2.03),sky=new T.HemisphereLight(0xe6f8ff,0x9eb2ad,1.84);
 scene.add(sun,sky);scene.fog=new T.FogExp2(0xabebfc,.00148);
 let theme=-1;
 function update(g,high){
  if(theme!==g.weather){
   theme=g.weather;
   const row=palettes[theme];
   names.forEach((name,i)=>uniforms[name].value.set(row[i]));
   uniforms.sun.value.set(.46,row[6],theme===4?.87:-.87).normalize();
   uniforms.storm.value=theme===4?1:theme===2?.35:0;
   sun.position.copy(uniforms.sun.value);sun.color.set(row[2]).lerp(C(0xffffff),.45);sun.intensity=2.35*row[7];
   sky.color.set(row[1]).lerp(C(0xe6f8ff),.62);sky.intensity=1.77*row[7];
   scene.fog.color.set(row[1]);scene.fog.density=theme===4?.00236:.00152
  }
  const p=g.boat;
  uniforms.clock.value=g.time;uniforms.boat.value.set(p.x,p.z,Math.sin(p.a),Math.cos(p.a));
  uniforms.trail.value.set(g.wake,p.steer,Math.max(0,1-p.h*.18),0);
  sea.position.set(Math.round(cam.position.x),0,Math.round(cam.position.z));
  globe.position.copy(cam.position);uniforms.sampleMirror.value=high;
  if(high){
   other.position.copy(cam.position);other.position.y*=-1;
   cam.getWorldDirection(facing);facing.y*=-1;
   other.lookAt(eye.copy(other.position).add(facing));other.updateMatrixWorld();
   other.projectionMatrix.copy(cam.projectionMatrix);other.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
   uniforms.projector.value.multiplyMatrices(other.projectionMatrix,other.matrixWorldInverse);
   sea.visible=false;renderer.setRenderTarget(mirror);renderer.render(scene,other);renderer.setRenderTarget(null);sea.visible=true
  }
 }
 return {update,resize(w,h){mirror.setSize(Math.ceil(w*.38),Math.ceil(h*.38))},setSimple(){uniforms.sampleMirror.value=false}}
}
