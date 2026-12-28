import {roofSight} from './access.js';
import {interiors} from './interiors.js';
import {boardwalk} from './boardwalk.js';
import {rideCamera,pierFloor} from './park.js';
import {focusPoint} from './driveby.js';
import {T,group,lit,flat,V,mesh,rod,box,face,pi,batch,texture} from '../south/shape.js';
import {dist,clamp,sight} from '../south/world.js';
import {city} from './city.js';
import {actor,car,glow,trafficModel,handView} from './models.js';
import {motorcycle} from '../south/motorcycle.js';
import {isBike} from '../south/bikes.js';
import {turn} from './sim.js';
import {effects} from './props.js';
import {boat} from './places.js';
export function display(canvas,level){
 const ren=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false});
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(61,1,.075,1450);
 const gl=ren.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info'),software=info&&/swiftshader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
 const camera={yaw:0,pitch:.013,delay:0,mode:0,quality:level};
 let lastShadow={x:-999,z:-999},lastTime=-1,high=false,scale=1,slow=0,quick=0;
 ren.shadowMap.autoUpdate=false;ren.shadowMap.type=T.PCFShadowMap;
 function resize(){
  const w=innerWidth,h=innerHeight;
  const budget=[software?238000:490000,1010000,1940000][camera.quality];
  ren.setPixelRatio(Math.min(devicePixelRatio,Math.sqrt(budget/(w*h))*scale));
  ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()
 }
 function quality(n){
  camera.quality=n;high=n===2;scale=1;slow=quick=0;
  ren.shadowMap.enabled=high;ren.shadowMap.needsUpdate=true;resize()
 }
 quality(level);window.addEventListener('resize',resize);
 scene.add(cam);const hands=handView(cam);
 const update=city(scene),updateEffects=effects(scene),drawPark=boardwalk(scene),room=interiors(scene,cam,ren);
 const people=[actor(scene,0),actor(scene,1)],peds=Array.from({length:12},(_,i)=>actor(scene,i+2));
 const markers=group(scene),yellow=flat(0xffdd52,{side:T.DoubleSide});
 const ring=mesh(markers,new T.RingGeometry(.94,1,56),yellow);ring.rotation.x=-pi/2;
 const beacon=mesh(markers,new T.CylinderGeometry(1,1,3.5,52,1,true),flat(0xffcd48,{transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide}),0,1.75);
 const pointer=group(markers);for(let i of [-1,1])box(pointer,yellow,i*.4,0,0,1.18,.3,.25).rotation.z=i*.65;
 const skyLight=new T.SpotLight(0xaddbff,0,42,.52,.75,1.23);
 scene.add(skyLight,skyLight.target);
 const tracks=Array.from({length:56},()=>{const b=box(scene,flat(0x221d2a,{transparent:true,opacity:.68,depthWrite:false}),0,.062,0,.26,.01,1);b.castShadow=false;b.visible=false;return b});
 // Reuse a small number of translucent sprites for the spray off a sliding tyre.
 const spray=Array.from({length:17},()=>{
  const s=glow(scene,0xb7d9ff,0,0,0,1);
  s.visible=false;s.userData.omitMirror=true;return s
 });
 let skid=0,puff=0,prev=null,priorGame;
 const pool=new Map();
 const cars=[],distant=[];
 function render(g,dt){
  const p=g.pos(),ride=g.ride,t=g.time,water=boat(ride),lite=camera.quality===0;
  g.lite=lite;
  if(room(g,camera,dt))return;
  if(!high&&dt>0){
   slow=dt>.043?slow+1:Math.max(0,slow-1);
   quick=dt<.025?quick+1:0;
   if(slow>36&&scale>.7){scale=Math.max(.7,scale-.1);slow=0;resize()}
   if(quick>169&&scale<1){scale=Math.min(1,scale+.1);quick=0;resize()}
  }
  const bike=isBike(ride),vehicles=[...g.cars,...g.cops];
  
  const visible=g.peds.filter(m=>!m.out&&dist(p,m)<(lite?38:62)).map(m=>({person:m,range:dist(p,m)}));
  let playerMount;
  vehicles.forEach((v,i)=>{
   const d=dist(p,v),isMotor=isBike(v),near=v===p||d<(isMotor?(lite?46:78):(lite?71:137));
   const reduced=near&&lite&&!isMotor&&!v.broken&&d>28&&v.type!=='patrol';
   if(!cars[i]&&near&&!reduced)cars[i]=isMotor?motorcycle(scene,v):car(scene,v);
   if(reduced&&!distant[i])distant[i]=trafficModel(scene,v);
   distant[i]?.(v,reduced);
   cars[i]?.(t,dt,near&&!reduced,v);
   if(v===ride)playerMount=cars[i].mount;
   if(!isMotor||!near)return;
   const mount=cars[i].mount;
   // Locate the independent spinning wheel groups in the shared motorcycle rig.
   const front=mount.front.children[1],rear=mount.hull.children[2];
   if(front&&rear){
    front.scale.setScalar(1-.31*v.flat[0]);rear.scale.setScalar(1-.31*v.flat[1]);
    mount.hull.position.y-=.11*v.flat[1];mount.front.position.y=.11*(v.flat[1]-v.flat[0])
   }
   if(v!==ride&&v.owner)visible.push({person:v.ai?v:v.owner,key:v.owner,range:v.ai?d*.015:d*.64,mount:v.ai?cars[i].mount:null})
  });
  people.forEach((a,i)=>a(ride?p:g.foot,t,dt,!water&&i===g.hero&&!g.dead&&!g.zone?.hideout&&(g.trip?g.trip.outside:!(camera.mode===2&&!ride)),playerMount));
  visible.sort((a,b)=>a.range-b.range);
  // Keep a rider's outfit when they dismount or another pedestrian walks past.
  const shown=visible.slice(0,!lite?peds.length:Math.max(5,visible.filter(m=>m.mount).length));
  g.visiblePeople=new Set(shown.map(m=>m.person));
  const current=new Set(shown.map(m=>m.key||m.person));
  for(const [key,a] of pool)if(!current.has(key)){a(null,t,dt,false);pool.delete(key)}
  const used=new Set(pool.values()),free=peds.filter(a=>!used.has(a));
  for(const m of shown){
   const key=m.key||m.person;
   if(!pool.has(key))pool.set(key,free.shift());
   pool.get(key)(m.person,t,dt,true,m.mount)
  }
  for(const a of free)a(null,t,dt,false);
  markers.visible=!!g.goal;
  if(g.goal){
   const target=g.goal,r=g.race?(water?26:15):4.8;
   markers.position.set(target.x,pierFloor(target)+.093,target.z);
   ring.scale.setScalar(r);beacon.scale.set(r,r<3?.5:1,r);beacon.position.y=r<3?.87:1.75;
   pointer.position.y=(target.type?2.42:3.15)+dist(target,p)*.034+.15*Math.cos(t*3);pointer.scale.setScalar(.38+dist(target,p)*.035);beacon.visible=!target.type
  }
  camera.delay-=dt;
  const focus=g.focus||0;
  if(ride&&!focus&&camera.delay<=0){
   const side=bike&&camera.mode!==2?p.lift*.77+(p.drifting?p.steer*.46:0):0;
   camera.yaw+=turn(camera.yaw,p.a-side)*(1-Math.exp(-dt*(bike?6.4:5.2)));
   camera.pitch+=(.217-camera.pitch)*(1-Math.exp(-dt*4))
  }
  const a=camera.yaw,co=Math.cos(a),si=Math.sin(a),far=camera.mode===1,hood=camera.mode===2&&!focus;
  const viewFirst=hood&&!ride;
  let y=water?1.64:bike?1+p.lift*.5:ride?(ride.type==='suv'?1.25:1.1):g.aim?1.54:1.51;
  let r=water?13.6:bike?(far?7.7:4.68)+Math.abs(p.v)*.012:ride?(far?10.7:7.35)+Math.abs(p.v)*.018:far?6.2:g.aim?2.17:3.65;
  let side=ride||hood?0:g.aim?.46:.55;
  let ox=0,oz=0;
  if(focus){
   const q=focusPoint(p,a,focus);
   ox=q.x;oz=q.z;
   y+=(q.y-y)*focus;r+=((bike?2.81:3.53)-r)*focus
  }
  // Slide the follow camera past the driver's door while the glass is moving.
  let arc=0;
  if(focus&&!bike&&p.arc&&camera.delay<=0&&p.opening<.96){
   arc=Math.sin(Math.PI*p.opening/.96)**2*.695;
   ox+=r*(si-Math.sin(a+arc));oz+=r*(Math.cos(a+arc)-co)
  }
  if(hood){r=water?-1:bike?-.43:ride?-1.15:-.16;y+=ride?(bike?.61:.32):.15}
  else if(!water){
   const test=()=>({x:p.x+ox-r*si+side*co,z:p.z+oz+r*co+side*si});
   while(r>.69&&!(g.zone?roofSight(g.zone,p,test()):sight(p,test(),.24))){r-=.22;side*=.94;ox*=.96;oz*=.96}
  }
  const j=g.hit?g.hit*.095:0,angle=hood&&ride?.105:camera.pitch;
  const height=Math.max(.41,y+p.y+(hood?0:Math.tan(angle)*r)+j*Math.sin(t*97));
  cam.position.set(p.x+ox-r*si+side*co+j*Math.sin(t*127),height,p.z+oz+r*co+side*si);
  cam.rotation.set(-angle+g.flash*.16,-a-arc,water?-p.bank*.08:0,'YXZ');
  cam.fov=(ride?62:g.aim?43:61)+(ride?Math.abs(ride.v)*.22:0);if(focus)cam.fov+=( (g.aim?48:56)-cam.fov)*focus;cam.updateProjectionMatrix();
  if(g.trip){
   const eye=rideCamera(g);camera.yaw=eye.a;
   cam.position.set(eye.x,eye.y,eye.z);cam.rotation.set(-eye.pitch,-eye.a,eye.roll,'YXZ');
   cam.fov=eye.fov;cam.updateProjectionMatrix()
  }
  if(g.zone?.hideout){
   cam.position.set(p.x,p.y+1.58,p.z);
   cam.rotation.set(-camera.pitch,-camera.yaw,0,'YXZ');cam.fov=78;cam.updateProjectionMatrix()
  }
  hands(g,viewFirst&&!g.trip&&!g.zone);drawPark(g,p,dt);
  const direction=cam.getWorldDirection(V());
  camera.ray={...cam.position,dx:direction.x,dy:direction.y,dz:direction.z,a,pitch:angle};
  updateEffects(g,p,t);
  if(g.goal)pointer.rotation.y=-a;
  if(g!==priorGame){priorGame=g;for(const b of [...tracks,...spray])b.visible=false;prev=null}
  if(ride&&!water&&(ride.brake||Math.abs(p.skid)>2)&&Math.abs(p.v)>5&&!p.y&&(!bike||!p.lift)){
   const mark=bike?{x:p.x-.785*Math.sin(p.a),z:p.z+.785*Math.cos(p.a)}:p;
   if(prev&&dist(prev,mark)>.19){
    const len=dist(prev,mark);
    if(len<5)for(let i of (bike?[0]:[-1,1])){
     const b=tracks[skid++%tracks.length];b.visible=true;b.userData.birth=t;
     const z=bike?0:1.37;
     b.position.set((prev.x+mark.x)*.5+Math.cos(p.a)*i-Math.sin(p.a)*z,.062,(prev.z+mark.z)*.5+Math.sin(p.a)*i+Math.cos(p.a)*z);
     b.rotation.y=Math.atan2(mark.x-prev.x,mark.z-prev.z);b.scale.z=len+.13;b.scale.x=bike?.175:.26
    }
    prev=null
   }
   if(!prev)prev={x:mark.x,z:mark.z}
  }else prev=null;
  for(let b of tracks)if(b.visible){b.material.opacity=Math.max(0,.73-(t-b.userData.birth)*.13);b.visible=b.material.opacity>0}
  if(high&&bike&&p.drifting&&!p.y){
   const s=spray[puff++%spray.length],sn=Math.sin(p.a),cs=Math.cos(p.a);
   s.visible=true;s.position.set(p.x-.86*sn,.115,p.z+.86*cs);
   Object.assign(s.userData,{birth:t,dx:.15*p.slide*cs-2*sn,dz:.15*p.slide*sn+2*cs})
  }
  for(const s of spray)if(s.visible){
   const age=(t-s.userData.birth)/.48;
   if(age>=1||!high){s.visible=false;continue}
   s.position.x+=s.userData.dx*dt;s.position.z+=s.userData.dz*dt;
   s.position.y=.115+.47*age;s.scale.set(.48+age*1.7,.29+age*1.1,1);
   s.material.opacity=.29*(1-age)*(1-age)
  }
  const dusk=g.dusk;
  skyLight.intensity=ride&&dusk?(high?67:42)+dusk*28:0;
  const head=bike?1.25:2.75;
  skyLight.position.set(p.x+Math.sin(p.a)*head,bike?.93+p.lift*1.52+p.y:1.08,p.z-Math.cos(p.a)*head);
  skyLight.target.position.set(p.x+Math.sin(p.a)*14,bike?13*p.lift:0,p.z-Math.cos(p.a)*14);
  update(cam,t,p,dusk,camera.quality);
  if(high&&(t-lastTime>.165||t<lastTime||dist(p,lastShadow)>7)){ren.shadowMap.needsUpdate=true;lastTime=t;lastShadow={x:p.x,z:p.z}}

  ren.render(scene,cam)
 }
 return {camera,render,quality,resize}
}
