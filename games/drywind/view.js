import {guns,money,killPay,winPay,lossPay} from './economy.js';
import * as T from './three-r170.min.js';
import {makeWorld,lighting} from './world.js';
import {maps,locationName} from './maps.js';
import {makeRadar} from './radar.js';
import {arsenal} from './models.js?v=2';
import {clamp,eye,geometry,inSmoke,dist,teams,names,interaction,grenade,activeKey,KNIFE,BOMB,plantTime,defuseTime} from './match.js?v=2';
const $=q=>document.querySelector(q);
const colors=['#ffac42','#77d6ff'];
export const calls=['Сокол','Кедр','Шторм','Север','Янтарь','Орион'];
export function name(p,id){return p.id===id?'Вы':calls[p.id]+(p.bot?' · бот':'');}
const text=(el,t)=>{if(el.textContent!==String(t))el.textContent=t;};
function spriteMap(smoke){
  const c=document.createElement('canvas');c.width=c.height=192;
  const g=c.getContext('2d');
  if(smoke){
    for(let i=0;i<580;i++){
      const a=Math.random()*6.28,r=Math.random()**.66*69;
      const x=96+Math.cos(a)*r,y=96+Math.sin(a)*r,v=Math.floor(202-y*.35+Math.random()*18);
      const grad=g.createRadialGradient(x,y,0,x,y,8+Math.random()*19);
      grad.addColorStop(0,'rgba('+v+','+v+','+(v-4)+',.59)');grad.addColorStop(1,'rgba('+v+','+v+','+(v-4)+',0)');
      g.fillStyle=grad;g.fillRect(x-30,y-30,60,60);
    }
  }else{
    const f=g.createRadialGradient(96,96,0,96,96,96);
    for(const [a,b] of [[0,'white'],[.11,'#ffffbe'],[.26,'#ffb128de'],[.6,'#eb4c125e'],[1,'#ed4b0000']])f.addColorStop(a,b);
    g.fillStyle=f;g.fillRect(0,0,192,192);
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return map;
}
export async function makeView(){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(69,1,.045,152);
  camera.rotation.order='YXZ';
  const r=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  r.toneMapping=T.NeutralToneMapping;r.autoClear=false;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
  const canvas=r.domElement;$('#screen').append(canvas);
  const {sun,sky}=lighting(T,scene,r),sunDir=sun.position.clone().normalize();
  const obstacles=[],bounds=[];
  const build=await makeWorld(T,r,scene,obstacles,bounds);
  let geo,plan,mini;
  function selectMap(id){
    if(plan?.id===id)return;
    plan=maps[id];build(plan);
    geo=geometry(bounds,plan);
    mini=makeRadar($('#map'),plan,obstacles,geo);
    clear();
  }
  const {view,lens,pose,operator,equip,cans,device}=arsenal(T,scene);
  const bodies=Array.from({length:6},(_,i)=>operator(i));
  for(const b of bodies){b.model.visible=false;b.bar.visible=false;}
  const vapor=spriteMap(true),flame=spriteMap(false);
  const fx=[],objects=new Map(),hud=$('#hud');
  const marker=device.clone();
  marker.rotation.x=-Math.PI*.5;marker.scale.setScalar(1.46);
  const signal=new T.Mesh(new T.BoxGeometry(.028,.014,.008),new T.MeshBasicMaterial({color:0xff4218}));
  signal.position.set(.136,.054,.068);marker.add(signal);
  scene.add(marker);marker.visible=false;
  const path=new T.Line(new T.BufferGeometry(),new T.LineDashedMaterial({color:0xffde82,dashSize:.28,gapSize:.105,transparent:true,opacity:.93}));
  const tip=new T.Mesh(new T.SphereGeometry(.119,12,8),new T.MeshBasicMaterial({color:0xff9d20}));
  const positions=new T.BufferAttribute(new Float32Array(60*3),3).setUsage(T.DynamicDrawUsage);
  path.geometry.setAttribute('position',positions);path.frustumCulled=false;
  const beads=new T.InstancedMesh(new T.SphereGeometry(.044,8,6),new T.MeshBasicMaterial({color:0xffdd78}),60);
  const beadMatrix=new T.Matrix4();beads.frustumCulled=false;
  scene.add(path,tip,beads);
  const belt=$('#belt');
  for(const [i,n] of ['Основное','Пистолет','Нож','Гранаты','Бомба'].entries()){
    const item=document.createElement('div');item.innerHTML='<b>'+(i+1)+'</b>'+n;belt.append(item);
  }
  let payout=killPay,swing=0,warning='',warnUntil=0;
  function warn(message){warning=message;warnUntil=message?performance.now()+1250:0;}
  let paid=0,kick=0,toss=0,hurt=0,hit=0,walk=0,wasBlind=false,quality=1,frames=0,total=0;
  let previousEye,watch=-1;
  function size(){
    const w=innerWidth,h=innerHeight;
    r.setPixelRatio(Math.min(1.35,devicePixelRatio,1900/w)*quality);
    r.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  window.addEventListener('resize',size);size();
  function addFX(o,dur,update){
    scene.add(o);fx.push({o,left:dur,dur,update});
  }
  function spark(v,scale,time){
    const m=new T.Sprite(new T.SpriteMaterial({map:flame,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    m.position.copy(v);m.scale.setScalar(scale);addFX(m,time,(f)=>{m.material.opacity=f;m.scale.setScalar(scale*(1.55-f*.6));});
  }
  function remove(o){
    scene.remove(o);
    if(o.userData.borrowed)return;
    o.traverse(child=>{if(!child.isSprite)child.geometry?.dispose();child.material?.dispose();});
  }
  function clear(){
    for(const {o} of fx)remove(o);fx.length=0;
    for(const o of objects.values())remove(o);objects.clear();
    marker.visible=false;$('#map').classList.remove('large');
    $('#feed').replaceChildren();paid=kick=toss=hurt=hit=swing=warnUntil=0;watch=-1;previousEye=null;
    for(const b of bodies)b.model.visible=false;
    $('#flash').style.opacity=0;$('#veil').style.opacity=0;
  }
  function event(e,id,s){
    if(e.kind==='round'){clear();return;}
    if(e.kind==='shot'){
      if(bodies[e.id])bodies[e.id].kick=1;
      if(e.id===id)kick=guns[e.gun]?.recoil||1;
      const a=new T.Vector3(e.x,e.y,e.z),b=new T.Vector3().copy(e.to);
      const d=b.clone().sub(a).normalize();
      if(e.id!==id){
        a.addScaledVector(d,.78);a.y-=.2;spark(a,.46,.085);
      }else{
        a.addScaledVector(d,.9);a.y-=.14;a.x+=Math.cos(camera.rotation.y)*.105;a.z-=Math.sin(camera.rotation.y)*.105;
      }
      const line=new T.Line(new T.BufferGeometry().setFromPoints([a,b]),new T.LineBasicMaterial({color:0xffcb72,transparent:true}));
      addFX(line,.067,f=>line.material.opacity=.66*f);
      if(e.axis){
        spark(b,.17,.1);
        const mark=new T.Mesh(new T.CircleGeometry(.039,8),new T.MeshBasicMaterial({color:0x30271d,transparent:true,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
        const norm=new T.Vector3();norm[e.axis]=e.sign;
        mark.position.copy(b).addScaledVector(norm,.004);
        mark.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),norm.normalize());
        addFX(mark,5,f=>mark.material.opacity=Math.min(.91,f*3));
      }
    }
    if(e.kind==='hurt'){if(e.id===id)hurt=.57;if(e.attacker===id&&id!==e.id)hit=.17;}
    if(e.kind==='slash'){if(e.id===id)swing=1;if(bodies[e.id])bodies[e.id].swing=1;}
    if(e.kind==='throw'){if(e.id===id)toss=1;if(bodies[e.id])bodies[e.id].toss=1;}
    if(e.kind==='kill'){
      if(e.attacker===id&&id!==e.id){paid=2;payout=e.reward||killPay;}
      const a=s.players[e.attacker],q=s.players[e.id];if(!a||!q)return;
      const feed=$('#feed'),row=document.createElement('div');
      row.textContent=name(a,id)+'  '+(e.weapon===KNIFE?'Нож':e.weapon?'◆':e.head?'◎':'›')+'  '+name(q,id);
      row.style.borderRight='3px solid '+colors[a.team];feed.prepend(row);
      if(feed.children.length>5)feed.lastChild.remove();setTimeout(()=>row.remove(),3600);
    }
    if(e.kind==='boom'){
      const at=new T.Vector3(e.x,e.y+1,e.z);
      spark(at,21,.78);
      for(let j=0;j<16;j++){
        const d=new T.Vector3(Math.random()-.5,Math.random()*.6,Math.random()-.5).multiplyScalar(15);
        const puff=new T.Sprite(new T.SpriteMaterial({map:vapor,color:0x705349,transparent:true,depthWrite:false}));
        addFX(puff,1.4+Math.random()*1.8,f=>{
          puff.position.copy(at).addScaledVector(d,1-f);
          puff.scale.setScalar(3+7*(1-f));puff.material.opacity=Math.min(.91,f*1.6);
        });
      }
    }
    if(e.kind==='blast'||e.kind==='flash'||e.kind==='boom'){
      const at=new T.Vector3(e.x,e.y+.25,e.z);spark(at,e.kind==='blast'?6.5:2.5,.36);
      if(e.kind==='blast'||e.kind==='boom')for(let j=0;j<20;j++){
        const d=new T.Vector3(Math.random()-.5,Math.random()*.77,Math.random()-.5).multiplyScalar(5);
        const o=new T.Mesh(new T.IcosahedronGeometry(.029+Math.random()*.058,0),new T.MeshBasicMaterial({color:j%3?0xffab49:0x493a30}));
        addFX(o,.42+Math.random()*.48,f=>{o.position.copy(at).addScaledVector(d,1-f);o.position.y-=4*(1-f)**2;});
      }
    }
  }
  function dynamic(s,dt){
    const active=new Set();
    for(const g of [...s.grenades,...s.smokes,...s.decoys]){
      const key=g.key;active.add(key);
      let obj=objects.get(key);
      if(!obj){
        if(g.radius!=null){
          obj=new T.Group();
          for(let i=0;i<20;i++){
            const mat=new T.SpriteMaterial({map:vapor,transparent:true,depthWrite:false,rotation:Math.sin(i)*.45});
            const puff=new T.Sprite(mat),spread=i<5?.19:1.75,theta=i*2.39;
            puff.position.set(Math.sin(theta)*spread,Math.sin(i*3.13+.73*i)*1.02,Math.cos(theta)*spread);
            puff.scale.setScalar(i<5?5.4:4.45);obj.add(puff);
          }
        }else{obj=cans[(g.type||4)-1].clone();obj.userData.borrowed=true;obj.scale.setScalar(1.42);}
        obj.position.copy(g);objects.set(key,obj);scene.add(obj);
      }
      obj.position.lerp(g,Math.min(1,dt*30));
      if(g.radius!=null){
        obj.scale.setScalar(Math.max(.01,g.radius/3.45));
        for(const puff of obj.children){puff.material.rotation+=dt*.04;puff.material.opacity=Math.min(1,g.life*.8);}
      }else if(!g.stop)obj.rotation.set((g.age||0)*7,0,(g.age||0)*4+.4);
    }
    for(const [key,o] of objects)if(!active.has(key)){remove(o);objects.delete(key);}
    marker.visible=!!s.bomb&&s.stage==='live';
    if(marker.visible){
      marker.position.copy(s.bomb);marker.position.y+=.088;
      signal.material.color.set(s.site<0?0xffcf39:Math.sin(s.clock*(s.time<8?24:11))>0?0xff3211:0x461408);
    }
    for(let i=fx.length-1;i>=0;i--){
      const f=fx[i];f.left-=dt;
      if(f.left<=0){remove(f.o);fx.splice(i,1);}
      else f.update(f.left/f.dur);
    }
  }
  function ui(s,p,id,c){
    const me=s.players[id],mine=p.id===id,left=Math.max(0,Math.ceil(s.time));
    text($('#gold'),s.score[0]);text($('#blue'),s.score[1]);
    text($('#timer'),s.practice&&s.site<0?'∞':s.stage==='end'?'Раунд '+s.round:Math.floor(left/60)+':'+String(left%60).padStart(2,'0'));
    text($('#alive'),s.practice?'ТРЕНИРОВКА':[0,1].map(t=>s.players.filter(o=>o.hp&&o.team===t).length).join('  ×  '));
    text($('#side'),locationName(plan,p)+'   ·   M');
    const active=s.site>=0&&s.stage==='live';
    $('#timer').classList.toggle('armed',active);
    const task=active?'◆  Бомба на '+'AB'[s.site]:s.practice?'Тренировка  ·  '+plan.title:
      me.team?'Обороняй A и B':s.carrier===id?'◆  Бомба у тебя':s.carrier<0?'◆  Подбери бомбу':'◆  Бомба у союзника';
    text($('#objective'),s.stage==='end'?'':task);
    $('#objective').classList.toggle('armed',active);
    $('#side').style.color=colors[me.team];
    text($('#health'),p.hp);
    text($('#cash'),s.practice?'B · Арсенал':money(me.cash));
    text($('#pay'),paid>0?'+'+money(payout):'');
    const weapon=$('#weapon');
    const ammo=p.slot?names[p.slot]:p.ammo+' / ∞';
    if(weapon.dataset.v!==ammo+p.gun){
      weapon.dataset.v=ammo+p.gun;
      const label=document.createElement('small');
      label.textContent=p.slot===KNIFE?'Бег +25%':p.slot===BOMB?'Плент A или B':p.slot?'Бросок':guns[p.gun].name;
      weapon.replaceChildren(label,ammo);
    }
    const chosen=activeKey(p),count=p.stock.slice(1).reduce((sum,n)=>sum+n,0);
    for(const [i,el] of [...belt.children].entries()){
      el.classList.toggle('on',i+1===chosen);
      el.classList.toggle('spent',i===0?!p.primary:i===3?!count:i===4?s.carrier!==p.id:false);
      if(i===3)text(el.lastChild,'Гранаты · '+count);
    }
    let notice='',hint='';
    if(s.stage==='ready')notice=teams[me.team]+'  ·  Старт через '+left;
    else if(s.stage==='end')notice=(s.winner===me.team?'Раунд выигран':'Раунд проигран')+'  ·  '+s.reason+'  ·  +'+money(s.winner===me.team?winPay:lossPay);
    const action=interaction(geo,s,p);
    if(!me.hp)hint=mine?'Ты выбыл до следующего раунда':'Наблюдение  ·  '+name(p,id);
    else if(s.stage==='ready')hint='B  ·  Открыть закупку';
    else if(s.stage==='end')hint='';
    else if(p.progress)hint=(p.slot===BOMB?'Установка':'Обезвреживание')+'  ·  '+((1-p.progress)*(p.slot===BOMB?plantTime:defuseTime)).toFixed(1)+' с';
    else if(performance.now()<warnUntil)hint=warning;
    else if(p.reload)hint='Перезарядка';
    else if(action==='plant')hint=p.slot===BOMB?'Удерживай ЛКМ 5 секунд':'5  ·  Достать бомбу';
    else if(action==='defuse')hint='Удерживай E, чтобы обезвредить бомбу';
    else if(s.site>=0&&(p.team||s.practice))hint='До бомбы  ·  '+Math.ceil(dist(p,s.bomb))+' м';
    else if(s.site<0&&s.bomb&&!p.team)hint='До бомбы  ·  '+Math.ceil(dist(p,s.bomb))+' м';
    else if(p.slot===BOMB)hint='Зайди в круг A или B';
    else if(grenade(p.slot))hint='ЛКМ  ·  дальний бросок      ПКМ  ·  короткий';

    hud.classList.toggle('carrying',p.slot===BOMB);
    text($('#notice'),notice);text($('#hint'),hint);
    $('#bar').hidden=!p.progress&&!p.reload;
    $('#bar div').style.width=100*clamp(p.progress||(1-p.reload/guns[p.gun].reload),0,1)+'%';
    $('#focus').classList.toggle('aim',!!c.aim&&!p.slot&&!p.reload);
    $('#focus').classList.toggle('hit',hit>0);
    $('#blood').style.opacity=hurt;
    $('#flash').style.opacity=me.blind>0?1:0;
    $('#veil').style.opacity=inSmoke(s.smokes,eye(p))?.99:0;
    const table=$('#table');
    if(!table.hidden){
      const rows=s.players.slice().sort((a,b)=>a.team-b.team||b.kills-a.kills);
      const key=rows.map(o=>[name(o,id),o.hp,o.kills,o.deaths].join(':')).join('|');
      if(table.dataset.rows!==key){
        const title=document.createElement('p');
        title.textContent='Игроки　·　Здоровье　·　Устранения / смерти';
        table.replaceChildren(title);table.dataset.rows=key;
        for(const o of rows){
          const row=document.createElement('div'),label=document.createElement('b');
          row.className=o.team?'line blue':'line';
          label.textContent=name(o,id);
          row.append(label,o.hp+' HP　'+o.kills+' / '+o.deaths);
          table.append(row);
        }
      }
    }
    mini(s,p);
  }
  function draw(s,id,input,dt,remote){
    const me=s.players[id],subject=me.hp?me:s.players.find(p=>p.team===me.team&&p.hp)||me;
    const local=subject===me;
    const ctrl=local?input:emptyObserver(subject);
    const p={...subject,yaw:ctrl.yaw,pitch:ctrl.pitch};
    const target=eye(p);
    if(watch!==p.id||!remote||!previousEye||dist(target,previousEye)>2.7)previousEye=new T.Vector3().copy(target);
    else previousEye.lerp(target,1-Math.exp(-dt*28));
    watch=p.id;camera.position.copy(previousEye);
    camera.rotation.set(p.pitch+kick*.011,p.yaw,0,'YXZ');
    const aim=ctrl.aim&&!p.slot&&!p.reload;
    const scoped=!!(aim&&guns[p.gun].scope);$('#scope').hidden=!scoped;
    camera.fov+=((aim?(guns[p.gun].scope||47):69)-camera.fov)*(1-Math.exp(-dt*15));
    camera.updateProjectionMatrix();sky.position.copy(camera.position);
    walk+=dt;
    for(const b of bodies){
      const q=s.players[bodies.indexOf(b)];
      const show=q&&q.hp&&q.id!==p.id;
      if(!show){b.model.visible=false;continue;}
      const pos=b.model.position;
      if(!b.model.visible||dist(q,pos)>3)pos.copy(q);
      else pos.lerp(q,1-Math.exp(-dt*(remote?22:47)));
      b.model.visible=true;b.model.rotation.y=Math.PI+q.yaw;
      b.animate(q,walk,dt);
      b.bar.visible=q.team===p.team&&!inSmoke(s.smokes,eye(q),eye(p))&&geo.visible(eye(q),eye(p));
      b.bar.rotation.y=p.yaw-b.model.rotation.y;
      b.health.scale.x=q.hp/100;b.health.material.color.set(colors[q.team]);
    }
    dynamic(s,dt);
    const canAim=grenade(p.slot)&&me.hp;
    path.visible=tip.visible=beads.visible=!!canAim;
    if(canAim){
      const points=geo.arc(p,p.slot,ctrl.walk);
      for(let i=0;i<points.length;i++){
        const f=Math.max(0,1-i/9);
        points[i][0]+=.17*Math.cos(p.yaw)*f;
        points[i][1]-=.12*f;
        points[i][2]-=.17*Math.sin(p.yaw)*f;
        const radius=.32+Math.min(i*.065,1.44);
        beads.setMatrixAt(i,beadMatrix.makeScale(radius,radius,radius).setPosition(...points[i]));
      }
      beads.count=points.length;beads.instanceMatrix.needsUpdate=true;
      for(let i=0;i<60;i++)positions.setXYZ(i,...points[Math.min(i,points.length-1)]);
      positions.needsUpdate=true;path.geometry.setDrawRange(0,points.length);path.computeLineDistances();
      tip.position.set(...points[points.length-1]);
    }
    const lit=!geo.cast(camera.position,sunDir,55).axis;
    pose(dt,walk,aim,p.moving,kick,p.reload?1-p.reload/guns[p.gun].reload:0,lit,camera.aspect,p.gun,p.team);equip(p,walk,toss,swing,s.site>=0?s.time:null);
    swing=Math.max(0,swing-dt*2.8);
    ui(s,p,id,ctrl);
    r.clear();r.render(scene,camera);
    if(p.hp&&!scoped){r.clearDepth();r.render(view,lens);}
    kick*=Math.exp(-dt*16);toss=Math.max(0,toss-dt*3.5);
    paid=Math.max(0,paid-dt);hurt=Math.max(0,hurt-dt*1.6);hit=Math.max(0,hit-dt);
    if(quality===1){
      frames++;total+=dt;
      if(frames>=60){if(total>2.05){quality=.76;size();}frames=total=0;}
    }
  }
  function emptyObserver(p){return {yaw:p.yaw,pitch:p.pitch,aim:p.aim};}
  let showcase;
  function showFighters(angle,portrait,t,dt){
    if(!showcase){
      const stage=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,.1,18);
      const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=900;
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='#0c1520';ctx.fillRect(0,0,1600,900);
      for(const i of [0,1]){
        const x=i?1200:400;
        const light=ctx.createRadialGradient(x,375,5,x,375,590);
        light.addColorStop(0,i?'#647886':'#796e5f');
        light.addColorStop(.7,i?'#223444':'#363635');light.addColorStop(1,'#0e1922');
        ctx.fillStyle=light;ctx.fillRect(i*800,0,800,900);
      }
      const floor=ctx.createLinearGradient(0,550,0,900);
      floor.addColorStop(0,'#1d283000');floor.addColorStop(.56,'#59616a63');floor.addColorStop(1,'#0b141a');
      ctx.fillStyle=floor;ctx.fillRect(0,550,1600,350);
      const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;stage.background=map;
      const key=new T.DirectionalLight(0xffefd7,2.38);key.position.set(3,5,4);
      const rim=new T.DirectionalLight(0xd0eaff,4.4);rim.position.set(-2,3,-4);
      stage.add(key,rim,new T.HemisphereLight(0xe4f6ff,0xd1ae8d,1.77));
      const models=[operator(0),operator(1)];
      for(const character of models){stage.add(character.model);character.bar.visible=false;}
      showcase={stage,lens,models};
    }
    const {stage,lens,models}=showcase;
    const aspect=camera.aspect;
    const height=portrait?Math.max(.94,1.25/aspect):Math.max(2.44,1.96/aspect);
    const mid=portrait?1.433:.949;
    lens.left=-height*aspect*.5;lens.right=-lens.left;lens.top=height*.5;lens.bottom=-lens.top;
    lens.position.set(0,mid+(portrait?.21:.65),7);lens.lookAt(0,mid,0);
    lens.updateProjectionMatrix();
    models.forEach((b,i)=>{
      const side=i?1:-1;
      b.model.position.x=side*height*aspect*.25;
      b.model.rotation.y=-side*.386+angle;
      b.animate({gun:i?'ak':'usp',slot:0,pitch:0},t,dt,true);
    });
    r.clear();r.render(stage,lens);
  }
  return {draw,clear,event,get geo(){return geo;},selectMap,canvas,bounds,showFighters,warn};
}
