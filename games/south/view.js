import {T,group,lit,flat,V,mesh,rod,box,face,pi,batch,texture} from './shape.js';
import {dist,clamp,sight,tapes,route} from './world.js';
import {relays,shops,stages} from './story.js';
import {city} from './city.js';
import {actor,car,glow} from './models.js';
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
 let skid=0,prev=null,priorGame;
 const camera={yaw:0,pitch:.215,delay:0,mode:0,high:true},cars=[];
 function render(g,dt){
  const p=g.pos(),ride=g.ride,t=g.time;
  if(!cars.length){for(let v of [...g.cars,...g.cops])cars.push(car(scene,v));rain.prepare()}
  [...g.cars,...g.cops].forEach((v,i)=>cars[i](t,dt,v===p||dist(p,v)<(high?152:98),v));
  people.forEach((a,i)=>a(g.foot,t,dt,!ride&&i===g.hero));
  const visible=g.peds.filter(m=>dist(p,m)<64).sort((a,b)=>dist(a,p)-dist(b,p));
  peds.forEach((a,i)=>a(visible[i],t,dt,!!visible[i]&&(high||i<4)));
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
   camera.yaw+=turn(camera.yaw,p.a)*(1-Math.exp(-dt*5.2));
   camera.pitch+=(.217-camera.pitch)*(1-Math.exp(-dt*4))
  }
  const a=camera.yaw,co=Math.cos(a),si=Math.sin(a),far=camera.mode===1,hood=ride&&camera.mode===2;
  let y=ride?(ride.type==='suv'?1.28:1.12):1.24;
  let r=ride?(far?10.7:7.35)+Math.abs(p.v)*.018:far?6.8:4.1;
  if(hood){r=-1.15;y+=.32}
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
  if(g!==priorGame){priorGame=g;for(const b of tracks)b.visible=false;prev=null}
  if(ride&&ride.brake&&Math.abs(p.v)>6&&!p.y){
   if(prev&&dist(prev,p)>.26){
    const len=dist(prev,p);
    if(len<5)for(let i of [-1,1]){
     const b=tracks[skid++%tracks.length];b.visible=true;b.userData.birth=t;
     b.position.set((prev.x+p.x)*.5+Math.cos(p.a)*i-Math.sin(p.a)*1.37,.062,(prev.z+p.z)*.5+Math.sin(p.a)*i+Math.cos(p.a)*1.37);
     b.rotation.y=Math.atan2(p.x-prev.x,p.z-prev.z);b.scale.z=len+.13
    }
    prev=null
   }
   if(!prev)prev={x:p.x,z:p.z}
  }else prev=null;
  for(let b of tracks)if(b.visible){b.material.opacity=Math.max(0,.73-(t-b.userData.birth)*.13);b.visible=b.material.opacity>0}
  const dusk=g.story?[0,.18,.52,.84,1][stages[g.stage].ch]:g.dusk;
  skyLight.intensity=ride?(high?67:42)+dusk*28:0;
  skyLight.position.set(p.x+Math.sin(p.a)*2.75,1.08,p.z-Math.cos(p.a)*2.75);
  skyLight.target.position.set(p.x+Math.sin(p.a)*14,0,p.z-Math.cos(p.a)*14);
  update(cam,t,p,dusk);
  if(high&&(t-lastTime>.165||t<lastTime||dist(p,lastShadow)>7)){ren.shadowMap.needsUpdate=true;lastTime=t;lastShadow={x:p.x,z:p.z}}
  rain.render(g,p,high)
 }
 return {camera,render,quality(){high=!high;ren.shadowMap.enabled=high;ren.shadowMap.needsUpdate=true;camera.high=high;resize()}}
}
