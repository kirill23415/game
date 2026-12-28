import {T,V,group,mesh,box,flat,lit,face,texture,batch,bake,pi} from '../south/shape.js'
import {landscape,vehicle} from './scenery.js'
import {sin,cos,abs,min,max,hypot,clamp,marks,solids,stops,floorAt,rayBox,rand} from './world.js'
import {links} from './play.js'
const up=V(0,1,0),navy=0x192e45,jeans=0x314766,white=0xfff6dd,orange=0xff581b,yellow=0xffbf21
function person(scene){
 const root=group(scene),body=group(root),head=group(root)
 const B=(p,c,...a)=>box(p,lit(c),...a)
 B(body,orange,0,0,0,.67,.69,.409)
 B(body,navy,0,-.32,0,.675,.1,.42)
 B(body,yellow,0,.31,.108,.74,.19,.44)
 B(body,navy,0,.01,.29,.49,.61,.209)
 B(body,jeans,0,-.098,.404,.43,.286,.088)
 B(body,white,0,.121,.404,.24,.079,.028)
 for(const s of [-1,1]){
  B(body,navy,s*.244,.06,0,.089,.56,.44)
  B(body,white,s*.245,.13,-.23,.09,.085,.04)
 }
 B(head,0xffba79,0,0,0,.51,.48,.49)
 B(head,0x4b3028,0,.071,.12,.54,.39,.31)
 for(const s of [-1,1])B(head,navy,s*.12,.023,-.247,.053,.075,.022)
 B(head,navy,0,-.088,-.247,.088,.022,.024)
 B(head,yellow,0,.234,0,.579,.228,.54)
 B(head,orange,0,.15,0,.63,.11,.57)
 B(head,yellow,0,.139,-.35,.57,.065,.18)
 bake(body);bake(head)
 const limbs=links.slice(2).map((_,i)=>box(root,lit(i<4?i%2?yellow:orange:jeans)))
 const gloves=[0,1].map(()=>box(root,lit(navy),0,0,0,.245,.235,.24))
 const shoes=[0,1].map(()=>{
  const o=group(root);B(o,navy,0,0,-.04,.268,.2,.419);B(o,white,0,-.069,-.04,.274,.09,.44);return bake(o)
 })
 const axis=V()
 function segment(o,p,q,w){
  axis.subVectors(q,p)
  o.position.copy(p).lerp(q,.5)
  o.quaternion.setFromUnitVectors(up,axis.normalize())
  if(w)o.scale.set(w,q.distanceTo(p)+.09,w)
 }
 return (g,k,hidden)=>{
  root.visible=!hidden;if(hidden)return
  const {p,doll,step,hold}=g,c=cos(p.a),s=sin(p.a)
  const motion=p.ground?min(1,hypot(p.vx,p.vz)/5):0
  const bob=motion*.061*abs(cos(step))
  const lift=g.lift/.21,forward=1-(1-lift)**2
  const pos=(x,y,z=0)=>V(p.x+x*c-z*s+forward*(g.liftX||0),p.y+y+bob+lift*lift*(g.liftY||0),p.z+x*s+z*c+forward*(g.liftZ||0))
  const q=doll?doll.map(o=>V(o.x,o.y,o.z)):[pos(0,.91),pos(0,1.47,-motion*.09),pos(0,1.82,-motion*.12)]
  if(!doll)for(const j of [-1,1]){
   const walk=j*motion*sin(step),reach=j*sin(step),air=!hold&&!p.ground
   const gripping=g.latch>0||(j<0?k.has('Left')||k.has('KeyQ'):k.has('Right')||k.has('KeyE')||g.hook)
   const arm=j<0?3:5
   if(g.rope&&j===1){
    const tug=g.rope.motion
    q[5]=pos(.497,1.19+.19*tug,-.17)
    q[6]=pos(.68,1.43+.17*tug-.22*sin(g.pitch),-.48+.13*tug)
   }else if(gripping)[q[arm],q[arm+1]]=[pos(j*.49,1.6,-.22),pos(j*.38,hold?1.94+reach*.21:1.62,hold?-.44:-.73)]
   else [q[arm],q[arm+1]]=[pos(j*.438,1.178,walk*.32),pos(j*.48,air?1.47:.89+abs(walk)*.32,walk*.52-.159)]
   q[j===-1?7:9]=pos(j*.184,hold?.63+reach*.19:.521+abs(walk)*.111,hold?-.27:-.1-walk*.26)
   q[j===-1?8:10]=pos(j*.187,hold?.34+reach*.245:air?.27+j*.092:.135+max(0,walk)*.18,hold?-.197:air?j*.285:-walk*.43)
  }
  segment(body,q[0],q[1]);body.rotateY(-p.a)
  head.position.copy(q[2]);head.quaternion.copy(body.quaternion)
  for(let i=0;i<8;i++){
   const [a,b]=links[i+2]
   const j=i===0||i===4?-1:1
   const joint=doll||i%2?q[a]:pos(j*(i<4?.304:.155),i<4?1.46:.91,i<4?-motion*.09:0)
   segment(limbs[i],joint,q[b],i<4?.202:.226)
  }
  for(let i=0;i<2;i++){
   gloves[i].position.copy(q[4+i*2]);gloves[i].material.color.set(g.items.glove?0x1aab91:navy)
   shoes[i].position.copy(q[8+i*2]);shoes[i].quaternion.copy(body.quaternion)
  }
  return q[6]
 }
}
// A held coil and a single batched strand. The loose arc tightens as the camera turns.
function makeTether(scene){
 const kit=group(scene),coil=group(),glove=group(kit)
 const loop=new T.TorusGeometry(.184,.026,6,24)
 for(let i=0;i<4;i++){
  const o=mesh(coil,loop,lit(i%2?0xffb721:0xffd957),.085,-.133,(i-1.5)*.046,1,1.24,1)
  o.rotation.z=.11*i
 }
 box(coil,lit(navy),.195,.043,0,.108,.087,.206).rotation.z=-.8
 box(coil,flat(0x70e8ef),.195,.043,.106,.062,.045,.009).rotation.z=-.8
 box(coil,lit(yellow),.23,-.36,.065,.045,.181,.045).rotation.z=-.31
 box(coil,lit(navy),.255,-.447,.065,.055,.061,.055)
 kit.add(bake(coil))
 box(glove,lit(navy),0,0,0,.23,.236,.25)
 box(glove,lit(orange),.06,-.2,.157,.236,.33,.27).rotation.x=-.65
 const n=24,cord=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,7),flat(0xffffff),n)
 const piece=new T.Object3D(),start=V(),end=V(),pos=V(),last=V(),vec=V()
 for(let i=0;i<n;i++)cord.setColorAt(i,new T.Color(i%4===0?0xf48619:0xffde55))
 cord.frustumCulled=false;cord.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(cord)
 const tag=group(scene)
 mesh(tag,new T.TorusGeometry(.23,.034,6,24),flat(0xfff495))
 mesh(tag,new T.TorusGeometry(.294,.015,6,24),flat(0x183047))
 tag.children.forEach(o=>o.castShadow=false)
 return (g,trains,camera,hand)=>{
  const r=g.rope
  kit.visible=!!r;cord.visible=tag.visible=false
  if(!r)return
  glove.visible=!hand
  if(hand){
   kit.position.copy(hand);kit.scale.setScalar(1)
   kit.rotation.set(.07*sin(g.t*4),-g.yaw-.21,.13*sin(g.t*3),'YXZ')
  }else{
   const s=min(1,camera.aspect)
   kit.position.set(.195*s,-.087,-.56).applyQuaternion(camera.quaternion).add(camera.position)
   kit.quaternion.copy(camera.quaternion);kit.scale.setScalar(.32*s)
  }
  const id=r.id??r.aim
  if(id===null)return
  trains[id].userData.panto.joint.getWorldPosition(end)
  tag.visible=true;tag.position.copy(end);tag.quaternion.copy(camera.quaternion)
  tag.scale.setScalar(r.id===null?1.55:.76)
  tag.children[0].material.color.set(r.id===null?0xffdc42:0x59ffdf)
  if(r.id===null)return
  cord.visible=true
  start.set(.18,.065,0);kit.localToWorld(start)
  end.lerpVectors(start,end,1-(1-r.cast)**2)
  const gap=start.distanceTo(end),sag=min(.93,gap*.107)*(1-.82*r.motion)
  const width=clamp(gap*.004,.032,.066)
  last.copy(start)
  for(let i=0;i<n;i++){
   const f=(i+1)/n,weight=4*f*(1-f)
   pos.lerpVectors(start,end,f)
   pos.y-=weight*sag
   pos.x+=weight*.18*r.pull*cos(g.yaw)
   pos.z+=weight*.18*r.pull*sin(g.yaw)
   vec.subVectors(pos,last)
   piece.position.lerpVectors(last,pos,.5)
   const radius=hand?width:width*(.3+f*.7)
   piece.scale.set(radius,vec.length()+radius*.44,radius)
   piece.quaternion.setFromUnitVectors(up,vec.normalize())
   piece.updateMatrix();cord.setMatrixAt(i,piece.matrix);last.copy(pos)
  }
  cord.instanceMatrix.needsUpdate=true
 }
}
function commuters(scene){
 const a=group(),m=lit(white)
 for(const stop of stops)for(let i=0;i<10;i++){
  const x=stop+[-23,-17,-11,4,19,26,-18,-1,9,21][i],z=i<6?5.8+i%3*.57:-11.7
  const b=(c,y,w,h,d,u=0)=>{box(a,m,x+u,y+1.24,z,w,h,d).tint=c}
  for(const j of [-1,1])b(navy,.39,.205,.78,.26,j*.135)
  b([0x258c88,0x953f48,0x457abd,0xe19237,0x4e5576][i%5],1.089,.65,.729,.38)
  b(0xf7b884,1.667,.43,.44,.38);b(0x453436,1.86,.46,.204,.47)
 }
 batch(scene,a,68)
}
// Reuse a small instance pool for sparks, flame tongues and embers.
function discharge(scene){
 const count=220,particles=new T.InstancedMesh(new T.OctahedronGeometry(1),flat(0xffffff),count)
 particles.castShadow=false;particles.frustumCulled=false;particles.instanceMatrix.setUsage(T.DynamicDrawUsage)
 scene.add(particles)
 const halo=new T.Sprite(new T.SpriteMaterial({map:texture(64,64,c=>{
  const grad=c.createRadialGradient(32,32,0,32,32,32)
  grad.addColorStop(0,'#fffce6');grad.addColorStop(.2,'#ffbe69af');grad.addColorStop(1,'#ff550000')
  c.fillStyle=grad;c.fillRect(0,0,64,64)
 }),transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 scene.add(halo)
 const pivot=new T.Object3D(),col=new T.Color(),src=V(),dir=V(),seed=rand(1476)
 const seeds=Array.from({length:72},()=>[seed(),seed(),seed(),seed()])
 let used=0
 function particle(x,y,z,w,dx,dy,dz,color){
  if(used>=count)return
  pivot.position.set(x,y,z);dir.set(dx,dy,dz)
  pivot.scale.set(w,dir.length(),w)
  pivot.quaternion.setFromUnitVectors(up,dir.normalize());pivot.updateMatrix()
  particles.setMatrixAt(used,pivot.matrix);particles.setColorAt(used++,col.set(color))
 }
 return (g,trains,lite)=>{
  used=0;halo.visible=false
  for(const q of g.pantos){
   if(!q)continue
   const car=trains[q.id],model=car.userData.panto
   model.set(q)
   if(!q.power&&!q.heat)continue
   model.shoe.getWorldPosition(src)
   const {x,y,z}=src,t=q.time,wind=-g.cars[q.id].v*.023
   if(q.id===g.focus||q.id===g.rope?.id){
    halo.visible=true;halo.position.copy(src);halo.scale.setScalar(2.1+q.heat)
    halo.material.opacity=(.44+.08*sin(t*25))*max(q.heat,q.power)
   }
   const sparks=lite?42:68
   for(let i=0;i<sparks&&q.power;i++){
    const [a,b,c,d]=seeds[i],life=.24+a*.43,u=(t/life+b)%1,age=u*life
    const angle=2*pi*c+Math.floor(t/life+b)*2.4
    const speed=4.4+d*5.1,dx=speed*cos(angle)+wind,dy=2.5+5*a,dz=speed*sin(angle)
    const size=(1-u*u)*q.power
    particle(x+dx*age,y+.08+dy*age-12*age*age,z+dz*age,.041*size,
     dx*.038*size,(dy-24*age)*.038*size,dz*.038*size,u<.24?0xffffef:u<.68?0xffe02c:0xff7610)
   }
   const fire=q.heat**.62
   for(let i=0;i<(lite?12:24)&&fire;i++){
    const [a,b,c,d]=seeds[i],u=(t*(1.55+d)+a)%1,f=(1-u)*fire
    const px=x+(b-.5)*.66+u*wind*.4+.13*sin(t*10+a*18)*u
    const py=y+u*(1.1+c)*fire,pz=z+(d-.5)*1.36
    particle(px,py,pz,.31*f,wind*.18*f,(.53+c*.37)*f,.12*f*sin(b*15+t*8),u<.22?0xffea60:u<.54?0xff8910:0xff3c0b)
   }
   if(q.power){
    const steps=8
    let a=x,b=y,c=z
    for(let j=1;j<=steps;j++){
     const u=j/steps,x1=x+sin(u*pi)*sin(t*49+j*14)*.13,y1=y+(7.49-y)*u,z1=z+(g.cars[q.id].z-z)*u
     particle((x1+a)/2,(y1+b)/2,(z1+c)/2,.045*q.power,(x1-a)*.86,(y1-b)*.86,(z1-c)*.86,0xd1faff)
     a=x1;b=y1;c=z1
    }
   }
  }
  particles.count=used;particles.visible=used>0
  if(used){particles.instanceMatrix.needsUpdate=true;particles.instanceColor.needsUpdate=true}
 }
}
export function makeView(canvas,g){
 const render=new T.WebGLRenderer({canvas,antialias:true,alpha:false})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.06,460)
 scene.fog=new T.Fog(0xc6e6f3,62,253)
 scene.background=new T.Color(0xa4daff)
 const sky=mesh(scene,new T.SphereGeometry(375,32,20),flat(white,{fog:false,side:T.BackSide,map:texture(16,512,(c,w,h)=>{
  const grad=c.createLinearGradient(0,0,0,512)
  grad.addColorStop(0,'#116dcd');grad.addColorStop(.38,'#62bdf8');grad.addColorStop(.51,'#e1f3fa')
  c.fillStyle=grad;c.fillRect(0,0,w,h)
 })}))
 sky.castShadow=false
 const cloud=group(),cm=flat(0xffffff),random=rand(324)
 for(let i=0;i<200;i++){
  const x=random()*2100-1050,z=random()*500-250,y=random()*65+37
  for(let j=0;j<4;j++)box(cloud,cm,x+j*8,y+random()*4,z+random()*6,17,random()*5+2,9).castShadow=false
 }
 batch(scene,cloud,110)
 scene.add(new T.HemisphereLight(0xfffaf1,0xabbcd6,1.82))
 const sun=new T.DirectionalLight(0xffe9c9,2.12);scene.add(sun,sun.target)
 sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-36,right:36,top:36,bottom:-36,near:1,far:214})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.bias=-.00024;sun.shadow.normalBias=.035
 render.shadowMap.type=T.PCFShadowMap
 const animateCity=landscape(scene);commuters(scene)
 const trains=g.cars.map(b=>vehicle(scene,b.type,b.index))
 const effects=discharge(scene),shot=V(),lookAt=V(),closeCam=new T.PerspectiveCamera()
 const token=marks.map(m=>{
  const a=group(scene,m.x,m.y,m.z)
  mesh(a,new T.TorusGeometry(.66,.084,7,22),flat(0xffcd24))
  mesh(a,new T.OctahedronGeometry(.397),lit(yellow),0,0,0,1,1.23,1)
  return a
 })
 const draw=person(scene),drawTether=makeTether(scene)
 const shade=face(scene,flat(navy,{transparent:true,opacity:.47,depthWrite:false,map:texture(64,64,(c,w,h)=>{
  let grad=c.createRadialGradient(32,32,4,32,32,32);grad.addColorStop(0,'white');grad.addColorStop(1,'#ffffff00');c.fillStyle=grad;c.fillRect(0,0,w,h)
 })}),0,0,0,1.74,1.45,0,-pi/2)
 const rope=box(scene,flat(yellow)),target=V(),direction=V()
 const view={distance:4.8,lite:false,render}
 function resize(){
  const w=innerWidth,h=innerHeight
  camera.aspect=w/h;camera.updateProjectionMatrix()
  render.setPixelRatio(min(devicePixelRatio,Math.sqrt((view.lite?445000:1450000)/(w*h))))
  render.setSize(w,h,false);render.shadowMap.enabled=!view.lite
 }
 function paint(k,title=false){
  const {yaw,pitch,p,cars,inside,doll,hook,t}=g
  animateCity(t)
  for(const b of cars)trains[b.id].position.set(b.x,0,b.z)
  effects(g,trains,view.lite)
  token.forEach((a,i)=>{a.visible=!g.items.visited.includes(i);a.position.y=marks[i].y+.17*sin(3*t+i);a.rotation.y=t*1.9})
  const list=solids.concat(cars)
  let distance=inside?13.2:doll?5:view.distance
  target.set(p.x,p.y+(inside?1.87:doll?.55:1.53)+(g.liftY||0)*(g.lift/.21)**2,p.z)
  if(g.rope)target.copy(g.eye())
  if(title){
   target.set(17,3,0)
   camera.position.set(29.1,3.13,6.12)
   camera.lookAt(innerWidth/innerHeight<.9?23.9:18.35,3.31,0)
  }else{
   direction.set(-sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch))
   const hit=rayBox(inside?solids:list,target,direction,distance+.19)
   if(hit)distance=max(0,hit.far-.22)
   if(direction.y<0)distance=min(distance,(target.y-.41)/-direction.y)
   camera.position.copy(target).addScaledVector(direction,distance)
   camera.rotation.set(-pitch,-yaw,0,'YXZ')
  }
  if(g.focus!==null&&!title){
   const car=cars[g.focus],blend=g.zoom*g.zoom*(3-2*g.zoom)
   const size=max(1,.63/camera.aspect)
   lookAt.set(car.x-.13,6.54,car.z)
   shot.set(car.x-2.83*size,7.68,car.z+g.side*4.64*size)
   closeCam.position.copy(shot);closeCam.lookAt(lookAt)
   camera.position.lerp(shot,blend);camera.quaternion.slerp(closeCam.quaternion,blend)
  }
  const speed=abs((inside||p.surface||g.hold?.b)?.v||0)
  const fov=65+min(10,speed*.29)
  if(fov!==camera.fov){camera.fov=fov;camera.updateProjectionMatrix()}
  sky.position.copy(camera.position)
  sun.target.position.copy(target);sun.position.copy(target).add(V(49,84,38))
  const hand=draw(g,k,title||inside||distance<1.04||g.zoom>.55)
  drawTether(g,trains,camera,hand)
  const {high}=floorAt(list,p.x,p.y+.15,p.z)
  shade.visible=!inside&&!title&&g.zoom<.55;shade.position.set(p.x,high+(high?.055:.36),p.z)
  rope.visible=!!hook
  if(hook){
   const v=V(hook.x,hook.y,hook.z),a=target.clone().add(V(.38*cos(yaw),-.23,.38*sin(yaw)))
   rope.position.copy(a).lerp(v,.5);rope.scale.set(.042,v.distanceTo(a),.042);rope.quaternion.setFromUnitVectors(up,v.sub(a).normalize())
  }
  render.render(scene,camera)
 }
 return Object.assign(view,{resize,paint})
}
