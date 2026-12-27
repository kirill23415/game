import {clamp} from '../south/world.js';
import {isBike} from '../south/bikes.js';
import {belt,land,local} from './road.js';
const {sin,cos,min,max}=Math;
const ease=v=>v*v*(3-2*v);
export function stopFiring(g){
 g.shotQueued=false;g.weaponHold=0;g.focus=0;
 if(g.ride)Object.assign(g.ride,{lean:0,glass:0,opening:0,armed:0,driver:false})
}
export function driveBy(g,keys,cam,dt){
 const c=g.ride;
 if(!land(c))return;
 const bike=isBike(c),fire=keys.has('Fire'),aim=g.aim;
 if((fire||aim)&&!g.armed)g.battle.equip(g.gun);
 if(fire&&!g.reloading&&!g.next)g.shotQueued=true;
 if(!g.armed){g.weaponHold=0;g.shotQueued=false}
 g.weaponHold=max(0,g.weaponHold-dt);
 if(aim||fire||g.shotQueued||g.reloading)g.weaponHold=.88;
 const want=g.weaponHold>0;
 if(want&&!c.opening){
  const follow=cam.delay<=0||Math.abs(cam.pitch-.217)<.003&&Math.abs(Math.sin((cam.yaw-c.a)*.5))<.035;
  c.arc=!bike&&follow;
  if(follow){cam.delay=0;cam.pitch=.021}
  if(!bike)g.on('window')
 }
 c.opening=clamp(c.opening+dt*(want?1:-1.28),0,bike?.18:1.12);
 c.glass=bike?0:ease(min(1,c.opening/.64));
 c.lean=bike?ease(c.opening/.18):ease(clamp((c.opening-.64)/.48,0,1));
 g.focus=ease(min(1,c.opening/(bike?.18:.71)));
 c.armed=c.lean>.05?g.gun+1:0;
 c.aimYaw=cam.yaw;c.aimPitch=cam.pitch;c.kick=g.flash;c.loading=g.reloading>0;
 if(g.shotQueued&&cam.ray&&(bike?c.lean>.55:c.lean>=.99)){
  g.shotQueued=false;g.battle.fire(cam.ray)
 }
}
export function firePoint(c,ray){
 const bike=isBike(c),p=local(c,bike?(sin(ray.a-c.a)<-.24?-.24:.24):-1.25,bike?1.4+.64*c.lift:belt(c)+.39,bike?-.16:.02);
 return {x:p.x+.63*ray.dx,y:p.y+.63*ray.dy,z:p.z+.63*ray.dz}
}
export function focusPoint(c,a,f){
 const bike=isBike(c),p=local(c,bike?0:-1.21,0,0),side=bike?.56:-.53;
 return {x:(p.x-c.x+cos(a)*side)*f,z:(p.z-c.z+sin(a)*side)*f,y:bike?1.43+c.lift*.55:belt(c)+.44}
}
