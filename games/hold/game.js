import {create} from './play.js'
import {makeView} from './view.js'
import {clamp,marks,places,solids,stops,moving,fastStops,localPlace,fastPlace,limit,names,stationColors} from './world.js'
const $=id=>document.getElementById(id)
const canvas=$('world'),cover=$('cover'),panel=$('panel'),keys=new Set()
const touch=navigator.maxTouchPoints>0
if(touch)document.body.classList.add('touch')
let page='title',started=false,audio,sound=true,lite=touch,toastUntil=0,view,first=true,previous=0,acc=0,lastBell=-1
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem('grip1.'+key))??fallback}catch{return fallback}}
const store=(key,v)=>{try{localStorage.setItem('grip1.'+key,JSON.stringify(v))}catch{}}
sound=read('sound',true);lite=read('lite',touch)
function enable(){
 if(!sound||!window.AudioContext)return
 audio??=new AudioContext();audio.resume().catch(()=>{})
}
function tone(f,end,sec=.14,volume=.05,type='sine',delay=0){
 if(!sound||!audio||audio.state!=='running')return
 const o=audio.createOscillator(),a=audio.createGain(),t=audio.currentTime+delay
 o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+sec)
 a.gain.setValueAtTime(.0001,t);a.gain.linearRampToValueAtTime(volume,t+.009);a.gain.exponentialRampToValueAtTime(.0001,t+sec)
 o.connect(a);a.connect(audio.destination);o.start(t);o.stop(t+sec+.001)
}
const sfx={step:[115,43,.097,.06],jump:[126,330,.18],thump:[102,21,.42,.21,'triangle'],land:[111,38,.14,.12],spring:[160,900,.39],grip:[351,122,.1,.066,'triangle'],pull:[207,451],zip:[1323,109,.31,.048,'triangle'],win:[692,1120,.34],pop:[428,713,.13,.03],door:[520,516,.32]}
let burst
function crackle(){
 if(!sound||!audio||audio.state!=='running')return
 if(!burst){
  burst=audio.createBuffer(1,Math.floor(audio.sampleRate*.17),audio.sampleRate)
  const noise=burst.getChannelData(0)
  for(let i=0;i<noise.length;i++)noise[i]=(Math.random()*2-1)*(Math.random()>.98?1:.25)
 }
 const src=audio.createBufferSource(),gain=audio.createGain(),t=audio.currentTime
 src.buffer=burst;src.playbackRate.value=.9+Math.random()*.7
 gain.gain.setValueAtTime(.13,t);gain.gain.exponentialRampToValueAtTime(.002,t+.14)
 src.connect(gain);gain.connect(audio.destination);src.start()
 tone(205,68,.1,.04,'triangle')
}
function event(name,value){
 if(name==='arc'){crackle();return}
 if(name==='save'){store('items',value);return}
 if(name==='note'){$('toast').textContent=value;toastUntil=g.t+2.4;return}
 if(sfx[name])tone(...sfx[name])
 if(name==='door'||name==='win')tone(781,781,.23,.048,'sine',.21)
}
const g=create(read('items',{}),event),items=g.items
function settings(){
 $('audio').textContent=sound?'Звук вкл.':'Звук выкл.'
 $('quality').textContent=lite?'Лёгкая графика':'Высокая графика'
}
function resize(){view.lite=lite;view.resize();view.paint(keys,!started)}
function toggle(key){
 if(key==='audio'){sound=!sound;store('sound',sound);enable();event('pop')}
 else{lite=!lite;store('lite',lite);resize()}
 settings();if(started&&page)menu('pause')
}
for(const id of ['audio','quality'])$(id).onclick=()=>toggle(id)
const lock=()=>{if(touch||page||document.pointerLockElement)return;try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}}
let drag=null,pad=null,press=null
const shake=$('shake'),slot=$('slot')
slot.addEventListener('pointerdown',e=>{
 if(page||e.button!==0)return
 e.preventDefault();e.stopPropagation();g.trigger('Digit1')
})
slot.addEventListener('click',e=>{if(!page&&e.detail===0)g.trigger('Digit1')})
shake.addEventListener('pointerdown',e=>{
 if(page||press!==null)return
 e.preventDefault();e.stopPropagation()
 press=e.pointerId;shake.setPointerCapture(press)
 keys.add('KeyT');g.trigger('KeyT')
})
for(const kind of ['pointerup','pointercancel','lostpointercapture'])shake.addEventListener(kind,e=>{
 if(e.pointerId===press){keys.delete('KeyT');press=null}
})
function clear(){
 keys.clear();drag=pad=press=null;$('pad').firstElementChild.style.transform=''
 for(const b of document.querySelectorAll('#touch button'))b.classList.remove('active')
}
function play(){
 if(!view)return
 enable();clear();started=true;page='';previous=performance.now();cover.hidden=true;$('hud').hidden=false
 lock();update()
}
$('start').onclick=play
const shop=[
 ['glove','Перчатки','Руки устают на 38% медленнее',230],
 ['boots','Пружинные кеды','Прыжок выше на 1 метр',340],
 ['charges','Крюк · 5 зарядов','Осталось зарядов — ',75]
]
function buy(i){
 const [key,name,desc,price]=shop[i]
 if(items.coins<price||items[key]===true)return
 items.coins-=price
 if(key==='charges')items.charges+=5;else items[key]=true
 g.save();event('win');menu('shop')
}
function map(){
 const c=$('map').getContext('2d'),X=x=>512+x*490/limit,Y=z=>111+z*.74
 c.fillStyle='#314b47';c.fillRect(0,0,1024,224)
 c.fillStyle='#4889a1';c.fillRect(X(84),0,20,224)
 c.fillStyle='#869ba1';for(const z of [-75,23,75])c.fillRect(0,Y(z),1024,6)
 c.fillStyle='#92a79b'
 for(const b of solids)if(Math.abs(b.z)>27)c.fillRect(X(b.l),Y(b.n),b.w*.5,b.d*.74)
 c.fillStyle='#14293d';c.fillRect(0,92,1024,28)
 c.fillStyle='#e78339';c.fillRect(X(stops[0]),111,X(stops.at(-1))-X(stops[0]),3)
 c.fillStyle='#fff';c.fillRect(X(stops[0]),102,X(stops.at(-1))-X(stops[0]),2)
 const dot=(x,y,r,color)=>{c.beginPath();c.arc(x,y,r,0,6.29);c.fillStyle=color;c.fill()}
 c.textAlign='center';c.font='bold 20px Arial'
 stops.forEach((x,i)=>{
  const fast=fastStops.includes(i)
  c.fillStyle='#91abad';c.fillRect(X(x)-1,79,2,31)
  dot(X(x),71,18,fast?'#ffbf22':'#e9f2fa');c.fillStyle='#13243b';c.fillText(i+1,X(x),78)
 })
 for(const b of g.cars){
  c.fillStyle={local:'#ff6529',sapsan:'#fff',express:'#44cdeb',bus:'#d6ff00'}[b.type]
  c.fillRect(X(b.l),Y(b.z)-3,b.w*.5,7)
 }
 marks.forEach((m,i)=>{if(!items.visited.includes(i))dot(X(m.x),Y(m.z),4,'#ffca22')})
 c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.arc(X(g.p.x),Y(g.p.z),14,0,6.29);c.stroke()
}
function stations(){
 const button=(id,title)=>'<button data-jump="'+id+'">'+title+'</button>'
 return '<canvas id="map" width="1024" height="224"></canvas><small>Белый круг — ты. Выбери станцию для перехода.</small>'+
 '<div class="railTitle">Сапсан · путь 2</div><div class="rail fast">'+fastStops.map((i,j)=>button(fastPlace[j],names[i])).join('')+'</div>'+
 '<div class="railTitle">Электричка · путь 1 · все 13 станций</div><div class="rail">'+names.map((n,i)=>button(localPlace[i],'<b style="background:#'+stationColors[i].toString(16).padStart(6,'0')+'">'+(i+1)+'</b>'+n)).join('')+'</div>'+
 '<div class="railTitle">Другие места</div><div class="rail">'+[3,4,5].map(i=>button(i,places[i][0])).join('')+'</div>'
}
function menu(name){
 if(!name||name==='game'){play();return}
 if(name==='back'){if(started){play();return}name='title'}
 clear();page=name
 if(document.pointerLockElement)document.exitPointerLock()
 cover.hidden=false;$('hud').hidden=true;panel.hidden=name==='title';cover.classList.toggle('menu',!panel.hidden)
 if(panel.hidden)return
 const titles={pause:'Пауза',map:'Карта',controls:'Управление',shop:'Магазин'}
 let html='<div class="nav"><h2>'+titles[name]+'</h2><button data-page="back">'+(started?'В игру':'Назад')+' ×</button></div>'
 if(name==='pause'){
  html+='<p>Жетоны '+items.visited.length+' / '+marks.length+' · Рекорд высоты '+items.record+' м</p><button class="primary" data-page="game">Продолжить</button><div class="grid"><button data-page="map">Карта</button><button data-page="shop">Магазин</button><button data-page="controls">Управление</button><button id="respawn">Возродиться</button><button data-set="audio">'+$('audio').textContent+'</button><button data-set="quality">'+$('quality').textContent+'</button><a href="../../index.html">Игры Кирилла</a></div>'
 }else if(name==='map'){
  html+=stations()
 }else if(name==='shop'){
  html+='<p class="gold">'+items.coins+' ₽</p>'+shop.map(([key,n,d,price],i)=>'<div class="line"><div>'+n+'<small>'+d+(i===2?items.charges:'')+'</small></div><button data-buy="'+i+'" '+(items[key]===true||price>items.coins?'disabled':'')+'>'+(items[key]===true?'Куплено':price+' ₽')+'</button></div>').join('')+'<small>Жетон на крыше +90 ₽ · проезд в салоне +25 ₽ за остановку · на крыше или сбоку +15 ₽ за 50 м.</small>'
 }else{
  const rows=touch?[['Джойстик','Двигайся и лезь вверх'],['Проведи по экрану','Осмотр'],['Л и П','Включить или отпустить хват'],['↑','Прыгнуть или оттолкнуться'],['Крюк','Подтянуться к прицелу'],['1 · Верёвка','Наведи на пантограф и двигай камеру'],['Пантограф','Удерживай для раскачивания'],['Ждать / Войти','Пропуск ожидания и посадка'],['Упасть','Расслабиться или встать']]:[
  ['W A S D · Shift','Идти · бежать'],['Мышь или стрелки','Осмотреться'],['ЛКМ / ПКМ или Q / E','Держаться левой / правой рукой'],['W S · A D','Лезть вверх, вниз или вбок'],['Пробел','Прыгнуть или оттолкнуться'],['1 · Верёвка','Наведи на пантограф и двигай камеру'],['T','Удерживай, чтобы раскачать пантограф'],['G · F','Крюк · дождаться поезда, войти или выйти'],['R · X','Упасть или встать · возродиться'],['C · колесо мыши','Сменить вид · приблизить камеру'],['M · B · Esc','Карта · магазин · пауза']]
  html+=rows.map(([a,b])=>'<div class="line"><span class="gold">'+a+'</span><div>'+b+'</div></div>').join('')+'<small>Двумя руками лезть легче. Целься крюком в стену на расстоянии до 52 м. У края крыши подтягивайся вверх. Жетоны сохраняют место возрождения.</small>'
 }
 panel.innerHTML=html;panel.scrollTop=0
 if(name==='map')map()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return
 b.blur()
 const d=b.dataset
 if(d.page)menu(d.page)
 if(d.set)toggle(d.set)
 if(d.jump!==undefined){if(started)first=false;g.jumpTo(+d.jump);play()}
 if(d.buy!==undefined)buy(+d.buy)
 if(b.id==='respawn'){g.trigger('KeyX');play()}
})
function look(dx,dy){
 g.yaw+=dx*.004;g.pitch=clamp(g.pitch+dy*.0035,-1.38,1.385)
}
window.addEventListener('keydown',e=>{
 if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return
 const c=e.code
 if(page==='title'){if(c==='Enter')play();return}
 if(c==='Escape'&&document.pointerLockElement){document.exitPointerLock();return}
 if(c==='Escape'||c==='KeyP'){menu(page?'back':'pause');return}
 if(['KeyB','KeyM'].includes(c)&&started){menu(page?'back':c==='KeyB'?'shop':'map');return}
 if(page)return
 if(c==='Space')e.preventDefault()
 if(c==='KeyC'){view.distance=view.distance?0:4.8;g.firstPerson=view.distance===0}
 keys.add(c);g.trigger(c)
})
document.addEventListener('pointerlockchange',()=>{
 if(!document.pointerLockElement&&!page&&!touch)menu('pause')
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',()=>{clear();if(!page)menu('pause')})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!page)menu('pause')})
document.addEventListener('contextmenu',e=>e.preventDefault())
canvas.addEventListener('wheel',e=>{if(!page){view.distance=clamp(view.distance+Math.sign(e.deltaY)*.8,0,11);g.firstPerson=view.distance===0}})
canvas.addEventListener('mousedown',e=>{
 if(page||e.sourceCapabilities?.firesTouchEvents)return
 lock();if(g.rope)return
 if(e.button===0||e.button===2)keys.add(e.button?'Right':'Left')
})
document.addEventListener('mouseup',e=>keys.delete(e.button?'Right':'Left'))
document.addEventListener('mousemove',e=>{
 if(!page&&(document.pointerLockElement===canvas||e.buttons)&&!e.sourceCapabilities?.firesTouchEvents)look(e.movementX,e.movementY)
})
document.addEventListener('pointerdown',e=>{
 if(page||e.pointerType==='mouse')return
 const b=e.target,code=b.dataset.key
 if(code){
  if(code==='KeyQ'||code==='KeyE'){if(keys.has(code))keys.delete(code);else keys.add(code);b.classList.toggle('active',keys.has(code))}
  else g.trigger(code)
 }else if(b.id==='pad'){
  pad=e.pointerId;b.setPointerCapture(pad);stick(e)
 }else if(b===canvas)drag={id:e.pointerId,x:e.clientX,y:e.clientY}
})
function stick(e){
 const r=$('pad').getBoundingClientRect(),x=e?e.clientX-r.left-58:0,y=e?e.clientY-r.top-58:0
 const d=Math.max(1,Math.hypot(x,y)/39)
 $('pad').firstElementChild.style.transform='translate('+x/d+'px,'+y/d+'px)'
 for(const [code,on] of [['KeyW',y/d< -12],['KeyS',y/d>12],['KeyA',x/d< -12],['KeyD',x/d>12],['ShiftLeft',d>1.06]])if(on)keys.add(code);else keys.delete(code)
}
document.addEventListener('pointermove',e=>{
 if(e.pointerId===pad)stick(e)
 if(e.pointerId===drag?.id){look((e.clientX-drag.x)*1.6,(e.clientY-drag.y)*1.6);drag.x=e.clientX;drag.y=e.clientY}
})
for(const type of ['pointercancel','pointerup'])document.addEventListener(type,e=>{
 if(e.pointerId===pad){pad=null;stick(null)}
 if(e.pointerId===drag?.id)drag=null
})
function label(id,text){if($(id).textContent!==text)$(id).textContent=text}
function update(){
 const {p,t,inside,doll,hold,energy}=g,b=inside||hold?.b||p.surface
 const speed=Math.round(Math.hypot(p.vx+(b?.v||0),p.vz)*3.6)
 label('wallet',items.coins+' ₽  ·  '+(touch?'Магазин':'B'))
 const stats=Math.max(0,Math.round(p.y))+' м　'+speed+' км/ч<br>♦ '+items.visited.length+'/'+marks.length+'　Крюк ×'+items.charges
 if($('stats').innerHTML!==stats)$('stats').innerHTML=stats
 if(toastUntil<t)label('toast','')
 $('l').classList.toggle('active',keys.has('Left')||keys.has('KeyQ')||g.latch>0)
 $('r').classList.toggle('active',keys.has('Right')||keys.has('KeyE')||g.latch>0)
 $('bar').firstChild.style.width=energy+'%'
 label('handtext',inside?'В САЛОНЕ':doll?'ПАДЕНИЕ':hold?'ДЕРЖИШЬСЯ':'ХВАТ')
 let hint=''
 const near=g.nearCar(),f=touch?'Войти':'F'
 const stop=g.platform(),canWait=stop&&Number.isFinite(stop.eta)&&!stop.here
 if(inside)hint=inside.wait?inside.from+' · '+f+' — выйти · '+Math.ceil(inside.wait)+' с':'Следующая остановка — '+inside.next
 else if(doll)hint=touch?'Нажми «Встать»':'R — встать　·　X — возродиться'
 else if(hold){first=false;hint=touch?'Джойстик вверх — лезть':'W — вверх　·　A D — вбок　·　Пробел — прыжок'}
 else if(moving(b))hint=b.wait?'Отправление через '+Math.ceil(b.wait)+' с':'В пути · '+b.next
 else if(first&&t<11&&g.spawn===0)hint=(touch?'Нажми Л и П и веди джойстик вверх':'Удерживай обе кнопки мыши или Q + E и иди к вагону на W')+(near?'　·　'+f+' — в салон':'')
 else if(near)hint=f+' — в салон　·　'+Math.ceil(near.wait)+' с'

 else if(!touch&&t<22&&!first)hint='M — карта　·　G — крюк　·　R — упасть'
 if(b?.type==='sapsan'&&!doll&&!hold)hint='Сапсан · '+hint
 if(stop){
  const seconds=Math.ceil(stop.eta),countdown=seconds>=60?Math.floor(seconds/60)+' мин '+seconds%60+' с':seconds+' с'
  if(!Number.isFinite(stop.eta))hint=names[stop.i]+' · Сапсан без остановки. Электричка на пути 1'
  else if(canWait)hint=names[stop.i]+' · '+stop.service+' через '+countdown+' · '+(touch?'Ждать':'F — дождаться')
  else if(near&&!(first&&t<11&&g.spawn===0))hint=names[stop.i]+' → '+near.next+' · '+f+' — в салон · '+Math.ceil(near.wait)+' с'
 }
 const ready=g.target()
 shake.hidden=!!g.rope||!ready&&!g.zoom&&press===null
 slot.hidden=!!(doll||inside||hold)
 slot.setAttribute('aria-pressed',String(!!g.rope))
 const tied=g.rope&&g.rope.id!==null
 $('aim').className=tied?'tied':g.rope?.aim!=null?'locking':g.rope?'seeking':''
 const active=g.shaking!==null
 shake.setAttribute('aria-pressed',String(active))
 const caption=active?'Отпусти, чтобы остановить':touch?'Зажми для раскачки':'Зажми T для раскачки'
 if(shake.querySelector('small').textContent!==caption)shake.querySelector('small').textContent=caption
 if(g.zoom>.25)hint=''
 if(g.latch>0&&hold)hint=touch?'Нажми Л и П, чтобы держаться':'Удерживай Q и E, чтобы не сорваться'
 if(g.rope){
  if(!tied)hint=g.rope.aim!==null?'Зацеп…':'Наведи прицел на пантограф'
  else if(g.t-g.rope.joined>3.5)hint=''
  else hint=touch?'Води пальцем по экрану · 1 — убрать':'Двигай камеру мышью или стрелками · 1 — убрать'
 }
 label('guide',hint)
 if(touch){
  const action=document.querySelector('[data-key=KeyF]'),rag=document.querySelector('[data-key=KeyR]')
  const use=inside?'Выйти':canWait?'Ждать':'Войти',pose=doll?'Встать':'Упасть'
  if(action.textContent!==use)action.textContent=use
  if(rag.textContent!==pose)rag.textContent=pose
 }
 if(sound&&audio&&t>lastBell){
  const fast=g.cars.find(q=>Math.abs(q.v)>2&&Math.hypot(p.x-q.x,p.z-q.z)<16)
  if(fast){tone(83,42,.16,.047,'triangle');tone(107,64,.1,.035,'triangle',.086);lastBell=t+5/Math.abs(fast.v)}
  else lastBell=t+.25
 }
}
function frame(now){
 requestAnimationFrame(frame)
 if(page)return
 const dt=clamp((now-previous)/1000,0,.13);previous=now;acc+=dt
 look(435*dt*(keys.has('ArrowRight')-keys.has('ArrowLeft')),435*dt*(keys.has('ArrowDown')-keys.has('ArrowUp')))
 while(acc>=1/90){g.tick(1/90,keys);acc-=1/90}
 update();view.paint(keys)
}
settings()
try{
 view=makeView(canvas,g);resize();window.addEventListener('resize',resize)
 $('speed').disabled=false;$('start').disabled=false;label('start','Играть')
 requestAnimationFrame(frame)
}catch(e){
 console.error(e);label('start','Ошибка запуска')
 document.querySelector('main p').textContent='Для 3D нужен WebGL 2. Включи аппаратное ускорение в браузере и обнови страницу.'
}
