import {create} from './play.js'
import {makeView} from './view.js'
import {clamp,marks,places,solids,stops,moving,period,fastStops} from './world.js'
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
function event(name,value){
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
let drag=null,pad=null
function clear(){
 keys.clear();drag=pad=null;$('pad').firstElementChild.style.transform=''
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
 const c=$('map').getContext('2d')
 c.scale(1.7,1.7);c.translate(295,130)
 c.fillStyle='#48685e';c.fillRect(-300,-140,600,280)
 c.fillStyle='#449fc2';c.fillRect(84,-140,38,280)
 c.fillStyle='#93a2a2';for(const z of [-75,23,75])c.fillRect(-300,z-5,600,10)
 c.fillStyle='#152b46';c.fillRect(-300,-9,600,12)
 for(const b of solids){c.fillStyle=b.type==='pad'?'#56ffc4':'#b6b9ab';c.fillRect(b.l,b.n,b.w,b.d)}
 for(const b of g.cars){c.fillStyle={local:'#ff6529',sapsan:'#fff',express:'#44cdeb',bus:'#d6ff00'}[b.type];c.fillRect(b.l,b.n,b.w,4)}
 const dot=(x,z,r,color)=>{c.beginPath();c.arc(x,z,r,0,6.29);c.fillStyle=color;c.fill()}
 marks.forEach((m,i)=>{if(!items.visited.includes(i))dot(m.x,m.z,5,'#ffca22')})
 c.font='bold 14px Arial';c.textAlign='center'
 places.forEach(([,x,y,z],i)=>{dot(x,z,10,'#152335');c.fillStyle='#fff';c.fillText(i+1,x,z+5)})
 c.strokeStyle='#fff';c.lineWidth=2.6;c.beginPath();c.arc(g.p.x,g.p.z,13,0,6.29);c.stroke()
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
  html+='<canvas id="map" width="1003" height="442"></canvas><small>Белый круг — ты. Жёлтые точки — жетоны. Выбери, куда переместиться.</small><div class="grid">'+places.map(([n],i)=>'<button data-jump="'+i+'">'+(i+1)+' · '+n+'</button>').join('')+'</div>'
 }else if(name==='shop'){
  html+='<p class="gold">'+items.coins+' ₽</p>'+shop.map(([key,n,d,price],i)=>'<div class="line"><div>'+n+'<small>'+d+(i===2?items.charges:'')+'</small></div><button data-buy="'+i+'" '+(items[key]===true||price>items.coins?'disabled':'')+'>'+(items[key]===true?'Куплено':price+' ₽')+'</button></div>').join('')+'<small>Жетон на крыше +90 ₽ · проезд в салоне +25 ₽ за остановку · на крыше или сбоку +15 ₽ за 50 м.</small>'
 }else{
  const rows=touch?[['Джойстик','Двигайся и лезь вверх'],['Проведи по экрану','Осмотр'],['Л и П','Включить или отпустить хват'],['↑','Прыгнуть или оттолкнуться'],['Крюк','Подтянуться к прицелу'],['Войти','Посадка и выход на остановках'],['Упасть','Расслабиться или встать']]:[
  ['W A S D · Shift','Идти · бежать'],['Мышь или стрелки','Осмотреться'],['ЛКМ / ПКМ или Q / E','Держаться левой / правой рукой'],['W S · A D','Лезть вверх, вниз или вбок'],['Пробел','Прыгнуть или оттолкнуться'],['G · F','Крюк · войти или выйти на остановке'],['R · X','Упасть или встать · возродиться'],['C · колесо мыши','Сменить вид · приблизить камеру'],['M · B · Esc','Карта · магазин · пауза']]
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
 if(d.jump!==undefined){g.jumpTo(+d.jump);play()}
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
 if(c==='KeyC')view.distance=view.distance?0:4.8
 keys.add(c);g.trigger(c)
})
document.addEventListener('pointerlockchange',()=>{
 if(!document.pointerLockElement&&!page&&!touch)menu('pause')
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',()=>{clear();if(!page)menu('pause')})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!page)menu('pause')})
document.addEventListener('contextmenu',e=>e.preventDefault())
canvas.addEventListener('wheel',e=>{if(!page)view.distance=clamp(view.distance+Math.sign(e.deltaY)*.8,0,11)})
canvas.addEventListener('mousedown',e=>{
 if(page||e.sourceCapabilities?.firesTouchEvents)return
 lock();if(e.button===0||e.button===2)keys.add(e.button?'Right':'Left')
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
 const station=stops.findIndex(x=>Math.abs(p.x-x)<33&&p.z>=2&&p.z<11)
 const train=g.cars[1],phase=(t+28)%112
 const times=[[0],[28,84],[56]]
 const eta=station<0?0:Math.ceil(Math.min(...times[station].map(n=>(n-phase+112)%112)))
 if(inside)hint=inside.wait?inside.from+' · '+f+' — выйти · '+Math.ceil(inside.wait)+' с':'Следующая остановка — '+inside.next
 else if(doll)hint=touch?'Нажми «Встать»':'R — встать　·　X — возродиться'
 else if(hold){first=false;hint=touch?'Джойстик вверх — лезть':'W — вверх　·　A D — вбок　·　Пробел — прыжок'}
 else if(moving(b))hint=b.wait?'Отправление через '+Math.ceil(b.wait)+' с':'В пути · '+b.next
 else if(first&&t<11&&g.spawn===0)hint=(touch?'Нажми Л и П и веди джойстик вверх':'Удерживай обе кнопки мыши или Q + E и иди к вагону на W')+(near?'　·　'+f+' — в салон':'')
 else if(near)hint=f+' — в салон　·　'+Math.ceil(near.wait)+' с'
 else if(station>=0&&p.ground&&p.y<2)hint=train.wait&&train.x===stops[station]?'Электричка отправится через '+Math.ceil(train.wait)+' с':'Электричка через '+eta+' с　·　'+(touch?'Карта':'M — карта')
 else if(!touch&&t<22&&!first)hint='M — карта　·　G — крюк　·　R — упасть'
 const north=stops.findIndex(x=>Math.abs(p.x-x)<33&&p.z<=-8&&p.z>=-16)
 if(b?.type==='sapsan'&&!doll&&!hold)hint='Сапсан · '+hint
 else if(north>=0&&!doll&&!hold&&!inside&&p.ground){
  const fast=g.cars.find(car=>car.type==='sapsan'&&car.index===2)
  if(fast.wait&&fast.x===stops[north])hint='Сапсан · '+(near?f+' — в салон · ':'')+(north===0?'Конечная':'до отправления '+Math.ceil(fast.wait)+' с')
  else hint='Сапсан через '+Math.ceil((fastStops[north]+period-t%period)%period)+' с'
 }
 if(g.latch>0&&hold)hint=touch?'Нажми Л и П, чтобы держаться':'Удерживай Q и E, чтобы не сорваться'
 label('guide',hint)
 if(touch){document.querySelector('[data-key=KeyF]').textContent=inside?'Выйти':'Войти';document.querySelector('[data-key=KeyR]').textContent=doll?'Встать':'Упасть'}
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
