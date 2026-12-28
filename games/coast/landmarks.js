import {T,group,mesh,lit,bake} from '../south/shape.js';
import {places} from './places.js';
export function landmarks(scene,src,B,L){
 for(let j=0;j<3;j++){
  B(0xd5b678,469,.2,305+j*8,17,.49,3.46);
  B(0xcecebc,475,1,305+j*8,.28,2,.24)
 }
 for(let [x,z] of [[-360,180],[-240,-300],[240,-180]]){
  for(let j of [-1,1])for(let k of [-1,1]){
   B(j===1?0xd55835:0x278d91,x+j*14,1.6,z+k*14,9,3.2,3.25);
   for(let i=-4;i<=4;i++)B(0x433f44,x+j*14+i,1.57,z+k*14,.08,3,3.39)
  }
 }
 for(let j of [-1,1]){
  B(0x5c505c,462,2,153+j*9,.15,4,.16);
  B(0xff8564,462,4,153+j*9,2,1,.12)
 }
 // Mountain silhouettes beyond the freeways.
 const hills=group();
 for(let i=0;i<39;i++){
  const a=i*.156;
  if(Math.cos(a)>.36)continue;
  const m=mesh(hills,new T.IcosahedronGeometry(1,1),lit(i%2?0x637863:0x4d6b6f),Math.cos(a)*690,-75,Math.sin(a)*650,185,135+97*Math.cos(a*8)**2,158);
  m.rotation.y=i
 }
 scene.add(bake(hills));
 for(const o of places.filter(o=>o.kind==='shop')){
  L(0x31ffbf,o.x,.091,o.z,4,.06,.78);L(0x31ffbf,o.x,.094,o.z,.78,.06,4)
 }
}
