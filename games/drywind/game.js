import {makeView,name,calls} from './view.js';
import {empty,clamp,teams,makeMatch} from './match.js';
import {room,pair,unpackInput,codeOf,pack} from './room.js';
import {sounds} from './sound.js';
const $=q=>document.querySelector(q);
const menu=$('#menu'),hud=$('#hud'),status=$('#status'),guide=$('#guide');
const audio=sounds();
let view,link=null,me=0,ids=[0],game=null,state=null,mode='solo',active=false;
let lockedAt=0,control=empty(),lastRound=0,lastSent=0,blind=false,finished=false;
const keys=new Set();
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
  for(const node of document.querySelectorAll('article>section'))node.hidden=node.id!==which;
  menu.hidden=false;hud.hidden=true;status.textContent=msg;
  $('footer').hidden=which!=='main';
  menu.style.backgroundImage=which==='pause'?'linear-gradient(90deg,#061522ee,#09192666)':'';
  menu.scrollTop=0;
}
function resetKeys(){
  keys.clear();$('#table').hidden=true;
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
  $('#pauseText').textContent=online?'Сетевая игра продолжается. '+(link.code?'Код комнаты '+link.code:'Прямое соединение.'):'Вернись на карту или выйди в меню.';
  $('#pauseInvite').hidden=!link?.code;$('#resume').textContent='Продолжить';
  panel('pause',reason);
}
function enter(){
  if(!state||finished)return;
  audio.start();
  try{
    const pending=view.canvas.requestPointerLock();
    pending?.catch(()=>{if(!active)pause('Разреши управление мышью и нажми «Продолжить».');});
  }catch{pause('Для игры нужен браузер с поддержкой захвата мыши.');}
}
document.addEventListener('pointerlockchange',()=>{
  if(!state||finished)return;
  if(document.pointerLockElement===view.canvas){
    resetKeys();active=true;lockedAt=performance.now();menu.hidden=true;hud.hidden=false;
  }else pause();
});
document.addEventListener('pointerlockerror',()=>{if(!active&&state)pause('Нажми «Продолжить», чтобы захватить мышь.');});
window.addEventListener('blur',()=>{resetKeys();if(active)document.exitPointerLock();});
$('#resume').onclick=enter;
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
  me=id;mode='online';panel('lobby');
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
for(const btn of [$('#copy'),$('#pauseInvite')])btn.onclick=()=>copy(location.origin+location.pathname+'#'+link.code,btn);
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
    finished=false;resetLook();pause();$('#pauseTitle').textContent='Матч начался';$('#resume').textContent='В бой';
  }else if(lastRound!==state.round)resetLook();
  if(d.stage==='done')finish();
}
function validState(s){
  if(!s||!Array.isArray(s.players)||s.players.length!==6)return false;
  const finite=Number.isFinite;
  if(!Array.isArray(s.score)||s.score.length!==2||!s.score.every(finite)
    ||![-1,0,1].includes(s.site)||!finite(s.time)||!finite(s.clock)
    ||!['ready','live','end','done'].includes(s.stage))return false;
  const located=o=>o&&finite(o.x)&&finite(o.y)&&finite(o.z);
  for(const list of [s.grenades,s.smokes,s.decoys]){
    if(!Array.isArray(list)||list.length>32||!list.every(located))return false;
  }
  return s.players.every((p,i)=>located(p)&&p.id===i&&p.team===i%2&&Array.isArray(p.stock)
    &&[0,1,2,3,4].includes(p.slot)
    &&[p.hp,p.low,p.vy,p.yaw,p.pitch,p.blind,p.ammo,p.kills,p.deaths,p.reload,p.progress].every(finite));
}
function receive(d,id){
  if(!link)return;
  if(link.host){
    if(d.k!=='input'||!game||!ids.includes(id)||id===0)return;
    const c=unpackInput(d,game.inputs.get(id));
    game.inputs.set(id,c);
  }else if(d.k==='state'&&validState(d.s)){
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
  mode=type;finished=false;state=null;view.clear();
  game=makeMatch(view.geo,i=>ids.includes(i),type==='practice',e=>{
    event(e);if(link&&ids.length>1)link.send({k:'event',e});
  });
  state=game.state;resetLook();broadcast();enter();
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
  if(['Tab','Space','ShiftLeft','ShiftRight'].includes(e.code))e.preventDefault();
  if(e.repeat)return;
  keys.add(e.code);updateControls();
  if(e.code==='Space')control.jump=true;
  if(e.code==='Tab')$('#table').hidden=false;
  if(e.code==='KeyR')control.reload=true;
  if(/^Digit[1-5]$/.test(e.code)){control.pick=Number(e.code[5])-1;control.fire=control.aim=false;}
});
document.addEventListener('keyup',e=>{
  keys.delete(e.code);updateControls();if(e.code==='Tab')$('#table').hidden=true;
});
document.addEventListener('mousemove',e=>{
  if(!active||performance.now()-lockedAt<150||Math.hypot(e.movementX,e.movementY)>380)return;
  const m=control.aim?.0012:.00212;
  control.yaw-=e.movementX*m;control.pitch=clamp(control.pitch-e.movementY*m,-1.47,1.47);
});
document.addEventListener('mousedown',e=>{
  if(!active||!state||!state.players[me].hp)return;
  const slot=control.pick??state.players[me].slot;
  if(e.button===0){control.tap=1;control.fire=!slot;}
  if(e.button===2){if(slot)control.tap=2;else control.aim=true;}
});
document.addEventListener('mouseup',e=>{if(e.button===0)control.fire=false;if(e.button===2)control.aim=false;});
document.addEventListener('contextmenu',e=>{if(active)e.preventDefault();});
let lastTick=performance.now(),carry=0,lastNet=0;
function pump(){
  const now=performance.now(),dt=Math.min(.18,(now-lastTick)*.001);lastTick=now;
  if(!state||finished||(!active&&!link)){carry=0;return;}
  if(game){
    carry+=dt;
    while(carry>=1/60){
      game.inputs.set(0,control);game.tick(1/60);carry-=1/60;
      if(state.round!==lastRound)resetLook();
      if(state.stage==='done'){broadcast();finish();break;}
    }
    if(!finished&&now-lastNet>=47){broadcast();lastNet=now;}
  }else if(link&&(now-lastSent>=31||control.tap||control.pick!=null||control.jump||control.reload)){
    link.send({...control,k:'input'});lastSent=now;
    control.tap=0;control.jump=control.reload=false;control.pick=null;
  }
}
setInterval(pump,12);
let previous=performance.now();
function frame(now){
  const dt=Math.max(.001,Math.min(.075,(now-previous)/1000));previous=now;
  if(active&&state&&!finished){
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
  const code=codeOf(location.hash.slice(1));
  if(/^[A-HJ-NP-Z2-9]{8}$/.test(code)){
    panel('network','Код из приглашения уже введён. Нажми «Войти».');$('#code').value=code;
  }
  requestAnimationFrame(frame);
}catch(error){
  console.error(error);status.textContent='Не удалось загрузить 3D. Проверь интернет и аппаратное ускорение WebGL 2, затем обнови страницу.';$('#online').textContent='Игра недоступна';
}
