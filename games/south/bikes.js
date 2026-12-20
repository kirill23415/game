import {xs,zs,rng,dist,clamp,nearX,nearZ,resolve} from './world.js';

const {abs,cos,sin,PI}=Math;
export const isBike=c=>c?.type==='bike';
const approach=(x,y,rate,dt)=>y+(x-y)*Math.exp(-rate*dt);
const finishes=[0xffb000,0x00e5de,0xeb274e,0x8258f9,0xa8ed36,0xf4ede3];

export function settle(c){
 if(isBike(c))Object.assign(c,{lift:0,tilt:0,slide:0,pitch:0,steer:0,brake:false,drifting:false,stunt:'',metres:0,holdUntil:0})
}

// Append vehicles so indices in existing story saves stay valid.
export function populate(g,make){
 const random=rng(12761);
 g.bikes=[];
 function spawn(x,z,a,moving=false){
  const i=g.bikes.length;
  const b=make(x,z,a,finishes[i%finishes.length],'bike',moving);
  settle(b);
  if(moving){
   b.v=b.cruise=10+random()*6;
   b.wait=0;b.lastStop=null;
   b.lane=abs(cos(a))>.5?x:z
  }
  b.owner={x:x+cos(a)*1.45,z:z+sin(a)*1.45,a:a-Math.PI/2,v:0,y:0,walking:false};
  g.bikes.push(b);g.cars.push(b)
 }
 // Leave a clear approach from the beach side of the starting coupe.
 spawn(428.65,287.3,0);
 for(let i=0;i<xs.length;i++)for(let j=0;j<zs.length-1;j++){
  if((i+j)%2===0)continue;
  const chosen=random()<.5?1:-1;
  const z=zs[j]+21+random()*77;
  const side=xs[i]===420&&z>0&&z<287?-1:chosen,x=xs[i]+8.68*side;
  if(g.cars.every(c=>dist(c,{x,z})>7))spawn(x,z,side>0?0:PI)
 }
 for(let i=0;i<20;i++){
  const direction=(i%4)*PI/2,vertical=!(i%2);
  const main=vertical?xs[(i/2+3)%xs.length]:zs[((i-1)/2+1)%zs.length];
  const offset=5.52*(i%4<2?1:-1);
  for(let n=0;n<30;n++){
   const x=vertical?main+offset:random()*812-406;
   const z=vertical?random()*702-351:main+offset;
   if(dist(g.foot,{x,z})>30&&g.cars.every(c=>dist(c,{x,z})>6)){spawn(x,z,direction,true);break}
  }
 }
}

// A rider slows when a pedestrian steps across the lane and occasionally
// waits at the stop line. A stolen bike leaves traffic permanently.
export function rideTraffic(b,p,foot,dt){
 const vertical=abs(cos(b.a))>.5;
 const f=vertical?-cos(b.a):sin(b.a);
 const line=vertical?nearZ(b.z):nearX(b.x),pos=vertical?b.z:b.x;
 const gap=(line-pos)*f;
 const next=(p.x-b.x)*sin(b.a)-(p.z-b.z)*cos(b.a);
 const across=abs((p.x-b.x)*cos(b.a)+(p.z-b.z)*sin(b.a));
 const yieldToPlayer=foot&&next>-.6&&next<13&&across<3.1;
 if(b.lastStop!==line&&gap>11.2&&gap<13){
  b.lastStop=line;b.wait=2.5
 }
 b.wait=Math.max(0,b.wait-dt);
 const halt=b.wait>0||yieldToPlayer;
 b.brake=halt;
 b.v=approach(b.v,halt?0:b.cruise,halt?7.5:1.6,dt);
 if(vertical){
  b.z+=f*b.v*dt;
  b.x=approach(b.x,b.lane,1.55,dt);
  if(b.z>375)b.z=-374;if(b.z< -375)b.z=374
 }else{
  b.x+=f*b.v*dt;
  b.z=approach(b.z,b.lane,1.55,dt);
  if(b.x>437)b.x=-436;if(b.x< -437)b.x=436
 }
}

export function takeBike(c,g){
 const h=c.owner;
 if(!h)return;
 if(c.ai){
  h.x=c.x+cos(c.a)*1.18;h.z=c.z+sin(c.a)*1.18;
  h.a=c.a+PI/2;h.horizontal=abs(sin(c.a))>.5
 }
 if(!c.ai)h.a=c.a+PI/2;
 h.v=4;h.escape=1.15;h.walking=true;
 g.peds.push(h);c.owner=null;
 c.v=0;settle(c)
}

export function ownerStep(h,dt){
 if(h.escape>0){
  h.x+=sin(h.a)*h.v*dt;h.z-=cos(h.a)*h.v*dt;resolve(h,.36);h.escape-=dt;
  if(h.escape<=0){h.a=h.z<0?PI:0;h.v=1.55}
  return
 }
 // Once out of the carriageway, walk to the nearest pavement.
 if(h.horizontal){
  const walkZ=nearZ(h.z)+(h.z>=nearZ(h.z)?11.75:-11.75);
  if(abs(walkZ-h.z)>.07){h.z+=clamp(walkZ-h.z,-h.v*dt,h.v*dt);h.a=walkZ>h.z?PI:0}
  else {h.a=sin(h.a)<-.5?-PI/2:PI/2;h.x+=sin(h.a)*h.v*dt;if(abs(h.x)>425){h.x=clamp(h.x,-425,425);h.a+=PI}}
  return
 }
 const walkX=nearX(h.x)+(h.x>=nearX(h.x)?11.75:-11.75);
 if(abs(walkX-h.x)>.07){
  h.x+=clamp(walkX-h.x,-h.v*dt,h.v*dt);h.a=walkX>h.x?PI/2:-PI/2;resolve(h,.36)
 }else{
  h.a=cos(h.a)<-.5?PI:0;
  h.z-=cos(h.a)*h.v*dt;
  if(abs(h.z)>365){h.z=clamp(h.z,-365,365);h.a+=PI}
 }
}

export function ridePlayer(c,keys,dt,boost){
 const throttle=keys.has('KeyW'),brake=keys.has('KeyS'),rear=keys.has('Space');
 const dir=Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
 const speed=abs(c.v);
 const pop=(keys.has('ShiftLeft')||keys.has('ShiftRight'))&&c.v>=5.5&&!brake&&!rear;
 c.brake=rear||(brake&&c.v>0);
 c.steer=approach(c.steer,dir,10.6,dt);
 if(c.y===0){
  const slide=rear&&abs(c.steer)>.14&&c.v>5;
  const torque=brake?(c.v>0?-27:-6):throttle?(c.v<0?22:15.8*boost):0;
  c.v+=(torque-.0055*c.v*speed)*dt;
  const loss=dt*(rear?(slide?9.9:17.5):throttle||brake?.25:2.18);
  c.v=clamp(Math.sign(c.v)*Math.max(0,abs(c.v)-loss),-7,53*boost);
  if(brake&&c.v<0&&torque===-27)c.v=0;
  c.lift=approach(c.lift,pop?.69+.07*clamp(c.v/30,0,1):0,pop?4.6:7.4,dt);
  if(c.lift<.003)c.lift=0;
  const grip=clamp(c.v/5,-1,1),balance=1-c.lift*.84;
  const yaw=slide?2.55:clamp(2.38-speed*.026,1,2.32);
  c.a+=dt*grip*c.steer*yaw*balance;
  const lateral=-c.steer*c.v*(slide?.82:.038);
  c.slide=approach(c.slide,lateral,slide?6.1:5.4,dt);
  c.tilt=approach(c.tilt,clamp(c.v/11,-.31,1)*c.steer*(slide?.65:.49)*balance,8.2,dt);
  c.drifting=slide&&abs(c.slide)>2&&c.lift<.12;
 }else{
  c.lift=approach(c.lift,0,4,dt);c.drifting=false
 }
 const stunt=c.y?'':c.drifting?'Дрифт':c.lift>.19?'На заднем колесе':'';
 c.metres=stunt===c.stunt&&stunt?c.metres+Math.hypot(c.v,c.slide)*dt:0;
 c.stunt=stunt
}
