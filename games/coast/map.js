import {scanners,angle,halfAngle} from './east.js';
import {entries,closed} from './access.js';
import {plan} from './plan.js';
import {stations,onPier,track,length,gates} from './park.js';
const rails=Array.from({length:86},(_,i)=>track(length*i/85));
import {xs,zs,houses,blocks,ramps,dist,route,clamp,resolve} from '../south/world.js';
import {places,bags,boat,races} from './places.js';
const palette={east:['В','#ff815f'],tower:['↑','#70ffe5'],wheel:['К','#ffc253'],coaster:['Г','#ff9068'],range:['◎','#ffca50'],gang:['!','#ff7667'],sprint:['1','#69efdd'],circuit:['2','#69efdd'],dock:['≈','#59bafa'],shop:['+','#69efdd'],park:['P','#bbe688'],home:['♦','#eef6ff'],jump:['»','#ffa54c']};
const bigScale=(canvas,g)=>boat(g.ride)?Math.min(canvas.width/1450,canvas.height/1290):Math.min(canvas.width/1040,canvas.height/910);
export function mark(canvas,e,g){
 const b=canvas.getBoundingClientRect(),r=Math.min(b.width/canvas.width,b.height/canvas.height)*bigScale(canvas,g);
 let p={x:(boat(g.ride)?216:24)+(e.clientX-b.x-b.width/2)/r,z:(e.clientY-b.y-b.height/2)/r};
 if(p.x< -485||p.x>929||Math.abs(p.z)>665)return;
 if(!boat(g.ride)){
  const station=stations.find(o=>dist(o,p)<19);
  if(station){g.cancel();g.goal={x:station.x,z:station.z};return true}
  if(p.x>482||Math.abs(p.z)>420){g.note('До моря на катере  ·  Гараж');return}
  resolve(p,1.88)
 }else{p.x=clamp(p.x,477,890);p.z=clamp(p.z,-617,617);for(const [lo,hi,x] of gates)if(p.z>lo-3&&p.z<hi+3)p.x=Math.max(p.x,x+5)}
 g.cancel();g.goal=p;return true
}
export function chart(canvas,g,big,yaw){
 if(closed(g))return plan(canvas,g,yaw);
 if(g.zone?.kind==='roof'&&g.zone.b.east){
  const z=g.zone,c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,k=Math.min(w,h)/56,p=g.foot,b=z.b;
  c.fillStyle='#0d2133';c.fillRect(0,0,w,h);
  c.save();c.translate(w/2,h/2);c.scale(k,k);
  c.fillStyle='#40546c';c.fillRect(-b.w/2,-b.d/2,b.w,b.d);
  for(const [x,y,a,d] of z.layout.blocks){
   c.fillStyle='#15283c';c.fillRect(x-a/2,y-d/2,a,d)
  }
  if(!z.secured)for(const s of scanners){
   const a=angle(s,z.time)-Math.PI/2;
   c.fillStyle='#ff564b80';c.beginPath();c.moveTo(s.x,s.z);
   c.arc(s.x,s.z,s.r,a-halfAngle,a+halfAngle);c.fill()
  }
  for(const d of z.stops){
   c.fillStyle=d.hut?'#54ffc3':'#ffcb58';c.beginPath();c.arc(d.x-b.x,d.z-b.z,1.5,0,7);c.fill()
  }
  if(z.guard){c.fillStyle='#ff3434';c.fillRect(z.guard.x-b.x-1,z.guard.z-b.z-1,2,2)}
  c.translate(p.x-b.x,p.z-b.z);c.rotate(yaw);c.fillStyle='white';c.beginPath();
  c.moveTo(0,-2.44);c.lineTo(1.55,1.38);c.lineTo(0,.7);c.lineTo(-1.55,1.38);c.fill();c.restore();return
 }
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height,p=g.pos(),water=boat(g.ride),s=big?bigScale(canvas,g):w/(water?425:g.ride?267:164);
 ctx.fillStyle='#18556c';ctx.fillRect(0,0,w,h);ctx.save();ctx.translate(w/2,h/2);
 if(!big)ctx.rotate(-yaw);
 ctx.scale(s,s);
 if(!big)ctx.translate(-p.x,-p.z);else ctx.translate(water?-216:-24,0);
 const rect=(x,z,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x-w/2,z-h/2,w,h)};
 const circle=(a,r,c)=>{ctx.beginPath();ctx.arc(a.x,a.z,r/s,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()};
 const pin=(a,label,size,c)=>{
  ctx.save();ctx.translate(a.x,a.z);if(!big)ctx.rotate(yaw);
  ctx.font='bold '+size/s+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=c;ctx.fillText(label,0,0);ctx.restore()
 };
 const path=(list,col,line)=>{
  ctx.lineWidth=line/s;ctx.lineJoin='round';ctx.beginPath();for(const v of list)ctx.lineTo(v.x,v.z);ctx.strokeStyle=col;ctx.stroke()
 };
 const near=a=>big||dist(p,a)<w*.74/s;
 rect(-540,0,2000,1850,'#172536');rect(467,0,29,805,'#418794');
 rect(11,0,912,772,'#3c5664');rect(447,0,35,770,'#cdaa74');for(const [a,b,x] of gates)rect((458+x)/2,(a+b)/2,x-458,b-a,'#947459');
 if(big||p.x>230)path(rails,'#f68256',3);rect(468,313,26,23,'#947459');
 for(const b of blocks)if(b.park)rect(b.x,b.z,96,96,'#24775d');
 for(const b of houses)if(near(b))rect(b.x,b.z,b.w,b.d,'#1b2a3b');
 for(const x of xs)rect(x,0,19,740,'#a7b4bc');
 for(const z of zs)rect(0,z,860,19,'#a7b4bc');
 if(big){
  for(const [x,z,name] of [[-335,-420,'ПОРТ'],[-12,-420,'СЕВЕРНЫЕ ХОЛМЫ'],[351,-420,'БУЛЬВАР'],[600,526,'МОРЕ'],[-100,424,'ПАЛЬМОВАЯ ДОЛИНА']])pin({x,z},name,24,'#9fc3cd');
  if(water)for(const v of races[2])circle(v,6,'#76b6ca')
 }
 for(const a of ramps)if(near(a))pin(a,'»',big?38:29,'#ffb435');
 if(g.goal){
  const list=water||g.race?[p,g.goal]:onPier(g.goal)?
   (onPier(p)?[p,{x:470,z:p.z},{x:470,z:g.goal.z}]:route(p,{x:456,z:g.goal.z})).concat(g.goal):route(p,g.goal);
  path(list,'#57364b',big?10:12);path(list,'#ffda49',big?6:7)
 }
 if(!big&&!water)for(const v of entries)if(near(v))circle(v,5,'#5cffcf');
 for(const o of places)if(near(o)){
  const [label,col]=palette[o.kind];
  circle(o,big?19:16,'#0c2432');circle(o,big?16:13,col);pin(o,label,big?27:24,'#0d2530')
 }
 bags.forEach((v,i)=>{if(near(v)&&!g.got.includes(i)){circle(v,14,'#164139');pin(v,'$',22,'#86ffb0')}});
 if(!g.ride&&!big)for(const c of g.cars)if(c.active&&!c.ai&&near(c)){circle(c,9,'#0e3140');circle(c,6,c.owned?'#ffb548':'#60e4eb')}
 for(const c of g.cops)if(c.active&&near(c)){circle(c,11,'white');circle(c,8,Math.sin(g.time*9)>0?'#ff3152':'#297cfe')}
 for(const m of g.enemies)if(m.hp>0&&m.active&&near(m)&&dist(m,p)<74)circle(m,7,m.cop?'#4e89ff':'#ff452c');
 if(g.goal){
  const d=dist(p,g.goal),r=(w/2-18)/s;
  const dot=!big&&d>r?{x:p.x+(g.goal.x-p.x)*r/d,z:p.z+(g.goal.z-p.z)*r/d}:g.goal;
  circle(dot,13,'#ffdb59');circle(dot,6,'#652a21')
 }
 if(g.zone?.kind==='roof'){
  for(const d of g.zone.stops)circle(d,10,d.op==='ladder'?'#ffc54c':'#75ffec');
  if(g.zone.guard)circle(g.zone.guard,10,'#ff2639')
 }
 ctx.translate(p.x,p.z);ctx.rotate(g.ride?p.a:yaw);ctx.scale(1/s,1/s);
 ctx.beginPath();ctx.moveTo(0,-22);ctx.lineTo(15,16);ctx.lineTo(0,10);ctx.lineTo(-15,16);ctx.closePath();
 ctx.strokeStyle='#14202d';ctx.lineWidth=6;ctx.stroke();ctx.fillStyle='white';ctx.fill();ctx.restore()
}
