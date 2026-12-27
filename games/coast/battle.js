import {vehicleHit,puncture,wheelPosition,land} from './road.js';
import {firePoint} from './driveby.js';
import {dist,clamp,resolve,sight,solid} from '../south/world.js';
import {guns,inRange,places} from './places.js';
const {cos,sin,abs,sqrt,atan2}=Math;
const toward=(a,b)=>atan2(b.x-a.x,a.z-b.z);
const man=(x,z,cop=false)=>({x,z,base:{x,z},a:0,y:0,v:0,hp:100,cop,next:1.35,angry:0,active:true,armed:1});
// Intersect the view ray with the closest solid. Each shot has a fixed reach.
function intersect(ray,x,y,z,w,h,d,max){
 let lo=0,hi=max;
 for(const [o,v,r] of [[x-ray.x,ray.dx,w],[y-ray.y,ray.dy,h],[z-ray.z,ray.dz,d]]){
  if(abs(v)<.00001){if(abs(o)>r)return Infinity;continue}
  const a=(o-r)/v,b=(o+r)/v;
  lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
  if(lo>hi)return Infinity
 }
 return lo
}
export function battle(g){
 const msg=g.note;
 const groups=places.slice(7,9).map((base,i)=>{
  const x=i?240:-240,z=i?-180:-300;
  return {base,crew:[man(x-6,z),man(x+5,z-7),man(x+11,z+7)],again:0}
 });
 g.groups=groups;
 const patrol=g.cops.map(c=>{const h=man(0,0,true);h.active=false;c.officer=h;return h});
 g.enemies=[...groups.flatMap(o=>o.crew),...patrol];
 g.targets=Array.from({length:5},(_,i)=>({x:461+(i%2)*2,z:153+(i-2)*3.2,y:i%2?2.32:1.42,down:0}));
 g.lines=[];g.bursts=[];g.lastShot=-5;g.reloading=0;g.flash=0;g.confirm=0;g.combat=0;g.next=0;
 function beam(a,b,foe=false){g.lines.push({a,b,foe,die:g.time+.087})}
 function flash(x,y,z,size){g.bursts.push({x,y,z,size,start:g.time})}
 function reload(){
  if(g.reloading||!g.armed)return;
  const w=g.pack[g.gun],type=guns[g.gun];
  if(w.in===type.mag)return;
  if(!w.left){
   if(g.gun===0){w.left=type.ammo}else{msg('Патроны в телефоне  ·  B');return}
  }
  g.reloading=type.load;g.on('reload')
 }
 function equip(i){
  if(i<0){g.armed=false;g.reloading=0;return}
  if(!g.pack[i]){msg('Оружие в магазине  ·  B');return}
  g.armed=true;g.gun=i;g.reloading=0;g.on('equip');g.save()
 }
 function select(){
  for(let k=1;k<=guns.length;k++){const i=(g.gun+k)%guns.length;if(g.pack[i]){equip(i);break}}
 }
 function trace(ray,assist){
  let length=ray.dy<-.001?Math.min(138,-ray.y/ray.dy):138,who=null,kind='',head=false,wheel=-1;
  function check(o,what,y,w,h,d,extra=0){
   const len=intersect(ray,o.x,y,o.z,w+extra,h+extra,d+extra,length);
   if(len<length){length=len;who=o;kind=what;head=ray.y+len*ray.dy>1.46}
  }
  for(const b of solid)check(b,'wall',b.h/2,b.w/2,b.h/2,b.d/2);
  for(const c of g.cars.concat(g.cops)){
   if(!c.active||c===g.ride||dist(c,g.pos())>(c.type==='bike'?(g.lite?46:78):(g.lite?71:137)))continue;
   const hit=vehicleHit(ray,c,length,assist,intersect);
   if(hit.length<length){length=hit.length;kind=hit.index>=0?'tyre':'vehicle';wheel=hit.index;who=c;head=false}
  }
  for(const h of g.enemies)if(h.active&&h.hp>0&&dist(h,g.pos())<96)check(h,'enemy',.97,.345,.92,.345,assist?Math.min(1.36,.032*dist(ray,h)):.06);
  for(const h of g.peds)if(!h.out&&(!g.visiblePeople||g.visiblePeople.has(h))&&dist(h,ray)<(g.lite?38:62))check(h,'person',.91,.3,.86,.3);
  for(const t of g.targets)if(!t.down&&dist(g.pos(),t)<125)check(t,'target',t.y,.22,.7,.68,assist?.32:.05);
  return {who,kind,head,wheel,end:{x:ray.x+length*ray.dx,y:ray.y+length*ray.dy,z:ray.z+length*ray.dz}}
 }
 function fire(ray){
  if(g.ride&&(!land(g.ride)||g.ride.type!=='bike'&&g.ride.lean<.99)||g.next>0||g.reloading||g.dead)return;
  if(!g.armed)equip(g.gun);
  const weapon=guns[g.gun],ammo=g.pack[g.gun];
  if(!ammo.in){reload();return}
  ammo.in--;g.next=weapon.rate;g.lastShot=g.time;g.flash=.076;
  const p=g.pos();g.on('shot',g.gun);
  if(!g.ride){p.a=ray.a;p.armed=g.gun+1;p.pitch=ray.pitch}
  const start=g.ride?firePoint(p,ray):{x:p.x+.34*cos(p.a)+.72*sin(p.a),z:p.z+.34*sin(p.a)-.72*cos(p.a),y:1.43+p.y};
  const {who:h,kind,head,end,wheel}=trace(ray,g.assist);
  const damage=weapon.damage;
  beam(start,end);flash(start.x,start.y,start.z,.28);flash(end.x,end.y,end.z,.18);
  if(kind==='target'){
   h.down=4.5;g.confirm=.23;g.on('ping');g.award(35);
   if(g.targets.every(t=>t.down)){g.award(250);msg('Чистая серия  +250 $')}
   else msg('Мишень  +35 $')
  }else if(kind==='enemy'){
   g.confirm=.19;h.hp-=head?damage*2:damage;h.angry=14;
   if(h.cop)g.crime(Math.max(3,g.heat+1));
   else for(let gang of groups)if(gang.crew.includes(h))for(let a of gang.crew)a.angry=14;
   if(h.hp<=0){h.fall=g.time;h.v=0;if(!h.cop){g.award(180);msg('Бандит обезврежен  +180 $')}}
  }else if(kind==='person'){
   h.out=27;g.confirm=.19;g.crime(Math.max(2,g.heat+1))
  }else if(kind==='tyre'&&puncture(g,h,wheel)){
   g.confirm=.24;msg(h.type==='patrol'?'Пробита шина патруля':'Шина пробита');
   g.crime(h.type==='patrol'?Math.max(3,g.heat+1):Math.max(1,g.heat))
  }else if(kind==='vehicle'||kind==='tyre'){
   g.confirm=.15;g.crime(h.type==='patrol'?Math.max(3,g.heat+1):Math.max(1,g.heat));
   h.life-=damage*.76;
   if(h.life<=0){
    flash(h.x,1,h.z,4);g.on('boom');h.active=false;h.repairAt=g.time+(h.type==='patrol'?9:30);
    if(h.type==='patrol')g.crime(g.heat+1);
    if(dist(h,p)<5)g.hurt(28)
   }
  }else if(!inRange(p)&&g.time>(g.noiseAt||0)){
   g.noiseAt=g.time+4;g.crime(g.heat+1)
  }
  for(const h of g.peds)if(dist(p,h)<35)h.panic=4;
  if(!ammo.in)reload();
 }
 function shootTyre(h,p,chance){
  const intact=p.flat.map((v,i)=>i).filter(i=>!p.flat[i]).sort((a,b)=>dist(h,wheelPosition(p,a))-dist(h,wheelPosition(p,b)));
  if(!intact.length)return;
  const i=intact[0],target=wheelPosition(p,i),hit=Math.random()<chance;
  const from={x:h.x,y:1.34,z:h.z};
  if(!hit){target.x+=1.95;target.y=.09}
  beam(from,target,true);g.on('enemy');flash(from.x,from.y,from.z,.32);
  if(hit)puncture(g,p,i)
 }
 function guard(h,p,dt){
  if(!h.active||h.hp<=0)return;
  const d=dist(h,p);
  const attack=(h.cop||d<25||h.angry>0)&&d<74&&sight(h,p,.12);
  h.angry=Math.max(0,h.angry-dt);
  if(attack&&!h.cop)h.angry=5;
  h.armed=attack?1:0;
  const a=attack?p:h.base,move=attack?d>14:dist(h,a)>1;
  if(move||attack)h.a=toward(h,a);
  h.v=move?(attack?3.5:1.8):0;h.x+=sin(h.a)*dt*h.v;h.z-=cos(h.a)*dt*h.v;resolve(h,.38);
  if(g.ride&&d<2.2&&abs(p.v)>8){h.hp=0;h.fall=g.time;if(h.cop)g.crime(g.heat+1);return}
  if(!attack){h.next=1.12;return}
  h.next-=dt;if(h.next>0||d>48||g.dead)return;
  h.next=1.07+Math.random()*.83;h.flash=g.time;
  if(land(g.ride)&&p.broken<p.flat.length&&Math.random()<.23){shootTyre(h,p,.65);return}
  const hit=Math.random()<(d<18?.74:.45);
  beam({x:h.x,y:1.4,z:h.z},{x:p.x+(hit?0:1.8),z:p.z,y:p.y+1.2},true);
  g.on('enemy');
  if(hit)g.hurt(h.cop?6:8)
 }
 function tick(dt){
  const p=g.pos();
  for(const k of ['next','flash','confirm','combat'])g[k]=Math.max(0,g[k]-dt);
  g.lines=g.lines.filter(l=>l.die>g.time);g.bursts=g.bursts.filter(b=>g.time-b.start<.37);
  for(const t of g.targets)if(t.down)t.down=Math.max(0,t.down-dt);
  if(g.reloading>0){
   g.reloading=Math.max(0,g.reloading-dt);
   if(!g.reloading){const a=g.pack[g.gun],n=Math.min(guns[g.gun].mag-a.in,a.left);a.in+=n;a.left-=n;g.on('equip');g.save()}
  }
  for(const o of groups){
   if(o.again){
    if(o.again<g.time&&dist(p,o.base)>70){o.again=0;for(const h of o.crew)Object.assign(h,{...h.base,hp:100,angry:0,next:1.5})}
   }else if(o.crew.every(h=>h.hp<=0)){o.again=g.time+46;g.award(500);msg('Район свободен  +500 $')}
  }
  for(const h of g.enemies)guard(h,p,dt)
 }
 return {tick,fire,equip,select,reload,flash,trace,shootTyre}
}
