import {T,V,group,mesh,lit,flat,box,rod,oval,pi,bake,texture} from '../south/shape.js';
import {cos,sin,abs,dir,dist,clamp,turn,approach,route,crates,swell,rng} from './ocean.js';
import {water} from './water.js';
import {speedboat,rig,beacon,raft} from './craft.js';
import {coast} from './coast.js';
const gold=flat(0xffde48),mint=flat(0x5fffe3),charcoal=lit(0x192c38),paint=lit(0xff6310),white=lit(0xfaffed);
function breaker(scene){
 const geo=new T.PlaneGeometry(1,1,640,32),position=geo.attributes.position;
 const m=mesh(scene,geo,new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{t:{value:0}},vertexShader:`
  varying vec2 U;uniform float t;varying float high;
  void main(){
   U=uv;float x=position.x*1360.;
   float v=uv.y;
   float l=39.+4.*sin(x*.07+t)+2.*sin(x*.23-t)+2.*sin(x*.15+t*3.);
   float y=l*(1.-cos(v*2.54))*.54-2.;
   float z=-23.*sin(v*3.68)+sin(x*.08+v*11.+t*2.)*1.7;
   high=smoothstep(.84,.965,v);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(x,y,z,1.);
  }`,fragmentShader:`varying vec2 U;varying float high;uniform float t;
   float hash(vec2 p){return fract(sin(dot(p,vec2(53.1,93.5)))*4531.47);}
   float n(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
   void main(){
    vec2 uv=U*vec2(480.,10.)+vec2(t,U.y*4.-t*2.);
    float f=.5*n(uv)+.25*n(uv*2.3)+.16*n(uv*6.6)+.09*n(uv*15.);
    vec3 co=mix(vec3(.004,.055,.094),vec3(.015,.46,.52),U.y*f*1.6);
    co=mix(co,vec3(.83,.96,1.),smoothstep(.61,.91,f+.61*high+.37*(1.-smoothstep(.0,.43,U.y))));
    gl_FragColor=vec4(co,1.);
    #include <colorspace_fragment>
   }`
 }));
 m.frustumCulled=false;
 return g=>{m.visible=g.wave!==null;if(m.visible){m.position.set(g.boat.x,0,g.wave);m.material.uniforms.t.value=g.time}}
}
function effects(scene){
 const num=490,geo=new T.BufferGeometry(),values=new Float32Array(num*3),opacity=new Float32Array(num);
 const pos=new T.BufferAttribute(values,3),alpha=new T.BufferAttribute(opacity,1);
 geo.setAttribute('position',pos);geo.setAttribute('strength',alpha);
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`
  attribute float strength;varying float light;
  void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(111.*strength/-v.z,1.,23.);light=strength;}`,
  fragmentShader:`varying float light;void main(){gl_FragColor=vec4(.89,.98,1.,(1.-smoothstep(.11,.51,length(gl_PointCoord-.5)))*light);}`});
 const spray=new T.Points(geo,mat);spray.frustumCulled=false;scene.add(spray);
 const particles=Array.from({length:num},()=>({v:V(),left:0})),random=rng(728);
 let index=0,last;
 return (g,dt,high)=>{
  const p=g.boat,t=g.time,s=sin(p.a),c=cos(p.a);
  if(g!==last||!t){for(let q of particles)q.left=0;last=g}
  g.wake=approach(g.wake,p.h?0:clamp(abs(p.v)*.065,0,1),8,dt);
  const count=Math.round(g.wake*dt*(high?575:305)*(g.shake>0?2:1));
  for(let a=0;a<count;a++){
   const k=index++%num,q=particles[k],j=random()>.5?1:-1;
   const front=random()>.38,x=j*(front?1.58:random()*1.14),z=front?random()*4.5-1.75:4.17;
   const vx=j*random()*(front?6:3),vz=front?-p.v*.35:-p.v*.66;
   pos.setXYZ(k,p.x+c*x-s*z,.17+swell(p.x,p.z,t),p.z+s*x+c*z);
   q.left=q.life=.41+random()*.64;q.v.set(c*vx+s*vz,(front?6:3.85)*random()+1,s*vx-c*vz)
  }
  particles.forEach((q,i)=>{
   q.left-=dt;
   if(q.left<=0){opacity[i]=0;return}
   q.v.y-=13*dt;
   pos.setXYZ(i,pos.getX(i)+dt*q.v.x,Math.max(.1,pos.getY(i)+dt*q.v.y),pos.getZ(i)+dt*q.v.z);
   opacity[i]=q.left/q.life*.86
  });pos.needsUpdate=alpha.needsUpdate=true
 }
}
function objects(scene){
 const targets=route.map(o=>{
  if(o.type==='raft')return raft(scene);
  if(o.type==='tow')return speedboat(scene,0x1b80a0,true);
  if(o.type==='sonar')return beacon(scene);
  if(o.type!=='gate')return null;
  const b=group();
  for(let j of [-1,1]){
   const x=o.r*j;
   rod(b,charcoal,[x,-.6,0],[x,1,0],1.44,1.4);
   rod(b,paint,[x,1,0],[x,8,0],.33,.23);
   box(b,gold,x-j*1.42,6.5,0,3,3,.24);
   box(b,white,x,3,0,.64,1,.64)
  }
  scene.add(bake(b));b.rotation.y=-o.a;return b
 });
 const bins=crates.map(o=>{
  const b=group();
  box(b,charcoal,0,0,0,3.7,1.95,3.4);box(b,paint,0,.78,0,3.73,.621,3.46);
  for(let j of [-1,1]){
   box(b,white,1.3*j,0,0,.32,2.26,3.54);
   box(b,white,0,0,1.74*j,1.98,.36,.1);box(b,white,0,0,1.74*j,.38,1.68,.1)
  }
  rod(b,charcoal,[0,1,0],[0,4,0],.065);box(b,mint,.62,3.6,0,1.3,.88,.14);
  scene.add(bake(b));b.position.set(o.x,.65,o.z);return b
 });
 const mark=group(scene);
 const ring=mesh(mark,new T.RingGeometry(.947,1,96),gold);ring.rotation.x=-pi/2;
 const wall=mesh(mark,new T.CylinderGeometry(1,1,1,80,1,true),flat(0xffcf27,{transparent:true,opacity:.19,depthWrite:false,side:T.DoubleSide}),0,.6);
 const arrow=group(mark);
 for(let i of [-1,1])box(arrow,gold,i*.39,0,0,1.21,.32,.32).rotation.z=i*.65;
 const wire=mesh(scene,new T.CylinderGeometry(.073,.073,1,8),lit(0xffbf35));
 const ping=mesh(scene,new T.RingGeometry(.973,1,128),flat(0x80fff6,{transparent:true,opacity:.77,side:T.DoubleSide,depthWrite:false}));ping.rotation.x=-pi/2;
 return g=>{
  const p=g.boat,q=g.target(),t=g.time;
  mark.visible=!!q;
  if(q){
   const o=route[g.stage],r=g.free?10:g.found?16:o.type==='sonar'?155:o.r,d=dist(p,q);
   mark.position.set(q.x,.55,q.z);ring.scale.setScalar(r);wall.scale.set(r,1.8,r);
   arrow.rotation.y=-dir(p,q);arrow.position.y=4.9+Math.sin(t*3)*.57+d*.052;arrow.scale.setScalar(1.25+d*.027)
  }
  targets.forEach((b,i)=>{
   if(!b)return;
   const o=route[i],tow=o.type==='tow'&&g.towed;
   b.visible=!!tow||(!g.free&&i>=g.stage&&(o.type==='gate'?i===g.stage:o.type==='sonar'?g.found&&i===g.stage:dist(p,o)<590));
   if(!b.visible)return;
   if(tow)rig(b,tow,t,false);
   else{
    const pos=o.buoy||o;b.position.set(pos.x,swell(pos.x,pos.z,t),pos.z);b.rotation.z=.04*sin(t*2+i);
    if(g.lock&&g.stage===i&&(o.type==='raft'||o.type==='tow')){
     const blend=1-g.lock/1.25,k=blend*blend*(3-2*blend),side=o.type==='raft'?4.7:6.1;
     b.position.x+=(p.x+side*cos(p.a)-pos.x)*k;
     b.position.z+=(p.z+side*sin(p.a)-pos.z)*k
    }
   }
  });
  wire.visible=!!g.towed;
  if(g.towed){
   const v=V(p.x-3.7*sin(p.a),p.h+1,p.z+3.7*cos(p.a)),u=V(g.towed.x+4*sin(g.towed.a),1,g.towed.z-4*cos(g.towed.a));
   wire.position.lerpVectors(v,u,.5);wire.scale.y=v.distanceTo(u);wire.quaternion.setFromUnitVectors(V(0,1,0),v.sub(u).normalize())
  }
  for(let [i,b] of bins.entries()){
   b.visible=!g.got.has(i)&&dist(p,crates[i])<550;
   b.position.y=.6+swell(b.position.x,b.position.z,t);b.rotation.z=.073*cos(t*1.9+i);b.rotation.y=t*.094+i
  }
  ping.visible=g.ping>0;if(ping.visible){ping.position.set(g.origin.x,.75,g.origin.z);ping.scale.setScalar((1.65-g.ping)*152);ping.material.opacity=g.ping*.6}
 }
}
export function display(canvas,quality){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.24,3100);
 const ocean=water(scene,renderer,cam),land=coast(scene),markers=objects(scene),surf=breaker(scene),spray=effects(scene);
 const boats=[speedboat(scene),speedboat(scene,0x02cba7)],state={angle:0,mode:0,look:false,quality,paint:0};
 const resize=()=>{
  const w=innerWidth,h=innerHeight,budget=[475000,1210000,2180000][state.quality];
  cam.aspect=w/h;cam.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,Math.sqrt(budget/(w*h))));
  renderer.setSize(w,h,false);ocean.resize(canvas.width,canvas.height)
 };
 resize();window.addEventListener('resize',resize);
 function render(g,dt){
  const p=g.boat,t=g.time,high=state.quality>0;
  if(!t||g.cameraReset){state.angle=p.a;state.tow=null;g.cameraReset=false}
  state.angle+=turn(state.angle,p.a)*(1-Math.exp(-dt*6.5));
  const astern=g.countdown>1.1||state.look;
  const a=state.angle+(astern?pi:0),speed=abs(p.v),far=state.mode===1;
  const scale=clamp(1.25/cam.aspect,1,1.77);
  const tow=g.towed&&!state.look?1:0;
  if(state.tow==null||!t)state.tow=tow;
  state.tow=approach(state.tow,tow,3.8,dt);
  const length=((far?18.6:13.2)+speed*.041+23*state.tow)*scale;
  const alt=((far?7.7:4.73)+state.tow*6.25+p.h*.53+speed*.024)*Math.sqrt(scale);
  const quake=g.shake*.31;
  const back=astern?1:0,focus=10-16*state.tow;
  cam.position.set(p.x-length*sin(a)+quake*cos(t*75),alt+quake*sin(t*87),p.z+length*cos(a));
  cam.lookAt(p.x+sin(a)*focus,1.42+p.h*.54+(far?0:.42)+back*1.07-1.36*state.tow,p.z-cos(a)*focus);
  cam.rotateZ(p.bank*.078);cam.fov=55+(far?3:0)+speed*.153+(p.power?2:0);cam.updateProjectionMatrix();
  boats.forEach((b,i)=>{b.visible=i===state.paint;if(b.visible)rig(b,p,t,g.weather===4)});
  markers(g);land(p,t,high);surf(g);spray(g,dt,high);
  ocean.update(g,high);
  renderer.render(scene,cam)
 }
 return {state,render,resize}
}
