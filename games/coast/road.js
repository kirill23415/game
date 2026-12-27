import {dist,clamp,nearX,nearZ,houses} from '../south/world.js';
import {isBike} from '../south/bikes.js';
import {boat} from './places.js';
const {sin,cos,abs,sign,min,max}=Math;
const carWheels=[[-.973,-1.52],[-.973,1.52],[.973,-1.52],[.973,1.52]],bikeWheels=[[0,-.785],[0,.785]];
export const wheels=c=>boat(c)?[]:isBike(c)?bikeWheels:carWheels;
export const land=c=>!!c&&!boat(c);
export const belt=c=>c.type==='suv'?1.08:.91;
export function local(c,x,y,z){
 return {x:c.x+x*cos(c.a)-z*sin(c.a),y:(c.y||0)+y,z:c.z+x*sin(c.a)+z*cos(c.a)}
}
export function wheelPosition(c,i){
 const [x,z]=wheels(c)[i],bike=isBike(c),front=bike&&i===0,lift=front?c.lift||0:0;
 return local(c,x,(bike?.353:.4)-.118*(c.flat?.[i]||0)+1.57*sin(lift),front?.785-1.57*cos(lift):z)
}
export function newTyres(c){
 c.flat=wheels(c).map(()=>0);c.broken=0;c.skid=0;c.pull=0;c.skidTime=0;c.sparking=false;c.scrape=0;c.kickPending=false
}
export function puncture(g,c,i){
 if(!land(c)||!c.active||c.flat[i]!==0)return false;
 c.flat[i]=.01;c.broken++;c.kickPending=true;
 c.pull=isBike(c)?(i?1:-1):sign(carWheels[i][0]);
 if(c===g.ride||dist(g.pos(),c)<52)g.on('pop');
 if(c===g.ride)g.note('Прокол!  ·  Ремонт в гараже');
 return true
}
// Wheel hits and the hull use the same vehicle-local coordinates, even in a turn.
export function vehicleHit(ray,c,limit,assist,intersect){
 const ca=cos(c.a),sa=sin(c.a),x=ray.x-c.x,z=ray.z-c.z,bike=isBike(c);
 const r={x:x*ca+z*sa,y:ray.y-c.y,z:z*ca-x*sa,dx:ray.dx*ca+ray.dz*sa,dy:ray.dy,dz:ray.dz*ca-ray.dx*sa};
 const box=(x,y,z,w,h,d)=>intersect(r,x,y,z,w,h,d,limit);
 let body=bike?min(box(0,.68,0,.295,.29,.77),c.ai?box(0,1.29,0,.3,.56,.43):Infinity):
  min(box(0,.67,0,1.05,.331,2.42),box(0,c.type==='suv'?1.37:1.16,.16,.86,c.type==='suv'?.47:.255,c.type==='suv'?1.59:1.12),box(0,.32,0,.81,.1,2.17));
 let len=Infinity,index=-1;
 const extra=assist?min(.10,.004*dist(c,ray))+.035:.012;
 for(let i=0;i<c.flat.length;i++){
  const [u,v]=wheels(c)[i],rad=(bike?.355:.398)-c.flat[i]*.11,half=bike?.123:.142;
  const d=box(u,rad,v,half+extra,rad+extra,rad+extra);
  if(d<len&&d<=body+(bike?.16:.27)){len=d;index=i}
 }
 return index>=0?{length:len,index}:{length:body,index:-1}
}
function shower(g,c,i){
 const o=wheelPosition(c,i),a=c.a,sa=sin(a),ca=cos(a),speed=abs(c.v);
 if(o.y>.58||dist(g.pos(),c)>82)return;
 const random=Math.random;
 for(let j=0;j<3&&g.sparks.length<108;j++){
  const u=(random()-.5)*4.5,s=(1+random()*min(6,speed*.32))*sign(c.v);
  g.sparks.push({x:o.x,z:o.z,y:.084,dx:u*ca-s*sa,dz:u*sa+s*ca,dy:.76+random()*2.65,life:.16+random()*.19})
 }
}
export function updateSparks(g,dt){
 let n=0;
 for(const s of g.sparks){
  s.life-=dt;s.dy-=18*dt;s.y+=s.dy*dt;s.x+=s.dx*dt;s.z+=s.dz*dt;
  if(s.life>0&&s.y>.039)g.sparks[n++]=s
 }
 g.sparks.length=n
}
// The first loss of grip is a kick. The remaining drag and pull last until repair.
export function slip(g,c,dt,player=false){
 if(!c.broken||!c.active)return;
 const bike=isBike(c),speed=abs(c.v);
 for(let i=0;i<c.flat.length;i++)if(c.flat[i]>0)c.flat[i]=min(1,c.flat[i]+dt*2.7);
 c.sparking=speed>1.45&&c.y<=.065;
 if(!c.sparking){c.skid=0;return}
 if(c.kickPending&&speed>2.45){c.skidTime=.93;c.kickPending=false}
 c.skidTime=max(0,c.skidTime-dt);
 const kick=Math.sin(c.skidTime/.93*Math.PI),grip=min(1,speed/8),q=c.broken;
 const force=(.089+kick*.83+q*.044)*c.pull;
 c.skid=clamp(-c.v*(force*.63+(c.steer||0)*q*.136),-12,12);
 c.v*=Math.exp(-dt*(bike?.53:.32)*q);
 if(player||c.type==='patrol')c.a+=dt*grip*force*sign(c.v);
 else{
  const a=atanDiff(c.a,c.heading);
  c.a+=dt*(a*4+force*grip*1.44);
  // Traffic eases back toward its lane after sliding.
  if(!bike){
   c.x+=(sin(c.heading)-sin(c.a))*c.v*dt;
   c.z+=(cos(c.a)-cos(c.heading))*c.v*dt
  }
 }
 c.x+=dt*cos(c.a)*c.skid;c.z+=dt*sin(c.a)*c.skid;
 if(bike)c.tilt+=(-force*grip*.61-c.tilt)*min(1,dt*6);
 c.scrape-=dt;
 if(c.scrape<=0){
  c.scrape=.047;
  c.flat.forEach((v,i)=>{if(v>.35)shower(g,c,i)})
 }
}
const atanDiff=(a,b)=>Math.atan2(sin(b-a),cos(b-a));
export function sheltered(p){
 if(boat(p)||p.y>.6||abs(p.x-nearX(p.x))<11||abs(p.z-nearZ(p.z))<11)return false;
 // A wall, inner courtyard or narrow lane provides cover. Open roads and sea do not.
 for(const b of houses){
  const dx=max(0,abs(b.x-p.x)-b.w*.5),dz=max(0,abs(b.z-p.z)-b.d*.5);
  if(dx*dx+dz*dz<121)return true
 }
 return false
}
