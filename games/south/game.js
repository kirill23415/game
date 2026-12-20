import {isBike} from './bikes.js';
import {createSound} from './audio.js';
import {dist,clamp,district,point,limits,sight,route} from './world.js';
import {stages,chapters,shops,endings,names} from './story.js';
import {create} from './sim.js';
import {chart} from './map.js';
import {display} from './view.js';
const $=q=>document.querySelector(q),show=(id,active=true)=>$(id).hidden=!active,txt=(q,t)=>{const e=$(q);if(e.textContent!==t)e.textContent=t};
const sound=createSound(),home=$('#home'),hud=$('#hud'),panel=$('#panel'),keys=new Set(),memory='south-fm-1';
let view,g,running=false,busy=false,overlay='',startTime,save=null,muted=false,last=0,simTime=0,msgUntil=0,toastUntil=0,talkUntil=0,lastMap=-1;
try{save=JSON.parse(localStorage.getItem(memory));if(save&&(!stages[save.stage]||!Array.isArray(save.got)))save=null}catch{save=null}
const touch=matchMedia('(pointer:coarse)').matches,which=key=>key==='ArrowUp'?'KeyW':key==='ArrowDown'?'KeyS':key==='ArrowLeft'?'KeyA':key==='ArrowRight'?'KeyD':key;
function menu(){
 running=false;busy=false;home.hidden=false;hud.hidden=true;hidePanel();keys.clear();sound.update(null);
 txt('#story span',save?'Продолжить':'Начать сюжет');txt('#saved',save?'Глава '+(stages[save.stage].ch+1)+'  /  '+chapters[stages[save.stage].ch]:'')
}
function hidePanel(){
 overlay='';show('#overlay',false);panel.className='';panel.replaceChildren();last=performance.now()
}
function modal(type,title,sub,desc,buttons){
 keys.clear();sound.update(null);overlay=type;show('#overlay');panel.className='';
 panel.innerHTML='<small>'+sub+'</small><h2>'+title+'</h2>'+desc;
 buttons.forEach(([label,fn],i)=>{
  const btn=document.createElement('button');btn.textContent=label;if(!i)btn.className='cta';btn.onclick=()=>{sound.effect('click');fn()};panel.append(btn)
 });panel.scrollTop=0
}
function guide(){
 modal('guide','Управление','Соль-Бей  •  97.4 FM',`<dl>
 <dt>W A S D</dt><dd>Идти или управлять транспортом</dd>
 <dt>Мышь</dt><dd>Зажми и тяни для обзора</dd>
 <dt>F</dt><dd>Сесть за руль, угнать байк или выйти</dd>
 <dt>Shift</dt><dd>Бежать или поднять переднее колесо мотоцикла на скорости от 20 км/ч</dd>
 <dt>Пробел</dt><dd>Прыжок или ручной тормоз. На байке зажми с A или D для дрифта</dd>
 <dt>E</dt><dd>Действие, ремонт или гудок</dd>
 <dt>M</dt><dd>Карта и точка маршрута. Бирюзовые байки можно угнать на F</dd>
 <dt>C / V</dt><dd>Камера / радио</dd>
 <dt>R</dt><dd>Вернуться на дорогу</dd>
 <dt>Esc</dt><dd>Пауза и настройки</dd>
 <dt>N</dt><dd>Закат или ночь в свободной езде</dd>
 <dt>Tab / T</dt><dd>Сменить героя / вызвать погоню в свободной езде</dd>
 </dl>`,[['Назад',running?pause:hidePanel]])
}
function pause(){
 if(!running)return;
 const controls=[['Продолжить',hidePanel],['Карта города',map],['Управление',guide],['Графика · '+(view.camera.high?'Высокая':'Лёгкая'),()=>{view.quality();pause()}],['Звук · '+(muted?'Выкл.':'Вкл.'),()=>{toggle();pause()}]];
 if(touch)controls.push(['Камера',()=>{input('KeyC');hidePanel()}],['Радио',()=>{input('KeyV');hidePanel()}]);
 if(g.story)controls.push(['С контрольной точки',()=>{hidePanel();g.retry()}]);
 else controls.push(['Время · '+(g.dusk?'Ночь':'Закат'),()=>{input('KeyN');hidePanel()}],['Сменить героя',()=>{input('Tab');hidePanel()}],['Вызвать погоню',()=>{input('KeyT');hidePanel()}]);
 controls.push(['В меню',menu]);
 modal('pause','Пауза',district(g.pos())+'  •  '+names[g.hero],g.story?'<p>'+stages[g.stage].text+'</p>':'<p>Кассеты  ·  '+g.got.length+' / 10</p>',controls)
}
function map(){
 modal('map','Соль-Бей',g.story?'Маршрут к цели':'Нажми на карту, чтобы проложить маршрут','<canvas id="big" width="1040" height="900"></canvas><p style="text-align:center;margin:6px 0"><span style="color:var(--t)"><svg viewBox="0 0 26 18"><circle cx="6" cy="12" r="4"/><circle cx="20" cy="12" r="4"/><path d="M6 12l5-6h6l3 6-4-10h-3M3 5h5l5 6 4-6"/></svg> Байк</span>　◆ Кассета　 + Сервис　 » Трамплин</p>',[['В игру',hidePanel]]);
 panel.className='map';
 const c=$('#big');chart(c,g,true,0);
 c.onclick=e=>{
  if(g.story)return;
  const b=c.getBoundingClientRect(),p=point((e.clientX-b.left-b.width*.5)*1000/b.width,(e.clientY-b.top-b.height*.5)*1000/b.width);
  p.x=clamp(p.x,limits.x1,limits.x2);p.z=clamp(p.z,limits.z1,limits.z2);
  g.waypoint=g.waypoint&&dist(p,g.waypoint)<25?null:p;
  if(g.waypoint){
   const v=g.waypoint;
   if(!sight(v,v)){const x=Math.round((v.x+420)/120)*120-420,z=Math.round(v.z/120)*120;if(Math.abs(x-v.x)<Math.abs(z-v.z))v.x=x;else v.z=z}
  }
  g.goal=g.waypoint;chart(c,g,true,0)
 }
}
function on(e,data){
 if(e==='toast'){txt('#toast',data);show('#toast');toastUntil=simTime+2.32}
 else if(e==='line'){
  $('#talk').innerHTML='<b>'+names[data.who]+'</b>　'+data.line;show('#talk');talkUntil=simTime+6.5
 }else if(e==='camera'){if(view)Object.assign(view.camera,{yaw:data,delay:0,pitch:.215})}
 else if(e==='save'){save=data;try{localStorage.setItem(memory,JSON.stringify(data))}catch{txt('#saved','Сохранение доступно только в этой вкладке')}}
 else if(e==='fail'){sound.effect('fail');modal('fail',data,'Задание провалено','<p>Попробуй другой маршрут. Оторвись от патруля на прямой или спрячься за зданиями. Чтобы сбросить розыск, продержись вне поля зрения пять секунд.</p>',[['Повторить',()=>{hidePanel();g.retry()}],['В меню',menu]])}
 else if(e==='chapter')modal('chapter',data.title,'Глава '+(data.ch+1)+' пройдена  •  +'+data.reward+' $','<p>'+['На плёнке слышно, как мэр продаёт весь берег. Но передатчики радиосети заблокированы.','Курьер успевает бросить ключ Нико с палубы парома. На связке висит бирка «Док 8».','Нико вытаскивает передатчик из багажника. Над городом ещё горят две антенны старой сети.','В наушниках щёлкает реле. Над Соль-Бей снова звучит музыка. У Майи есть полторы минуты, чтобы добраться до студии.'][data.ch]+'</p>',[['Дальше',hidePanel],['В меню',menu]]);
 else if(e==='choice')modal('choice','Решающий трек','Соль-Бей  •  В прямом эфире','<p>Телефон звонит в последний раз. Мэр предлагает 10 000 $ за плёнку. Нико замер у пульта.</p>',[['Пустить запись в эфир',()=>g.finish(0)],['Продать запись',()=>g.finish(1)]])
 else if(e==='end'){
  const [title,desc,pay]=endings[data];save=null;try{localStorage.removeItem(memory)}catch{}
  modal('end',title,'Конец истории  •  +'+pay+' $','<p>'+desc+'</p>',[['Остаться в городе',()=>{hidePanel();g.waypoint=null;show('#talk',false)}],['В меню',menu]])
 }else if(e==='retry'){lastMap=-1;keys.clear()}
 else sound.effect(e)
}
async function start(story,checkpoint){
 if(busy)return;
 busy=true;hidePanel();sound.init();sound.effect('click');show('#loading');
 await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
 try{
  view??=display($('#city'));
  Object.assign(view.camera,{yaw:0,pitch:.215,delay:0,mode:0});
  simTime=talkUntil=toastUntil=0;lastMap=-1;keys.clear();show('#talk',false);show('#toast',false);
  g=create(story,on,checkpoint);
  home.hidden=true;hud.hidden=false;running=true;
  refresh();view.render(g,0);last=performance.now()
 }catch(err){
  console.error(err.stack);running=false;modal('error','Не удалось открыть город','Для игры нужен WebGL 2','<p>Проверь аппаратное ускорение в браузере и перезагрузи страницу.</p>',[['В меню',menu]])
 }finally{show('#loading',false);busy=false}
}
function toggle(){muted=!sound.toggle();$('#mute').setAttribute('visibility',muted?'visible':'hidden');$('#sound').setAttribute('aria-label',muted?'Включить звук':'Отключить звук')}
$('#sound').onclick=toggle;$('#guide').onclick=guide;
$('#story').onclick=()=>{
 if(save)return modal('resume',chapters[stages[save.stage].ch],'Глава '+(stages[save.stage].ch+1),'',[
  ['Продолжить',()=>start(true,save)],['Начать заново',()=>modal('reset','Начать заново?','Сюжет','<p>Текущая контрольная точка будет заменена.</p>',[['Сохранить прогресс',hidePanel],['Начать заново',()=>start(true)]])],['Назад',hidePanel]]);
 start(true)
};
$('#ride').onclick=()=>start(false);$('#radar').onclick=()=>{if(!overlay)map()};
const keyLabel=k=>'<kbd>'+k+'</kbd> ';
function refresh(){
 const p=g.pos(),car=g.ride,s=g.story&&stages[g.stage],d=g.goal?dist(p,g.goal):Infinity;
 const bike=isBike(car),near=car?null:g.nearest();
 let objective=s?s.text:g.goal?'Доедь до отметки':'Найди кассеты  ·  '+g.got.length+' / 10',hint='';
 if(s&&(s.kind==='van'||s.kind==='escape'&&s.ch===2)&&g.ride!==g.cars[1])objective='Вернись во внедорожник';
 else if(s&&g.goal?.type&&!car&&s.kind!=='steal'&&s.kind!=='enter')objective=isBike(g.goal)?'Вернись к мотоциклу':'Вернись к машине';
 if(near)hint=keyLabel('F')+(isBike(near)?(near.owned?'Сесть на байк':'Угнать мотоцикл'):'Сесть в машину');
 if(!g.story&&car===g.cars[0]&&g.time>2&&g.time<10&&Math.abs(car.v)<1&&dist(car,g.bikes[0])<8)hint='Байк справа у обочины　'+keyLabel('F')+'Выйти';
 if(car&&shops.some(obj=>dist(obj,p)<10))hint=keyLabel('E')+'Ремонт и турбо  ·  200 $';
 if(s?.action&&d<13)hint=car?keyLabel('F')+(bike?'Слезть с байка':'Выйти из машины'):d<5?keyLabel('E')+s.action:'Подойди ближе';
 if(s?.kind==='escape'&&g.heat&&!g.out&&car)hint='Оторвись на 100 м или сверни за угол';
 if(g.tuning)hint='<div class="dial"><i style="left:'+((Math.sin(g.dial)+1)*50)+'%"></i></div>'+keyLabel('E')+'Поймай сигнал в бирюзовой зоне';
 if(g.heat&&g.caught>.2)hint='Задержание через '+Math.ceil(4.5-g.caught)+' с';
 if(!g.tuning&&g.heat&&g.out>.12)hint='Оставайся вне поля зрения  ·  '+Math.ceil(5-g.out)+' с';
 if($('#help').innerHTML!==hint)$('#help').innerHTML=hint;
 txt('#chapter',s?(s.ch+1).toString().padStart(2,'0')+'   /   '+chapters[s.ch]:'Свободная езда');txt('#objective',objective);
 txt('#distance',g.goal?Math.round(d)+' м':'');txt('#timer',g.clock>0?Math.ceil(g.clock)+' с':'');txt('#cash',g.money.toLocaleString('ru')+' $');
 txt('#stars','★'.repeat(g.heat));$('#stars').style.opacity=g.out?.56:1;txt('#name',names[g.hero]);
 txt('#district',district(p));show('#speed',!!car);show('#radio',!!car);
 if(car){
  txt('#speed b',String(Math.round(Math.abs(p.v)*3.6)).padStart(3,'0'));
  $('#speed i').style.width=p.life+'%';$('#speed i').style.background=p.life>38?'var(--t)':'#ff4861';
  txt('#radio',p.boost>0?'Турбо  ·  '+Math.ceil(p.boost)+' с':['♫  97.4   Южный эфир','♫  103.2   Ночная волна','Радио выключено'][g.station])
 }
 show('#toast',simTime<toastUntil);show('#talk',simTime<talkUntil);
 $('#vignette').style.setProperty('--hit',g.hit>0?'rgba(255,40,80,'+g.hit*2+')':'transparent');
 show('#trick',bike&&(!!car.stunt||car.holdUntil>g.time));
 if(bike&&car.stunt){
  txt('#trick b',car.stunt);txt('#trick span',Math.floor(car.metres)+' м');
  car.holdUntil=g.time+1.2
 }
 show('#lift',bike);
 if(touch)txt('#handbrake',bike?'Дрифт':car?'Тормоз':'Прыжок');
 txt('#commands',bike?'Shift  На заднем колесе　 Пробел + A / D  Дрифт　 F  Слезть　 C  Камера':!g.story&&car?'F  Выйти　 N  Время суток　 T  Погоня　 M  Карта　 Esc  Пауза':car?'F  Выйти　 C  Камера　 V  Радио　 M  Карта　 Esc  Пауза':'Shift  Бег　 F  Сесть за руль　 M  Карта　 Esc  Пауза');
 if(simTime-lastMap>.06){chart($('#mini'),g,false,view.camera.yaw);lastMap=simTime}
}
function input(code){
 if(code==='KeyC'){view.camera.mode=(view.camera.mode+1)%3;view.camera.delay=0}
 else if(code==='KeyV'){g.station=(g.station+1)%3;sound.effect('click')}
 else g.act(code)
}
function down(k){
 if(!running||busy)return;
 if(k==='Escape'){
  if(!overlay)pause();
  else if(['map','pause','guide'].includes(overlay))hidePanel();
  return
 }
 if(k==='KeyM'&&(!overlay||overlay==='map')){if(overlay)hidePanel();else map();return}
 if(overlay||keys.has(k))return;
 keys.add(k);input(k)
}
window.addEventListener('keydown',e=>{
 if(e.repeat)return;
 if(e.code==='Escape'&&overlay&&!running){hidePanel();return}
 if(e.code==='Enter'&&overlay){panel.querySelector('button')?.click();return}
 if(!running)return;
 if(e.ctrlKey||e.altKey||e.metaKey)return;
 e.preventDefault();down(which(e.code))
});
window.addEventListener('keyup',e=>keys.delete(which(e.code)));
window.addEventListener('blur',()=>{keys.clear();if(running&&!overlay&&!busy)pause()});
let drag=null;
$('#city').onpointerdown=e=>{if(!running||overlay)return;drag={x:e.clientX,y:e.clientY};e.target.setPointerCapture(e.pointerId)};
$('#city').onpointermove=e=>{if(!drag||overlay)return;const c=view.camera;c.yaw+=(e.clientX-drag.x)*.006;c.pitch=clamp(c.pitch+(e.clientY-drag.y)*.004,-.08,.85);c.delay=1.45;drag={x:e.clientX,y:e.clientY}};
$('#city').onlostpointercapture=()=>drag=null;
for(let b of document.querySelectorAll('#touch button')){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);down(b.dataset.key)};
 b.onlostpointercapture=()=>keys.delete(b.dataset.key)
}
function loop(time){
 requestAnimationFrame(loop);
 if(!running||busy||overlay)return;
 let dt=clamp((time-last)/1000,0,.11);last=time;
 const n=Math.max(1,Math.ceil(dt*60));
 for(let i=0;i<n&&!overlay;i++){g.tick(dt/n,keys,view.camera.yaw);simTime+=dt/n}
 if(!overlay)sound.update(g);view.render(g,dt);refresh()
}
menu();requestAnimationFrame(loop)
