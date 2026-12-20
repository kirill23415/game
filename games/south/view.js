import {T,group,lit,flat,V,mesh,rod,box,face,pi,batch,texture} from './shape.js';
import {dist,clamp,sight,tapes,route} from './world.js';
import {relays,shops,stages} from './story.js';
import {city} from './city.js';
import {actor,car,glow} from './models.js';
import {motorcycle} from './motorcycle.js';
import {isBike} from './bikes.js';
import {turn} from './sim.js';
import {weather} from './rain.js';
export function display(canvas){
 const ren=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false});
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(61,1,.085,1350);
 ren.shadowMap.enabled=true;ren.shadowMap.autoUpdate=false;ren.shadowMap.type=T.PCFShadowMap;
 let high=true,lastShadow={x:-999,z:-999},lastTime=-1;
 const gl=ren.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info'),software=info&&/swiftshader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
 function resize(){
  const w=innerWidth,h=innerHeight;
  ren.setPixelRatio(Math.min(devicePixelRatio,Math.sqrt((high?1900000:software?265000:720000)/(w*h))));
  ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()
 }
 resize();window.addEventListener('resize',resize);
 const rain=weather(ren,scene,cam),update=city(scene,rain.wet);
 const people=[actor(scene,0),actor(scene,1)],peds=Array.from({length:10},(_,i)=>actor(scene,i+2));
 const markers=group(scene),yellow=flat(0xffec44,{side:T.DoubleSide});yellow.color.multiplyScalar(1.65);
 const ring=mesh(markers,new T.RingGeometry(.91,1,56),yellow);ring.rotation.x=-pi/2;
 const beacon=mesh(markers,new T.CylinderGeometry(1,1,3.5,52,1,true),flat(0xffcd48,{transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide}),0,1.75);
 const pointer=group(markers);for(let i of [-1,1])box(pointer,yellow,i*.4,0,0,1.18,.3,.25).rotation.z=i*.65;
 const coins=[...tapes,stages[2]].map(p=>{
  const t=group(scene,p.x,1,p.z);
  box(t,flat(0xff468d),0,0,0,.75,.48,.12);box(t,flat(0x372041),0,0,0,.69,.25,.14);
  for(let j of [-1,1])box(t,flat(0xffc9c7),j*.18,0,0,.136,.136,.15);
  glow(t,0xf72d67,0,0,0,2);return t
 });
 const props=group(),metal=lit(0x5b5765),mint=flat(0x4affea);
 for(const p of relays){
  box(props,metal,p.x,.88,p.z,1.3,1.76,.9);
  for(let i of [-1,1]){
   rod(props,metal,[p.x+.45*i,1.67,p.z],[p.x,6.2,p.z],.065);
   for(let k=0;k<4;k++)box(props,mint,p.x+.38*i,1.4-k*.2,p.z+.46,.32,.06,.05)
  }
  for(let k=0;k<4;k++)box(props,metal,p.x,5.8-k*.46,p.z,1.1+k*.25,.072,.13);
  box(props,flat(0xff3045),p.x,6.25,p.z,.18,.23,.18)
 }
 for(const p of shops){
  box(props,mint,p.x,.075,p.z,4,.03,.72);box(props,mint,p.x,.075,p.z,.72,.03,4);
  mesh(props,new T.RingGeometry(3.18,3.45,40),mint,p.x,.074,p.z).rotation.x=-pi/2
 }
 batch(scene,props);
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
 const camera={yaw:0,pitch:.215,delay:0,mode:0,high:true},cars=[];
 function render(g,dt){
  const p=g.pos(),ride=g.ride,t=g.time;
  const bike=isBike(ride),vehicles=[...g.cars,...g.cops];
  if(!cars.length){for(let v of vehicles)cars.push(isBike(v)?motorcycle(scene,v):car(scene,v));rain.prepare()}
  const visible=g.peds.filter(m=>dist(p,m)<62).map(m=>({person:m,range:dist(p,m)}));
  let playerMount;
  vehicles.forEach((v,i)=>{
   const d=dist(p,v),isMotor=isBike(v),near=v===p||d<(isMotor?(high?84:65):(high?152:98));
   cars[i](t,dt,near,v);
   if(!isMotor)return;
   if(v===ride)playerMount=cars[i].mount;
   else if(near&&v.owner)visible.push({person:v.ai?v:v.owner,key:v.owner,range:v.ai?d*.015:d*.64,mount:v.ai?cars[i].mount:null})
  });
  people.forEach((a,i)=>a(bike?p:g.foot,t,dt,(!ride||bike)&&i===g.hero,playerMount));
  visible.sort((a,b)=>a.range-b.range);
  // Keep a rider's outfit when they dismount or another pedestrian walks past.
  const shown=visible.slice(0,high?peds.length:Math.max(6,visible.filter(m=>m.mount).length));
  const current=new Set(shown.map(m=>m.key||m.person));
  for(const [key,a] of pool)if(!current.has(key)){a(null,t,dt,false);pool.delete(key)}
  const used=new Set(pool.values()),free=peds.filter(a=>!used.has(a));
  for(const m of shown){
   const key=m.key||m.person;
   if(!pool.has(key))pool.set(key,free.shift());
   pool.get(key)(m.person,t,dt,true,m.mount)
  }
  for(const a of free)a(null,t,dt,false);
  coins.forEach((c,i)=>{c.visible=i===tapes.length?(g.story&&g.stage===2):!g.got.includes(i)&&dist(tapes[i],p)<80;c.rotation.y=t*2;c.position.y=1+Math.sin(t*3)*.15});
  markers.visible=!!g.goal;
  if(g.goal){
   const target=g.goal,r=target.type?2.9:target.action?2.15:6.3;
   markers.position.set(target.x,.093,target.z);
   ring.scale.setScalar(r);beacon.scale.set(r,r<3?.5:1,r);beacon.position.y=r<3?.87:1.75;
   pointer.position.y=(target.type?2.42:3.15)+dist(target,p)*.034+.15*Math.cos(t*3);pointer.scale.setScalar(.38+dist(target,p)*.035);beacon.visible=!target.type
  }
  camera.delay-=dt;
  if(ride&&camera.delay<=0){
   const side=bike&&camera.mode!==2?p.lift*.77+(p.drifting?p.steer*.46:0):0;
   camera.yaw+=turn(camera.yaw,p.a-side)*(1-Math.exp(-dt*(bike?6.4:5.2)));
   camera.pitch+=(.217-camera.pitch)*(1-Math.exp(-dt*4))
  }
  const a=camera.yaw,co=Math.cos(a),si=Math.sin(a),far=camera.mode===1,hood=ride&&camera.mode===2;
  let y=bike?1.01+p.lift*.53:ride?(ride.type==='suv'?1.28:1.12):1.24;
  let r=bike?(far?7.7:4.68)+Math.abs(p.v)*.012:ride?(far?10.7:7.35)+Math.abs(p.v)*.018:far?6.8:4.1;
  if(hood){r=bike?-.43:-1.15;y+=bike?.61:.32}
  else{
   let test={x:p.x-r*si,z:p.z+r*co};
   while(r>1.2&&!sight(p,test,.33)){r-=.26;test.x=p.x-r*si;test.z=p.z+r*co}
  }
  const j=g.hit?g.hit*.18:0;
  const viewY=Math.max(.46,y+p.y+(hood?.12:Math.tan(camera.pitch)*r)+j*Math.sin(t*110));
  cam.position.set(p.x-r*si+j*Math.sin(t*154),viewY,p.z+r*co);
  cam.lookAt(p.x+si*4,viewY-(hood?.49:Math.tan(camera.pitch)*(4+r)),p.z-co*4);
  cam.fov=(ride?62:57)+(ride?Math.abs(ride.v)*.22:0);cam.updateProjectionMatrix();
  if(g.goal)pointer.rotation.y=-a;
  if(g!==priorGame){priorGame=g;for(const b of [...tracks,...spray])b.visible=false;prev=null}
  if(ride&&ride.brake&&Math.abs(p.v)>6&&!p.y&&(!bike||!p.lift)){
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
  const dusk=g.story?[0,.18,.52,.84,1][stages[g.stage].ch]:g.dusk;
  skyLight.intensity=ride?(high?67:42)+dusk*28:0;
  const head=bike?1.25:2.75;
  skyLight.position.set(p.x+Math.sin(p.a)*head,bike?.93+p.lift*1.52+p.y:1.08,p.z-Math.cos(p.a)*head);
  skyLight.target.position.set(p.x+Math.sin(p.a)*14,bike?13*p.lift:0,p.z-Math.cos(p.a)*14);
  update(cam,t,p,dusk);
  if(high&&(t-lastTime>.165||t<lastTime||dist(p,lastShadow)>7)){ren.shadowMap.needsUpdate=true;lastTime=t;lastShadow={x:p.x,z:p.z}}
  rain.render(g,p,high)
 }
 return {camera,render,quality(){high=!high;ren.shadowMap.enabled=high;ren.shadowMap.needsUpdate=true;camera.high=high;resize()}}
}
