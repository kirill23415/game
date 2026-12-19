import {maps,byId} from './maps.js';
import {guns,quote} from './economy.js';
import {makeShop} from './shop.js';
import {makeView,name,calls} from './view.js?v=2';
import {empty,clamp,teams,makeMatch,KNIFE,BOMB,grenade} from './match.js?v=2';
import {room,pair,unpackInput,codeOf,pack} from './room.js?v=2';
import {sounds} from './sound.js?v=2';
const $=q=>document.querySelector(q);
const menu=$('#menu'),hud=$('#hud'),status=$('#status'),guide=$('#guide');
const audio=sounds();
let selected=byId(new URL(location.href).searchParams.get('map'));
function choose(id,remember=false){
  selected=byId(id);
  for(const btn of document.querySelectorAll('[data-map]'))btn.setAttribute('aria-pressed',String(btn.dataset.map===selected.id));
  $('.chosen').textContent='Карта комнаты  ·  '+selected.title;
  if(remember){
    const url=new URL(location.href);url.searchParams.set('map',selected.id);
    history.replaceState(null,'',url);
  }
}
for(const btn of document.querySelectorAll('[data-map]'))btn.onclick=()=>choose(btn.dataset.map,true);
choose(selected.id);
function lobbyMap(id){
  $('#lobbyMap').textContent=id?'Карта  ·  '+maps[id].title:'Ждём карту ведущего…';
  if(id)view.selectMap(id);
}
let view,link=null,me=0,ids=[0],game=null,state=null,mode='solo',active=false;
let lockedAt=0,control=empty(),lastRound=0,lastSent=0,blind=false,finished=false;
const keys=new Set();
let shopping=false;
const shop=makeShop(order,closeShop);
function order(item){
  if(!shopping||!state)return;
  if(!quote(state.players[me],item,state.practice)?.allowed)return;
  if(game){
    if(game.order(me,item,state.round)){
      audio.play('buy');shop.paint(state,me);broadcast();
    }
  }else if(link)link.send({k:'buy',item,round:state.round});
}
function openShop(){
  if(!state||finished||!state.practice&&state.stage!=='ready')return;
  active=true;shopping=true;resetKeys();audio.muffle(false);blind=false;
  menu.hidden=true;hud.hidden=true;shop.show(state,me);
  if(document.pointerLockElement)document.exitPointerLock();
}
function dismissShop(){
  shopping=false;shop.hide();
}
function closeShop(){
  if(!shopping)return;
  dismissShop();active=false;resetKeys();
  enter();
}

let muted=false,lastGain=58;
function setVolume(value){
  const n=Number(value);
  muted=!n;if(n)lastGain=n;
  $('#volume').value=n;audio.set(n/100);
  $('#mute').classList.toggle('off',muted);
  $('#mute').setAttribute('aria-label',muted?'Включить звук':'Выключить звук');
}
$('#mute').onclick=()=>setVolume(muted?lastGain:0);
$('#volume').oninput=e=>setVolume(e.target.value);
document.addEventListener('pointerdown',e=>{
  if(e.target.closest('button,a,input')){audio.start();audio.play('click');}
});
$('#help').onclick=()=>guide.showModal();
function panel(which,msg=''){
  dismissShop();
  for(const node of document.querySelectorAll('article>section'))node.hidden=node.id!==which;
  menu.hidden=false;hud.hidden=true;status.textContent=msg;
  $('footer').hidden=which!=='main';
  menu.style.backgroundImage=which==='pause'?'linear-gradient(90deg,#061522ee,#09192666)':'';
  menu.scrollTop=0;
}
function resetKeys(){
  keys.clear();$('#table').hidden=true;$('#map').classList.remove('large');
  control={...empty(),yaw:control.yaw,pitch:control.pitch};
}
function home(why='',section='main'){
  active=false;game=state=null;finished=false;lastRound=0;
  if(document.pointerLockElement)document.exitPointerLock();
  link?.stop();link=null;me=0;ids=[0];resetKeys();
  view?.clear();audio.muffle(false);blind=false;
  panel(section,why);
  if(location.hash)history.replaceState(null,'',location.pathname+location.search);
}
for(const btn of document.querySelectorAll('.back'))btn.onclick=()=>home();
$('#leave').onclick=()=>home();
window.addEventListener('pagehide',()=>link?.stop());
function pause(reason=''){
  active=false;resetKeys();audio.muffle(false);blind=false;
  if(!state||finished)return;
  const online=!!link;
  $('#pauseTitle').textContent=online?'Матч идёт':'Пауза';
  $('#pauseText').textContent=maps[state.map].title+'  ·  '+(online?'Сетевая игра продолжается. '+(link.code?'Код комнаты '+link.code:'Прямое соединение.'):'Вернись на карту или выйди в меню.');
  $('#pauseInvite').hidden=!link?.code;$('#resume').textContent='Продолжить';
  panel('pause',reason);
}
function enter(){
  if(!state||finished)return;
  audio.start();
  try{
    const pending=view.canvas.requestPointerLock();
    pending?.catch(()=>{if(!active&&!shopping)pause('Нажми «Продолжить», чтобы войти в бой.');});
  }catch{pause('Для игры нужен браузер с поддержкой захвата мыши.');}
}
document.addEventListener('pointerlockchange',()=>{
  if(!state||finished||shopping)return;
  if(document.pointerLockElement===view.canvas){
    resetKeys();active=true;lockedAt=performance.now();menu.hidden=true;hud.hidden=false;
  }else pause();
});
document.addEventListener('pointerlockerror',()=>{if(!active&&state)pause('Нажми «Продолжить», чтобы захватить мышь.');});
window.addEventListener('blur',()=>{resetKeys();if(active)document.exitPointerLock();});
$('#resume').onclick=()=>state?.stage==='ready'?openShop():enter;
function finish(){
  if(finished||!state)return;
  finished=true;active=false;resetKeys();audio.muffle(false);
  if(document.pointerLockElement)document.exitPointerLock();
  $('#result').textContent=state.winner===me%2?'Победа':'Поражение';
  $('#finalScore').textContent=state.score.join(' : ')+'　·　Твои устранения — '+state.players[me].kills;
  $('#again').hidden=!!link&&!link.host;
  if(link&&!link.host)$('#finalScore').textContent+='　·　Ждём реванш от ведущего.';
  panel('over');
}
function roster(list,id){
  ids=list;me=id;
  if(id===0&&link)link.send({k:'lobby',map:selected.id});
  const out=$('#players');out.replaceChildren();
  for(let i=0;i<6;i++){
    const row=document.createElement('div');row.className='line'+(i%2?' blue':'');
    const label=document.createElement('b');
    label.textContent=calls[i]+(i===id?' · ты':ids.includes(i)?'':' · бот');
    row.append(label,teams[i%2]);out.append(row);
  }
  $('#wait').textContent=ids.length+' из 6 игроков. '+(id===0?'Пригласи друзей или начни с ботами. Не закрывай вкладку.':'Ведущий запустит матч.');
  if(game)for(const p of game.state.players)if(!list.includes(p.id))game.inputs.delete(p.id);
}
function showLobby(code,id){
  me=id;mode='online';panel('lobby');lobbyMap(id===0?selected.id:null);
  $('#invite').hidden=!code;
  $('#roomCode').textContent=code;
  $('#start').hidden=id!==0;
}
async function copy(value,button){
  const label=button.textContent;
  try{
    await navigator.clipboard.writeText(value);button.textContent='Скопировано';
    setTimeout(()=>button.textContent=label,1500);
  }catch{window.prompt('Скопируй текст',value);}
}
for(const btn of [$('#copy'),$('#pauseInvite')])btn.onclick=()=>copy(location.origin+location.pathname+'?map='+(state?.map||selected.id)+'#'+link.code,btn);
function event(e){
  if(!state)return;
  if(e.kind==='round'){view.clear();if(active)audio.play('round');return;}
  if(!active)return;
  const p=state.players[me];
  if(!p)return;
  const listener=p.hp?p:state.players.find(v=>v.hp&&v.team===p.team)||p;
  const self=e.id===me;
  if(e.kind==='hurt'&&e.attacker===me&&!self)audio.play('hit');
  if(e.kind==='blind'&&!self)return;
  if(e.kind==='shot'&&e.axis)audio.play('impact',e.to,listener,.73);
  if(e.kind==='win')audio.play(e.team===me%2?'win':'loss');
  else audio.play(e.kind,e,listener);
  if(e.kind==='kill'&&e.attacker===me&&!self)audio.play('reward');
  view.event(e,me,state);
}
function resetLook(){
  resetKeys();control.yaw=state.players[me].yaw;control.pitch=0;
  lastRound=state.round;view.clear();
}
function updateGuest(d){
  const first=!state||finished&&d.stage!=='done';
  state=d;
  if(first){
    view.selectMap(d.map);finished=false;resetLook();
    if(state.stage==='ready')openShop();
    else{pause();$('#pauseTitle').textContent='Матч начался';$('#resume').textContent='В бой';}
  }else if(lastRound!==state.round){resetLook();if(active)openShop();}
  if(shopping&&state.stage!=='ready')closeShop();
  if(d.stage==='done')finish();
}
function validState(s){
  if(!s||!Object.hasOwn(maps,s.map)||!Array.isArray(s.players)||s.players.length!==6)return false;
  const finite=Number.isFinite;
  if(!Array.isArray(s.score)||s.score.length!==2||!s.score.every(finite)
    ||![-1,0,1].includes(s.site)||!finite(s.time)||!finite(s.clock)
    ||!['ready','live','end','done'].includes(s.stage))return false;
  const located=o=>o&&finite(o.x)&&finite(o.y)&&finite(o.z);
  if(![-1,0,2,4].includes(s.carrier)||(s.carrier<0?!located(s.bomb):s.bomb!==null||s.site!==-1))return false;
  if(state&&!finished&&s.map!==state.map)return false;
  for(const list of [s.grenades,s.smokes,s.decoys]){
    if(!Array.isArray(list)||list.length>32||!list.every(located))return false;
  }
  return s.players.every((p,i)=>located(p)&&p.id===i&&p.team===i%2&&Array.isArray(p.stock)
    &&[0,1,2,3,4,KNIFE,BOMB].includes(p.slot)&&Object.hasOwn(guns,p.gun)&&Object.hasOwn(guns,p.sidearm)
    &&(p.primary===null||Object.hasOwn(guns,p.primary))&&p.base&&Array.isArray(p.base.stock)&&finite(p.cash)
    &&[p.hp,p.low,p.vy,p.yaw,p.pitch,p.blind,p.ammo,p.kills,p.deaths,p.reload,p.progress].every(finite));
}
function receive(d,id){
  if(!link)return;
  if(link.host){
    if(!game||!ids.includes(id)||id===0)return;
    if(d.k==='buy'){
      if(game.order(id,d.item,d.round))broadcast();
      return;
    }
    if(d.k!=='input')return;
    const c=unpackInput(d,game.inputs.get(id));
    game.inputs.set(id,c);
  }else if(d.k==='lobby'&&!state&&Object.hasOwn(maps,d.map)){
    lobbyMap(d.map);
  }else if(d.k==='state'&&validState(d.s)){
    if(shopping&&state?.round===d.s.round&&state.players[me].cash!==d.s.players[me].cash)audio.play('buy');
    updateGuest(d.s);
  }else if(d.k==='event'&&d.e&&state){
    const e=d.e;
    if(typeof e.kind!=='string'||(e.axis&&!['x','y','z'].includes(e.axis)))return;
    if(e.kind==='shot'&&(!e.to||![e.to.x,e.to.y,e.to.z].every(Number.isFinite)))return;
    event(e);
  }
}
function connect(code=''){
  link?.stop();panel('connecting');
  try{link=room(code,showLobby,receive,roster,msg=>home(msg,'network'));}
  catch{home('Браузер не поддерживает подключение к комнате.','network');}
}
$('#online').onclick=()=>panel('network');
$('#create').onclick=()=>connect();
$('#joinForm').onsubmit=e=>{
  e.preventDefault();const code=codeOf($('#code').value);
  if(!/^[A-HJ-NP-Z2-9]{8}$/.test(code)){status.textContent='Введи 8 символов кода.';return;}
  connect(code);
};
const out=$('#out'),incoming=$('#incoming'),offer=$('#offer'),accept=$('#accept'),copyPair=$('#copyPair');
function direct(){
  link?.stop();link=null;panel('pairing');
  offer.hidden=false;out.hidden=copyPair.hidden=true;
  incoming.value=out.value='';incoming.placeholder='Вставь приглашение друга';accept.textContent='Ответить на приглашение';accept.hidden=false;
  incoming.hidden=false;offer.disabled=accept.disabled=false;
  $('#pairText').textContent='Обменяйтесь ключами в личной переписке. Они содержат сетевые адреса. Отправляй их только знакомому игроку.';
}
$('#direct').onclick=direct;
function setupPair(host){
  link=pair(host,key=>{
    out.value=key;out.hidden=copyPair.hidden=false;offer.hidden=true;
    incoming.value='';incoming.hidden=accept.hidden=!host;
    incoming.placeholder='Вставь ответ друга';accept.textContent='Подключить друга';accept.disabled=false;
    $('#pairText').textContent=host?'Отправь приглашение и вставь сюда ответ друга.':'Скопируй ответ и отправь его ведущему. Оставь эту вкладку открытой.';
    status.textContent='Ключ действует 90 секунд.';
  },id=>{showLobby('',id);roster([0,1],id);},receive,msg=>{home();direct();status.textContent=msg;});
}
offer.onclick=async()=>{
  offer.disabled=accept.disabled=true;status.textContent='Готовим приглашение…';
  try{setupPair(true);await link.publish();}catch{direct();status.textContent='Не удалось создать приглашение.';}
};
accept.onclick=async()=>{
  const text=incoming.value.trim();if(!text){status.textContent='Сначала вставь ключ.';return;}
  accept.disabled=offer.disabled=true;status.textContent='Соединение…';
  try{if(!link)setupPair(false);await link.accept(text);}
  catch{if(link?.host){accept.disabled=false;}else direct();status.textContent='Ключ не подошёл. Скопируй его целиком.';}
};
copyPair.onclick=()=>copy(out.value,copyPair);
function broadcast(){
  if(link?.host&&ids.length>1)link.send({k:'state',s:pack(state)},state.stage!=='done');
}
function begin(type){
  mode=type;finished=false;state=null;
  if(type!=='online'){me=type==='solo'?Number($('#botSide').value):0;ids=[me];}
  view.selectMap(selected.id);view.clear();
  game=makeMatch(view.geo,i=>ids.includes(i),type==='practice',e=>{
    event(e);if(link&&ids.length>1)link.send({k:'event',e});
  });
  state=game.state;resetLook();broadcast();if(state.practice)enter();else openShop();
}
$('#start').onclick=()=>begin('online');
$('#solo').onclick=()=>begin('solo');
$('#range').onclick=()=>begin('practice');
$('#again').onclick=()=>begin(mode);
function updateControls(){
  const pressed=k=>keys.has('Key'+k);
  control.mx=Number(pressed('D'))-Number(pressed('A'));
  control.mz=Number(pressed('W'))-Number(pressed('S'));
  control.walk=keys.has('ShiftLeft')||keys.has('ShiftRight');
  control.low=pressed('C');control.use=pressed('E');
}
document.addEventListener('keydown',e=>{
  if(!active)return;
  if(shopping){
    if(e.ctrlKey||e.altKey||e.metaKey||e.code==='Tab')return;
    if(e.code==='Escape'){pause();return;}
    if(e.code==='Enter'&&e.target.closest('#shopGrid button'))return;
    e.preventDefault();if(!e.repeat)shop.press(e.code);
    return;
  }
  if(e.code==='KeyB'&&!e.repeat){openShop();return;}
  if(['Tab','Space','ShiftLeft','ShiftRight'].includes(e.code))e.preventDefault();
  if(e.repeat)return;
  keys.add(e.code);updateControls();
  if(e.code==='Space')control.jump=true;
  if(e.code==='Tab')$('#table').hidden=false;
  if(e.code==='KeyM')$('#map').classList.toggle('large');
  if(e.code==='KeyR')control.reload=true;
  const key=e.code==='KeyQ'?2:/^(Digit|Numpad)[1-5]$/.test(e.code)?Number(e.code.at(-1)):0;
  if(key){
    const p=state.players[me];
    if(key===1&&!p.primary)return view.warn('Нет основного оружия');
    if(key===4&&!p.stock.some(Boolean))return view.warn('Нет гранат');
    if(key===5&&state.carrier!==me)return view.warn(state.site>=0?'Бомба уже установлена':'У тебя нет бомбы');
    view.warn('');
    control.cycles=key===4&&control.pick===4?(control.cycles||1)+1:1;
    control.pick=key;control.fire=control.aim=false;control.tap=0;
  }
});
document.addEventListener('keyup',e=>{
  keys.delete(e.code);updateControls();if(e.code==='Tab')$('#table').hidden=true;
});
document.addEventListener('mousemove',e=>{
  if(!active||shopping||performance.now()-lockedAt<150||Math.hypot(e.movementX,e.movementY)>380)return;
  const zoom=guns[state.players[me].gun].scope;
  const m=control.aim&&!state.players[me].slot?(zoom?.0012*zoom/47:.0012):.00212;
  control.yaw-=e.movementX*m;control.pitch=clamp(control.pitch-e.movementY*m,-1.47,1.47);
});
document.addEventListener('mousedown',e=>{
  if(!active||shopping||!state||!state.players[me].hp)return;
  if(e.button===0){control.tap=1;control.fire=true;}
  if(e.button===2){
    const isThrow=control.pick?control.pick===4:grenade(state.players[me].slot);
    if(isThrow)control.tap=2;else control.aim=true;
  }
});
document.addEventListener('mouseup',e=>{if(e.button===0)control.fire=false;if(e.button===2)control.aim=false;});
document.addEventListener('contextmenu',e=>{if(active)e.preventDefault();});
let lastTick=performance.now(),carry=0,lastNet=0;
function pump(){
  const now=performance.now(),dt=Math.min(.18,(now-lastTick)*.001);lastTick=now;
  if(!state||finished||(!active&&!link)||(shopping&&state.practice)){carry=0;return;}
  if(game){
    carry+=dt;
    while(carry>=1/60){
      game.inputs.set(me,control);game.tick(1/60);carry-=1/60;
      if(state.round!==lastRound){resetLook();if(active)openShop();}
      if(shopping&&state.stage!=='ready')closeShop();
      if(state.stage==='done'){broadcast();finish();break;}
    }
    if(!finished&&now-lastNet>=47){broadcast();lastNet=now;}
  }else if(link&&(now-lastSent>=31||control.tap||control.pick!=null||control.jump||control.reload)){
    link.send({...control,k:'input'});lastSent=now;
    control.tap=0;control.jump=control.reload=false;control.pick=null;control.cycles=0;
  }
}
setInterval(pump,12);
const gallery=$('#fighters'),zoom=$('#closer');
let portrait=false,turn=0,from=null,displayTime=0;
function closeGallery(){
  gallery.hidden=true;menu.hidden=false;from=null;
  if(new URLSearchParams(location.search).get('view')==='fighters'){
    const url=new URL(location.href);url.searchParams.delete('view');history.replaceState(null,'',url);
  }
  $('#showTeams').focus();
}
function openGallery(){
  if(!view||state||link)return;
  turn=0;portrait=false;displayTime=0;zoom.textContent='Крупный план';
  gallery.classList.remove('portrait');menu.hidden=true;gallery.hidden=false;
  $('#goBack').focus();
}
$('#showTeams').onclick=openGallery;
$('#goBack').onclick=closeGallery;
zoom.onclick=()=>{
  portrait=!portrait;
  gallery.classList.toggle('portrait',portrait);
  zoom.textContent=portrait?'В полный рост':'Крупный план';
};
gallery.onpointerdown=e=>{
  if(e.target.closest('button'))return;
  from=e.clientX;gallery.setPointerCapture(e.pointerId);
};
gallery.onpointermove=e=>{
  if(from===null)return;
  turn+=(e.clientX-from)*.012;from=e.clientX;
};
gallery.onlostpointercapture=()=>from=null;
document.addEventListener('keydown',e=>{
  if(gallery.hidden)return;
  if(e.code==='Escape')closeGallery();
  if(e.code==='ArrowRight')turn+=.155;
  if(e.code==='ArrowLeft')turn-=.155;
});
let previous=performance.now();
function frame(now){
  const dt=Math.max(.001,Math.min(.075,(now-previous)/1000));previous=now;
  if(!gallery.hidden&&(from!==null||now-displayTime>40)){
    view.showFighters(turn,portrait,now*.001,dt);displayTime=now;
  }
  if(active&&state&&!finished){
    if(shopping){shop.paint(state,me);requestAnimationFrame(frame);return;}
    const dark=state.players[me].blind>0;
    if(dark!==blind){audio.muffle(dark);blind=dark;}
    view.draw(state,me,control,dt,!game);
  }
  requestAnimationFrame(frame);
}
try{
  view=await makeView();
  for(const btn of [$('#online'),$('#solo'),$('#range')])btn.disabled=false;
  $('#online').textContent='Играть по сети';
  $('#showTeams').disabled=false;
  const code=codeOf(location.hash.slice(1));
  if(/^[A-HJ-NP-Z2-9]{8}$/.test(code)){
    panel('network','Код из приглашения уже введён. Нажми «Войти».');$('#code').value=code;
  }
  if(!location.hash&&new URLSearchParams(location.search).get('view')==='fighters')openGallery();
  requestAnimationFrame(frame);
}catch(error){
  console.error(error);status.textContent='Не удалось загрузить 3D. Проверь интернет и аппаратное ускорение WebGL 2, затем обнови страницу.';$('#online').textContent='Игра недоступна';
}
