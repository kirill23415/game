// Tower security uses simulation time, so the pause menu also stops the countdown.
import {dist,nearX} from '../south/world.js';
export const response=60,search=12;
export const huts=[{x:9,z:-13,face:1},{x:-12,z:12,face:-1}];
export const scanners=[
 {x:-12,z:-6,a:Math.PI/2,r:15},
 {x:15,z:1,a:-Math.PI/2,r:14},
 {x:-4,z:14,a:0,r:8}
];
export const halfAngle=.55;
export const angle=(s,t)=>s.a+.38*Math.sin(t*.98+s.z);
export function senses(z,p){
 const b=z.b;
 return scanners.some(s=>{
  const x=p.x-b.x-s.x,y=p.z-b.z-s.z,a=angle(s,z.time),r=Math.hypot(x,y);
  return r<=s.r&&x*Math.sin(a)-y*Math.cos(a)>=r*Math.cos(halfAngle)
 })
}
export function beginEast(g){
 const z=g.zone;
 if(!g.eastAlert){
  g.clearHeat();g.heat=5;g.eastAlert={due:null};
  g.note('Башня Восток · 5 звёзд розыска')
 }
 z.walkout=true
}
export function eastStatus(g){
 const a=g.eastAlert;
 if(!a)return g.zone?.secured?'Поиск завершён':'';
 if(a.due===null)return 'Датчики активны';
 const left=Math.ceil(a.due-g.time-1e-7);
 if(left<=0)return 'Обыск · '+Math.max(0,left+search)+' с';
 return 'Полиция · '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
}
function arrive(g,z){
 const b=z.b;
 g.cops.slice(0,2).forEach((c,i)=>{
  const j=i?1:-1;
  Object.assign(c,{active:true,x:nearX(b.x)+3*j,z:b.z+4*j,v:0,a:i?0:Math.PI,life:100})
 });
 z.guard={x:b.x-4,z:b.z+2-b.d*.15,y:b.h+.48,v:3.2,a:0};
 g.on('siren')
}
export function security(g,dt,moved,arrest){
 const z=g.zone,a=g.eastAlert;
 if(!a)return;
 if(a.due===null){
  if(z.kind==='roof'&&moved&&senses(z,g.foot)){
   a.due=g.time+response;g.on('sensor');g.note('Датчик сработал! До приезда полиции 60 секунд')
  }
  return
 }
 const elapsed=g.time-a.due;
 if(elapsed< -1e-7){
  const left=Math.ceil(-elapsed);
  if(left<=5&&a.beep!==left){a.beep=left;g.on('click')}
  return
 }
 if(!z.guard)arrive(g,z);
 if(!z.hideout){
  g.eastAlert=null;arrest();return
 }
 if(elapsed>=search-1e-7){
  z.guard=null;z.secured=true;g.clearHeat();
  g.note('Патруль ушёл. Можно выходить');g.on('pass');return
 }
 // Sweep past both lookout windows, then walk back to the stairwell.
 const h=z.guard,b=z.b,j=z.hideout;
 const path=j.face>0?[[-4,-3],[-4,-8],[4,-8],[9,-8],[12,-7],[9,-6],[4,-8],[-4,-8],[-4,-3]]:[[-4,-3],[-9,-4],[-13,-3],[-13,8],[-7,8],[-12,8],[-13,-3]];
 const f=Math.max(0,elapsed/search)*(path.length-1),i=Math.min(path.length-2,Math.floor(f));
 const [x,y]=path[i],dx=path[i+1][0]-x,dy=path[i+1][1]-y;
 h.x=b.x+x+dx*(f-i);h.z=b.z+y+dy*(f-i);h.a=Math.atan2(dx,-dy);
 h.v=Math.hypot(dx,dy)*(path.length-1)/search
}
export function nearestHut(g){
 const pos=g.foot;
 return g.zone.stops.filter(d=>d.op==='hide').sort((a,b)=>dist(a,pos)-dist(b,pos))[0]
}
