import {clamp,mix,atan2,sin,cos,abs,max,min,hypot,PI,places,names,stops,limit,localLine,fastLine,within,bed,solids,marks,movers,moving,nearby,rayBox,floorAt} from './world.js'
export const links=[[0,1],[1,2],[1,3],[3,4],[1,5],[5,6],[0,7],[7,8],[0,9],[9,10]]
const skeleton=[[0,.93],[0,1.48],[0,1.87],[-.43,1.16],[-.49,.86],[.43,1.16],[.49,.86],[-.18,.55],[-.21,.17],[.18,.55],[.21,.17]]
const bones=[...links,[0,2],[3,5],[7,9],[0,3],[0,5],[7,1],[9,1]].map(([a,b],i)=>[a,b,hypot(skeleton[a][0]-skeleton[b][0],skeleton[a][1]-skeleton[b][1]),i<10?1:.21])
const radius=.36
function rag(p,dx,dy,dz){
 return skeleton.map(([x,y],i)=>{
  const point={x:p.x+x*cos(p.a),y:p.y+y,z:p.z+x*sin(p.a)}
  return {...point,X:point.x-(dx+sin(i)*1.6)/90,Y:point.y-(dy+x*4)/90,Z:point.z-(dz+y*1.9)/90}
 })
}
function tumble(points,list,dt){
 for(const q of points){
  const dx=(q.x-q.X)*.992,dy=(q.y-q.Y)*.992,dz=(q.z-q.Z)*.992
  q.X=q.x;q.Y=q.y;q.Z=q.z;q.x+=dx;q.y+=dy-22*dt*dt;q.z+=dz
 }
 for(let n=0;n<6;n++){
  for(const [a,b,l,k] of bones){
   const p=points[a],q=points[b],x=q.x-p.x,y=q.y-p.y,z=q.z-p.z
   const u=.5*k*(1-l/(hypot(x,y,z)||1))
   p.x+=x*u;p.y+=y*u;p.z+=z*u;q.x-=x*u;q.y-=y*u;q.z-=z*u
  }
  for(const q of points){
   let ground=bed(q.x,q.z)
   for(const b of list){
    if(!within(b,q.x,q.z,.1)||q.y<b.base-.12||q.y>b.top+.19)continue
    const d=[q.x-b.l+.1,b.r-q.x+.1,q.z-b.n+.1,b.s-q.z+.1,b.top-q.y+.16,q.y-b.base+.1]
    const j=d.indexOf(min(...d))
    if(j===4)ground=max(ground,b.top)
    else if(j===5)q.y=b.base-.1
    else if(j<2)q.x=j?b.r+.1:b.l-.1
    else q.z=j===3?b.s+.1:b.n-.1
   }
   if(q.y<ground+.16){
    q.y=ground+.16;q.Y=q.y;q.X=mix(q.X,q.x,.19);q.Z=mix(q.Z,q.z,.19)
   }
  }
 }
}
function edge(b,p){
 const sides=[[b.l-p.x,-1,0],[p.x-b.r,1,0],[b.n-p.z,0,-1],[p.z-b.s,0,1]]
 return sides.sort((a,b)=>b[0]-a[0])[0]
}
function snap(p,b,nx,nz,gap){
 if(nx)p.x=(nx>0?b.r:b.l)+nx*gap
 if(nz)p.z=(nz>0?b.s:b.n)+nz*gap
}
export function create(data={},event=()=>{}){
 const items={coins:180,visited:[],record:0,ride:0,glove:false,boots:false,charges:5,...data}
 const g={items,t:0,cars:movers(0),yaw:0,pitch:.16,p:null,last:0,spawn:0,checkpoint:null,inside:null,doll:null,hold:null,hook:null,energy:100,lag:0,step:0,grips:0,cool:0,chain:0}
 g.offset=0
 g.pantos=g.cars.map(b=>b.type==='bus'?null:{id:b.id,angle:0,velocity:0,roll:0,spin:0,power:0,heat:0,time:0})
 function resetAction(){
  g.focus=null;g.shaking=null;g.tap=0;g.zoom=0;g.crackle=0
 }
 function target(){
  const {p,inside,doll,hold}=g
  if(doll)return null
  const ride=inside||hold?.b||p.surface
  if(moving(ride))return ride.type==='bus'?null:ride
  if(!p.ground||p.y>6)return null
  let best=null,distance=10.5
  for(const b of g.cars){
   if(b.type==='bus')continue
   const d=hypot(b.x-p.x,b.z-p.z)
   if(d<distance){best=b;distance=d}
  }
  return best
 }
 // The crosshair and the rendered camera share the same over-shoulder ray.
 function eye(){
  const offset=g.rope&&!g.firstPerson?1.03:0
  return {x:g.p.x+offset*cos(g.yaw),y:g.p.y+(offset?2.35:1.53),z:g.p.z+offset*sin(g.yaw)}
 }
 function aimedCar(){
  const o=eye(),dx=sin(g.yaw)*cos(g.pitch),dy=-sin(g.pitch),dz=-cos(g.yaw)*cos(g.pitch)
  let id=null,best=Infinity
  for(const b of g.cars){
   if(!g.pantos[b.id]||hypot(b.x-o.x,b.z-o.z)>26)continue
   const dir=b.index%2?1:-1
   // Test both arms and the contact strip, not the entire carriage.
   for(const [x,y] of [[-.97,b.top+.6],[.1,5.5],[1.18,6.08],[.25,6.7],[-.68,7.32]]){
    const u=b.x+x*dir-o.x,v=y-o.y,w=b.z-o.z,d=u*dx+v*dy+w*dz
    if(d<.2||d>26)continue
    const miss=hypot(u-d*dx,v-d*dy,w-d*dz)
    if(miss>.54+d*.042||miss+d*.027>=best)continue
    const ray={x:u,y:v,z:w}
    if(rayBox(solids,o,ray,.99)||rayBox(g.cars,o,ray,.99))continue
    const hand={x:g.p.x,y:g.p.y+1.47,z:g.p.z}
    const path={x:o.x+u-hand.x,y:o.y+v-hand.y,z:o.z+w-hand.z}
    const obstacle=rayBox(g.cars,hand,path,1)
    if(obstacle&&obstacle.b.id!==b.id)continue
    best=miss+d*.027;id=b.id
   }
  }
  return id
 }
 function equip(){
  if(g.rope){g.rope=null;event('pop');return}
  if(g.inside||g.hold||g.doll){note('Сейчас руки заняты');return}
  resetAction();g.hook=null
  if(target()&&g.p.y<4&&g.pitch>-.2)g.pitch=-.2
  g.rope={id:null,aim:null,lock:0,cast:0,pull:0,motion:0,cool:0}
  event('grip')
 }
 function tether(dt){
  const r=g.rope
  if(r.id===null){
   r.cool=max(0,r.cool-dt)
   const id=r.cool>0?null:aimedCar()
   r.lock=id===null||id!==r.aim?0:r.lock+dt
   r.aim=id
   if(r.lock<.14)return
   r.id=id;r.joined=g.t;r.a=g.yaw;r.p=g.pitch;r.cast=0;r.motion=r.pull=0
   event('zip')
  }
  const car=g.cars[r.id],o=eye(),u=car.x-o.x,v=6.45-o.y,w=car.z-o.z
  if(hypot(u,v,w)>32||rayBox(solids,o,{x:u,y:v,z:w},.99)){
   r.id=r.aim=null;r.lock=r.pull=r.motion=0;r.cool=.35
   event('pop');note('Верёвка отцепилась');return
  }
  r.cast=min(1,r.cast+dt*8)
  const da=g.yaw-r.a,dp=g.pitch-r.p
  r.a=g.yaw;r.p=g.pitch
  // Integrate actual camera movement. No input means the spring settles.
  const delta=abs(da)>abs(dp)?da:-dp
  r.pull=clamp(r.pull*Math.exp(-dt*7)+delta*4.6,-.51,.51)
  r.motion=min(1,r.motion*Math.exp(-dt*10)+hypot(da,dp)*7)
 }
 function rock(dt,k){
  if(g.rope)tether(dt)
  const r=g.rope
  const next=!r&&(k.has('KeyT')||g.tap>0)?target():null
  g.tap=max(0,g.tap-dt)
  g.shaking=r?.motion>.11?r.id:next?.id??null
  if(next){
   if(g.focus!==next.id){
    g.focus=next.id;g.side=g.p.z<next.z?-1:1
   }
   g.zoom=min(1,g.zoom+dt*4)
  }else if(g.zoom){
   g.zoom=max(0,g.zoom-dt*3)
   if(!g.zoom||g.doll||abs(g.cars[g.focus].x-g.p.x)>18)resetAction()
  }
  if(g.shaking!==null){
   g.crackle-=dt
   if(g.crackle<=0){event('arc');g.crackle=.13+.045*sin(g.t*19)}
  }else g.crackle=0
  for(const q of g.pantos){
   if(!q)continue
   const on=q.id===g.shaking
   if(!on&&!q.power&&!q.heat&&!q.angle&&!q.roll)continue
   q.time+=dt
   q.power=clamp(q.power+dt*(on?4:-2.6),0,1)
   q.heat=clamp(q.heat+dt*(on?1.6:-1.3),0,1)
   const tension=r?.id===q.id?r.pull*(g.cars[q.id].index%2?1:-1):0
   const force=r?-sin(g.yaw)*tension:on?.48*sin(13*q.time)*(.4+.6*q.power):0
   q.spin+=((-cos(g.yaw)*tension-q.roll)*220-q.spin*15)*dt
   q.roll+=q.spin*dt
   q.velocity+=((force-q.angle)*220-q.velocity*15)*dt
   q.angle+=q.velocity*dt
   if(!on&&!q.heat&&abs(q.angle)+abs(q.velocity)+abs(q.roll)+abs(q.spin)<.002)q.time=q.angle=q.velocity=q.roll=q.spin=0
  }
 }
 function platform(){
  const {p}=g
  if(g.doll||g.inside||g.hold||!p.ground||abs(p.y-1.24)>.1)return null
  const i=stops.findIndex(x=>abs(x-p.x)<=32)
  if(i<0)return null
  const north=p.z>=-16&&p.z<=-8
  if(!north&&(p.z<2||p.z>10))return null
  const service=north?fastLine:localLine
  const eta=service.eta(g.t+g.offset,i)
  return {i,north,eta,service:north?'Сапсан':'Электричка',here:!eta}
 }
 function waitForTrain(stop){
  if(!Number.isFinite(stop.eta)){note('Сапсан здесь не останавливается');return}
  // Only advance transit time. Timers, physics and controls stay continuous.
  g.offset+=stop.eta+.01;g.cars=movers(g.t+g.offset)
  resetAction();g.rope=null
  note(names[stop.i]+' · '+stop.service);event('door')
 }
 const save=()=>event('save',items)
 const note=s=>event('note',s)
 function jumpTo(i=0,checkpoint=false){
  resetAction();g.rope=null
  const [,x,y,z,a]=checkpoint&&g.checkpoint?g.checkpoint:places[i]
  if(!checkpoint){g.spawn=i;g.checkpoint=null}
  g.p={x,y,z,a,vx:0,vy:0,vz:0,ground:true,surface:null};g.energy=100;g.yaw=a;g.pitch=checkpoint?.15:z===-10.65?-.117:i===4?-.31:i===3?-.14:.15
  g.doll=g.hold=g.inside=g.hook=null;g.latch=g.rest=g.cool=g.lift=0;g.chain=0;g.air=0;g.grips=0;event('pop')
 }
 jumpTo()
 function fall(vx=g.p.vx,vy=2,vz=g.p.vz){
  if(g.doll||g.inside)return
  g.rope=null;g.doll=rag(g.p,vx+(g.p.surface?.v||0),vy,vz);g.hold=g.hook=null;g.down=0;g.grips=0;event('thump')
 }
 function recover(){
  const p=g.p
  if(g.down<.38)return
  const near=nearby(p.x,p.z).concat(g.cars),{high,obj}=floorAt(near,p.x,p.y+.9,p.z)
  if(p.y-high>1.6){note('Дождись приземления');return}
  g.doll=null;Object.assign(p,{ground:true,surface:obj,y:high,vx:0,vy:0,vz:0})
  for(const b of near)if(within(b,p.x,p.z,radius)&&b.top>p.y+.1&&b.base<p.y+1.8){
   const [,x,z]=edge(b,p);snap(p,b,x,z,radius+.02)
  }
  event('pop')
 }
 function nearCar(){
  const stop=platform()
  if(stop&&stop.here)return g.cars.filter(b=>b.type===(stop.north?'sapsan':'local')).sort((a,b)=>abs(a.x-g.p.x)-abs(b.x-g.p.x))[0]
  return g.cars.find(b=>b.type!=='express'&&b.wait>.1&&within(b,g.p.x,g.p.z,4)&&g.p.y<b.top+1)
 }
 function seat(){
  const p=g.p
  if(g.inside){
   const b=g.inside
   if(b.wait<.1){note('Выход на остановке');return}
   const center=b.x+(2-b.index)*(b.w+.32)
   p.z=b.type==='bus'?b.z-3.1:b.type==='sapsan'?-10.65:4.2
   p.x=b.type==='sapsan'?clamp(b.x,center-24,center+24):b.x
   p.y=b.type==='bus'?0:1.24;p.surface=null;p.ground=true;g.inside=null;g.yaw=b.type==='local'?PI:0;g.pitch=.13
  }else{
   const stop=platform()
   if(stop&&!stop.here){waitForTrain(stop);return}
   const b=nearCar();if(!b){note('Подойди к транспорту на остановке');return}
   g.rope=null;g.inside=b;g.hold=g.hook=p.surface=null;g.grips=0;g.rideFrom=b.from
   const forward=stops[names.indexOf(b.next)]>b.x
   g.yaw=b.type==='sapsan'?(forward?2.12:-2.12):(forward?1.12:-1.12);g.pitch=.24
   p.vx=p.vy=p.vz=0
  }
  event('door')
 }
 function trigger(code){
  const p=g.p
  if(code==='KeyX'){jumpTo(g.spawn,true);return}
  if(code==='KeyR'){if(g.doll)recover();else fall();return}
  if(g.doll)return
  if(code==='Digit1'||code==='Numpad1'){equip();return}
  if(code==='KeyT'){g.rope=null;if(target())g.tap=.32;else note('Рядом нет поезда');return}
  if(code==='KeyF'){seat();return}
  if(g.inside)return
  if(code==='KeyG'){
   if(g.hook){g.hook=null;return}
   if(!items.charges){note('Заряды закончились · магазин B');return}
   const aim={x:sin(g.yaw)*cos(g.pitch),y:-sin(g.pitch),z:-cos(g.yaw)*cos(g.pitch)}
   const h=rayBox([...solids,...g.cars],{x:p.x,y:p.y+1.53,z:p.z},aim,52)
   if(!h||h.far<2){note('Наведи прицел на стену в пределах 52 м');return}
   items.charges--;save();g.rope=null;g.hold=null;g.hook={...h,life:2.4};event('zip')
  }
  if(code==='Space'){
   if(g.hold){
    const {nx,nz,b}=g.hold
    if(b.top-p.y<=2.4){vault(b,nx,nz);return}
    p.vx=nx*8+(b.v||0);p.vz=nz*8;p.vy=9.7;g.cool=.32;g.hold=null;p.ground=false;event('jump')
   }else if(p.ground||g.air<.09||g.hook){
    g.hook=null;p.vy=items.boots?11.6:9.4;p.vx+=p.surface?.v||0;p.ground=false;p.surface=null;g.air=1;event('jump')
   }
  }
 }
 function vault(b,nx,nz){
  const p=g.p
  g.lift=.21;g.liftX=nx*1.045;g.liftZ=nz*1.045;g.liftY=p.y-b.top
  snap(p,b,nx,nz,-.59);p.y=b.top;p.vy=0;p.vx=p.vz=0;p.ground=true;p.surface=b;g.hold=null;g.rest=.45;g.latch=0;g.cool=.18;g.air=0;event('pull')
 }
 function grab(list,hands){
  const p=g.p
  if(g.cool>0||!hands||g.energy<2||g.hold)return
  let closest=1.14
  for(const b of list){
   if(b.top<p.y+.18||b.base>p.y+1.8||!within(b,p.x,p.z,1.23))continue
   const [d,nx,nz]=edge(b,p)
   if(d<-.45||d>closest||nx&&(p.z<b.n-.2||p.z>b.s+.2)||nz&&(p.x<b.l-.2||p.x>b.r+.2))continue
   closest=d;g.hold={b,nx,nz}
  }
  if(g.hold){g.rope=null;g.hook=null;event('grip')}
 }
 function tick(dt,k){
  if(!g.doll&&Math.floor(g.p.y)>items.record){items.record=Math.floor(g.p.y);save()}
  g.t+=dt;g.cool-=dt;g.lift=max(0,g.lift-dt)
  const p=g.p,old=g.cars,list=nearby(p.x,p.z,6)
  g.cars=movers(g.t+g.offset)
  for(const b of g.cars){
   const dx=b.x-old[b.id].x
   if(abs(dx)>10){
    if([g.hold?.b,p.surface,g.hook?.b].includes(old[b.id])){jumpTo(0);note('Конечная · Центральная');return}
    continue
   }
   if(g.inside===old[b.id])g.inside=b
   if((g.inside===b||p.surface===old[b.id])&&b.v!==0&&!old[b.id].v)event('door')
   if(g.hook?.b===old[b.id]){g.hook.b=b;g.hook.x+=dx}
   if(!g.doll&&(p.surface===old[b.id]||g.hold?.b===old[b.id])){
    p.x+=dx
    if(g.hold)g.hold.b=b;else p.surface=b
    g.chain+=abs(dx)
    if(g.chain>=50){items.coins+=15;items.ride+=50;g.chain-=50;save();note('50 м на транспорте · +15 ₽')}
   }
  }
  rock(dt,k)
  list.push(...g.cars)
  if(g.inside){
   const b=g.inside
   p.x=b.x;p.z=b.z;p.y=1.28;p.a=g.yaw
   if(b.wait>0&&b.from!==g.rideFrom){items.coins+=25;g.rideFrom=b.from;note(b.from+' · +25 ₽');event('door');save()}
   return
  }
  if(g.doll){
   g.down+=dt;tumble(g.doll,list,dt)
   const q=g.doll[0];p.x=q.x;p.y=q.y;p.z=q.z
   if(p.y< -1||abs(p.x)>limit+6||abs(p.z)>127){jumpTo(g.spawn,true);return}
   if(g.down>4.5&&g.down%1<dt)recover()
   if(g.down>10)jumpTo(g.spawn,true)
   return
  }
  g.rest-=dt;g.latch-=dt
  if(!k.has("KeyW"))g.rest=0
  const u=g.rest>0?0:+k.has('KeyW')-k.has('KeyS'),v=+k.has('KeyD')-k.has('KeyA')
  const run=k.has('ShiftLeft')||k.has('ShiftRight'),speed=(run?10.6:6.1)/max(1,hypot(u,v))
  const hands=g.latch>0?2:+(k.has('KeyQ')||k.has('Left'))+ +(k.has('KeyE')||k.has('Right'))
  g.grips=hands;grab(list,hands)
  if(g.hold){
   const {b,nx,nz}=g.hold
   if(hands&&g.energy>0){
    const rate=hands===2?5.7:3.2
    p.a=atan2(-nx,nz);p.vx=p.vy=p.vz=0;p.surface=null;p.ground=false;g.air=.5
    snap(p,b,nx,nz,.455)
    if(nx)p.z=clamp(p.z-nx*v*dt*3,b.n+.33,b.s-.33)
    else p.x=clamp(p.x+nz*v*dt*3,b.l+.33,b.r-.33)
    p.y=max(floorAt(list,p.x,p.y+.15,p.z,.25).high,p.y+u*rate*dt)
    g.step+=dt*(abs(u)+abs(v))*8
    g.energy=max(0,g.energy-dt*(hands===2?6.1:9.4)*(items.glove?.62:1))
    if(u>0&&b.top-p.y<1.17)vault(b,nx,nz)
    else if(p.y+1.76<b.base)g.hold=null
    return
   }
   p.vx=b.v||0;g.hold=null;g.cool=.18
   if(g.energy<=0)note('Руки устали!')
  }
  if(p.ground){g.energy=min(100,g.energy+dt*36);g.air=0}else g.air+=dt
  const f=sin(g.yaw),c=cos(g.yaw),ax=(u*f+v*c)*speed,az=(-u*c+v*f)*speed
  if(g.rope)p.a=g.yaw;else if(u||v)p.a=atan2(ax,-az)
  const rate=1-Math.exp(-(p.ground?16:2.9)*dt)
  p.vx=mix(p.vx,ax,rate);p.vz=mix(p.vz,az,rate)
  p.vy=max(-48,p.vy-22*dt)
  if(g.hook){
   const a=g.hook,dx=a.x-p.x,dy=a.y-p.y-1.18,dz=a.z-p.z,d=hypot(dx,dy,dz)
   a.life-=dt
   if(d<1.08||a.life<0){g.hook=null;grab(list,2);if(g.hold){g.latch=1.2;return}}
   else{p.vx=dx*26/d;p.vy=dy*26/d+1.6;p.vz=dz*26/d;p.ground=false}
  }
  const ox=p.x,oy=p.y,oz=p.z
  p.x=clamp(p.x+p.vx*dt,-limit,limit);p.z=clamp(p.z+p.vz*dt,-123,123)
  p.y+=p.vy*dt
  let floor=bed(p.x,p.z),base=null
  for(const b of list){
   if(!within(b,p.x,p.z,radius))continue
   if(oy>=b.top-.025||p.ground&&b.top-oy<=.29){
    if(b.top>floor){floor=b.top;base=b}
    continue
   }
   if(p.y+1.96<=b.base)continue
   if(oy+1.96<=b.base+.01){p.y=b.base-1.97;p.vy=min(0,p.vy);continue}
   const [,nx,nz]=edge(b,{x:ox,z:oz})
   if(moving(b)&&nx&&abs(b.v)>7){fall(b.v*.75,5,(p.z<b.z?-1:1)*6);return}
   snap(p,b,nx,nz,radius)
   if(nx)p.vx=0;else p.vz=0
  }
  if(p.y<=floor+.006&&p.vy<=0){
   if(floor<0){jumpTo(g.spawn,true);note('Снова на суше');return}
   p.y=floor;p.ground=true;p.surface=base
   if(p.vy< -20&&base?.type!=='pad'){fall(p.vx,3,p.vz);return}
   if(p.vy< -4)event('land')
   if(base?.type==='pad'){p.vy=29;p.ground=false;event('spring')}else p.vy=0
   if((u||v)&&g.t>g.last){event('step');g.last=g.t+(run?.227:.32)}
   g.step+=dt*hypot(p.vx,p.vz)*1.44
  }else{p.surface=null;p.ground=false}

  marks.forEach((m,i)=>{
   if(hypot(p.x-m.x,p.y+1-m.y,p.z-m.z)>2.15)return
   if(!items.visited.includes(i)){
    items.visited.push(i);items.coins+=90;save();event('win')
    note(items.visited.length===marks.length?'Все жетоны собраны! · +90 ₽':m.name+' · +90 ₽')
   }
   if(p.ground)g.checkpoint=[m.name,m.x,p.y,m.z,g.yaw]
  })
 }
 return Object.assign(g,{jumpTo,tick,trigger,save,nearCar,platform,target,eye})
}
