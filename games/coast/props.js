import {T,group,box,mesh,flat,lit,rod,texture,pi,face,bake,V} from '../south/shape.js';
import {dist} from '../south/world.js';
import {actor,glow} from './models.js';
import {bags,places,races,boat} from './places.js';
import {speedboat,rig} from '../wave/craft.js';
function chopper(scene){
 const root=group(scene),hull=group(),blades=group(root,0,1.4,0),black=lit(0x192339),silver=lit(0xb4c1cc);
 mesh(hull,new T.SphereGeometry(1,12,8),black,0,0,0,1.2,1,2.39);
 mesh(hull,new T.SphereGeometry(1,12,8),lit(0x58859c),0,.15,-1.38,1,.71,1.28);
 rod(hull,black,[0,.2,1.45],[0,.7,6.72],.67,.17);
 rod(hull,silver,[0,.7,6.3],[0,2.2,6.7],.26,.12);
 rod(hull,black,[0,.65,0],[0,1.43,0],.117);
 for(let j of [-1,1]){
  rod(hull,silver,[j*.92,-1.38,-1.95],[j*.92,-1.38,1.95],.088);
  for(let k of [-1,1])rod(hull,black,[j*.9,-1.38,k*1.1],[j*.44,-.64,k*.72],.079)
 }
 for(let a=0;a<3;a++)box(blades,black,0,0,0,11,.065,.167).rotation.y=pi*a/3;
 root.add(bake(hull));const light=glow(root,0xff2514,0,1,6.7,3);
 return (g,p)=>{
  root.visible=g.heat>=4&&(!g.eastAlert||!!g.zone?.guard);
  if(!root.visible)return;
  const t=g.time;
  root.position.set(p.x+31*Math.cos(t*.39),(g.zone?.kind==='roof'?p.y:0)+19+3*Math.sin(t),p.z+31*Math.sin(t*.39));
  root.rotation.set(.098,pi*.5-t*.39,.14,'YXZ');blades.rotation.y=t*21;light.visible=Math.sin(t*19)>0
 }
}
export function effects(scene){
 const heli=chopper(scene),mint=flat(0x41ffd6),cream=flat(0xffdd66),metal=lit(0x32333a),cargo=lit(0x166e58),red=flat(0xff3421);
 const sparksGeo=new T.BufferGeometry(),verts=new Float32Array(108*6);
 const trail=new T.BufferAttribute(verts,3);trail.setUsage(T.DynamicDrawUsage);sparksGeo.setAttribute('position',trail);
 const embers=new T.LineSegments(sparksGeo,new T.LineBasicMaterial({color:0xffba33,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
 embers.frustumCulled=false;scene.add(embers);
 const hot=new T.Points(sparksGeo,new T.PointsMaterial({size:.048,color:0xffed9d,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
 hot.frustumCulled=false;scene.add(hot);
 const shots=Array.from({length:16},()=>mesh(scene,new T.CylinderGeometry(.016,.007,1,5),cream));
 const sparks=Array.from({length:15},()=>glow(scene,0xffae54,0,0,0,1));
 const pickups=bags.map(({x,z})=>{
  const base=group(scene,x,1,z);
  box(base,cargo,0,0,0,.89,.45,.42);box(base,cream,0,.19,0,.9,.075,.43);
  for(let s of [-1,1])box(base,metal,s*.28,0,0,.056,.49,.48);
  box(base,metal,0,.28,0,.222,.052,.061);glow(base,0x38ffc3,0,0,0,1.55);return base
 });
 const signs=places.slice(1,7).map(({x,z,kind})=>{
  const m=group(scene,x,.139,z);
  mesh(m,new T.RingGeometry(2.55,2.7,44),kind==='range'?cream:mint).rotation.x=-pi/2;
  return m
 });
 const bullseye=flat(0xffffff,{map:texture(256,256,c=>{
  for(let i=5;i>0;i--){c.fillStyle=i%2?'#f3341c':'#fff';c.beginPath();c.arc(128,128,i*25,0,pi*2);c.fill()}
 }),side:T.DoubleSide});
 const boards=Array.from({length:5},()=>{
  const r=group(scene);
  const board=mesh(r,new T.CircleGeometry(.7,32),bullseye);board.rotation.y=-pi*.5;
  rod(r,metal,[0,0,0],[0,-3.7,0],.042);return r
 });
 const foes=Array.from({length:11},(_,i)=>({draw:actor(scene,i<6?22:21),flag:mesh(scene,new T.OctahedronGeometry(.15),i<6?red:flat(0x317aff))}));
 const launch=speedboat(scene,0xff7030),wake=Array.from({length:32},()=>mesh(scene,new T.CircleGeometry(1,11),flat(0xdefbff,{transparent:true,opacity:.65,depthWrite:false})));
 let sparkIndex=0,boatIndex=0;
 const buoys=races[2].map(p=>{
  const m=group(scene,p.x,0,p.z);rod(m,metal,[0,-.3,0],[0,.72,0],1.23,1.05);rod(m,cream,[0,.72,0],[0,2,0],.56,.26);return m
 });
 return (g,p,t)=>{
  heli(g,p);
  let index=0;
  for(const s of g.sparks){
   const k=Math.min(.043,s.life);
   trail.setXYZ(index++,s.x,s.y,s.z);trail.setXYZ(index++,s.x-s.dx*k,Math.max(.06,s.y-s.dy*k),s.z-s.dz*k)
  }
  embers.visible=hot.visible=!!index;
  if(index){sparksGeo.setDrawRange(0,index);trail.needsUpdate=true}
  for(let i=0;i<shots.length;i++){
   const s=shots[i],l=g.lines[i];s.visible=!!l;if(!l)continue;
   s.material=l.foe?red:cream;
   const end=V(l.b.x,l.b.y,l.b.z),from=V(l.a.x,l.a.y,l.a.z);
   s.position.lerpVectors(from,end,.5);s.scale.y=from.distanceTo(end);s.quaternion.setFromUnitVectors(V(0,1,0),end.sub(from).normalize())
  }
  sparks.forEach((s,i)=>{
   const b=g.bursts[i];s.visible=!!b;if(!b)return;
   const life=1-(t-b.start)/.37;
   s.position.set(b.x,b.y+(1-life)*b.size,b.z);s.scale.setScalar((2-life)*b.size*4);
   s.material.opacity=life*life*1.84
  });
  for(let [i,b] of pickups.entries()){
   b.visible=!g.got.includes(i)&&dist(p,bags[i])<68;
   b.rotation.y=t*1.52;b.position.y=.91+.16*Math.sin(t*2+i)
  }
  signs.forEach((m,i)=>m.visible=dist(p,places[i+1])<78);
  boards.forEach((b,i)=>{
   const a=g.targets[i];b.visible=!a.down&&dist(p,a)<125;
   if(b.visible)b.position.set(a.x,a.y,a.z)
  });
  foes.forEach((a,i)=>{
   const h=g.enemies[i],gap=dist(p,h),active=h.active&&(h.hp>0||t-h.fall<2)&&gap<96;
   a.draw(h,t,Math.min(.06,t-(a.t||0)),active);a.t=t;
   a.flag.visible=active&&gap<52&&h.hp>0;
   if(a.flag.visible){a.flag.position.set(h.x,2.31+.091*Math.sin(4*t),h.z);a.flag.rotation.y=t*1.9;a.flag.scale.setScalar(1+gap*.03)}
  });
  const c=g.boat;
  launch.visible=dist(p,c)<186;if(launch.visible){rig(launch,c,t,false);launch.position.y-=.09}
  buoys.forEach((m,i)=>m.visible=boat(g.ride)&&(i<buoys.length-1||g.race?.n===i));
  if(boat(g.ride)&&Math.abs(c.v)>2){
   for(const j of [-1,1]){
    const b=wake[boatIndex++%wake.length];
    b.userData.born=t;b.userData.side=j;b.rotation.set(-pi/2,0,-c.a);
    b.position.set(c.x-3*Math.sin(c.a)+j*Math.cos(c.a),-.09,c.z+3*Math.cos(c.a)+j*Math.sin(c.a))
   }
  }
  for(const b of wake){
   const age=t-(b.userData.born??-3);
   b.visible=boat(g.ride)&&age>=0&&age<.7;
   if(b.visible){b.scale.set(1+age*5,1.32+age*6,1);b.material.opacity=.65-age*.91}
  }
 }
}
