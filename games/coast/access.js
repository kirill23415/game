import {huts,beginEast,security,nearestHut} from './east.js';
import {houses,nearX,dist,clamp} from '../south/world.js';
const {sin,cos,PI,abs,max,min,round,atan2}=Math;
export const floors=b=>max(2,round(b.h/3.35));
export const entry=b=>({x:b.x+b.face*(b.w/2+1.32),z:b.z,a:-b.face*PI/2,b});
export const entries=houses.map(entry);
export const tower=entries.reduce((a,v)=>v.b.h>a.b.h?v:a);
// Keep the old high-rise and its fast travel ID. Only this game loads the east tower.
export const east=entries.find(d=>d.b.x===145&&d.b.z===-35);
Object.assign(east.b,{east:true,h:152*3.35});
export const houseName=b=>b.east?'Башня Восток':b.sign||'Дом № '+(b.id+1);
export function door(g){
 if(g.zone||g.ride||g.trip||g.dead)return;
 const p=g.foot;
 return entries.find(d=>abs(d.z-p.z)<2.45&&abs(d.x-p.x)<3.8&&dist(d,p)<3.88)
}
export const closed=g=>g.zone&&g.zone.kind!=='roof';
const at=(x,z,label,op,r=2.45)=>({x,z,label,op,r});
export function stops(z){
 const b=z.b;
 switch(z.kind){
 case 'lobby':return [at(0,-7.4,'Лифт · '+floors(b)+' этаж','up'),at(0,7.4,'Выйти на улицу','street')];
 case 'upper':return [at(0,-7.4,'Открыть дверь на крышу','open'),at(0,7.4,'Лифт · 1 этаж','down')];
 case 'roof':return [at(b.x-4,b.z+3-b.d*.15-.7,'Вернуться в дом','back'),at(b.x+b.w*.5-1.4,b.z-8,'Спуститься по пожарной лестнице','ladder',3),
  ...(b.east?huts.map(h=>({...at(b.x+h.x,b.z+h.z+2.65*h.face,'Спрятаться','hide',2.35),hut:h})):[])];
 case 'jail':return !z.unlocked?[at(0,8.5,'Открыть решётку','unlock')]:!z.card?[at(10,3,'Взять пропуск','card')]:[at(-10,-12.7,'Открыть ворота','escape',3)]
 }
}
export function prompt(g){
 const z=g.zone;
 if(!z){const d=door(g);return d?.b.east?'Войти в башню Восток':d?'Войти в дом':''}
 if(z.hideout)return 'Выйти из укрытия';
 if(z.opening)return 'Дверь открывается…';
 const here=z.stops.find(d=>dist(g.foot,d)<d.r);
 if(here)return here.label;
 if(z.b?.east&&z.kind==='roof'&&!z.secured)return 'Укрытие · '+Math.ceil(dist(g.foot,nearestHut(g)))+' м';
 if(z.kind==='roof')return 'Крыша · '+round(z.b.h)+' м   /   Спуск у жёлтой лестницы';
 const d=z.stops[0];
 return d.label+' · '+Math.ceil(dist(g.foot,d))+' м'
}
export function area(z){
 if(z.kind==='jail')return z.unlocked?'Двор · Блок 07':'Камера 07';
 if(z.kind==='roof')return z.b.east?'Восток · 152 этаж':'Крыша · '+round(z.b.h)+' м';
 return houseName(z.b)+' · '+(z.kind==='upper'?floors(z.b):1)+' эт.'
}
export const canAct=g=>g.zone?!!g.zone.hideout||g.zone.stops.some(d=>dist(g.foot,d)<d.r):!!door(g);
export function stageFloor(z,p){
 if(z.kind==='roof')return z.b.h+.48;
 return z.kind==='upper'?clamp((-p.z-1)/4,0,1)*1.44:0
}
// Each rectangle is shared by the collision solver, floor plan and scene.
function layout(z){
 const b=z.b;
 if(z.kind==='roof')return {w:b.w/2-.32,d:b.d/2-.32,x:b.x,z:b.z,blocks:[[-4,3,b.w*.34,b.d*.3],[7,6,3,2],[7,9,3,2],...(b.east?huts.map(h=>[h.x,h.z,5.4,4]):[])]};
 if(z.kind==='jail')return {w:14,d:14,x:0,z:0,blocks:[
  [-7.7,8,12.6,.32],[7.7,8,12.6,.32],[-4,11,.22,6],[4,11,.22,6],
  [-3,11.7,1.5,3],[3,12,1.3,1.2],[-7,3,3,2],[5,3,3,2],[0,-5,4,2],[-9,-4,2,3],[9,-6,3,2],[10,2.1,1.65,.72]
 ]};
 return {w:7,d:8,x:0,z:0,blocks:z.kind==='upper'?[[-4.6,-4.5,5,7],[4.6,-4.5,5,7],[-5,3,1.2,4],[5,3,1.2,4]]:[[-5.1,-2,2.2,5],[5,1,1.5,5],[-4.8,5,1,1],[4.8,-5,1,1]]}
}
function confine(z,p){
 const l=z.layout,margin=.37;
 let x=clamp(p.x-l.x,-l.w+margin,l.w-margin),y=clamp(p.z-l.z,-l.d+margin,l.d-margin);
 if(z.kind==='jail'){
  if(!z.unlocked)y=max(8.56,y);
  if(abs(x+10)<3)y=max(-12.5,y)
 }
 if((z.kind==='lobby'||z.kind==='upper')&&abs(x)<2.5)y=clamp(y,-6.12,6.12);
 for(const [a,b,w,d] of l.blocks){
  const u=x-a,v=y-b,m=w/2+margin-abs(u),n=d/2+margin-abs(v);
  if(m>0&&n>0){if(m<n)x+=Math.sign(u||1)*m;else y+=Math.sign(v||1)*n}
 }
 p.x=x+l.x;p.z=y+l.z
}
function place(g,x,z,a){
 const y=g.zone?stageFloor(g.zone,{x,z}):0;
 g.foot={x,z,a,y,vy:0,v:0,floor:y};g.reloading=0;g.aim=false;g.shotQueued=false;
 g.on('boarding');g.on('camera',a);g.on('door')
}
function stage(g,kind,b,x,z,a=0){
 const q=g.zone={kind,b,time:0};
 q.layout=layout(q);q.stops=stops(q);
 if(kind==='jail')q.guard={x:0,z:-.65,a:PI,v:3,y:0};
 place(g,x,z,a)
}
export function prison(g){
 g.eastAlert=null;g.clearHeat();g.cancel();g.goal=null;g.jailed=true;g.armed=false;g.hp=100;
 stage(g,'jail',null,0,12.35);g.save()
}
function street(g,b,ladder=false){
 const d=entry(b);g.zone=null;
 place(g,d.x,d.z+(ladder?-b.d*.28:0),-d.a);
 if(g.eastAlert?.due===null){g.clearHeat();g.crime(5)}
 if(g.heat){g.grace=4;g.caught=0;g.lastSeen={x:g.foot.x,z:g.foot.z}}
}
export function interact(g){
 const z=g.zone;
 if(!z){
  const d=door(g);if(!d)return false;
  g.cancel();g.goal=null;stage(g,'lobby',d.b,0,4.55);return true
 }
 if(z.opening)return true;
 if(z.hideout){
  const h=z.hideout;z.hideout=null;
  place(g,z.b.x+h.x,z.b.z+h.z+3.1*h.face,h.face>0?PI:0);return true
 }
 const d=z.stops.find(o=>dist(g.foot,o)<o.r);
 if(!d){g.note(prompt(g));return true}
 const b=z.b;
 switch(d.op){
 case 'hide':{
  const h=d.hut;z.hideout=h;
  place(g,b.x+h.x,b.z+h.z+.75*h.face,h.face>0?PI:0);
  break
 }
 case 'street':street(g,b);break;
 case 'up':stage(g,'upper',b,0,4.55);g.on('pass');break;
 case 'down':stage(g,'lobby',b,0,-4.55,PI);break;
 case 'open':z.opening=.001;g.on('door');break;
 case 'back':stage(g,'upper',b,0,-4.9,PI);g.caught=0;break;
 case 'ladder':street(g,b,true);break;
 case 'unlock':z.unlocked=true;g.on('door');g.note('Пропуск справа во дворе. Обходи красный сектор');break;
 case 'card':z.card=true;g.on('pass');g.note('Ищи ворота 02 в дальнем углу двора');break;
 case 'escape':
  g.zone=null;g.jailed=false;g.armed=true;place(g,426.5,294,0);
  g.on('pass');g.note('Побег удался! Ты снова в Сан-Брисе');g.save();break
 }
 if(g.zone===z)z.stops=stops(z);
 return true
}
function rooftop(g,b){
 stage(g,'roof',b,b.x-4,b.z+3-b.d*.15-(b.east?1.65:5.1),b.east?1.32:.68);
 if(b.east){beginEast(g);return}
 if(g.eastAlert)return;
 g.crime(max(2,g.heat));g.caught=0;g.hidden=g.cover=false;
 // Patrols approach from opposite directions on the street facing this entrance.
 const x=nearX(b.x);
 g.cops.slice(0,2).forEach((c,i)=>{
  const sign=i===0?1:-1;
  Object.assign(c,{active:true,x:x+sign*3,z:b.z+sign*46,a:i?PI:0,v:12,life:100});
  c.officer.active=false
 });
 g.note('Сработала сигнализация! Полиция едет к дому')
}
function patrol(g,z,dt,arrest){
 const p=g.foot,b=z.b;
 for(let i=0;i<2;i++){
  const c=g.cops[i],dir=i?-1:1;
  c.v=clamp((abs(c.z-b.z)-3)*1.4,0,12);c.z-=dir*c.v*dt
 }
 if(z.time<15)return;
 if(!z.guard){
  z.guard={x:b.x-4,z:b.z+3-b.d*.15-1,y:b.h+.48,a:0,v:0};
  g.note('Патруль на крыше!')
 }
 const h=z.guard,d=dist(h,p);
 h.a=atan2(p.x-h.x,h.z-p.z);h.v=d>1?3.45:0;
 h.x+=sin(h.a)*h.v*dt;h.z-=cos(h.a)*h.v*dt;
 confine(z,h);
 // Route around rooftop equipment when the direct path is blocked.
 if(d>1.1&&dist(h,p)>d-dt*.4){
  const tx=b.x+(p.x<b.x-4?-12:11),tz=b.z+(p.z>b.z?12:-10);
  h.x+=Math.sign(tx-h.x)*3.6*dt;h.z+=Math.sign(tz-h.z)*3.6*dt;confine(z,h)
 }
 g.caught=d<2.2?g.caught+dt:0;
 if(g.caught>4.75)arrest()
}
function watch(g,z,dt){
 const h=z.guard,p=g.foot;
 h.x=10.8*sin(z.time*.34);h.v=3.67*abs(cos(z.time*.34));
 const dx=abs(p.x-h.x),dz=p.z-h.z;
 const seen=z.unlocked&&((dz>0&&dz<8.2&&dx<dz*.46)||dist(p,h)<1.15);
 z.alert=clamp((z.alert||0)+dt*(seen?1:-2.5),0,1);
 if(z.alert>=1){
  z.alert=0;place(g,0,11.6,0);g.on('miss');g.note('Тебя заметили! Попробуй ещё раз')
 }
}
export function tickZone(g,keys,dt,yaw,arrest){
 const z=g.zone,p=g.foot;z.time+=dt;
 if(g.eastAlert&&(z.kind!=='roof'||!z.b.east)){security(g,dt,false,arrest);if(g.dead)return}
 if(z.opening){
  z.opening+=dt;p.v=0;
  if(z.opening>.7)rooftop(g,z.b);return
 }
 if(z.hideout){security(g,dt,false,arrest);return}
 const fromX=p.x,fromZ=p.z;
 const f=+keys.has('KeyW')-keys.has('KeyS'),s=+keys.has('KeyD')-keys.has('KeyA');
 p.v=f||s?(keys.has('ShiftLeft')||keys.has('ShiftRight')?7.8:4.65):0;
 if(z.walkout){
  if(p.v||z.time>1)z.walkout=false;
  else{p.a=0;p.v=3.45}
 }
 if(p.v){
  if(!z.walkout)p.a=yaw+atan2(s,f);
  p.x+=sin(p.a)*p.v*dt;p.z-=cos(p.a)*p.v*dt;
  confine(z,p);p.y=p.floor=stageFloor(z,p);
  if(g.time>(g.step||0)){g.on('step');g.step=g.time+(p.v>6?.25:.38)}
 }
 if(z.kind==='jail')watch(g,z,dt);
 if(z.kind==='roof'){
  if(z.b.east)security(g,dt,p.x!==fromX||p.z!==fromZ,arrest);
  else if(!g.eastAlert)patrol(g,z,dt,arrest)
 }
}
// Keep the follow camera on the player's side of the roof access enclosure.
export function roofSight(z,p,q){
 const b=z.b,dx=q.x-p.x,dz=q.z-p.z;
 const x=p.x-b.x+4,y=p.z-b.z-3;
 for(let i=1;i<=10;i++){
  const u=x+dx*i/10,v=y+dz*i/10;
  if(abs(u)<b.w*.17+.18&&abs(v)<b.d*.15+.18)return false;
  if(b.east&&huts.some(h=>abs(u-4-h.x)<2.9&&abs(v+3-h.z)<2.16))return false
 }
 return true
}
