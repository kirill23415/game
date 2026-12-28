import {tower,east} from './access.js';
import {stations,onPier} from './park.js';
import {point,dist,tapes} from '../south/world.js';
export const places=[
 ['Бульвар Солнца',426.5,294,0,'home'],
 ['Пляжный тир',447,153,Math.PI/2,'range'],
 ['Уличный заезд',424,221,0,'sprint'],
 ['Кольцо в центре',63,205,0,'circuit'],
 ['Прыжки в порту',-409,243,Math.PI/2,'jump'],
 ['Парк «Форсаж»',-363,180,0,'park'],
 ['Южный причал',463,313,Math.PI/2,'dock'],
 ['Портовая банда',-259,-300,Math.PI/2,'gang'],
 ['Банда в сквере',207,-181,Math.PI/2,'gang'],
 ['Площадь отелей',300,2,Math.PI,'shop'],
 ['Небоскрёбы',-60,10,0,'shop'],
 ['Западный гараж',-420,-27,0,'shop'],
 ...stations.map((o,i)=>[o.name,o.x,o.z,o.a,i?'coaster':'wheel']),
 ['Вход в высотку',tower.x+tower.b.face*2.3,tower.z,tower.a,'tower'],
 ['Башня Восток',east.x+east.b.face*2.8,east.z,east.a,'east']
].map(([name,x,z,a,kind],id)=>({name,x,z,a,kind,id}));
export const stores=places.filter(o=>o.kind==='shop');
export const bags=tapes.map((o,i)=>({...o,gun:[2,1,3,-1,2,1,3,-1,3,2][i]}));
export const races=[
 [[420,120],[420,0],[420,-120],[420,-240],[420,-360],[300,-360],[180,-360],[60,-360],[-60,-360]],
 [[60,120],[60,0],[60,-120],[-60,-120],[-180,-120],[-180,0],[-180,120],[-180,240],[-60,240],[60,240],[60,120]],
 [[530,218],[655,109],[554,-55],[630,-220],[754,-87],[726,166],[643,333],[535,433],[483,313]]
].map(path=>path.map(([x,z])=>point(x,z)));
export const records=['Бульвар Солнца','Кольцо в центре','Морской слалом'];
export const guns=[
 {name:'Пистолет Р-9',mag:15,rate:.2,damage:36,price:0,load:1.15,ammo:90},
 {name:'Револьвер',mag:6,rate:.48,damage:86,price:650,load:1.56,ammo:48},
 {name:'ПП «Искра»',mag:32,rate:.079,damage:23,price:1150,load:1.58,ammo:160},
 {name:'Карабин «Шторм»',mag:24,rate:.126,damage:46,price:1950,load:1.95,ammo:120}
];
export const district=p=>onPier(p)?'Парк на пирсе':p.x>468?'Открытое море':p.x>312?'Бульвар Солнца':p.x< -240&&p.z< -70?'Грузовой порт':p.z>215?'Пальмовая долина':p.x< -210?'Западный берег':p.z< -200?'Северные холмы':'Деловой центр';
export const inRange=p=>dist(p,places[1])<24;
export const timer=v=>Math.floor(v/60)+':'+String(Math.floor(v%60)).padStart(2,'0')+'.'+Math.floor(v*10)%10;
export const boat=c=>c?.type==='boat';
export const locate=(p,r=7)=>places.find(o=>dist(p,o)<r);
