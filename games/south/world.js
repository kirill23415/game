// Coordinates are metres. Roads join at 120 m intervals.
export const xs=[-420,-300,-180,-60,60,180,300,420],zs=[-360,-240,-120,0,120,240,360];
export const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),nearX=x=>clamp(Math.round((x+420)/120)*120-420,-420,420),nearZ=z=>clamp(Math.round(z/120)*120,-360,360);
export const point=(x,z)=>({x,z});
export function rng(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
export const district=({x,z})=>x>312?'Пляж Корал':x<-240&&z<-70?'Старый порт':z>215?'Лас-Пальмас':x<-210?'Западный берег':z< -200?'Норт-Пойнт':'Сити';
export const blocks=[],houses=[],solid=[],trees=[],ramps=[point(240,120),point(-180,-62),point(-360,240),point(300,-301)],tapes=[[449,50],[126,66],[-351,172],[-431,-343],[-4,-298],[244,-179],[-212,359],[89,300],[-129,-58],[448,-285]].map(([x,z])=>point(x,z));
const rand=rng(551);
export function barrier(x,z,w,d,h){const b={x,z,w,d,h};solid.push(b);return b}
function build(x,z,w,d,h,style,face,sign=''){
 const b=barrier(x,z,w,d,h);Object.assign(b,{style,face,sign,id:houses.length});houses.push(b)
}
for(let x=-360;x<420;x+=120)for(let z=-300;z<360;z+=120){
 const park=(x===120&&z===60)||(x===-360&&z===180)||(x===0&&z===-300)||(x===240&&z===-180);
 const port=x< -240&&z< -100,city=Math.abs(x)<220&&Math.abs(z)<220;
 blocks.push({x,z,park,port});
 if(park){for(let a of [-34,-20,20,34])for(let c of [-32,-21,21,32])trees.push([x+a,z+c,rand()]);continue}
 for(let i of [-1,1])for(let j of [-1,1]){
  let u=x+i*25,v=z+j*25, style=port?'port':city&&rand()<.72?'glass':'deco',sign='';
  let w=30+rand()*10,d=30+rand()*10;
  let h=style==='glass'?35+rand()*76:port?9:8+Math.floor(rand()**2*8)*3.2;
  if(u===385&&v===35){sign='MOTEL   LUNA';h=14;w=39}
  if(u===385&&v===275){sign='CORAL  CLUB';h=19}
  if(u===145&&v===-275){sign='WAVE  FM';h=27;w=39}
  if(u===-335&&v===-155){sign='DOCK  8';w=38}
  if(u===-95&&v===-35){sign='RADIO   97.4';h=56;w=38}
  build(u,v,w,d,h,style,i,sign)
 }
}
for(let x of xs)for(let z=-341;z<359;z+=30){
 if(Math.abs(nearZ(z)-z)<15)continue;
 for(let i of [-1,1])if(Math.abs(i*13+x-407)>1||Math.abs(z-35)>12)trees.push([x+i*13,z,rand()])
}
for(let z of zs)for(let x=-395;x<419;x+=32)if(Math.abs(nearX(x)-x)>20)for(let i of [-1,1])trees.push([x,z+i*13,rand()]);
export const limits={x1:-443,x2:465,z1:-385,z2:385};
export function resolve(p,r){
 let hit=false;
 const {x1,x2,z1,z2}=limits;
 let x=clamp(p.x,x1+r,x2-r),z=clamp(p.z,z1+r,z2-r);
 hit=x!==p.x||z!==p.z;
 for(const b of solid){
  const dx=x-b.x,dz=z-b.z,wx=b.w*.5+r,wz=b.d*.5+r;
  if(Math.abs(dx)>=wx||Math.abs(dz)>=wz)continue;
  hit=true;
  if(wx-Math.abs(dx)<wz-Math.abs(dz))x=b.x+Math.sign(dx||1)*wx;
  else z=b.z+Math.sign(dz||1)*wz;
 }
 p.x=x;p.z=z;return hit
}
export function sight(a,b,rad=.2){
 const dx=b.x-a.x,dz=b.z-a.z;
 for(const h of houses){
  const x=h.x-a.x,z=h.z-a.z,w=h.w/2+rad,d=h.d/2+rad;
  if(Math.abs(x)>w+Math.abs(dx)||Math.abs(z)>d+Math.abs(dz))continue;
  let l=(x-w)/(dx||1e-8),r=(x+w)/(dx||1e-8),m=(z-d)/(dz||1e-8),n=(z+d)/(dz||1e-8);
  if(Math.max(0,Math.min(l,r),Math.min(m,n))<=Math.min(1,Math.max(l,r),Math.max(m,n)))return false
 }
 return true
}
// Choose a shortest route via the street grid and discard intermediate straight points.
function entrances(p){
 const x=nearX(p.x),z=nearZ(p.z),a=point(x,p.z),b=point(p.x,z);
 return [a,b].filter(t=>sight(p,t,0)).sort((a,b)=>dist(a,p)-dist(b,p)).slice(0,1)
}
export function route(a,b){
 if(dist(a,b)<90&&sight(a,b,1.4))return [a,b];
 const s=entrances(a)[0]||point(nearX(a.x),a.z),e=entrances(b)[0]||point(nearX(b.x),b.z);
 const sv=s.x===nearX(s.x),ev=e.x===nearX(e.x);
 let via=[];
 if(sv!==ev)via=[sv?point(s.x,e.z):point(e.x,s.z)];
 else if(sv&&s.x!==e.x){
  let z=nearZ(s.z);if(Math.abs(z-s.z)>15&&Math.sign(e.z-s.z)!==Math.sign(z-s.z)&&Math.abs(e.z-s.z)>65)z=nearZ(s.z+Math.sign(e.z-s.z)*60);
  via=[point(s.x,z),point(e.x,z)]
 }else if(!sv&&s.z!==e.z){
  let x=nearX(s.x);if(Math.abs(x-s.x)>15&&Math.sign(e.x-s.x)!==Math.sign(x-s.x)&&Math.abs(e.x-s.x)>65)x=nearX(s.x+Math.sign(e.x-s.x)*60);
  via=[point(x,s.z),point(x,e.z)]
 }
 const list=[a,s,...via,e,b];return list.filter((v,i)=>!i||i===list.length-1||dist(v,list[i-1])>.1)
}
