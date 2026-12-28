import {eastStatus} from './east.js';
import {door,prompt,canAct,area,closed,floors,tower} from './access.js';
import {nearby,stations as docks} from './park.js';
import {create} from './sim.js';
import {createSound} from './audio.js';
import {dist,clamp} from '../south/world.js';
import {isBike} from '../south/bikes.js';
import {guns,bags,places,races,district,timer,boat,locate,records,inRange} from './places.js';
import {mark,chart} from './map.js';
const $=id=>document.getElementById(id),game=$('game'),keys=new Set(),audio=createSound();
const icon=(name,cls='')=>'<svg class="'+cls+'"><use href="#i-'+name+'"/></svg>';
const btn=(a,text,s='',im='',cls='')=>'<button data-action="'+a+'" class="'+cls+'">'+(im?icon(im):'')+'<div>'+text+'</div>'+(s?'<span>'+s+'</span>':'')+'</button>';
const grid=list=>'<div class="grid">'+list.join('')+'</div>',small=s=>'<small>'+s+'</small>';
const money=n=>Math.floor(n).toLocaleString('ru-RU')+' $';
const write=(id,s)=>{const el=$(id);if(el._cached!==s){el._cached=s;el.innerHTML=s}};
const read=k=>{try{return JSON.parse(localStorage.getItem('brisa1.'+k))||{}}catch{return {}}};
const store=(k,v)=>{try{localStorage.setItem('brisa1.'+k,JSON.stringify(v))}catch{}};
const prefs={quality:0,muted:false,fps:false,assist:true,sensitivity:1,...read('prefs')};
let g,view,classic=false,menu='',origin='',playing=false,loading=false,last=0,touch=matchMedia('(pointer:coarse)').matches;
let toastEnd,frameCount=0,fpsTime=0,mapAt=0,fireOnce=false;
let lockAt=0,lookId=null,padId=null,lastTouch,drag;
const activeTouches=new Map();
const qualityNames=['Лёгкая','Средняя','Высокая'],times=['День','Закат','Ночь'],stations=['Берег','Вечер','Выкл.'];
const intro=['Купе и мотоцикл у пляжа','Пять мишеней и приз за серию','Спринт вдоль побережья','Заезд между небоскрёбами','Трамплин и турбо на старте','Контейнеры и тайник','Катер и слалом на воде','Перестрелка на складах','Перестрелка в парке','Магазин у океана','Магазин в центре','Магазин на окраине','Открытые кабинки и вид на город','Спуск с высоты 40 метров','Лифт на '+floors(tower.b)+'-й этаж и дверь на крышу','152 этажа · датчики движения · 5 звёзд'];
const vehicle=c=>boat(c)?'Катер':isBike(c)?'Мотоцикл':c?.type==='suv'?'Внедорожник':'Купе';
const homesound=()=>document.querySelector('header [data-action="sound"]').innerHTML=icon(prefs.muted?'mute':'sound');
if(prefs.muted)audio.toggle();homesound();
document.body.classList.toggle('touch',touch);
function initAudio(){if(!prefs.muted&&window.AudioContext)try{audio.init()}catch{}}
function toast(s){
 $('toast').textContent=s;$('toast').hidden=false;clearTimeout(toastEnd);
 toastEnd=setTimeout(()=>$('toast').hidden=true,2300)
}
function actionPitch(g){return door(g)?.b.east?-.161:.013}
function on(e,v){
 if(e==='note'){toast(v);return}
 if(e==='save'){store('player',v);return}
 if(e==='boarding'){resetInput();return}
 if(e==='camera'){
  mapAt=-1;if(g.zone||nearby(g)>=0)$('toast').hidden=true;
  Object.assign(view.camera,{yaw:v,pitch:g.zone?(g.zone.kind==='roof'&&!g.zone.hideout?.23:.085):g.ride?.217:g.foot.x>458?.095:actionPitch(g),delay:0});return
 }
 if(e==='shop'){show('shop');return}
 if(e==='down'){$('down').hidden=false;$('down').textContent=v;resetInput()}
 if(e==='back')$('down').hidden=true;
 audio.effect(e,v)
}
let requestingLock=false;
async function lock(){
 if(touch||requestingLock||document.pointerLockElement||!game.requestPointerLock)return;
 requestingLock=true;
 try{await game.requestPointerLock()}catch{}finally{requestingLock=false}
}
function resetInput(){
 keys.clear();fireOnce=false;drag=null;lookId=padId=null;activeTouches.clear();
 $('pad').firstElementChild.style.transform='';
 document.querySelectorAll('#touchkeys .active').forEach(b=>b.classList.remove('active'));
 if(g)g.aim=false
}
function pause(){
 playing=false;resetInput();audio.update(null);$('hud').hidden=true;if(g)g.shotQueued=false;
 if(document.pointerLockElement)document.exitPointerLock()
}
function resume(){
 $('sheet').hidden=true;menu=origin='';
 if(!g||loading)return;
 $('home').hidden=true;$('hud').hidden=false;
 playing=true;last=performance.now();fpsTime=last;frameCount=0;mapAt=-1;
 lock()
}
async function start(place){
 if(loading)return;
 initAudio();
 if(g){
  if(place!=null&&!g.travel(place))return;
  resume();return
 }
 loading=true;$('sheet').hidden=true;$('loading').hidden=false;game.hidden=false;
 menu='';lock();
 try{
  classic=prefs.compat||!game.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});
  const {display}=await import(classic?'./classic.js':'./view.js');
  if(classic&&!prefs.compat)toast('Включена упрощённая графика');
  view=display(game,prefs.quality);
  g=create(on,read('player'));g.assist=prefs.assist;
  if(g.jailed)g.restore();else if(place!=null)g.travel(place);
  g.tick(.001,keys,view.camera);view.render(g,0);
  await new Promise(requestAnimationFrame);
  $('loading').hidden=true;loading=false;resume();requestAnimationFrame(loop)
 }catch(err){
  console.error(err);if(document.pointerLockElement)document.exitPointerLock();
  $('loading').innerHTML='<strong>Город не загрузился</strong><p>Проверь соединение или попробуй упрощённый режим.</p>'+btn('compatible','Упрощённый режим','','set','primary')+btn('retry','Перезагрузить','','arr','primary')
 }
}
const titles={plan:'План этажа',pause:'Пауза',settings:'Настройки',travel:'Выбрать место',help:'Управление',phone:'Телефон',shop:'Оружейная',garage:'Гараж',map:'Карта Сан-Брисы',stats:'Рекорды'};
function show(name,from=menu){
 if(loading||g?.dead)return;
 if(g?.zone&&['travel','shop','garage','phone','map'].includes(name)){
  if(name==='map'&&closed(g))name='plan';
  else{toast(g.jailed?'Сначала выберись из тюрьмы':'Сначала выйди на улицу');return}
 }
 if(playing)pause();
 if(name!==menu)origin=from;
 menu=name;
 $('sheet').hidden=false;$('title').textContent=titles[name];$('panel').className=['map','travel','help'].includes(name)?'wide':'';
 const item=(a,b)=>'<article><b>'+a+'</b><div>'+b+'</div></article>';
 const balance=g?'<div class="readout">Баланс <b>'+money(g.money)+'</b></div>':'';
 let html='';
 switch(name){
 case 'plan':
  html='<canvas id="floorplan" width="560" height="560" style="width:100%;max-height:51vh;object-fit:contain"></canvas><p>Белая стрелка — ты. Жёлтый круг — цель.</p>'+btn('resume','Продолжить');break;
 case 'pause':
  if(g.zone){
   html=btn('resume','Продолжить','','arr','hot')+(closed(g)?btn('plan','План','M','map'):'')+btn('help','Управление','','pad')+btn('settings','Настройки','','set')+btn('home','В главное меню');break
  }
  html=btn('resume','Продолжить','','arr','hot')+grid([btn('phone','Телефон','H','phone'),btn('map','Карта','M','map'),btn('travel','Места','','pin'),btn('stats','Рекорды','','trophy'),btn('help','Управление','','pad'),btn('settings','Настройки','','set')])+btn('home','В главное меню')+ '<p>Деньги, арсенал, тайники и рекорды сохраняются в этом браузере.</p>';break;
 case 'phone':
  html=balance+grid([btn('travel','Места','','pin'),btn('garage','Гараж','G','car'),btn('map','Карта','M','map'),btn('shop','Оружие','B','gun'),btn('stats','Рекорды','','trophy'),btn('help','Клавиши','','pad')])+
  (g.ride?btn('repair','Ремонт и турбо на 60 с','180 $','car'):btn('medic','Вылечиться','100 $','plus'))+
  btn('heat','Начать погоню'+small('При четырёх звёздах появится вертолёт'),'+1 ★','star')+
  btn('hero','Сменить героя',g.hero?'Мира':'Лео')+btn('time','Время суток',times[g.dusk])+btn('radio','Радио в транспорте',stations[g.station]);break;
 case 'travel':
  html='<p>Выбирай любое место. Оттуда можно сразу отправиться куда угодно.</p>'+grid([places[15],places[14],...places.slice(12,14),...places.slice(0,12)].map(o=>{const i=o.id;return btn('go:'+i,o.name+small(intro[i]),'',i===1||i===7||i===8?'aim':i>=12?'pin':i>=9?'plus':i===2||i===3?'trophy':'pin')}));break;
 case 'stats':
  html='<div class="sub">Лучшее время</div>'+records.map((v,i)=>item(g.best[i]?timer(g.best[i]):'—',v)).join('')+item((g.best.jump||0)+' м','Прыжок с трамплина')+item(g.got.length+' из '+bags.length,'Найдено тайников')+btn('travel','К местам на карте','','pin');break;
 case 'garage':
  html='<p>Выбери транспорт, чтобы сразу сесть за руль. На катер можно пересесть у южного причала.</p>'+
   ['Купе «Лагуна»','Мотоцикл «Оса»','Внедорожник «Риф»','Катер «Волна»'].map((x,i)=>btn('call:'+i,x+small(['Дрифт и прыжки','Езда на заднем колесе','Тяжёлый кузов','Переезд к морю'][i]),'Взять',i===3?'pin':'car')).join('')+
   (g.ride&&!boat(g.ride)?btn('repair','Ремонт и турбо на 60 с','180 $','set'):'');break;
 case 'shop':
  html=balance+guns.map((w,i)=>{
   const a=g.pack[i],active=a&&g.armed&&i===g.gun;
   return btn((a?'equip:':'buy:')+i,(i+1)+' · '+w.name+small('Урон '+w.damage+'  ·  Магазин '+w.mag+(a?'  ·  Всего '+(a.in+a.left):'')),a?(active?'В руках':'Взять'):money(w.price),'gun',active?'chosen':'')
  }).join('')+
  btn('ammo','Патроны для выбранного оружия',g.gun?'90 $':'Бесплатно')+
  btn('armor','Бронежилет  ·  '+Math.ceil(g.armor)+' / 100','350 $','plus')+'<p>Оружие также можно найти в зелёных тайниках со знаком $.</p>';break;
 case 'map':
  html='<canvas id="big" width="1640" height="1290"></canvas><p>Нажми на карту, чтобы проложить путь. $ — тайники, ◎ — тир, ! — банды, + — оружие, » — трамплин, 1 и 2 — гонки, ≈ — причал, К — колесо, Г — горки, ↑ — высотка, В — башня Восток.</p>'+grid([btn('travel','Быстрый переезд','','pin'),btn('clear',g.race?'Отменить заезд':g.goal?'Убрать метку':'Продолжить')]);break;
 case 'settings':
  html=(!g?btn('compat','Совместимость'+small('Упрощённая графика без WebGL 2'),prefs.compat?'Вкл.':'Авто'):'')+'<div class="sub">Графика</div>'+qualityNames.map((s,i)=>btn('quality:'+i,s+small(((classic||prefs.compat)?['Простая геометрия и низкое разрешение','Простая геометрия и среднее разрешение','Простая геометрия и высокое разрешение']:['Для слабых компьютеров. Автомасштаб.','Выше чёткость и дальность обзора','Динамические тени, до Full HD'])[i]),prefs.quality===i?'Выбрано':'','',prefs.quality===i?'chosen':'')).join('')+
  btn('sound','Звук',prefs.muted?'Выкл.':'Вкл.',prefs.muted?'mute':'sound')+
  btn('aim','Помощь в прицеливании',prefs.assist?'Вкл.':'Выкл.')+btn('sens','Чувствительность',prefs.sensitivity+'×')+
  btn('fps','Счётчик FPS',prefs.fps?'Вкл.':'Выкл.')+btn('full','Полный экран','','full');break;
 case 'help':
  html=(touch?'<p>Двигайся стиком слева. Веди пальцем по экрану для обзора. Нажми на радар, чтобы открыть карту. Транспорт и оружие есть в телефоне.</p>':'')+
  grid([['W A S D','Движение, газ и тормоз'],['Мышь / ← ↑ ↓ →','Обзор. Клик внутри игры захватывает мышь'],['ЛКМ / ПКМ','Огонь / прицел, в том числе с мотоцикла и из окна машины'],['F','Сесть в транспорт или выйти'],['1–4 / Q / 0','Оружие / следующее / убрать'],['R','Перезарядить при стрельбе. Вне боя остановить транспорт'],['Пробел','Прыжок, ручник и дрифт'],['Shift','Бег, заднее колесо или ускорение катера'],['Е','Действие, старт или отмена заезда'],['C / V / N','Камера / радио / время суток'],['H / M','Телефон / карта с навигацией'],['G / B','Гараж / оружейная'],['T','Добавить звезду розыска'],['Esc / P','Пауза']].map(x=>item(...x)))+
  '<p>Башня Восток · На крыше сразу дают пять звёзд. Движение в красном секторе запускает отсчёт на 60 секунд. Подойди к зелёной двери укрытия, нажми E и дождись конца обыска.</p><p>Ищи бирюзовые входы со стороны улицы. Нажимай E у двери и в лифте. На крыше сработает сигнализация. Спустись по жёлтой лестнице или вернись через дом. После задержания открой решётку, найди пропуск и проберись к воротам. Красный сектор на плане показывает обзор охранника.</p><p>В «Местах» выбери колесо или горки. В светящемся круге нажми F, чтобы сесть. Осматривайся мышью или стрелками. C меняет вид, F вернёт на пирс.</p><p>Зажми прицел в машине, чтобы открыть окно и высунуться. Стреляй в колёса машин и мотоциклов. Починить шины можно в гараже.</p><p>Зарабатывай на трюках, стрельбе в тире и гонках. Чтобы сбросить розыск, сверни во двор или переулок и оставайся вне поля зрения полиции пять секунд. На открытой дороге погоня продолжится.</p>';break
 }
 $('body').innerHTML=html;
 if(name!==from)$('panel').scrollTop=0;
 if(name==='plan'){ $('title').textContent=area(g.zone);chart($('floorplan'),g,true,view.camera.yaw) }
 if(name==='map'){
  chart($('big'),g,true,view.camera.yaw);
  $('big').onclick=e=>{if(mark($('big'),e,g))resume()}
 }
}
function back(){
 if(origin&&origin!==menu){const page=origin;show(page,'');return}
 resume()
}
function action(a){
 initAudio();
 const [name,param]=a.split(':'),i=+param;
 if(name==='start')return start();
 if(name==='go')return start(i);
 if(name==='compatible'){prefs.compat=true;store('prefs',prefs);return location.reload()}
 if(name==='retry')return location.reload();
 if(name==='home'){g.save();location.reload();return}
 if(name==='resume')return resume();
 if(name==='back')return back();
 if(titles[name])return show(name);
 if(name==='full'){
  try{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>toast('Полный экран недоступен'))}catch{toast('Полный экран недоступен')}
  return
 }
 if(name==='sound'){prefs.muted=!audio.toggle();initAudio();homesound()}
 if(name==='quality'){prefs.quality=i;view?.quality(i)}
 if(name==='aim'){prefs.assist=!prefs.assist;if(g)g.assist=prefs.assist}
 if(name==='fps')prefs.fps=!prefs.fps;
 if(name==='compat')prefs.compat=!prefs.compat;
 if(name==='sens')prefs.sensitivity=prefs.sensitivity>=1.6?.4:+(prefs.sensitivity+.2).toFixed(1);
 if(['sound','quality','aim','fps','sens','compat'].includes(name)){
  store('prefs',prefs);audio.effect('click');if(menu==='settings')show('settings');return
 }
 if(!g)return;
 switch(name){
  case 'clear':g.cancel();g.goal=null;return resume();
  case 'call':if(g.call(i))resume();return;
  case 'buy':if(g.shop(i)){toast('Куплено · '+guns[i].name);show('shop')}return;
  case 'equip':g.battle.equip(i);return resume();
  case 'ammo':g.shop(g.gun);break;
  case 'armor':if(g.armor>=100)return toast('Броня уже полная');g.shop(-1);break;
  case 'medic':if(g.hp===100)return toast('Здоровье полное');g.medic();break;
  case 'repair':if(g.repair()){toast('Транспорт восстановлен');resume()}return;
  case 'hero':g.hero=1-g.hero;g.save();break;
  case 'heat':g.act('KeyT');return resume();
  case 'time':g.act('KeyN');break;
  case 'radio':g.act('KeyV');break
 }
 show(menu)
}
document.addEventListener('click',e=>{
 if(e.target===$('sheet'))return back();
 const b=e.target.closest('[data-action]');
 if(b)action(b.dataset.action)
});
function look(x,y){
 if(!playing||(!x&&!y))return;
 const c=view.camera,k=(g.aim?.00184:.00345)*prefs.sensitivity;
 if(g.zone?.hideout){
  const center=g.zone.hideout.face>0?Math.PI:0;
  c.yaw=center+clamp(c.yaw+x*k-center,-1.06,1.06);
  c.pitch=clamp(c.pitch+y*k,-.26,.32);return
 }
 if(g.trip){g.trip.look+=x*k;g.trip.tilt=clamp(g.trip.tilt+y*k,-.98,1.1);return}
 c.yaw+=x*k;c.pitch=clamp(c.pitch+y*k,-.76,.98);c.delay=1.95
}
const shortcuts={KeyH:'phone',Tab:'phone',KeyM:'map',KeyB:'shop',KeyG:'garage',KeyP:'pause',Escape:'pause'};
function press(code){
 if(!playing||g.dead)return;
 if(shortcuts[code]){show(shortcuts[code]);return}
 if(code==='KeyC'){
  if(g.zone?.hideout)return;
  if(closed(g)){toast(classic?'Внутри · вид сверху':'Внутри · вид от первого лица');return}
  if(g.trip){const r=g.trip;r.outside=!r.outside;r.look=r.tilt=0;return}
  const c=view.camera;c.mode=(c.mode+1)%3;
  toast(['Обычная камера','Дальняя камера',g.ride?'На капоте':'От первого лица'][c.mode]);return
 }
 if((g.trip||g.zone)&&(code==='Fire'||code==='Aim'))return;
 if(code==='Fire')fireOnce=true;
 keys.add(code);g.act(code)
}
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||loading)return;
 const k=e.code;
 if(menu){
  if(k==='Escape'||shortcuts[k]===menu||k==='KeyM'&&menu==='plan'){e.preventDefault();if(!e.repeat)back()}
  return
 }
 if(!playing)return;
 if(['Space','Tab','ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(k))e.preventDefault();
 if(!e.repeat)press(k)
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{if(playing&&!g.dead)show('pause');else resetInput()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing&&!g.dead)show('pause')});
document.addEventListener('pointerlockchange',()=>{
 if(document.pointerLockElement)lockAt=performance.now();
 if(!document.pointerLockElement&&playing&&!touch&&!g.dead)show('pause')
});
document.addEventListener('contextmenu',e=>{if(playing)e.preventDefault()});
game.addEventListener('pointerdown',e=>{
 if(!playing)return;
 if(e.pointerType==='touch'){
  touch=true;document.body.classList.add('touch');
  if(lookId!==null)return;
  lookId=e.pointerId;lastTouch=[e.clientX,e.clientY];game.setPointerCapture(lookId);return
 }
});
// Mouse chords only generate a single pointerdown, so handle each mouse button separately.
game.addEventListener('mousedown',e=>{
 if(!playing||e.sourceCapabilities?.firesTouchEvents)return;
 initAudio();lock();
 drag=[e.clientX,e.clientY];
 if(e.button===0)press('Fire');
 if(e.button===2)press('Aim')
});
window.addEventListener('mouseup',e=>{
 if(e.button===0)keys.delete('Fire');
 if(e.button===2)keys.delete('Aim');
 if(!e.buttons)drag=null
});
document.addEventListener('mousemove',e=>{
 if(!playing||touch)return;
 if(document.pointerLockElement===game){
  // Ignore the cursor warp some browsers report on acquiring pointer lock.
  if(performance.now()-lockAt<90||Math.abs(e.movementY)>innerHeight*.34||Math.abs(e.movementX)>innerWidth*.38)return;
  look(e.movementX,e.movementY)
 }
 else if(drag){look(e.clientX-drag[0],e.clientY-drag[1]);drag=[e.clientX,e.clientY]}
});
game.addEventListener('wheel',e=>{if(playing&&!g.ride)g.act('KeyQ')});
const pad=$('pad');
function stick(e){
 const b=pad.getBoundingClientRect(),x=2*(e.clientX-b.x)/b.width-1,y=2*(e.clientY-b.y)/b.height-1,n=Math.max(1,Math.hypot(x,y));
 pad.firstElementChild.style.transform='translate('+x/n*70+'%,'+y/n*70+'%)';
 for(const [key,v] of [['KeyD',x],['KeyA',-x],['KeyW',-y],['KeyS',y]]){
  if(v/n>.3)keys.add(key);else keys.delete(key)
 }
}
pad.onpointerdown=e=>{if(padId!==null)return;padId=e.pointerId;pad.setPointerCapture(padId);stick(e)};
document.addEventListener('pointermove',e=>{
 if(e.pointerId===padId)stick(e);
 if(e.pointerId===lookId){look((e.clientX-lastTouch[0])*1.8,(e.clientY-lastTouch[1])*1.8);lastTouch=[e.clientX,e.clientY]}
});
$('touchkeys').onpointerdown=e=>{
 const b=e.target.closest('button');if(!b||!playing)return;
 const key=b.dataset.key;
 b.setPointerCapture(e.pointerId);b.classList.add('active');activeTouches.set(e.pointerId,b);press(key)
};
function release(e){
 if(e.pointerId===lookId)lookId=null;
 if(e.pointerId===padId){
  padId=null;pad.firstElementChild.style.transform='';
  for(const k of ['KeyW','KeyA','KeyS','KeyD'])keys.delete(k)
 }
 if(e.pointerType==='mouse'&&e.type==='pointercancel'){keys.delete('Fire');keys.delete('Aim');drag=null}
 const b=activeTouches.get(e.pointerId);
 if(b){keys.delete(b.dataset.key);b.classList.remove('active');activeTouches.delete(e.pointerId)}
}
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
function touchKeys(c){
 let opts=c?[['KeyF','Выйти'],['KeyC','Вид'],['KeyE',g.race?'Отмена':'Действ.'],['KeyS','Назад'],boat(c)?['ShiftLeft','Турбо']:isBike(c)?['ShiftLeft','Дыбы']:['Space','Дрифт'],['KeyW','Газ']]:
 [['KeyF','Сесть'],['KeyQ','Смена'],['Space','Прыжок'],['ShiftLeft','Бег'],['Aim','Прицел'],['Fire','Огонь']];
 if(g.trip)opts=[['KeyF','Выйти'],['KeyC','Вид']];
 else if(nearby(g)>=0)opts=[['KeyF','Сесть'],['KeyC','Вид'],['ShiftLeft','Бег']];
 if(g.zone)opts=g.zone.hideout?[['KeyE','Выйти']]:[['KeyE','Действие'],['ShiftLeft','Бег']];
 else if(canAct(g))opts.unshift(['KeyE','Войти']);
 if(isBike(c))opts[3]=['Space','Дрифт'];
 if(c&&!boat(c))opts.splice(3,0,['KeyQ','Смена'],['Aim','Прицел'],['Fire','Огонь']);
 write('touchkeys',opts.map(([k,v],i)=>'<button data-key="'+k+'" class="'+(k==='Fire'||k==='KeyW'?'fire':'')+'">'+v+'</button>').join(''))
}
const hint=(key,text)=>'<span><kbd>'+key+'</kbd>'+text+'</span>';
function hud(now){
 const p=g.pos(),c=g.ride,water=boat(c),r=g.race,a=g.pack[g.gun],at=locate(p,10);
 if(g.dead)return;
 if(g.time>=mapAt){chart($('mini'),g,false,view.camera.yaw);mapAt=g.time+.072}
 const ride=g.trip,station=nearby(g),zone=g.zone,action=prompt(g),ready=!!action&&!zone?.opening&&canAct(g);
 $('hud').classList.toggle('inside',!!zone);
 $('hud').classList.toggle('sheltered',!!zone?.hideout);
 $('hud').classList.toggle('east',!!g.eastAlert);
 write('safety',zone?.hideout?(zone.secured?'Безопасно':zone.guard?'Идёт обыск · оставайся внутри':'Ты в укрытии'):'');
 $('hud').classList.toggle('riding',!!ride);
 write('cash',money(g.money));write('area',zone?area(zone):ride?'Парк на пирсе':district(p));
 write('stars',Array.from({length:5},(_,i)=>icon('star',i<g.heat?'on':'')).join(''));
 write('police',g.eastAlert||zone?.secured?eastStatus(g):zone?.alert?'Тебя видят · '+Math.ceil(zone.alert*100)+'%':zone?.kind==='roof'&&!g.caught?(zone.guard?'Патруль на крыше':'Патруль через '+Math.ceil(15-zone.time)+' с'):g.caught?'Задержание через '+Math.ceil(4.75-g.caught)+' с':g.out?'Скрывайся ещё '+Math.max(1,Math.ceil(5-g.out))+' с':g.heat?(g.cover?'Патруль рядом':'Спрячься в переулке'):'');
 write('ammo',!zone&&!ride&&(!c||g.focus)&&g.armed?'<span>'+guns[g.gun].name+'<br>'+(g.reloading?'Перезарядка':c&&!isBike(c)&&c.opening<1.11?(c.glass<1?'Окно '+Math.round(c.glass*100)+' %':'Высовываюсь'):a.in+' / '+a.left)+'</span>'+icon('gun'):'');
 $('hp').style.width=g.hp+'%';$('shield').style.width=g.armor+'%';
 $('ouch').style.opacity=Math.min(1,g.hit*4.5);
 $('reticle').hidden=!!zone||!!ride||!!c&&!g.focus||!g.armed;$('reticle').classList.toggle('pending',!!c&&c.lean<.99);$('reticle').classList.toggle('hit',g.confirm>0);
 const waypoint=g.goal?'  ·  '+Math.round(dist(p,g.goal))+' м':'';
 const distText=r?timer(r.t)+'   ·   '+(r.n+1)+' / '+races[r.id].length+waypoint:g.goal?'Метка'+waypoint:'';
 const info=ride?((ride.id?'Вираж · '+Math.round(ride.speed*3.6)+' км/ч':'Высота · '+Math.round(ride.pose.y)+' м')+' · '+Math.floor(ride.progress*100)+'%'):
  station>=0?docks[station].name+(touch?'':' · F — сесть'):'';
 write('race',action?((ready&&!touch?'E · ':'')+action):info||(g.combo?g.combo+(g.time-g.reward<1?'  +45 $':''):distText));
 write('tacho',c?'<strong>'+Math.round(Math.abs(c.v)*3.6)+'</strong> км/ч<meter min="0" max="100" value="'+Math.round(c.life)+'"></meter>'+vehicle(c)+(c.broken?'<div class="tyres">Прокол · '+c.broken+' / '+c.flat.length+'</div>':'')+(c.boost>0?' · Турбо '+Math.ceil(c.boost)+' с':''):'');
 if(touch)touchKeys(c);
 else{
  let s='';
  if(!c){
   const v=g.nearest();if(v)s+=hint('F',(v.owned?'Сесть · ':'Угнать · ')+vehicle(v));
   if(inRange(p))s+=hint('ЛКМ','Огонь')+hint('ПКМ','Прицел')+hint('E','Патроны');
   else if(at?.kind==='shop')s+=hint('E','Оружейная');
   else if(!a.in&&!g.reloading)s+=hint('R','Перезарядить');
   else if(g.time<18&&!g.heat)s+=hint('B','Оружие')+hint('H','Телефон')+hint('M','Карта')
  }else{
   if(g.focus)s+=hint('ЛКМ','Огонь')+hint('R','Перезарядить');
   else if(r)s+=hint('E','Отменить заезд');
   else if(water&&dist(p,{x:481,z:313})<55)s+=hint('E','Морской слалом');
   else if(at?.id===2||at?.id===3)s+=hint('E','Начать заезд');
   else if(Math.abs(p.v)<3&&!g.heat)s+=hint('W','Газ')+hint('F',water?'На причал':'Выйти')+hint('G','Гараж');
   else if(g.time<20&&!g.heat)s+=water?hint('Shift','Ускорение'):(isBike(c)?hint('Shift','На дыбы'):'')+hint('Пробел','Дрифт')
   if(!water&&!g.focus&&!r&&!g.heat&&g.time<32)s+=hint('ПКМ',isBike(c)?'Прицел':'Открыть окно');
  }
  if(ride)s=hint('Мышь','Обзор')+hint('C','Сменить вид')+hint('F','Выйти');
  else if(station>=0)s=hint('H','Места')+hint('N','Время суток');
  if(action)s=zone?.hideout?hint('Мышь','Осмотреться'):zone?.b?.east&&zone.kind==='roof'?hint('E','Действие')+hint('Shift','Бег'):zone?(zone.kind==='roof'?hint('E','Дверь или лестница'):hint('M','План')+hint('E','Действие')+hint('Shift','Бег')):hint('E','Войти');
  write('guide',s)
 }
 if(!prefs.fps)write('fps','');
 else if(now-fpsTime>700){write('fps',Math.round(frameCount*1000/(now-fpsTime))+' FPS');frameCount=0;fpsTime=now}
}
function loop(now){
 requestAnimationFrame(loop);
 if(!playing)return;
 const dt=clamp((now-last)/1000,.0001,.12),n=Math.ceil(dt*60);last=now;frameCount++;
 const dx=+keys.has('ArrowRight')-keys.has('ArrowLeft'),dy=+keys.has('ArrowDown')-keys.has('ArrowUp');
 g.aim=!g.zone&&!g.trip&&!boat(g.ride)&&keys.has('Aim');
 if(dx||dy)look(dx*dt*460,dy*dt*260);
 const single=fireOnce&&!keys.has('Fire');
 if(fireOnce)keys.add('Fire');fireOnce=false;
 for(let i=0;i<n;i++)g.tick(dt/n,keys,view.camera);
 if(single)keys.delete('Fire');
 view.render(g,dt);hud(now);audio.update(g)
}
window.addEventListener('pagehide',()=>g?.save());
