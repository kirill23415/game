import {T,group,mesh,lit,flat,box,rod,bake,pi} from '../south/shape.js';
import {places} from './places.js';
export function landmarks(scene,src,B,L){
 const white=lit(0xfff5d6),metal=lit(0x3a5562),coral=lit(0xe34b31),cabin=lit(0x217e91),gold=flat(0xffc555);
 const base=group(),rim=group();
 // Boardwalk with an animated 24-car observation wheel.
 for(const j of [-1,1]){
  mesh(rim,new T.TorusGeometry(25,.26,6,84),white,0,0,j*1.56);
  mesh(rim,new T.TorusGeometry(23,.13,5,84),coral,0,0,j*1.56);
  for(const k of [-1,1])rod(base,white,[k*14,0,j*4],[0,29,j*2.4],.84,.47)
 }
 const pods=[];
 for(let i=0;i<24;i++){
  const a=i*pi/12,x=25*Math.cos(a),y=25*Math.sin(a);
  for(const j of [-1,1])rod(rim,white,[0,0,1.8*j],[x,y,1.56*j],.105);
  rod(rim,gold,[x,y,-1.86],[x,y,1.86],.113);
  const pod=group();
  box(pod,i%2?coral:cabin,0,-1.78,0,3.1,1.36,2.41);
  box(pod,metal,0,-.74,0,2.9,1.1,2.28);
  box(pod,white,0,-.21,0,3.3,.24,2.64);
  pods.push(bake(pod))
 }
 rod(rim,coral,[0,0,-3],[0,0,3],2.6,2.6,24);
 bake(rim);bake(base);scene.add(rim,base,...pods);
 base.position.set(496,1.3,192);base.rotation.y=-.41;
 rim.position.set(496,30.3,192);rim.rotation.order='YXZ';rim.rotation.y=-.41;
 const pillar=lit(0x604841);
 B(0xb8916b,485,.68,192,46,1.2,47);
 for(let i=0;i<6;i++)for(let j=0;j<6;j++)B(0x4f413d,465+i*8,-.7,171+j*8,1.1,3,1.1);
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
 return t=>{
  rim.rotation.z=t*.099;
  for(let i=0;i<pods.length;i++){
   const a=i*pi/12+t*.099,x=25*Math.cos(a);
   pods[i].position.set(496+x*Math.cos(.41),29.9+25*Math.sin(a),192+x*Math.sin(.41));pods[i].rotation.y=-.41
  }
 }
}
