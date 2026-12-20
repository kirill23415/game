import {abs,PI,clamp,approach,turn,dir,pt,offset,dist,sin,cos,lerp,limit,ramps,solids,chapters,start,route,crates} from './ocean.js';
const first=chapters.map((_,n)=>route.findIndex(o=>o.ch===n));
export function voyage(free,data,on=()=>{}){
 const g={free,stage:free?0:clamp(data.stage||0,0,route.length-1),time:0,elapsed:free?0:data.elapsed||0,got:new Set(data.got||[]),aim:null,
  weather:free?data.weather||0:0,airBest:data.airBest||0,safe:null,miss:0};
 const p=g.boat={...start,a:0,v:0,drift:0,steer:0,h:0,vy:0,bank:0,boost:100,hp:100};
 const radio=(text,name='Лера')=>on('radio',{name,text});
 const say=text=>on('say',text);
 function target(){
  if(free)return g.aim;
  const o=route[g.stage];return g.found?o.buoy:o
 }
 function reset(i){
  g.stage=i;g.chapterStart=g.time;
  const prev=route[i-1]?.buoy||route[i-1]||start,here=route[i];
  Object.assign(p,{x:prev.x,z:prev.z,a:dir(prev,here),drift:0,steer:0,h:0,vy:0,bank:0,hp:100,v:0,boost:100,power:false,kick:0});
  const ch=g.ch=here.ch;
  if(!free)g.weather=[0,1,2,3,4][ch];
  g.clock=ch===3?Math.max(55,104+6*Math.min(5,g.miss)):0;
  g.wave=ch===4?-1140:null;g.countdown=ch===4?3:0;
  g.dead=g.done=g.lock=g.found=g.ping=g.shake=g.cold=g.cool=g.wake=0;
  g.streak=0;g.cameraReset=true;p.tired=false;
  g.towed=!free&&i>3&&i<7?{...offset(p,p.a,-14),a:p.a}:null;
  g.lastJump=-3;g.settle=0;on('reset');
  if(free)radio('Исследуй острова. На карте отмечены трамплины и ящики с припасами. Найди все 12, чтобы открыть новую окраску.','Свободное плавание');
  else {const [,name,text]=chapters[ch];radio(i===first[ch]?text:here.line||here.name,i===first[ch]?name:'Лера')}
 }
 const checkpoint=()=>on('save',{stage:g.stage,elapsed:g.elapsed});
 function retry(){
  if(!free&&g.dead)g.miss++;
  reset(free?0:first[g.ch]);
  if(!free)checkpoint()
 }
 function back(){
  if(!free&&g.ch>=3){retry();return}
  if(free){reset(0);return}
  reset(g.stage)
 }
 function fail(text){g.dead=true;on('fail',text)}
 function advance(){
  const o=route[g.stage];
  on('pass');p.boost=Math.min(100,p.boost+26);
  if(o.type==='raft')say('+3 на борту');
  else if(o.type==='tow'){g.towed={...offset(p,p.a,-14),a:p.a};say('Буксир закреплён')}
  else if(o.type==='gate'){g.streak++;say(o.ch===3?'Связь  ·  '+(g.stage-9)+' / 7':o.ch===4?'Створ  '+(g.stage-17)+' / 6':'Курс верный')}
  else if(o.type==='sonar')say('Запись получена');
  g.lock=0;g.found=0;
  if(g.stage===route.length-1){g.done=true;on('win',g.elapsed);return}
  const n=route[++g.stage];
  if(n.ch!==o.ch){
   g.towed=null;g.miss=0;g.ch=n.ch;g.done=true;checkpoint();on('chapter',o.ch);return
  }
  if(n.line)radio(n.line,g.ch===1?'Тим':'Лера');
  if(g.ch<3)checkpoint()
 }
 function sonar(){
  if(g.cold>0||g.done||g.dead)return;
  g.cold=2.3;g.ping=1.65;g.origin=pt(p.x,p.z);on('ping');
  const o=route[g.stage];
  if(!free&&o.type==='sonar'&&!g.found){
   if(dist(o,p)<=155){g.found=1;say('Есть сигнал! Подбери буй');on('found')}
   else say('Подойди к метке на 155 м')
  }else if(free){
   let best=Infinity,box;
   crates.forEach((q,i)=>{if(!g.got.has(i)&&dist(q,p)<best){best=dist(q,p);box=q}});
   if(box){g.aim=box;say('Припасы  ·  '+Math.round(best)+' м')}else say('Все припасы собраны')
  }else say('Глубина  ·  '+Math.floor(27+14*sin(p.x*.015)+7*cos(p.z*.021))+' м')
 }
 function move(dt,k){
  const right=+k.has('KeyD')-k.has('KeyA'),gas=k.has('KeyW'),brake=k.has('KeyS'),push=k.has('ShiftLeft')||k.has('ShiftRight');
  const air=p.h>0,tow=!!g.towed;
  if(p.boost>18)p.tired=false;
  if(!p.boost)p.tired=true;
  p.power=push&&!brake&&!p.tired&&!g.lock&&!air;
  p.boost=clamp(p.boost+(p.power?-19:8.8)*dt,0,100);
  p.kick=Math.max(0,p.kick-dt);
  const vmax=tow?22:32,cap=vmax*(p.power?1.53:1);
  const wanted=brake?(p.v>1?0:-9):p.power||gas?cap:0;
  if(!air){
   p.v=approach(p.v,wanted,brake&&p.v>1?2.65:p.power?1.55:tow?.61:gas?.86:.54,dt);
   if(abs(p.v)<.025)p.v=0
  }
  p.steer=approach(p.steer,right,9.2,dt);
  const rate=(tow?1.84:2.14)-Math.min(1,abs(p.v)*.024);
  p.a+=dt*p.steer*rate*(air?.45:1);
  p.drift=approach(p.drift,-p.steer*p.v*(brake?.57:.21),air?.5:5,dt);
  p.bank=approach(p.bank,p.steer*clamp(p.v/24,-.5,1)*(tow?.17:.29),6,dt);
  p.x+=dt*(sin(p.a)*p.v+cos(p.a)*p.drift);
  p.z+=dt*(-cos(p.a)*p.v+sin(p.a)*p.drift);
  if(!air&&p.v>10&&g.time-g.lastJump>2){
   for(const o of ramps){
    if(dist(p,o)>13)continue;
    const dx=p.x-o.x,dz=p.z-o.z;
    if(abs(dx*cos(o.a)+dz*sin(o.a))<8.8&&abs(dx*sin(o.a)-dz*cos(o.a))<3.4&&abs(turn(p.a,o.a))<1.1){
     p.h=1.9;p.vy=7.3+.12*p.v;g.lastJump=g.time;g.leap=pt(p.x,p.z);on('jump');break
    }
   }
  }
  if(p.h>0){
   p.vy-=16*dt;p.h=Math.max(0,p.h+p.vy*dt);
   if(!p.h){
    g.shake=.28;p.vy=0;on('splash');p.boost=100;
    const metres=Math.round(dist(g.leap,p));say('Прыжок  ·  '+metres+' м');
    if(metres>g.airBest){g.airBest=metres;on('record',metres)}
   }
  }
  for(const o of solids){
   const d=dist(p,o),r=o.r+2.5;
   if(d>=r)continue;
   const dx=(p.x-o.x)/(d||1),dz=(p.z-o.z)/(d||1);
   p.x=o.x+dx*r;p.z=o.z+dz*r;
   const hit=-(sin(p.a)*dx-cos(p.a)*dz)*p.v;
   if(hit>0){p.v*=-.26;p.drift=0}
   if(hit>7&&!g.cool){
    p.hp=Math.max(0,p.hp-Math.round(6+hit*.58));g.cool=1.5;g.shake=.45;on('crash');
    if(!p.hp){fail('Пробоина в корпусе. Катер взял на борт воду.');return}
   }
  }
  if(abs(p.x)>limit||abs(p.z)>limit){
   p.x=clamp(p.x,-limit,limit);p.z=clamp(p.z,-limit,limit);p.v*=-.24;
   if(!g.cool){say('Граница архипелага. Развернись');g.cool=2}
  }
  if(g.towed){
   const q=g.towed;
   q.a+=turn(q.a,dir(q,p))*(1-Math.exp(-dt*4));
   const follow=offset(p,p.a,-15);
   q.x=approach(q.x,follow.x,1.4,dt);q.z=approach(q.z,follow.z,1.4,dt);
   if(dist(q,p)>17)Object.assign(q,offset(p,dir(p,q),17));
   for(const o of solids)if(dist(o,q)<o.r+2)Object.assign(q,offset(o,dir(o,q),o.r+2))
  }
 }
 function tick(dt,k){
  if(g.dead||g.done)return;
  g.time+=dt;
  if(g.countdown>0){
   const mark=Math.ceil(g.countdown);
   g.countdown=Math.max(0,g.countdown-dt);
   if(Math.ceil(g.countdown)!==mark)on(g.countdown?'click':'go');
   return
  }
  g.elapsed+=dt;
  for(const key of ['cool','shake','cold','ping'])g[key]=Math.max(0,g[key]-dt);
  if(g.lock>0){
   g.lock=Math.max(0,g.lock-dt);p.v=0;p.power=false;p.bank*=.9;
   if(!g.lock)advance();return
  }
  move(dt,k);
  if(g.dead)return;
  crates.forEach((o,i)=>{
   if(g.got.has(i)||dist(o,p)>10||p.h>2)return;
   g.got.add(i);p.hp=p.boost=100;on('box',[...g.got]);
   say(g.got.size===crates.length?'Открыта окраска «Лагуна»':'Припасы  '+g.got.size+' / 12  ·  Ремонт')
  });
  if(free){if(g.aim&&dist(g.aim,p)<12)g.aim=null;return}
  const o=route[g.stage];
  if(g.ch===3){g.clock-=dt;if(g.clock<=0){fail('Запасной аккумулятор разрядился. Пройди створы быстрее.');return}}
  if(g.ch===4){
   g.wave+=dt*(Math.max(14,21-Math.min(g.miss,4)*1.5)+clamp((p.z-g.wave-165)*.072,0,18));
   if(g.wave>p.z){fail('Волна догнала катер. На прямых включай форсаж.');return}
  }
  if(o.type==='sonar'&&!g.found)return;
  if(dist(p,target())<(g.found?16:o.r)){
   if(o.type==='gate'||o.type==='finish')advance();
   else{p.v=0;p.h=p.vy=p.drift=0;p.power=false;g.lock=1.25;on('pickup',o.type)}
  }
 }
 reset(g.stage);return Object.assign(g,{tick,retry,back,target,sonar,next:()=>reset(g.stage)})
}
