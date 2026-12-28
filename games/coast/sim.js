import {interact,prison,tickZone} from './access.js';
import {initPark,nearby,beginRide,leaveRide,tickPark,pierFloor,walkPier,buoyBarrier} from './park.js';
import {newTyres,land,slip,sheltered,updateSparks} from './road.js';
import {driveBy,stopFiring} from './driveby.js';
import {isBike,populate,settle,ridePlayer,rideTraffic,takeBike,ownerStep} from '../south/bikes.js';
import {point,rng,dist,clamp,sight,resolve,route,nearX,nearZ,ramps,xs,zs,barrier} from '../south/world.js';

import {guns,bags,places,races,locate,timer,boat,records} from './places.js';
import {battle} from './battle.js';
for(const [x,z] of [[-360,180],[-240,-300],[240,-180]])for(const a of [-14,14])for(const b of [-14,14])barrier(x+a,z+b,9,3.25,3.2);
const pi=Math.PI,abs=Math.abs,sin=Math.sin,cos=Math.cos;
export const turn=(a,b)=>Math.atan2(sin(b-a),cos(b-a));
const smooth=(v,to,n,dt)=>v+(to-v)*(1-Math.exp(-dt*n));
const colors=[0x32a4be,0xeeeeed,0xebb132,0x7643cd,0x153560,0xcc3c63,0x387868,0xe88254];
function vehicle(x,z,a,color,type='sport',ai=false){
 return {x,z,a,v:0,y:0,vy:0,pitch:0,tilt:0,steer:0,brake:false,slide:0,color,type,ai,active:true,life:100,boost:0}
}
const person=(x,z,a=0)=>({x,z,a,v:0,y:0,vy:0});

export function create(on,data={}){
 const rand=rng(918),pick=a=>a[Math.floor(rand()*a.length)];
 const load=i=>({in:guns[i].mag,left:guns[i].ammo});
 let g={dusk:data.dusk||0,on,hero:data.hero||0,time:0,money:data.money??1250,foot:person(426.5,294),ride:null,cars:[],peds:[],cops:[],heat:0,out:0,caught:0,goal:null,got:data.got||[],cool:0,hit:0,station:data.station??0,gun:data.gun||0,armed:true,hp:100,armor:data.armor||0,pack:data.pack||[load(0)],best:data.best||{},race:null,dead:0,assist:false,street:0};
 g.jailed=!!data.jailed;g.zone=null;initPark(g);g.sparks=[];stopFiring(g);
 const pos=()=>g.ride||g.foot,note=s=>on('note',s);
 const save=()=>on('save',{jailed:g.jailed,money:g.money,hero:g.hero,pack:g.pack,gun:g.gun,got:g.got,armor:g.armor,best:g.best,dusk:g.dusk,station:g.station});
 function award(n){g.money+=n;save()}
 function buy(cost,fn){
  if(g.money<cost){note('Не хватает '+(cost-g.money)+' $');on('miss');return false}
  g.money-=cost;fn();save();on('pass');return true
 }
 function shop(i){
  if(i<0)return buy(350,()=>g.armor=100);
  return buy(!g.pack[i]?guns[i].price:i===0?0:90,()=>{g.pack[i]=load(i);g.battle.equip(i)})
 }
 g.cars.push(vehicle(423.5,291,0,0x00b5c4),vehicle(-305,-154,0,0x181c2c,'suv'));
 g.cars[0].owned=true;
 for(let i=0;i<29;i++){
  const x=pick(xs),z=pick(zs),sign=i%2?1:-1;
  const parked=vehicle(x+sign*8.4,z+(z===360?-41:38)+rand()*14,sign===1?0:pi,pick(colors),i%3?'sport':'suv');
  // Clear the first stretch of seafront for acceleration.
  if(parked.x>427&&parked.z>0){parked.x=x-8.4;parked.a=pi}
  for(let j=0;j<6&&g.cars.some(c=>dist(c,parked)<12);j++)parked.z-=18;
  if(parked.z< -365)parked.z+=120;
  if(g.cars.some(c=>dist(c,parked)<10))parked.z+=30;
  g.cars.push(parked)
 }
 for(let i=0;i<46;i++){
  const dir=i%4,vertical=dir%2===0,sign=dir<2?1:-1;
  const lane=(i%7===0?6.4:3)*sign;
  const c=vehicle(vertical?pick(xs)+lane:rand()*840-420,vertical?rand()*720-360:pick(zs)+lane,dir*pi/2,pick(colors),i%4===1?'suv':'sport',true);
  c.v=c.cruise=8+rand()*9;
  if(dist(c,g.foot)<31)c.z-=120;
  g.cars.push(c)
 }
 for(let i=0;i<5;i++){const c=vehicle(0,0,0,0x161b2a,'patrol');c.active=false;g.cops.push(c)}
 for(let i=0;i<84;i++){
  const u=pick(xs)+(i%3?11.9:-12),z=rand()*720-360;
  const p=person(u,z,i%2?0:pi);p.v=1.2+rand()*.6;g.peds.push(p)
 }
 populate(g,vehicle);

 g.bikes[0].owner=null;g.bikes[0].owned=true;
 const fleet=[g.cars[0],g.bikes[0],g.cars[1]];
 g.boat=vehicle(481,313,0,0xff6c29,'boat');g.boat.owned=true;
 for(const c of [...g.cars,...g.cops]){newTyres(c);c.heading=c.a}
 
 function clearHeat(){g.eastAlert=null;g.heat=g.caught=g.out=g.grace=0;g.hidden=g.cover=false;g.lastSeen=null;for(const c of g.cops){c.active=false;c.officer.active=false}}
 function dispatch(i){
  const p=pos(),c=g.cops[i],delta=(i%2?-1:1)*(46+11*i);
  let x=nearX(p.x)+3,z=p.z+delta;
  if(abs(z)>365)z=p.z-delta;
  if(i%2){x=p.x+delta;z=nearZ(p.z)+3;if(abs(x)>425)x=p.x-delta}
  newTyres(c);Object.assign(c,{x,z,a:Math.atan2(p.x-x,z-p.z),v:14,life:100,active:true});
  resolve(c,1.46);Object.assign(c.officer,{active:false,hp:100,next:1.65})
 }
 function crime(n){
  n=clamp(n,1,5);
  for(let i=g.heat;i<n;i++)dispatch(i);
  if(n>g.heat){on('siren');g.grace=g.ride?3:5}
  g.heat=Math.max(n,g.heat);g.out=0;g.lastSeen=point(pos().x,pos().z)
 }
 function leave(){
  const c=g.ride;if(!c)return;
  stopFiring(g);c.v=c.y=c.vy=c.pitch=c.slide=c.skid=0;c.sparking=false;c.brake=false;settle(c);g.ride=null
 }
 function fail(s,arrest=false){
  if(g.dead)return;
  g.jailed=arrest;g.dead=2.35;g.race=g.goal=null;clearHeat();leave();
  const cost=Math.min(200,g.money);g.money-=cost;g.armor=0;g.hp=0;save();on('down',s+'  ·  −'+cost+' $')
 }
 function hurt(n){
  if(g.dead)return;
  g.hit=.22;g.combat=6;on('hurt');
  if(g.ride){g.ride.life=Math.max(0,g.ride.life-n*.77);if(!g.ride.life)fail('Транспорт разбит');return}
  let blocked=Math.min(n,g.armor);g.armor-=blocked;g.hp=Math.max(0,g.hp-n+blocked);
  if(!g.hp)fail('В больнице')
 }
 Object.assign(g,{pos,save,award,note,crime,hurt,shop});
 g.battle=battle(g);
 function nearest(){
  if(g.ride)return null;
  if(dist(g.foot,places[6])<7)return g.boat;
  let n=null,d=4.8;
  for(const c of g.cars){
   if(!c.active)continue;
   const gap=dist(c,g.foot);
   if(gap>=d||isBike(c)&&gap>3.55||!sight(g.foot,c))continue;
   d=gap;n=c
  }
  return n
 }
 function board(c){
  if(isBike(c))takeBike(c,g);
  if(!c.owned)crime(1);
  c.owned=true;c.ai=false;g.ride=c;g.last=c;g.reloading=0;
  stopFiring(g);c.driver=land(c);
  on('camera',c.a);on(isBike(c)?'ignition':'door')
 }
 function transfer(){
  if(g.zone||g.jailed)return;
  if(g.dead)return;
  if(!g.ride){
   const c=nearest();if(!c){note('Подойди ближе к транспорту');return}
   if(boat(c)){call(3);return}
   board(c);return
  }
  const c=g.ride;
  if(boat(c)){g.foot=person(461,313,-pi/2);on('camera',-pi/2)}
  else{
   if(abs(c.v)>6||c.y>.2){note('Сначала притормози');return}
   const gap=isBike(c)?1.28:2.02;
   let landing;
   for(const i of [1,-1]){
    const a=person(c.x+cos(c.a)*i*gap,c.z+sin(c.a)*i*gap,c.a);resolve(a,.39);
    if(sight(c,a)&&dist(c,a)>gap-.32){landing=a;break}
   }
   if(!landing){note('Проедь чуть дальше');return}
   g.foot=landing
  }
  cancel();leave();on('door')
 }
 function cancel(){if(g.race){g.race=g.goal=null;note('Заезд отменён')}}
 function available(){
  if(g.zone||g.jailed)return false;
  if(g.dead)return false;
  if(g.heat){note('Сначала уйди от погони');return false}
  return true
 }
 function call(i,at){
  if(!available())return false;
  leaveRide(g,true);
  const c=i===3?g.boat:fleet[i],p=pos();
  let {x,z,a}=at||p;
  if(!at){
   if(abs(nearX(x)-x)<abs(nearZ(z)-z)){x=nearX(x)+4;z=clamp(z,-358,358);a=0}
   else{z=nearZ(z)+4;x=clamp(x,-420,420);a=pi/2}
  }
  if(i===3){x=481;z=313;a=.17}
  cancel();leave();
  if(i!==3){
   for(let j=0;j<8&&g.cars.some(o=>o!==c&&dist(o,{x,z})<5);j++){x+=sin(a)*6;z-=cos(a)*6}
  }
  Object.assign(c,{x,z,a,owned:true,ai:false,life:100,active:true,v:0,y:0,vy:0,steer:0,slide:0,tilt:0,pitch:0});
  newTyres(c);settle(c);if(i!==3)resolve(c,1.85);board(c);g.goal=null;return true
 }
 function travel(id){
  if(!available())return false;
  leaveRide(g,true);
  const a=places[id];cancel();leave();g.goal=null;
  if([2,3,4].includes(id))call(0,a);
  else if(id===6)call(3);
  else{g.foot=person(a.x,a.z,a.a);g.foot.y=g.foot.floor=pierFloor(g.foot);on('camera',a.a)}
  if(id===1){g.armed=true;note('Сбей пять мишеней. Тут можно стрелять.')}
  if(id===2||id===3)race(id-2);
  if(id===4){g.ride.boost=30;note('Газ прямо на трамплин!')}
  return true
 }
 function race(id){
  if(!g.ride||boat(g.ride)!==(id===2))return;
  g.race={id,n:0,t:0,moving:false};g.goal=races[id][0];note(records[id]+'  ·  газ для старта')
 }
 function service(){
  const c=g.ride;
  if(g.race){cancel();return}
  if(boat(c)){if(dist(c,point(481,313))<55)race(2);else note('Старт у южного причала');return}
  const a=locate(pos(),10);
  if(a?.kind==='range'&&!c){g.pack[0]=load(0);g.battle.equip(0);note('Получены патроны');return}
  if(a?.kind==='shop'){on('shop');return}
  if(!c){on('shop');return}
  if(a&&(a.id===2||a.id===3)){race(a.id-2);return}
  on('horn')
 }
 function act(k){
  if(g.dead)return;
  if((k==='KeyE'||k==='KeyF')&&interact(g))return;
  if(g.zone&&k!=='KeyN')return;
  if(k==='KeyF'||k==='KeyE'){
   if(g.trip){leaveRide(g);return}
   const id=nearby(g);if(id>=0){beginRide(g,id);return}
  }
  if(g.trip&&k!=='KeyN'&&k!=='KeyV')return;
  if(k==='KeyF')transfer();
  if(k==='KeyE')service();
  if(k==='KeyR'){
   if(!g.ride||land(g.ride)&&(g.focus||g.aim||g.pack[g.gun].in===0))g.battle.reload();
   else if(available()){const c=g.ride;c.v=c.y=c.vy=c.slide=c.pitch=0;settle(c);on('camera',c.a);note('Остановка')}
  }
  if(k==='KeyT')crime(g.heat+1);
  if(k==='KeyN'){g.dusk=(g.dusk+1)%3;save();note(['День','Закат','Ночь'][g.dusk])}
  if(k==='KeyV'){g.station=(g.station+1)%3;save();note(['Радио · Берег','Радио · Вечер','Радио выключено'][g.station])}
  if(k==='KeyQ')g.battle.select();
  if(/^Digit[0-4]$/.test(k))g.battle.equip(+k[5]-1);
  if(k==='Space'&&!g.ride&&g.foot.y<=pierFloor(g.foot)+.001){g.foot.vy=5.45;on('jump')}
 }
 function repair(){if(!g.ride)return false;return buy(180,()=>{g.ride.life=100;g.ride.boost=60;newTyres(g.ride);g.ride.slide=0})}
 function medic(){return buy(100,()=>g.hp=100)}
 function sail(c,keys,dt){
  const dir=+keys.has('KeyD')-keys.has('KeyA'),gas=keys.has('KeyW'),brake=keys.has('KeyS'),turbo=keys.has('ShiftLeft')||keys.has('ShiftRight');
  c.steer=smooth(c.steer,dir,7,dt);c.v=smooth(c.v,brake?-10:gas?(turbo?51:31):0,brake?2:.85,dt);
  c.a+=dt*c.steer*(1.9-abs(c.v)*.021);c.bank=c.steer*c.v*.006;
  c.x+=dt*sin(c.a)*c.v;c.z-=dt*cos(c.a)*c.v;
  buoyBarrier(c);
  if(c.x<477||c.x>890||abs(c.z)>617){c.x=clamp(c.x,477,890);c.z=clamp(c.z,-617,617);c.v*=-.43;if(!g.cool){note('Развернись  ·  F вернёт на причал');g.cool=2}}
  
 }
 function drive(c,keys,dt){
  if(boat(c)){sail(c,keys,dt);return}
  const suv=c.type==='suv',gas=keys.has('KeyW'),stop=keys.has('KeyS'),drift=keys.has('Space'),dir=+keys.has('KeyD')-keys.has('KeyA'),speed=abs(c.v);
  c.brake=drift||stop&&c.v>0;
  c.boost=Math.max(0,c.boost-dt);
  const boost=c.boost>0?1.35:1;
  const bike=isBike(c);
  if(bike)ridePlayer(c,keys,dt,boost);
  else{
  c.v+=dt*((gas?(c.v< -1?25:(suv?10:13)*boost):0)-(stop?(c.v>1?23:7):0)-c.v*speed*.0049);
  const coast=dt*(drift?11:gas||stop?.3:2.4);
  c.v=clamp(Math.sign(c.v)*Math.max(0,abs(c.v)-coast),-12,(suv?38:46)*boost);
  c.steer=smooth(c.steer,dir,11,dt);
  c.tilt=smooth(c.tilt,c.steer*clamp(c.v/240,-.03,.086),7,dt);
  if(!c.y){
   c.a+=dt*c.steer*clamp(c.v/6,-1,1)*(drift?2.66:2.03-.022*speed);
   c.slide=smooth(c.slide,drift?-c.steer*c.v*.63:-c.steer*c.v*.066,drift?6:4,dt)
  }
  }
  slip(g,c,dt,true);
  c.x+=(sin(c.a)*c.v+cos(c.a)*c.slide)*dt;c.z+=(-cos(c.a)*c.v+sin(c.a)*c.slide)*dt;
  if(resolve(c,bike?.9:1.88)){
   if(speed>6)crash(c,speed*.46);
   c.v*=-.27;c.slide=0;settle(c)
  }
  if(!c.y&&speed>12)for(let r of ramps){
   const xdir=r.x!==300&&r.x!==-180;
   if(abs((xdir?c.x-r.x:r.z-c.z)+3)<1.1&&abs(xdir?c.z-r.z:c.x-r.x)<3.5&&c.v*(xdir?sin(c.a):cos(c.a))>11){
    c.vy=7.8+speed*.094;c.y=.1;g.jump=point(c.x,c.z);break
   }
  }
  if(c.y){
   c.vy-=17*dt;c.y=Math.max(0,c.y+c.vy*dt);c.pitch=c.vy*.024;
   if(!c.y){const d=Math.round(dist(c,g.jump));c.pitch=0;on('land');if(d>12){g.best.jump=Math.max(d,g.best.jump||0);award(d*5);note('Прыжок '+d+' м  ·  +'+d*5+' $')}}
  }
 }
 function crash(c,damage){
  if(g.cool>0)return;
  c.life=Math.max(0,c.life-damage);g.cool=.58;g.hit=.33;on('crash');
  if(!c.life)fail(isBike(c)?'Мотоцикл разбит':'Машина разбита')
 }
 function walk(p,keys,dt,yaw){
  const last={x:p.x,z:p.z};
  const f=+keys.has('KeyW')-keys.has('KeyS'),s=+keys.has('KeyD')-keys.has('KeyA');
  if(f||s){
   const a=yaw+Math.atan2(s,f);
   p.a+=turn(p.a,a)*(1-Math.exp(-dt*18));p.v=keys.has('ShiftLeft')||keys.has('ShiftRight')?8.6:5.2;
   p.x+=sin(a)*p.v*dt;p.z-=cos(a)*p.v*dt
  }else p.v=0;
  walkPier(p,last);
  const floor=pierFloor(p);
  if(!p.vy&&p.y<=pierFloor(last)+.001)p.y=floor;
  p.floor=floor;p.vy-=14*dt;p.y=Math.max(floor,p.y+p.vy*dt);if(p.y===floor)p.vy=0;
  if(p.v&&g.time>(g.step||0)&&p.y===floor){on('step');g.step=g.time+(p.v>6?.26:.34)}
 }

 function traffic(dt,p){
  for(let c of g.cars){
   if(!c.active){if(c.repairAt<g.time&&dist(c,p)>20){c.active=true;c.life=100;newTyres(c)}continue}
   if(c.broken&&c!==p){
    slip(g,c,dt);
    if(c.ai)resolve(c,isBike(c)?.89:1.45)
   }
   if(c.ai&&isBike(c)){
    if(c.broken){
     const cruise=c.cruise;c.cruise*=.43;
     const angle=c.a;c.a=c.heading;rideTraffic(c,p,!g.ride,dt);c.a=angle;c.cruise=cruise
    }else rideTraffic(c,p,!g.ride,dt)
   }
   else if(c.ai){
    c.v=smooth(c.v,c.cruise*(c.broken?.54:1),1,dt);c.x+=sin(c.a)*c.v*dt;c.z-=cos(c.a)*c.v*dt;
    if(c.x>437)c.x=-436;if(c.x< -437)c.x=436;if(c.z>375)c.z=-374;if(c.z< -375)c.z=374
   }
   if(c!==p&&dist(c,p)<4.8&&c.active&&p.y<1.2){
    const dx=p.x-c.x,dz=p.z-c.z,u=cos(c.a)*dx+sin(c.a)*dz,v=-sin(c.a)*dx+cos(c.a)*dz;
    const r=isBike(p)?.61:g.ride?1.18:.4,w=(isBike(c)?.4:1.08)+r,l=(isBike(c)?1.17:2.5)+r;
    if(abs(u)>w||abs(v)>l)continue;
    if(!g.ride&&isBike(c)&&c.ai){c.wait=2;c.v=0}
    if(g.ride&&abs(c.v-p.v)>5&&g.time>(c.bounce||0)){
     crash(p,Math.min(17,abs(c.v-p.v)*.28));p.v*=.63;settle(p);
     if(!g.heat&&abs(p.v)>9)crime(1)
    }
    if(c.ai&&(!isBike(c)||g.ride)){
     if(g.time>(c.bounce||0)){
      const change=(u>0?-1:1)*(isBike(c)?1.35:3.45);
      c.x+=cos(c.a)*change;c.z+=sin(c.a)*change;
      c.bounce=g.time+2;
     }
     continue
    }
    const a=w-abs(u)<l-abs(v)?(Math.sign(u)||1)*w-u:0,b=a?0:(Math.sign(v)||1)*l-v;
    p.x+=a*cos(c.a)-b*sin(c.a);p.z+=a*sin(c.a)+b*cos(c.a);resolve(p,r)
   }
  }

  for(let h of g.peds){
   if(h.out){h.out=Math.max(0,h.out-dt);if(!h.out)h.z=h.z>0?-355:355;continue}
   if(h.walking){ownerStep(h,dt);continue}
   h.panic=Math.max(0,(h.panic||0)-dt);
   if(h.panic){h.a=h.z>p.z?pi:0;h.v=5.9}else h.v=1.51;
   h.z-=cos(h.a)*h.v*dt;if(abs(h.z)>366){h.a+=pi;h.z=clamp(h.z,-366,366)}
   if(g.ride&&abs(p.v)>9&&dist(h,p)<1.34){h.out=19;crime(Math.max(g.heat,2))}
  }
 }
 function police(dt,p){
  if(!g.heat)return;
  if(g.eastAlert){
   if(g.time<g.eastAlert.due-1e-7)return;
   clearHeat();crime(5);note('Полиция прибыла. Уходи от погони!')
  }
  const cover=sheltered(p);
  let close=false,seen=false;
  for(const c of g.cops){
   const h=c.officer;
   if(c.active&&dist(c,p)<108&&sight(c,p,.04)||h.active&&h.hp>0&&dist(h,p)<68&&sight(h,p,.04)){seen=true;break}
  }
  g.cover=cover;
  g.hidden=cover&&!seen&&g.time-g.lastShot>1.1;
  if(!g.hidden)g.lastSeen=point(p.x,p.z);
  const target=g.hidden&&g.lastSeen?g.lastSeen:p;
  for(let i=0;i<g.heat;i++){
   const c=g.cops[i],h=c.officer;
   if(!c.active){
    if(c.repairAt<=g.time&&!boat(p))dispatch(i);
    continue
   }
   const gap=dist(c,p);
   if(!g.hidden&&!boat(p)&&gap>145&&!h.active){dispatch(i);continue}
   const d=dist(c,target),vis=sight(c,target,1.42),goal=vis?target:route(c,target).slice(1).find(x=>dist(c,x)>5)||target;
   const angle=turn(c.a,Math.atan2(goal.x-c.x,c.z-goal.z));
   c.a+=clamp(angle,-3*dt,3*dt);
   const maxSpeed=22+g.heat*3.4+clamp((d-55)*.26,0,22);
   const pursuit=Math.min(maxSpeed,vis?d*.94+3:28)*(1-clamp(abs(angle)*.48,0,.92));
   const rolling=d>4.2&&(!h.active||d>32);
   c.v=smooth(c.v,rolling?pursuit*(c.broken?.56:1):0,2.4,dt);
   slip(g,c,dt);
   if(rolling||c.broken&&c.v>.65){
    c.x+=sin(c.a)*c.v*dt;c.z-=cos(c.a)*c.v*dt;if(resolve(c,1.56))c.a+=1.8*dt
   }
   if(gap<6&&sight(c,p)&&abs(p.v)<3&&h.hp>0)close=true;
   if(!g.hidden&&g.heat>=2&&vis&&d<26&&!h.active&&h.hp>0&&abs(p.v)<12){
    Object.assign(h,{x:c.x+1.9*cos(c.a),z:c.z+1.9*sin(c.a),active:true,next:1.48});resolve(h,.39);h.base=point(h.x,h.z)
   }
   if(h.active&&dist(p,h)>53)h.active=false;
   if(g.heat>=2&&land(g.ride)&&!g.hidden&&gap>7&&gap<32&&vis&&!h.active&&g.time>=(g.nextPatrolShot||0)){
    g.nextPatrolShot=g.time+3.2;g.battle.shootTyre(c,p,.38)
   }
   if(h.hp<=0&&g.time-h.fall>9){h.hp=100;h.active=false}
  }
  g.grace-=dt;g.caught=close&&g.grace<=0?g.caught+dt:0;
  if(g.caught>4.75){fail('Задержание',true);return}
  g.out=g.hidden&&!close?g.out+dt:0;
  if(g.out>5){const n=g.heat*125;clearHeat();award(n);note('Ушёл от погони  +'+n+' $');on('pass')}
 }
 function tick(dt,keys,camera){
  g.time+=dt;updateSparks(g,dt);g.cool=Math.max(0,g.cool-dt);g.hit=Math.max(0,g.hit-dt);
  if(g.dead){
   g.dead=Math.max(0,g.dead-dt);if(!g.dead){g.hp=100;if(g.jailed)prison(g);else{travel(0);g.pack[0]=load(0);g.battle.equip(0)}on('back')}
   return
  }
  if(g.zone){
   if(g.zone.kind==='roof'){tickPark(g,dt);traffic(dt,pos())}
   tickZone(g,keys,dt,camera.yaw,()=>fail('Задержание',true));return
  }
  const riding=!!g.trip;
  tickPark(g,dt);
  if(riding){traffic(dt,pos());g.battle.tick(dt);return}
  const p=pos();
  if(g.ride)drive(p,keys,dt);else{
   walk(p,keys,dt,camera.yaw);
   p.armed=g.armed?g.gun+1:0;p.pitch=camera.pitch;p.raised=g.aim||keys.has('Fire')||g.time-g.lastShot<.9;
   if(p.raised)p.a=camera.yaw;
   p.loading=g.reloading>0;p.kick=g.flash
  }
  if(g.dead)return;
  traffic(dt,p);if(g.dead)return;
  police(dt,p);if(g.dead)return;
  g.battle.tick(dt);if(g.dead)return;
  if(land(g.ride))driveBy(g,keys,camera,dt);
  else if(!g.ride&&keys.has('Fire')&&camera.ray)g.battle.fire(camera.ray);
  if(g.hp<100&&!g.combat)g.hp=Math.min(100,g.hp+dt*3.4);
  if(!boat(p))for(let i=0;i<bags.length;i++){
   const bag=bags[i];if(g.got.includes(i)||dist(bag,p)>3.55)continue;
   const j=bag.gun;g.got.push(i);if(j>=0){g.pack[j]=load(j);g.battle.equip(j)}
   award(375);note('Тайник  '+g.got.length+'/10   +375 $'+(j>=0?'  ·  '+guns[j].name:''));on('pass')
  }
  if(g.race){
   const r=g.race;if(abs(p.v)>.5)r.moving=true;
   if(r.moving)r.t+=dt;
   if(dist(p,g.goal)<(r.id===2?26:15)){
    g.goal=races[r.id][++r.n];on('pass');
    if(!g.goal){
     const record=!g.best[r.id]||g.best[r.id]>r.t;
     if(record)g.best[r.id]=r.t;
     award(record?900:400);note((record?'Рекорд  ':'Финиш  ')+timer(r.t)+(record?'  +900 $':'  +400 $'));g.race=null
    }
   }
  }else if(g.goal&&dist(p,g.goal)<7){g.goal=null;note('На месте')}
  if(g.ride&&!boat(p)){
   const drift=abs(p.slide)>4&&keys.has('Space')&&p.v>7;
   if((drift||p.stunt||abs(p.skid)>2.4)&&!p.y){
    g.street+=abs(p.v)*dt;g.combo=p.stunt||'Дрифт';
    if(g.street>=20){g.street-=20;award(45);g.reward=g.time}
   }else{g.combo='';g.street=0}
  }else{g.combo='';g.street=0}
 }
 return Object.assign(g,{restore:()=>{if(g.jailed)prison(g)},nearest,act,transfer,travel,call,cancel,tick,repair,medic,clearHeat})
}
