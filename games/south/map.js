import {xs,zs,nearX,nearZ,blocks,houses,tapes,ramps,dist,route} from './world.js';
import {shops} from './story.js';
const tau=Math.PI*2;
export function chart(canvas,g,big,yaw){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,p=g.pos(),s=big?w/1000:w/(g.ride?274:154);
 c.fillStyle='#063c55';c.fillRect(0,0,w,h);
 c.save();c.translate(w/2,h/2);
 if(!big)c.rotate(-yaw);
 c.scale(s,s);
 if(!big)c.translate(-p.x,-p.z);
 const rect=(x,z,w,h,color)=>{c.fillStyle=color;c.fillRect(x-w/2,z-h/2,w,h)};
 const dot=(a,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(a.x,a.z,r/s,0,tau);c.fill()};
 const pin=(a,text,size,color)=>{c.save();c.translate(a.x,a.z);if(!big)c.rotate(yaw);c.font='bold '+size/s+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(text,0,0);c.restore()};
 rect(12,0,910,770,'#14253c');rect(447,0,35,770,'#755576');
 for(const b of blocks)if(b.park)rect(b.x,b.z,92,92,'#0c5663');
 for(const b of houses)rect(b.x,b.z,b.w,b.d,'#071228');
 for(const x of xs)rect(x,0,19,740,'#386584');
 for(const z of zs)rect(0,z,860,19,'#386584');
 if(big)for(let [x,z,n] of [[-360,-310,'ПОРТ'],[420,62,'КОРАЛ'],[-4,-70,'СИТИ'],[-105,282,'ЛАС-ПАЛЬМАС']])pin({x,z},n,23,'#fff2da');
 tapes.forEach((v,i)=>{if(!g.got.includes(i))pin(v,'◆',big?23:18,'#ff48af')});
 for(let a of shops){dot(a,big?14:12,'#18b6ac');pin(a,'+',big?25:21,'white')}
 for(let r of ramps)pin(r,'»',big?32:28,'#ffc590');
 // Draw bike wheels and the frame upright at every zoom level.
 for(const b of g.bikes){
  if(b===g.ride||(big&&b.ai)||(!big&&dist(p,b)>w/(2*s)))continue;
  c.save();c.translate(b.x,b.z);if(!big)c.rotate(yaw);
  c.scale((big?1.38:1.08)/s,(big?1.38:1.08)/s);
  c.beginPath();c.arc(0,0,15,0,tau);c.fillStyle='#061327';c.fill();
  c.strokeStyle=b.owned?'#ffe483':'#2cfff2';c.lineWidth=2.3;c.lineJoin='round';
  for(let j of [-7,7]){c.beginPath();c.arc(j,3,3.85,0,tau);c.stroke()}
  c.beginPath();c.moveTo(-7,3);c.lineTo(-2,-3);c.lineTo(4,-3);c.lineTo(7,3);c.lineTo(3,-7);c.lineTo(0,-7);c.moveTo(-10,-4);c.lineTo(-5,-4);c.lineTo(0,2);c.lineTo(4,-3);c.stroke();c.restore()
 }
 if(!g.ride&&g.lastCar&&g.lastCar!==g.goal){dot(g.lastCar,10,'#31c1fb');pin(g.lastCar,'F',16,'white')}
 if(g.goal){
  let list=route(p,g.goal);c.beginPath();for(const a of list)c.lineTo(a.x,a.z);
  c.lineJoin='round';c.lineWidth=(big?10:9)/s;c.strokeStyle='#443451';c.stroke();c.lineWidth=(big?6:5)/s;c.strokeStyle='#ffe83a';c.stroke();
  dot(g.goal,big?14:11,'#ffe83a');dot(g.goal,5,'#593428');
  if(!big){
   let d=dist(p,g.goal),r=(w/2-25)/s;
   if(d>r)dot({x:p.x+(g.goal.x-p.x)*r/d,z:p.z+(g.goal.z-p.z)*r/d},11,'#ffda5b')
  }
 }
 for(const v of g.cops)if(v.active){dot(v,11,'white');dot(v,8,'#ff3759')}
 c.translate(p.x,p.z);c.rotate(g.ride?p.a:yaw);c.scale(1/s,1/s);
 c.beginPath();c.moveTo(0,-21);c.lineTo(14,16);c.lineTo(0,10);c.lineTo(-14,16);c.closePath();c.strokeStyle='#332641';c.lineWidth=6;c.stroke();c.fillStyle='#fff';c.fill();c.restore()
}
