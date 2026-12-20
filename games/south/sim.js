import {isBike,populate,settle,ridePlayer,rideTraffic,takeBike,ownerStep} from './bikes.js';
import {point,rng,dist,clamp,sight,resolve,route,nearX,nearZ,ramps,tapes,xs,zs} from './world.js';
import {stages,chapters,shops,endings} from './story.js';
const pi=Math.PI,abs=Math.abs,sin=Math.sin,cos=Math.cos;
export const turn=(a,b)=>Math.atan2(sin(b-a),cos(b-a));
const smooth=(v,to,n,dt)=>v+(to-v)*(1-Math.exp(-dt*n));
const colors=[0x32a4be,0xeeeeed,0xebb132,0x7643cd,0x153560,0xcc3c63,0x387868,0xe88254];
function vehicle(x,z,a,color,type='sport',ai=false){
 return {x,z,a,v:0,y:0,vy:0,pitch:0,tilt:0,steer:0,brake:false,slide:0,color,type,ai,active:true,life:100,boost:0}
}
const person=(x,z,a=0)=>({x,z,a,v:0,y:0,vy:0});
const vanSpot=()=>vehicle(-305,-154,0,0x181c2c,'suv');
export function create(story,on,save){
 const rand=rng(918),pick=a=>a[Math.floor(rand()*a.length)];
 let g={dusk:0,story,on,hero:0,time:0,stage:0,money:0,foot:person(422,294),ride:null,cars:[],peds:[],cops:[],heat:0,out:0,caught:0,clock:0,goal:null,checkpoint:null,got:[],cool:0,waypoint:null,tuning:false,station:0};
 g.cars.push(vehicle(424,291,0,0xe52c38),vanSpot());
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
 for(let i=0;i<3;i++){const c=vehicle(0,0,0,0x161b2a,'patrol');c.active=false;g.cops.push(c)}
 for(let i=0;i<84;i++){
  const u=pick(xs)+(i%3?11.9:-12),z=rand()*720-360;
  const p=person(u,z,i%2?0:pi);p.v=1.2+rand()*.6;g.peds.push(p)
 }
 populate(g,vehicle);
 const pos=()=>g.ride||g.foot;
 function announce(s){on('toast',s)}
 function clearHeat(){g.heat=g.caught=g.out=0;for(const c of g.cops)c.active=false}
 function wanted(n){
  const p=pos();
  for(let i=g.heat;i<n;i++){
   const c=g.cops[i],off=(i%2===0?1:-1)*(47+20*i);
   let x=nearX(p.x)+3,z=p.z+off;
   if(abs(z)>365)z=p.z-off;
   if(i===1){x=p.x+off;z=nearZ(p.z)+3;if(abs(x)>425)x=p.x-off}
   Object.assign(c,{x,z,a:Math.atan2(p.x-x,z-p.z),v:12,active:true});
   resolve(c,1.45)
  }
  g.heat=Math.max(n,g.heat);g.out=0;g.grace=g.ride?3:8;on('siren')
 }
 function snapshot(){
  const p=pos();
  return {stage:g.stage,money:g.money,hero:g.hero,got:[...g.got],x:p.x,z:p.z,a:p.a,ride:g.cars.indexOf(g.ride),last:g.cars.indexOf(g.lastCar),park:g.lastCar&&[g.lastCar.x,g.lastCar.z,g.lastCar.a],van:[g.cars[1].x,g.cars[1].z,g.cars[1].a]}
 }
 function checkpoint(){g.checkpoint=snapshot();if(g.story)on('save',g.checkpoint)}
 function restore(s){
  if(!s)return;
  g.stage=s.stage;g.money=s.money;g.hero=s.hero;g.got=[...s.got];g.lastCar=g.cars[s.last];
  g.foot=person(s.x,s.z,s.a);g.ride=g.cars[s.ride]||null;
  function place(c,[x,z,a]){if(isBike(c)){settle(c);c.owner=null}Object.assign(c,{x,z,a,ai:false,active:true,v:0,life:100,y:0,vy:0,brake:false,pitch:0,slide:0,tilt:0,steer:0})}
  place(g.cars[1],s.van);
  if(g.lastCar&&s.park){place(g.lastCar,s.park);g.lastCar.owned=true}
  if(g.ride)place(g.ride,[s.x,s.z,s.a]);
  g.peds=g.peds.filter(p=>!p.walking);clearHeat();g.clock=0;g.cool=0;g.tuning=false;g.hit=0;on('camera',s.a)
 }
 function startStep(){
  const s=stages[g.stage];if(!g.story||!s)return;
  if(s.time)g.clock=s.time;
  if(s.stars)wanted(s.stars);
  if(s.line)on('line',s);
  if(s.ch!==stages[g.stage-1]?.ch)announce((s.ch+1)+'  /  '+chapters[s.ch]);
  if(s.kind!=='race'&&s.kind!=='escape'&&!g.heat)checkpoint()
 }
 function advance(){
  const s=stages[g.stage++];
  on('pass');
  if(s.reward){
   g.money+=s.reward;g.clock=0;clearHeat();
   g.hero=s.ch===2?1:s.ch===3?0:g.hero;
   on('chapter',{title:chapters[s.ch],reward:s.reward,ch:s.ch})
  }
  startStep()
 }
 function retry(){g.failed=false;restore(g.checkpoint);startStep();on('retry')}
 function fail(reason){
  if(g.story){g.failed=true;on('fail',reason)}
  else{clearHeat();g.money=Math.max(0,g.money-250);recover();announce(reason+'  ·  −250 $')}
 }
 function recover(){
  const p=pos(),x=nearX(p.x),z=nearZ(p.z);
  if(abs(x-p.x)<abs(z-p.z))p.x=x+3;else p.z=z+3;
  settle(p);Object.assign(p,{v:0,y:0,vy:0,slide:0,pitch:0,tilt:0,steer:0,life:100});
  on('camera',p.a);on('repair')
 }
 function nearest(){
  let n=null,d=4.65;
  for(const c of g.cars){
   const range=dist(c,g.foot);
   if(!c.active||range>=d||!sight(c,g.foot))continue;
   if(isBike(c)?range>3.55:abs(c.v)>=4)continue;
   n=c;d=range
  }
  return n
 }
 function transfer(){
  if(g.ride){
   const c=g.ride;if(abs(c.v)>6||c.y>.2){announce('Сначала притормози');return}
   const gap=isBike(c)?1.24:1.95;
   const beach=c===g.cars[0]&&dist(c,{x:424,z:291})<3;
   let landing;
   for(let i of (beach?[1,-1]:[-1,1])){
    const p=person(c.x+i*gap*cos(c.a),c.z+i*gap*sin(c.a),c.a);resolve(p,.4);
    if(dist(p,c)>gap-.29&&sight(p,c)){landing=p;break}
   }
   if(!landing){announce('Проедь чуть дальше');return}
   g.foot=landing;settle(c);c.v=0;c.brake=false;g.ride=null;g.lastCar=c;on(isBike(c)?'stand':'door')
  }else{
   const c=nearest();if(!c){announce('Подойди ближе к машине или мотоциклу');return}
   if(isBike(c)){takeBike(c,g);on('ignition');if(!c.owned)announce('Мотоцикл угнан')}
   else on('door');
   g.ride=g.lastCar=c;c.ai=false;on('camera',c.a);
   if(!c.owned&&c!==g.cars[0]&&!(c===g.cars[1]&&g.stage===13)&&(!g.story||!g.heat))wanted(1);
   c.owned=true
  }
 }
 function objective(){
  if(!g.story)return g.waypoint;
  const s=stages[g.stage];
  if(s.kind==='enter')return g.cars[0];
  if(s.kind==='steal'||(s.kind==='van'||(s.kind==='escape'&&s.ch===2))&&g.ride!==g.cars[1])return g.cars[1];
  if(s.kind==='escape')return null;
  if(!g.ride&&['race','drive','van'].includes(s.kind)&&g.lastCar&&dist(g.lastCar,g.foot)>5)return g.lastCar;
  return s
 }
 function quest(dt){
  const p=pos();
  if(!g.story){
   if(g.waypoint&&dist(p,g.waypoint)<9){announce('Ты на месте');g.waypoint=null}
   return
  }
  const s=stages[g.stage],c=g.ride,d=dist(s,p);
  if(s.kind==='enter'&&c===g.cars[0]||s.kind==='steal'&&c===g.cars[1]||
   s.kind==='escape'&&!g.heat&&(s.ch!==2||c===g.cars[1])||
   s.kind==='drive'&&c&&d<14||s.kind==='van'&&c===g.cars[1]&&d<14||s.kind==='race'&&c&&d<16){
    advance();return
  }
  if(g.clock>0){g.clock-=dt;if(g.clock<=0){g.clock=0;fail('Время вышло')}}
 }
 function interact(){
  const s=g.story&&stages[g.stage];
  if(s?.action&&dist(s,pos())<5&&!g.ride){
   if(s.kind==='tune'){
    if(!g.tuning){g.tuning=true;g.dial=-1.45;return}
    if(abs(Math.sin(g.dial))>.33){on('miss');return}
    g.tuning=false;advance()
   }else if(s.kind==='finish'){clearHeat();g.clock=0;on('choice')}
   else advance()
  }else if(g.ride&&shops.some(s=>dist(s,pos())<10)){
   if(g.money<200){announce('Нужно 200 $');return}
   g.money-=200;g.ride.life=100;g.ride.boost=45;on('repair');announce('Ремонт и турбо  ·  45 с')
  }else if(g.ride)on('horn')
 }
 function act(key){
  if(key==='KeyF'&&!g.tuning)transfer();
  if(key==='KeyE')interact();
  if(key==='KeyR'&&!g.tuning){
   if(g.heat){announce('Сначала уйди от погони');return}
   recover();announce('Возврат на дорогу')
  }
  if(key==='KeyN'&&!g.story){g.dusk=1-g.dusk;announce(g.dusk?'Соль-Бей ночью':'Закат в Соль-Бей')}
  if(key==='Tab'&&!g.story){g.hero=1-g.hero;on('pass')}
  if(key==='Space'&&!g.ride&&g.foot.y<=0&&!g.tuning){g.foot.vy=5.45;on('jump')}
  if(key==='KeyT'&&!g.story){wanted(Math.min(3,g.heat+1))}
 }
 function drive(c,keys,dt){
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
   if(!c.y){const d=Math.round(dist(c,g.jump));c.pitch=0;on('land');if(d>12){g.money+=d*5;announce('Прыжок '+d+' м  ·  +'+d*5+' $')}}
  }
 }
 function crash(c,damage){
  if(g.cool>0)return;
  c.life=Math.max(0,c.life-damage);g.cool=.58;g.hit=.33;on('crash');
  if(!c.life)fail(isBike(c)?'Мотоцикл разбит':'Машина разбита')
 }
 function walk(p,keys,dt,yaw){
  const f=+keys.has('KeyW')-keys.has('KeyS'),s=+keys.has('KeyD')-keys.has('KeyA');
  if((f||s)&&!g.tuning){
   const a=yaw+Math.atan2(s,f);
   p.a+=turn(p.a,a)*(1-Math.exp(-dt*18));p.v=keys.has('ShiftLeft')||keys.has('ShiftRight')?8.6:5.2;
   p.x+=sin(a)*p.v*dt;p.z-=cos(a)*p.v*dt
  }else p.v=0;
  p.vy-=14*dt;p.y=Math.max(0,p.y+p.vy*dt);if(p.y===0)p.vy=0;
  resolve(p,.39);
  if(p.v&&g.time>(g.step||0)&&!p.y){on('step');g.step=g.time+(p.v>6?.26:.34)}
 }
 function traffic(dt,p){
  for(let c of g.cars){
   if(c.ai&&isBike(c))rideTraffic(c,p,!g.ride,dt);
   else if(c.ai){
    c.v=smooth(c.v,c.cruise,1,dt);c.x+=sin(c.a)*c.v*dt;c.z-=cos(c.a)*c.v*dt;
    if(c.x>437)c.x=-436;if(c.x< -437)c.x=436;if(c.z>375)c.z=-374;if(c.z< -375)c.z=374
   }
   if(c!==p&&dist(c,p)<4.8&&c.active&&p.y<1.2){
    const dx=p.x-c.x,dz=p.z-c.z,u=cos(c.a)*dx+sin(c.a)*dz,v=-sin(c.a)*dx+cos(c.a)*dz;
    const r=isBike(p)?.61:g.ride?1.18:.4,w=(isBike(c)?.4:1.08)+r,l=(isBike(c)?1.17:2.5)+r;
    if(abs(u)>w||abs(v)>l)continue;
    if(!g.ride&&isBike(c)&&c.ai){c.wait=2;c.v=0}
    if(g.ride&&abs(c.v-p.v)>5&&g.time>(c.bounce||0)){
     crash(p,Math.min(17,abs(c.v-p.v)*.28));p.v*=.63;settle(p);
     if(!g.story&&!g.heat&&abs(p.v)>9)wanted(1)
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
  for(let h of g.peds){if(h.walking){ownerStep(h,dt);continue}h.z-=cos(h.a)*h.v*dt;if(abs(h.z)>366){h.a+=pi;h.z=clamp(h.z,-366,366)}}
 }
 function police(dt,p){
  if(!g.heat)return;
  let seen=false,close=false;
  for(let c of g.cops)if(c.active){
   let d=dist(c,p),vis=sight(c,p,1.8),goal=p;
   if(!vis){goal=route(c,p).slice(1).find(x=>dist(c,x)>6)||p}
   const target=Math.atan2(goal.x-c.x,c.z-goal.z),angle=turn(c.a,target);
   c.a+=clamp(angle,-3.4*dt,3.4*dt);
   c.v=smooth(c.v,Math.min(17+g.heat*4.4,vis?d*.77+4:22)*(1-clamp(abs(angle)*.51,0,.89)),2.4,dt);
   if(d>4.1){c.x+=sin(c.a)*c.v*dt;c.z-=cos(c.a)*c.v*dt;if(resolve(c,1.56))c.a+=1.8*dt}
   if(vis&&d<67+g.heat*8)seen=true;
   if(d<5.5&&abs(p.v)<4)close=true
  }
  g.grace-=dt;
  g.caught=close&&g.grace<=0?g.caught+dt:0;
  if(g.caught>4.5){fail('Патруль вас задержал');return}
  g.out=seen||g.grace>0?0:g.out+dt;
  if(g.out>4.97){clearHeat();announce('Погоня окончена');on('pass')}
 }
 function tick(dt,keys,yaw){
  g.time+=dt;g.cool=Math.max(0,g.cool-dt);g.hit=Math.max(0,(g.hit||0)-dt);
  if(g.tuning)g.dial+=dt*2.58;
  const p=pos();if(g.ride)drive(p,keys,dt);else walk(p,keys,dt,yaw);
  if(g.failed)return;traffic(dt,p);if(g.failed)return;police(dt,p);if(g.failed)return;quest(dt);
  for(let i=0;i<tapes.length;i++)if(!g.got.includes(i)&&dist(p,tapes[i])<3.5){
   g.got.push(i);g.money+=350;on('pass');announce('Кассета '+g.got.length+' / '+tapes.length+'  ·  +350 $')
  }
  g.goal=objective()
 }
 function finish(i){g.money+=endings[i][2];g.dusk=1;on('end',i);g.story=false;g.goal=null}
 if(save)restore(save);
 if(!story){g.ride=g.lastCar=g.cars[0];g.money=1000;g.got=save?.got||[];announce('Соль-Бей')}
 startStep();g.goal=objective();
 return Object.assign(g,{pos,nearest,act,tick,retry,finish,objective})
}
