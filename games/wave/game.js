import {clamp,dist,dir,turn,chapters,route,crates,clock,pt,closest,limit} from './ocean.js';
import {voyage} from './run.js';
import {chart} from './chart.js';
import {audio} from './sound.js';
const $=s=>document.querySelector(s),show=(s,v=true)=>$(s).hidden=!v;
const txt=(s,v)=>{if($(s).textContent!==v)$(s).textContent=v};
const stateKey='rescue09-v1',keys=new Set(),sound=audio(),touch=matchMedia('(pointer:coarse)').matches;
const data={stage:0,elapsed:0,weather:0,quality:1,got:[],sound:true,music:true,paint:0,airBest:0,best:0};
let offline=false;
try{const s=JSON.parse(localStorage.getItem(stateKey));if(s&&route[s.stage]&&Array.isArray(s.got))Object.assign(data,s)}catch{offline=true}
function store(){try{localStorage.setItem(stateKey,JSON.stringify(data))}catch{offline=true}}
let g,view,last=0,layer='',running=false,busy=false,callUntil=0,noticeUntil=0,lastChart=-9,chapterStage=-1;
const weather=['Полдень','Золотой час','Облачно','Закат','Шторм'],quality=['Лёгкая','Средняя','Высокая'];
function resetInput(){keys.clear();if(view)view.state.look=false}
function muted(){
 sound.enable(data.sound);$('#sound').setAttribute('aria-pressed',String(data.sound));
 $('#on').style.display=data.sound?'':'none';$('#off').style.display=data.sound?'none':''
}
function clear(){
 layer='';$('#panel').replaceChildren();$('#panel').className='';show('#overlay',false);last=performance.now();resetInput()
}
function home(){
 clear();show('#hud',false);show('#home');running=false;sound.update(null);
 txt('#story span',data.stage?'Продолжить сюжет':'Начать сюжет');
 txt('#progress',data.stage?'Глава 0'+(route[data.stage].ch+1)+'  /  '+chapters[route[data.stage].ch][0]:data.best?'Лучшее время  ·  '+clock(data.best):'')
}
function modal(type,kicker,title,html,actions){
 resetInput();layer=type;sound.update(null);
 const panel=$('#panel');panel.replaceChildren();panel.className='';show('#overlay');
 panel.innerHTML='<small>'+kicker+'</small><h2>'+title+'</h2>'+html;
 actions.forEach(([text,fn],i)=>{
  const b=document.createElement('button');b.textContent=text;if(!i)b.className='main';
  b.onclick=()=>{sound.fx('click');fn()};panel.append(b)
 });
 panel.scrollTop=0
}
function controls(){
 modal('controls','Катер 09','Управление',`<dl>
 <dt>W / ↑</dt><dd>Газ</dd><dt>A D / ← →</dt><dd>Поворот, даже на месте</dd>
 <dt>S / ↓</dt><dd>Тормоз и задний ход</dd><dt>Shift</dt><dd>Форсаж. Отпусти для подзарядки</dd>
 <dt>Пробел</dt><dd>Сонар. В свободном плавании укажет на ближайшие припасы</dd>
 <dt>M</dt><dd>Карта. В свободном плавании можно ставить метки</dd>
 <dt>C / Q</dt><dd>Смена камеры / удерживай для взгляда назад</dd>
 <dt>R</dt><dd>К последней точке или началу заезда</dd>
 <dt>Esc</dt><dd>Пауза и настройки</dd></dl><p>Иди к жёлтой метке. Катер сам остановится у плота. Прыжки с трамплинов пополняют форсаж, ящики с припасами чинят корпус.</p>`,[['Назад',running?pause:clear]])
}
function settings(){
 const actions=[
  ['Графика · '+quality[data.quality],()=>{data.quality=(data.quality+1)%3;if(view){view.state.quality=data.quality;view.resize()}store();settings()}],
  ['Звук · '+(data.sound?'Вкл.':'Выкл.'),()=>{data.sound=!data.sound;muted();store();settings()}],
  ['Музыка · '+(data.music?'Вкл.':'Выкл.'),()=>{data.music=!data.music;store();settings()}]
 ];
 if(data.got.length===crates.length)actions.push(['Окраска · '+(data.paint?'Лагуна':'Спасатель'),()=>{data.paint=1-data.paint;if(view)view.state.paint=data.paint;store();settings()}]);
 actions.push(['Назад',running?pause:clear]);
 modal('settings','Служба спасения','Настройки','<p>На лёгкой графике отключены отражения. Для новой окраски найди 12 ящиков с припасами.</p>',actions)
}
function pause(){
 if(!running||g.dead||g.done)return;
 const actions=[['Продолжить',clear],['Карта архипелага',map],['Управление',controls],['Настройки',settings]];
 if(g.free)actions.push(['Погода · '+weather[g.weather],()=>{g.weather=data.weather=(g.weather+1)%5;store();pause()}]);
 actions.push([g.free?'Вернуться в гавань':'Начать главу заново',()=>{clear();g.retry()}],['Главное меню',home]);
 modal('pause',g.free?'Свободное плавание':chapters[g.ch][0],'Пауза','<p>Припасы '+data.got.length+' / 12　 ·　 Рекорд прыжка '+data.airBest+' м</p>'+(offline?'<p>Браузер не разрешил сохранить прогресс.</p>':''),actions)
}
function map(){
 modal('map','','Карта архипелага','<canvas width="900" height="900" id="chart"></canvas><p>🟡 Цель　 + Припасы　 » Трамплин</p><p id="mapHint"></p>',[['В игру',clear]]);
 $('#panel').className='map';const c=$('#chart');chart(c,g,true);
 txt('#mapHint',g.free?'Нажми на воду, чтобы проложить курс. Повторное нажатие снимет метку.':route[g.stage].name);
 c.onclick=e=>{
  if(!g.free)return;
  const r=c.getBoundingClientRect(),p=pt(((e.clientX-r.left)/r.width-.5)*2240,((e.clientY-r.top)/r.height-.5)*2240);
  if(closest(p)<6||Math.max(Math.abs(p.x),Math.abs(p.z))>limit){txt('#mapHint','Выбери точку в открытой воде');return}
  g.aim=g.aim&&dist(p,g.aim)<65?null:p;
  txt('#mapHint',g.aim?'До метки '+Math.round(dist(g.boat,p))+' м':'Метка снята');lastChart=-1;chart(c,g,true)
 }
}
function say(message){txt('#notice',message);noticeUntil=g.time+1.82;show('#notice')}
const reports=[
 'Шестеро спасены. Врач передаёт тебе рацию. Сквозь треск слышно знакомый голос. Это Тим, твой старший брат. Его катер дрейфует у западных скал.',
 'Тим на берегу. Генератор оживил станцию. Сейсмограф показал ещё один толчок. Чтобы узнать, куда идёт волна, нужны записи трёх датчиков.',
 'Лера совмещает записи. Волна идёт с севера. Нужно зажечь маяк, пока флотилия не вошла в тёмный пролив. Запаса питания хватит на 104 секунды.',
 'Маяк зажёгся. Суда уходят за южный волнолом. За бортом стихает ветер, вода отступает от скал. Лера зовёт тебя домой.'
];
function event(name,v){
 sound.fx(name);
 if(name==='radio'){
  txt('#call span',v.name+'  /  09');txt('#call p',v.text);callUntil=(g?.time||0)+Math.max(4.5,v.text.length*.062);show('#call')
 }else if(name==='reset'){
  lastChart=-9;chapterStage=-1;callUntil=noticeUntil=0;show('#notice',false);show('#call',false);
  resetInput()
 }else if(name==='save'){Object.assign(data,v);store()}
 else if(name==='say')say(v);
 else if(name==='box'){data.got=v;if(v.length===12){data.paint=1;view.state.paint=1}store()}
 else if(name==='record'){data.airBest=v;store()}
 else if(name==='fail')modal('fail','Служба спасения','Ещё попытка','<p>'+v+'</p>',[['Повторить главу',()=>{clear();g.retry()}],['В меню',home]]);
 else if(name==='chapter')modal('chapter','Глава 0'+(v+1)+' пройдена',chapters[v][0],'<p>'+reports[v]+'</p>',[['Дальше  ·  '+chapters[v+1][0],()=>{clear();g.next()}],['В меню',home]]);
 else if(name==='win'){
  data.stage=0;data.elapsed=0;data.best=Math.min(data.best||Infinity,v);store();
  modal('end','Спасательная операция завершена','Девятый, ты дома!','<p>Заслонка падает за кормой. Пену перебрасывает через стену, но в гавани тихо. Тим уже на причале и машет тебе спасательным жилетом. Все суда в безопасности.</p><p>Спасено 6 человек　·　Время '+clock(v)+'<br>Лучшее время '+clock(data.best)+'</p>',[['Свободное плавание',()=>launch(true)],['В меню',home]])
 }
}
async function launch(free,fresh=false){
 if(busy)return;busy=true;running=false;clear();show('#load');
 try{
  sound.init();sound.fx('click');
  const {display}=await import('./view.js');
  view??=display($('#game'),data.quality);
  Object.assign(view.state,{mode:0,look:false,paint:data.paint});
  g=null;g=voyage(free,fresh?{...data,elapsed:0,stage:0}:data,event);
  view.render(g,0);
  if(fresh){data.stage=0;data.elapsed=0;store()}
  show('#home',false);show('#hud');refresh();running=true;last=performance.now()
 }catch(e){
  console.error(e);
  modal('error','Запуск игры','Катер остался в гавани','<p>Обнови страницу и проверь, включено ли аппаратное ускорение. Для игры нужен браузер с WebGL 2.</p>',[['В меню',home]])
 }finally{show('#load',false);busy=false}
}
$('#story').onclick=()=>{
 if(!data.stage)return launch(false);
 modal('resume','Глава 0'+(route[data.stage].ch+1),chapters[route[data.stage].ch][0],'<p>'+route[data.stage].name+'</p>',[['Продолжить',()=>launch(false)],['С начала игры',()=>modal('confirm','Сюжет','Начать заново?','<p>Новая игра заменит контрольную точку. Припасы и рекорды сохранятся.</p>',[['Оставить сохранение',clear],['Начать заново',()=>launch(false,true)]])],['Назад',clear]])
};
$('#free').onclick=()=>launch(true);
$('#pause').onclick=pause;$('#instructions').onclick=controls;$('#settings').onclick=settings;$('#radar').onclick=map;
$('#sound').onclick=()=>{data.sound=!data.sound;muted();store();sound.init();sound.fx('click')};
if(!document.fullscreenEnabled)show('#full',false);
$('#full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else document.documentElement.requestFullscreen().catch(()=>{})};
$('#camera').onclick=()=>{view.state.mode=1-view.state.mode};
function refresh(){
 const p=g.boat,q=g.target(),d=q?dist(p,q):0,o=route[g.stage];
 if(chapterStage!==g.stage){
  chapterStage=g.stage;txt('#chapter',g.free?'Свободное плавание':'0'+(g.ch+1)+'  /  '+chapters[g.ch][0]);
  $('#steps').innerHTML=g.free?'':route.filter(v=>v.ch===g.ch).map(v=>'<i class="'+(v.i===o.i?'active':v.i<o.i?'done':'')+'"></i>').join('')
 }
 txt('#goal',g.free?'Припасы  ·  '+g.got.size+' / 12':g.found?'Подбери всплывший буй':o.name);
 show('#nav',!!q);
 if(q){$('#nav svg').style.transform='rotate('+turn(p.a,dir(p,q))+'rad)';txt('#nav b',Math.round(d)+' м')}
 txt('#dials strong',String(Math.round(Math.abs(p.v)*3.6)));
 $('#boost').style.width=p.boost+'%';$('#hull').style.width=p.hp+'%';$('#hull').style.background=p.hp<38?'#ff5656':'';
 let info='',hint='';
 if(g.countdown>0)info='До старта  ·  '+Math.ceil(g.countdown);
 else if(!g.free&&g.stage===0&&p.v===0&&!g.lock)info=touch?'Удерживай ▲ для разгона':'Удерживай W для разгона';
 else if(g.lock)info=({raft:'Поднимаем людей',tow:'Крепим трос',sonar:'Читаем запись',dock:'Швартуемся',light:'Подаём сигнал',ship:'Высаживаем людей'})[o.type]+'…';
 else if(g.ch===3)info='До отключения  '+clock(Math.ceil(g.clock));
 else if(g.ch===4)info='До волны  ·  '+Math.ceil(p.z-g.wave)+' м';
 else if(g.towed)info='На буксире';
 else if(!g.free&&o.type==='sonar'&&!g.found&&d<=155)info=touch?'Нажми «Сонар»':'Пробел  ·  Включить сонар';
 if(!g.free&&g.ch===4&&g.time-g.chapterStart<15)hint=touch?'Турбо для ускорения. Удерживай глаз для взгляда назад':'Shift  Форсаж　 Q  Смотреть назад';
 else if(g.time<13||!p.v&&g.time<22)hint=touch?'Зажми ▲ для разгона. Поворачивай кнопками слева':'W  Газ　 A D  Поворот　 S  Тормоз　 Shift  Форсаж　 M  Карта';
 if(p.hp<=34)hint='Найди ящик с припасами для ремонта';
 if(g.free&&!g.aim&&g.time>13&&g.time<27)hint=touch?'Сонар покажет ближайший ящик':'Пробел  ·  Найти ближайший ящик';
 txt('#tip',hint);txt('#info',info);show('#info',!!info);
 show('#call',g.time<callUntil);show('#tip',!!hint&&g.time>=callUntil);show('#notice',g.time<noticeUntil);
 if(g.time-lastChart>.06){chart($('#mini'),g,false);lastChart=g.time}
}
const translate=code=>({ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD'})[code]||code;
function press(k){
 if(busy)return;
 if(layer){
  if(k==='Escape'&&['controls','settings'].includes(layer))running?pause():clear();
  else if((k==='Escape'&&['map','pause','resume','confirm','error'].includes(layer))||(k==='KeyM'&&layer==='map'))clear();
  return
 }
 if(!running||keys.has(k))return;
 keys.add(k);
 if(k==='Escape')pause();
 if(k==='KeyM')map();
 if(k==='Space')g.sonar();
 if(k==='KeyC')$('#camera').click();
 if(k==='KeyR')g.back();
 if(k==='KeyQ')view.state.look=true
}
function release(k){keys.delete(k);if(k==='KeyQ'&&view)view.state.look=false}
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(running&&!layer&&e.code!=='Tab')e.preventDefault();
 if(!e.repeat)press(translate(e.code))
});
window.addEventListener('keyup',e=>release(translate(e.code)));
for(const b of document.querySelectorAll('[data-code]')){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(b.dataset.code)};
 b.onlostpointercapture=()=>release(b.dataset.code)
}
function blur(){resetInput();if(running&&!layer)pause()}
window.addEventListener('blur',blur);document.addEventListener('visibilitychange',()=>{if(document.hidden)blur()});
function loop(t){
 requestAnimationFrame(loop);if(!running||layer||busy)return;
 const dt=clamp((t-last)*.001,0,.12);last=t;
 const count=Math.max(1,Math.ceil(dt*60));
 for(let j=0;j<count&&!layer;j++)g.tick(dt/count,keys);
 if(layer)return;
 sound.update(g,data.music);view.render(g,dt);refresh()
}
muted();home();requestAnimationFrame(loop)
