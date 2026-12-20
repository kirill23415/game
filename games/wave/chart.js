import {islands,ramps,crates,route,dist,PI} from './ocean.js';
export function chart(canvas,g,big){
 const c=canvas.getContext('2d'),w=canvas.width,p=g.boat,q=g.target(),s=w/(big?2240:360);
 c.fillStyle='#053950';c.fillRect(0,0,w,w);c.save();c.translate(w/2,w/2);
 if(!big)c.rotate(-p.a);
 c.scale(s,s);
 if(!big)c.translate(-p.x,-p.z);
 c.lineWidth=1/s;c.strokeStyle='#8bfff51f';c.beginPath();
 for(let i=-1100;i<=1100;i+=100){c.moveTo(-1120,i);c.lineTo(1120,i);c.moveTo(i,-1120);c.lineTo(i,1120)}
 c.stroke();
 function dot(o,r,col){c.beginPath();c.arc(o.x,o.z,r,0,PI*2);c.fillStyle=col;c.fill()}
 function label(o,text,color,size){
  c.save();c.translate(o.x,o.z);if(!big)c.rotate(p.a);
  c.font='bold '+size/s+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;
  c.shadowBlur=4;c.shadowColor='#011d2b';c.fillText(text,0,0);c.restore()
 }
 for(const a of islands){
  if(!big&&dist(p,a)>270+a.r)continue;
  dot(a,a.r+12,'#095b6c');dot(a,a.r,'#e1c386');dot(a,a.r*.85,a.kind==='rock'?'#546273':'#378071')
 }
 if(big){
  label({x:-450,z:883},'БЕЛЫЙ МЫС','#cdf1ff',25);
  label({x:304,z:3},'ДОК','#cdf1ff',22);
  label({x:237,z:-1015},'МАЯК','#cdf1ff',22);
  label({x:0,z:1018},'ШЛЮЗ','#cdf1ff',22)
 }
 for(const r of ramps)label(r,'»','#75fff3',big?36:27);
 crates.forEach((o,i)=>{if(!g.got.has(i)){dot(o,(big?13:10)/s,'#ed7f27');label(o,'+','#fff',big?21:17)}});
 if(!g.free&&g.ch>=3){
  c.beginPath();c.moveTo(p.x,p.z);for(let o of route.slice(g.stage))if(o.ch===g.ch)c.lineTo(o.x,o.z);
  c.lineWidth=3/s;c.strokeStyle='#ffe88c88';c.stroke();
  for(let o of route.slice(g.stage))if(o.ch===g.ch)dot(o,6/s,'#ffcf3a')
 }
 if(g.wave!==null){
  c.fillStyle='#ff5c556b';c.fillRect(-1120,-1120,2240,1120+g.wave);
  c.fillStyle='#fff';c.fillRect(-1120,g.wave,2240,5/s)
 }
 if(q){
  c.strokeStyle='#ffdd46';c.lineWidth=3.6/s;c.setLineDash([9/s,7/s]);
  c.beginPath();c.moveTo(p.x,p.z);c.lineTo(q.x,q.z);c.stroke();c.setLineDash([]);
  const f=big?1:Math.min(1,156/Math.max(.1,dist(p,q))),target={x:p.x+(q.x-p.x)*f,z:p.z+(q.z-p.z)*f};
  dot(target,15/s,'#ffe065');dot(target,7/s,'#844200')
 }
 c.translate(p.x,p.z);c.rotate(p.a);c.scale(1/s,1/s);c.beginPath();c.moveTo(0,-22);c.lineTo(15,16);c.lineTo(0,11);c.lineTo(-15,16);c.closePath();
 c.strokeStyle='#053246';c.lineWidth=5;c.stroke();c.fillStyle='white';c.fill();c.restore()
}
