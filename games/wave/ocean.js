export const {abs,sin,cos,PI,hypot}=Math;
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), lerp=(a,b,x)=>a+(b-a)*x;
export const approach=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
export const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z),dir=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z);
export const turn=(a,b)=>Math.atan2(sin(b-a),cos(b-a));
export const pt=(x,z)=>({x,z}), offset=(p,a,d)=>pt(p.x+d*sin(a),p.z-d*cos(a));
export function rng(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
export const start=pt(0,838),limit=1090;
export const chapters=[
 ['Последний паром','Диспетчер Лера','Девятый, на связи? После толчка паром сел на риф. Вижу два плота. Иди по жёлтым меткам!'],
 ['На буксире','Механик Тим','У маяка нет питания. Я вёз генератор, но намотал сеть на винт. Дотащи меня до дока, я запущу кабель.'],
 ['Голоса глубины','Диспетчер Лера','Тим вернул питание. Три донных датчика записали толчок. В каждом секторе дай импульс сонара и забери всплывший буй.'],
 ['Зажечь маяк','Механик Тим','Идёт волна! Без маяка корабли не найдут проход. Пройди через все ретрансляторы до отключения сети.'],
 ['Девятый вал','Диспетчер Лера','Вижу свет! Последний корабль в гавани. Теперь твоя очередь. Иди по створам к южному шлюзу. Волна за кормой!']
];
const point=(ch,x,z,type,name,line='',r=23)=>({ch,x,z,type,name,line,r});
export const route=[
 point(0,0,634,'raft','Спаси людей с первого плота','',19),
 point(0,-245,470,'raft','Подбери второй экипаж','Первый экипаж на борту. Второй плот снесло к пальмам слева.',20),
 point(0,-568,612,'ship','Доставь людей к госпиталю','Все шестеро с нами! Плавучий госпиталь ждёт у Белого мыса.',27),
 point(1,-752,198,'tow','Найди катер Тима'),
 point(1,-546,-118,'gate','Пройди пролив с буксиром','Трос закреплён. Поворачивай плавно, у меня на палубе генератор.',34),
 point(1,-264,-93,'gate','Пройди между рифами','Течение сносит к скалам. Держись середины пролива.',33),
 point(1,95,50,'dock','Дотяни катер до дока','Вижу док. Швартуйся у жёлтого крана.',28),
 point(2,389,231,'sonar','Найди первый датчик'),
 point(2,708,-86,'sonar','Найди второй датчик','Сигнал чистый. Второй датчик у восточной гряды.'),
 point(2,570,-407,'sonar','Найди третий датчик','Два сигнала совпали. Остался северный датчик.'),
 point(3,410,-642,'gate','Включи ретранслятор 1 / 7'),
 point(3,159,-637,'gate','Включи ретранслятор 2 / 7'),
 point(3,-64,-521,'gate','Включи ретранслятор 3 / 7'),
 point(3,-336,-533,'gate','Включи ретранслятор 4 / 7','Трамплин прямо по курсу. После прыжка форсаж подзарядится.'),
 point(3,-572,-689,'gate','Включи ретранслятор 5 / 7'),
 point(3,-380,-865,'gate','Включи ретранслятор 6 / 7','У северных скал резкий разворот вправо.'),
 point(3,-55,-855,'gate','Включи ретранслятор 7 / 7'),
 point(3,154,-897,'light','Передай код на маяк','Ретрансляторы в сети. Остался сам маяк!',30),
 point(4,67,-622,'gate','Уходи от волны  ·  1 / 6','',38),
 point(4,-105,-394,'gate','Держи курс на юг  ·  2 / 6','',38),
 point(4,-12,-169,'gate','Выйди из пролива  ·  3 / 6','',38),
 point(4,153,107,'gate','Пройди у дока  ·  4 / 6','',38),
 point(4,41,348,'gate','Войди в лагуну  ·  5 / 6','Шлюз уже открыт. Видишь зелёные огни?',38),
 point(4,0,646,'gate','Мимо пляжа  ·  6 / 6','',38),
 point(4,0,937,'finish','Зайди за ворота шлюза','За ворота, Девятый! Я опущу заслонку за тобой.',24)
];
route.forEach((o,i)=>{o.i=i;o.a=dir(route[i-1]||start,o);if(o.type==='sonar')o.buoy=offset(o,o.a+(i===8?-.91:.7),52)});
export const course=[start,...route];
export const crates=[[150,777],[-340,668],[-696,482],[-836,12],[-411,-266],[-639,-803],[38,-759],[463,-795],[754,-496],[843,-30],[516,355],[231,87]].map(p=>pt(...p));
export const ramps=[5,8,11,13,16,20,22,23].map(i=>{
 const a=route[i].a;
 return {...offset(route[i],a,-dist(route[i-1],route[i])*.55),a}
});
ramps.push({...pt(88,791),a:PI/2},{...pt(-163,730),a:-PI/2},{...pt(258,-271),a:0});
export const islands=[],solids=[];
function island(x,z,r,h,kind='palm'){
 const o={x,z,r,h,kind};islands.push(o);solids.push(o)
}
island(219,-937,52,29,'tower');
island(-68,773,45,22,'beach');
island(83,704,52,33,'lookout');
island(-122,435,41,23);
island(-384,377,112,111);
island(239,483,114,83);
island(-607,146,65,64);
island(-463,72,77,46,'beach');
island(-246,126,88,100);
island(36,-263,57,66);
island(305,-109,91,97);
island(587,222,58,41);
island(472,-306,57,33);
island(815,-269,95,109);
island(-251,-354,87,91);
island(-384,-700,57,43);
island(-42,-688,52,57);
island(373,-855,59,48);
island(-63,387,52,33);
island(-520,789,104,98);
island(62,971,29,34,'cliff');island(-62,971,29,41,'cliff');
export const obstacles=[];
for(const [x,z,r] of [[-568,650,19],[44,108,24],[0,0,0],[-39,911,10],[39,911,10]]){
 if(!r)continue;const o={x,z,r};solids.push(o);obstacles.push(o)
}
function lineDistance(p,a,b){
 const u=b.x-a.x,v=b.z-a.z;
 const f=clamp(((p.x-a.x)*u+(p.z-a.z)*v)/(u*u+v*v),0,1);
 return hypot(p.x-a.x-u*f,p.z-a.z-v*f)
}
const random=rng(49271);
for(let i=0;i<390;i++){
 const p=pt(random()*2150-1075,random()*2150-1075),r=i<100?47+random()*91:7+random()*24;
 if(solids.some(q=>dist(p,q)<q.r+r+35)||[...crates,...ramps,...route.filter(o=>o.buoy).map(o=>o.buoy)].some(q=>dist(p,q)<r+41))continue;
 if(route.some((o,j)=>lineDistance(p,course[j],o)<r+44))continue;
 if(r>40)island(p.x,p.z,r,r*(.6+random()*.84));else if(islands.length<87)island(p.x,p.z,r,r*(.45+random()*.6),'rock')
}
export const swell=(x,z,t)=>.27*sin(x*.115+z*.16+t*1.8)+.16*sin(x*.28-z*.15+t*2.3)+.075*sin(z*.41+x*.32-t*2.78);
export function closest(p){
 let gap=Infinity;
 for(const o of solids)gap=Math.min(gap,dist(p,o)-o.r);
 return gap
}
export const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
