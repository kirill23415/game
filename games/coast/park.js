// Geometry, ride timing and passengers shared by both renderers. Units are metres.
import {dist,clamp,resolve} from '../south/world.js';
const {sin,cos,PI,atan2,hypot,min,max}=Math;
const cycle=2*PI, step=PI/12, wrap=(x,n)=>(x%n+n)%n;
const shortest=(a,b)=>atan2(sin(b-a),cos(b-a));
export const deck=1.28;
export const stations=[
 {x:494.65,z:195.1,a:.41,name:'Колесо обозрения'},
 {x:489.3,z:116,a:PI/2,name:'Американские горки'}
];
export const onPier=p=>p.x>=458&&p.x<=508&&p.z>=92&&p.z<=215.5;
export const pierFloor=p=>onPier(p)?clamp((p.x-458)/7,0,1)*deck:0;
export const gates=[ [92,131,502],[131,168.5,479],[168.5,215.5,508] ];
export function walkPier(p,last){
 if(p.x<458||!onPier(p)&&!onPier(last)){resolve(p,.39);return}
 if(last.x>465&&last.z>=92&&last.z<=215.5)p.z=clamp(p.z,92.6,214.9);
 if(!onPier(p)){resolve(p,.39);return}
 if(p.x>458.1){
  if(p.x>465)p.z=clamp(p.z,92.6,214.9);
  if(last.x>478.5&&p.z>130.4&&p.z<169.1)p.z=last.z;
  const zone=gates.find(([a,b])=>p.z>=a&&p.z<=b);
  if(zone)p.x=min(p.x,zone[2]-.6);
  if(p.z<130.5&&p.x>490.4)p.x=490.4;
  if(p.z>169&&p.x>496.4)p.x=496.4
 }
 // The supports and kiosks leave a continuous pedestrian lane along the water.
 for(const [x,z,r] of [[481.6,190.1,1.05],[484.7,182.8,1.05],[473,175,1.52],[474,102,1.52]]){
  const d=hypot(p.x-x,p.z-z);if(d>0&&d<r){p.x=x+(p.x-x)*r/d;p.z=z+(p.z-z)*r/d}
 }
}
export function buoyBarrier(c){
 for(const [lo,hi,end] of gates){
  if(c.x>=end+3||c.z<=lo-3||c.z>=hi+3)continue;
  if(end+3-c.x<min(c.z-lo+3,hi+3-c.z))c.x=end+3;
  else c.z=c.z<(lo+hi)/2?lo-3:hi+3;
  c.v*=-.35
 }
}
export function cabin(i,phase){
 const theta=i*step+phase,r=25*cos(theta);
 return {x:496+r*cos(.41),y:deck+25+25*sin(theta),z:192+r*sin(.41),a:.41,pitch:0,bank:0}
}
// Construct an arc length table once, so the train speed does not depend on knot spacing.
const knots=[[492,1.7,116],[492,1.7,100],[492,10,79],[492,35,48],[492,40,35],[498,39,20],[512,31,15],[526,11,19],[543,5,31],[562,12,41],[578,23,54],[580,24,75],[568,21,90],[552,16,89],[542,8,72],[529,5,57],[513,12,58],[508,18,77],[518,15,93],[537,6,107],[543,9,123],[533,14,138],[512,10,141],[496,4,135],[492,1.7,125]];
const samples=[];
for(let j=0;j<knots.length*36;j++){
 const n=Math.floor(j/36),t=j/36-n;
 const [x,y,z]=knots[n].map((b,i)=>{
  const at=k=>knots[wrap(k,knots.length)][i],a=at(n-1),c=at(n+1),d=at(n+2);
  return b+.5*t*((c-a)+t*(2*a-5*b+4*c-d+t*(3*b-a-3*c+d)))
 });
 const prev=samples[j-1],s=prev?prev.s+hypot(x-prev.x,y-prev.y,z-prev.z):0;
 samples.push({x,y,z,s})
}
const last=samples.at(-1);
export const length=last.s+hypot(last.x-492,last.y-1.7,last.z-116);
samples.push({...samples[0],s:length});
function pointAt(distance){
 const s=wrap(distance,length);
 let lo=0,hi=samples.length-1;
 while(hi-lo>1){const k=(lo+hi)>>1;if(samples[k].s>s)hi=k;else lo=k}
 const a=samples[lo],b=samples[hi],t=(s-a.s)/(b.s-a.s);
 return {x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y),z:a.z+t*(b.z-a.z)}
}
export function track(s){
 const p=pointAt(s),l=pointAt(s-1),r=pointAt(s+1);
 const a=atan2(r.x-l.x,l.z-r.z),pitch=atan2(l.y-r.y,dist(l,r));
 const u=pointAt(s-6),v=pointAt(s+6);
 const bank=clamp(shortest(atan2(p.x-u.x,u.z-p.z),atan2(v.x-p.x,p.z-v.z))*.98,-.83,.83);
 return {...p,a,pitch,bank}
}
// Offset in the track's banked reference frame. Positive forward follows the train.
export function offset(p,right,up,forward=0){
 const y=cos(p.bank)*up-sin(p.bank)*right,x=cos(p.bank)*right+sin(p.bank)*up;
 const f=cos(p.pitch)*forward+sin(p.pitch)*y;
 return {x:p.x+cos(p.a)*x+sin(p.a)*f,y:p.y+cos(p.pitch)*y-sin(p.pitch)*forward,z:p.z+sin(p.a)*x-cos(p.a)*f}
}
export function initPark(g){
 g.wheel=0;g.trip=null;g.train=0;
 g.visitors=Array.from({length:10},(_,i)=>({
  id:i,x:469,z:187,y:deck,a:0,v:0,index:(i*3)%path.length,seat:null,wait:0,speed:1.25+i%4*.19,
  pod:i<3?[0,6,12][i]:-1
 }));
 g.visitors.forEach(h=>{
  const [x,z]=path[h.index];h.x=x;h.z=z;
 });
 visitors(g,0)
}
const path=[[493.1,196.8],[490,200],[481,205],[470,201],[464.9,191],[473,185],[470,168],[471,145],[472,121],[480,117],[487,116],[478,124],[475,139],[475,161],[476,180],[485,194],[490,196]];
function visitors(g,dt){
 for(const h of g.visitors){
  if(h.id===8||h.id===9){
   const r=track(g.train-2.85*(h.id-7));
   Object.assign(h,offset(r,0,.27),{v:0,a:r.a,seat:'train',pitch:r.pitch,bank:r.bank});continue
  }
  if(h.pod>=0){
   const c=cabin(h.pod,g.wheel);
   Object.assign(h,c,{v:0,seat:'wheel'});
   if(c.y<deck+.014&&h.wait<=0){
    Object.assign(h,{x:495.91,z:195.65,seat:null,pod:-1,index:1,y:deck,wait:.25})
   }
   h.wait=max(0,h.wait-dt);
   continue
  }
  if(h.wait>0){h.wait-=dt;h.v=0;continue}
  const [x,z]=path[h.index],dx=x-h.x,dz=z-h.z,d=hypot(dx,dz);
  if(d<.17){
   if(h.index===0){
    const id=wrap(Math.round((-PI/2-g.wheel)/step),24);
    if(g.trip?.pod!==id&&!g.visitors.some(o=>o.pod===id)&&cabin(id,g.wheel).y<deck+.05){
     h.pod=id;h.wait=2;continue
    }
    h.v=0;continue
   }
   if(h.index===10||h.index===2)h.wait=1.45;
   h.index=h.index===5&&h.id%2===0?15:(h.index+1)%path.length;continue
  }
  h.a=atan2(dx,-dz);h.v=h.speed;h.x+=dx/d*dt*h.v;h.z+=dz/d*dt*h.v;h.y=h.floor=pierFloor(h)
 }
}
export function nearby(g){
 if(g.ride||g.trip||!onPier(g.foot))return -1;
 return stations.findIndex(o=>dist(o,g.foot)<4.35)
}
export function beginRide(g,id){
 if(g.trip||g.ride||id<0||id>1)return;
 if(g.heat){g.note('Сначала уйди от погони');return}
 g.cancel();g.goal=null;g.aim=false;g.reloading=0;g.shotQueued=false;
 const pod=wrap(Math.round((-PI/2-g.wheel)/step),24);
 const trip=g.trip={id,pod:id===0?pod:-1,oldGun:g.armed,progress:0,elapsed:0,speed:0,paused:false,outside:false,look:0,tilt:0};
 if(!id){
  const angle=pod*step+g.wheel;
  g.wheel+=shortest(angle,-PI/2);trip.start=g.wheel;
  const rider=g.visitors.find(h=>h.pod===pod);
  if(rider)Object.assign(rider,{pod:-1,x:494,z:195,y:deck,seat:null,index:1,wait:.6})
 }
 g.armed=false;g.train=0;g.on('door');g.on('boarding',id);
 g.note(id?'Держись крепче!':'Вращай камеру и смотри по сторонам');
 setPassenger(g)
}
function setPassenger(g){
 const r=g.trip,p=r.id?track(g.train):cabin(r.pod,g.wheel);
 r.pose=p;
 Object.assign(g.foot,p,r.id?offset(p,0,.27):{},{vy:0,v:0,armed:0,raised:false,seat:r.id?'train':'wheel'})
}
export function leaveRide(g,quiet=false){
 if(!g.trip)return;
 const r=g.trip,s=stations[r.id];g.armed=r.oldGun;g.trip=null;g.train=0;
 Object.assign(g.foot,{x:s.x,z:s.z,y:deck,floor:deck,vy:0,v:0,a:s.a,pitch:0,bank:0,seat:null,armed:g.armed?g.gun+1:0});
 if(!quiet){g.on('door');g.on('camera',s.a)}
}
export function tickPark(g,dt){
 const r=g.trip;
 if(!r||r.id===1)g.wheel+=.132*dt;
 if(r){
  r.elapsed+=dt;
  if(r.id===0){
   const t=r.elapsed;
   // A short, smooth pause at the very top for the skyline view.
   const segment=t<19?t:t<25?19:t-6;
   const f=clamp(segment/19,0,2),half=f<1?0:1,k=f-half;
   const travel=half+k-sin(cycle*k)/cycle*.59;
   r.progress=travel/2;g.wheel=r.start+travel*PI;
   if(t>=19&&t<25&&!r.paused){r.paused=true;g.note('Вершина · 51 м над морем')}
  }else{
   const y=r.pose.y,remain=length-g.train;
   let target=g.train<91?8.7:min(31,Math.sqrt(max(81,81+18.9*(40-y))));
   if(remain<64)target=min(target,3+remain*.26);
   r.speed+=clamp(target-r.speed,-13*dt,9*dt);
   g.train=min(length,g.train+r.speed*dt);r.progress=g.train/length
  }
  setPassenger(g);
  if(r.progress>=1){leaveRide(g);g.note('Круг завершён!')}
 }
 visitors(g,dt)
}
export function rideCamera(g){
 const r=g.trip,p=r.pose;
 if(!r.id){
  const a=-2.12+r.look,pitch=clamp(.32+r.tilt,-1.18,1.34);
  if(r.outside){
   const yaw=.26+r.look;
   return {x:p.x-8.6*sin(yaw),y:p.y+1.68,z:p.z+8.6*cos(yaw),a:yaw,pitch:.082+r.tilt*.5,roll:0,fov:64}
  }
  return {...offset(p,.05,1.53,-.58),a,pitch,roll:0,fov:76}
 }
 const q=track(g.train+2.8),a=p.a+shortest(p.a,q.a)*.54+r.look;
 const pitch=clamp((p.pitch+q.pitch)*.5+r.tilt+.085,-1.33,1.42);
 if(r.outside){
  const tail=track(g.train-10.6);
  return {...offset(tail,0,3.4),a:atan2(p.x-tail.x,tail.z-p.z)+r.look,pitch:atan2(tail.y+2.1-p.y,dist(tail,p))+r.tilt,roll:-p.bank*.36,fov:76}
 }
 return {...offset(p,0,1.62,.12),a,pitch,roll:-p.bank*.88,fov:76+r.speed*.35}
}
