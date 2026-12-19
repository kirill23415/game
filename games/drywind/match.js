import {guns,buyTime,kit,buy,selectGun,killPay,winPay,lossPay} from './economy.js';
import {maps,pointsOf,siteAt} from './maps.js';
import {navigation} from './navigation.js';
// Held item codes are independent of the five hotkeys. 0 is either gun,
// 1..4 index the grenade inventory, then come the two non-throwable items.
export const KNIFE=5,BOMB=6;
export const grenade=slot=>slot>=1&&slot<=4;
export const names=['Оружие','Осколочная','Дымовая','Световая','Ложная','Нож','Бомба'];
export function activeKey(p){
  return !p.slot?(p.gun===p.sidearm?2:1):p.slot===KNIFE?3:p.slot===BOMB?5:4;
}
function selectItem(s,p,key,cycles=1){
  if(key===1||key===2){
    const id=key===1?p.primary:p.sidearm;
    if(!id||(!p.slot&&p.gun===id))return false;
    selectGun(p,id);return true;
  }
  let slot=p.slot;
  if(key===3)slot=KNIFE;
  if(key===4){
    const held=[1,2,3,4].filter(n=>p.stock[n]>0);
    if(!held.length)return false;
    slot=held[(held.indexOf(p.slot)+cycles)%held.length];
  }
  if(key===5&&s.carrier===p.id&&!p.team&&s.site<0)slot=BOMB;
  if(slot===p.slot)return false;
  p.slot=slot;p.reload=0;p.aim=false;
  return true;
}
export const teams=['Атака','Защита'];
export const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const eye=p=>({x:p.x,y:p.y+1.6-p.low*.53,z:p.z});
export const length=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export const direction=(yaw,pitch)=>({x:-Math.sin(yaw)*Math.cos(pitch),y:Math.sin(pitch),z:-Math.cos(yaw)*Math.cos(pitch)});
const add=(a,b,k)=>({x:a.x+b.x*k,y:a.y+b.y*k,z:a.z+b.z*k});
const diff=(a,b)=>({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z});
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z;
const axes=['x','y','z'];
const pad=.32;
export const empty=()=>({yaw:0,pitch:0,mx:0,mz:0,low:false,walk:false,use:false,fire:false,aim:false});

export function inSmoke(smokes,p,q=p){
  const v=diff(q,p);
  return smokes.some(s=>{
    const f=clamp(dot(diff(s,p),v)/(dot(v,v)||1),0,1);
    return length(add(p,v,f),s)<s.radius;
  });
}
export function geometry(bounds,map=maps.almira){
  const limit=map.limit,span=Math.ceil(limit/2)+1;
  const bins=Array.from({length:span*span},()=>[]);
  const bin=x=>clamp(Math.floor((x+limit)/4),0,span-1);
  for(const b of bounds){
    for(let i=bin(b.min.x-1);i<=bin(b.max.x+1);i++){
      for(let j=bin(b.min.z-1);j<=bin(b.max.z+1);j++)bins[j*span+i].push(b);
    }
  }
  const nearby=(x,z)=>bins[bin(z)*span+bin(x)];
  function ceiling(x,z,rad=pad){
    let h=100;
    for(const b of nearby(x,z))if(b.min.y>0&&x>b.min.x-rad&&x<b.max.x+rad&&z>b.min.z-rad&&z<b.max.z+rad)h=Math.min(h,b.min.y);
    return h;
  }
  function cast(from,dir,max=100,r=0){
    let axis='',sign=0,t=max;
    if(dir.y<0&&from.y>=r&&(r-from.y)/dir.y<t){t=(r-from.y)/dir.y;axis='y';sign=1;}
    const end=add(from,dir,t);
    const x0=Math.min(from.x,end.x)-r,x1=Math.max(from.x,end.x)+r,z0=Math.min(from.z,end.z)-r,z1=Math.max(from.z,end.z)+r;
    const y0=Math.min(from.y,end.y)-r,y1=Math.max(from.y,end.y)+r;
    next:for(const b of bounds){
      if(x0>b.max.x||x1<b.min.x||z0>b.max.z||z1<b.min.z||y0>b.max.y||y1<b.min.y)continue;
      let near=-Infinity,far=t,key='',side=0;
      for(const k of axes){
        const d=dir[k],f=from[k];
        if(Math.abs(d)<.000001){
          if(f<b.min[k]-r||f>b.max[k]+r)continue next;
          continue;
        }
        let a=(b.min[k]-r-f)/d,c=(b.max[k]+r-f)/d;
        if(a>c)[a,c]=[c,a];
        if(a>near){near=a;key=k;side=d>0?-1:1;}
        far=Math.min(far,c);
        if(near>far)continue next;
      }
      if(near>=-.00001&&near<t){t=Math.max(0,near);axis=key;sign=side;}
    }
    return {t,axis,sign,pos:add(from,dir,t)};
  }
  const visible=(a,b)=>!cast(a,diff(b,a),.999).axis;
  function floor(x,z,rad=pad){
    if(Math.max(Math.abs(x),Math.abs(z))>limit-rad)return 100;
    let h=0;
    for(const b of nearby(x,z))if(b.min.y===0&&x>b.min.x-rad&&x<b.max.x+rad&&z>b.min.z-rad&&z<b.max.z+rad)h=Math.max(h,b.max.y);
    return h;
  }
  function move(p,c,dt,sound){
    const wasGround=p.y<=floor(p.x,p.z)+.005;
    const crouching=c.low;
    p.low+=((crouching?1:0)-p.low)*Math.min(1,dt*19);
    const speed=(crouching?2.16:c.walk?2.55:c.aim&&!p.slot?3.18:p.slot===KNIFE?5.72*1.25:5.72)*(c.use?.58:1);
    if(wasGround&&c.jump&&!crouching){p.vy=7.6;sound?.('jump',p);}
    const scalar=speed*dt/Math.max(1,Math.hypot(c.mx,c.mz));
    const a=Math.cos(p.yaw),b=Math.sin(p.yaw),x=p.x,z=p.z;
    const dx=(c.mx*a-c.mz*b)*scalar,dz=(-c.mx*b-c.mz*a)*scalar;
    const step=wasGround?.225:.0001;
    const height=1.81-p.low*.53;
    const pass=(u,v)=>floor(u,v)<=p.y+step&&ceiling(u,v)>=p.y+height-.001;
    if(pass(x+dx,z))p.x+=dx;
    if(pass(p.x,z+dz))p.z+=dz;
    const h=floor(p.x,p.z);
    p.vy-=19.5*dt;p.y+=p.vy*dt;
    const top=ceiling(p.x,p.z)-height;
    if(p.y>top){p.y=top;p.vy=Math.min(0,p.vy);}
    if(p.y<=h){
      if(p.vy<-4.4)sound?.('land',p);
      p.y=h;p.vy=0;
    }
    const moved=Math.hypot(p.x-x,p.z-z);
    p.moving=moved>.0001&&p.y<=h+.01;
    if(p.moving){
      p.stride=(p.stride||0)+moved;
      if(p.stride>1.82){p.stride=0;sound?.(c.walk||crouching?'quiet':'step',p);}
    }
  }
  function toss(p,type,short=false){
    const v=direction(p.yaw,p.pitch+.095);
    const a=eye(p),start=cast(a,v,.42,.09).pos;
    return {...start,y:Math.max(.13,start.y),vel:add({x:0,y:p.vy*.5+1.4,z:0},v,short?8.8:19),
      type,owner:p.id,age:0,fuse:type===1?1.87:type===3?1.48:2.45};
  }
  function fly(g,dt,emit){
    g.age+=dt;
    if(g.stop)return;
    const v=g.vel;
    v.y-=15*dt;
    const h=cast(g,v,dt,.082);
    Object.assign(g,h.pos);
    if(!h.axis)return;
    g[h.axis]+=h.sign*.003;
    const energy=Math.abs(v[h.axis]);
    v[h.axis]*=-.47;
    for(const k of axes)if(k!==h.axis)v[k]*=.75;
    if(energy>1.6)emit?.('bounce',g);
    if(h.axis==='y'&&h.sign===1&&energy<1.5){
      v.y=0;
      if(Math.hypot(v.x,v.z)<.88){g.stop=true;if(g.type===2||g.type===4)g.fuse=Math.min(g.age+.16,g.fuse);}
    }
  }
  function arc(p,type,short=false){
    const g=toss(p,type,short),path=[];
    for(let i=0;g.age<g.fuse&&i<151;i++){
      if(i%3===0)path.push([g.x,g.y,g.z]);
      fly(g,1/60);
    }
    path.push([g.x,g.y,g.z]);return path;
  }
  return {map,cast,move,visible,toss,fly,arc,floor,ceiling,...navigation(limit,floor,ceiling)};
}
// Zone, left/right, bottom/top, back/front. Arms follow the raised elbows.
const hitboxes=[
  ['head',-.157,.157,1.42,1.81,-.077,.24],
  ['body',-.222,.222,.826,1.42,-.19,.233],
  ['legs',-.212,.212,0,.826,-.124,.162],
  ...[-1,1].flatMap(side=>[
    ['arms',side*.266-.094,side*.266+.094,1.06,1.42,.005,.235],
    ['arms',side*.268-.083,side*.268+.083,1.06,1.245,.23,.341],
    ['arms',side*.179-.083,side*.179+.083,1.158,1.31,.284,side>0?.36:.485],
    ['arms',side*.09-.05,side*.09+.05,1.24,1.392,.31,side>0?.398:.61]
  ])
];
export const plantTime=5,defuseTime=5,bombTime=40;
const pos=([x,z])=>({x,z,y:0});
export function interaction(geo,s,p){
  if(!p.hp||s.stage!=='live'||p.y>.25||p.vy||p.awaitRelease)return '';
  if(s.site<0){
    if(s.carrier===p.id&&siteAt(geo.map,p)>=0)return 'plant';
  }else if((p.team||s.practice)&&dist(p,s.bomb)<=2.15&&
    geo.visible(eye(p),{...s.bomb,y:.16}))return 'defuse';
  return '';
}
export function makeMatch(geo,human,practice,emit){
  const {map}=geo,points=pointsOf(map);
  const state={map:map.id,score:[0,0],round:0,stage:'ready',players:[],grenades:[],smokes:[],decoys:[],time:0,site:-1,clock:0,practice};
  let serial=0,plan=0,beep=0;
  const inputs=new Map();
  const sound=(kind,o,data={})=>emit({kind,x:o.x,y:o.y,z:o.z,id:o.id,...data});
  const get=id=>state.players[id];
  function round(){
    const prev=state.players;
    state.players=Array.from({length:practice?1:6},(_,id)=>{
      const team=id%2,[sx,sz]=map.spawns[team];
      return {id,team,x:sx+[0,-3.3,3.3][id>>1],z:sz,y:0,vy:0,low:0,yaw:team?Math.PI:0,pitch:0,
        hp:100,...kit(prev[id],practice),slot:0,reload:0,progress:0,blind:0,moving:false,aim:false,
        kills:prev[id]?.kills||0,deaths:prev[id]?.deaths||0,cool:0,delay:.65,bot:!human(id)};
    });
    inputs.clear();plan=state.round%2;
    Object.assign(state,{bomb:null,carrier:0,grenades:[],smokes:[],decoys:[],round:state.round+1,site:-1,stage:practice?'live':'ready',time:practice?0:buyTime,winner:-1,reason:''});
    beep=0;emit({kind:'round'});
  }
  function order(id,item,round){
    if(!Number.isInteger(id)||!get(id)?.hp||!human(id)||round!==state.round)return false;
    if(!practice&&state.stage!=='ready')return false;
    return buy(get(id),item,practice);
  }
  function win(team,reason){
    if(practice||state.stage!=='live')return;
    for(const p of state.players)p.progress=0;
    state.stage='end';state.time=4;state.score[team]++;state.winner=team;state.reason=reason;
    for(const p of state.players)p.cash+=p.team===team?winPay:lossPay;
    emit({kind:'win',team});
  }
  function harm(p,a,amount,weapon,head=false){
    if(!p.hp||(p.team===a.team&&p!==a))return;
    p.hp=Math.max(0,p.hp-amount);
    sound('hurt',p,{attacker:a.id,amount});
    if(!p.hp){
      if(practice){p.hp=100;return;}
      if(state.carrier===p.id)drop(p);
      p.deaths++;p.moving=false;p.progress=0;
      // A delayed grenade must not inherit the payout of the gun now in hand.
      const reward=p===a?0:(weapon===0?guns[a.gun].reward:null)??killPay;
      if(p!==a){a.kills++;a.cash+=reward;}
      sound('kill',p,{attacker:a.id,weapon,head,reward});
    }
  }
  function reload(p){
    if(p.reload||p.ammo===guns[p.gun].mag||p.slot)return;
    p.reload=guns[p.gun].reload;sound('reload',p,{gun:p.gun});
  }
  function slash(p){
    const src=eye(p),dir=direction(p.yaw,p.pitch);
    p.cool=.48;
    let victim=null,best=1.85;
    for(const q of state.players){
      if(!q.hp||q.team===p.team)continue;
      for(const height of [.67,1.12,1.54]){
        const point={...q,y:q.y+height*(1-q.low*.3)},d=length(src,point);
        if(d>=best||dot(diff(point,src),dir)<.81*d||!geo.visible(src,point))continue;
        victim=q;best=d;
      }
    }
    sound('slash',p);
    if(victim)harm(victim,p,50,KNIFE);
  }
  function shoot(p,isBot){
    if(!p.ammo){reload(p);return;}
    const w=guns[p.gun];
    p.ammo--;p.cool=isBot?Math.max(w.interval,.23+Math.random()*.21):w.interval;
    const spread=isBot?.019+Math.random()*.042:w.scope?
      (p.aim?(p.moving?.009:0):.044):(p.aim?.0016:p.moving?.014:.004)*w.recoil;
    const r=()=>spread*(Math.random()*2-1);
    const dir=direction(p.yaw+r(),p.pitch+r()),src=eye(p);
    const h=geo.cast(src,dir,158);
    let target,zone;
    for(const q of state.players){
      if(!q.hp||q.team===p.team)continue;
      const cs=Math.cos(q.yaw),sn=Math.sin(q.yaw),scale=1-.307*q.low;
      const x=src.x-q.x,z=src.z-q.z;
      // Transform the shot into the model's standing, local coordinate frame.
      const origin=[-cs*x+sn*z,(src.y-q.y)/scale,-sn*x-cs*z];
      const ray=[-cs*dir.x+sn*dir.z,dir.y/scale,-sn*dir.x-cs*dir.z];
      boxes:for(const [part,...limits] of hitboxes){
        let near=0,far=h.t;
        for(let i=0;i<3;i++){
          const low=limits[i*2]-origin[i],high=limits[i*2+1]-origin[i],v=ray[i];
          if(Math.abs(v)<1e-8){if(low>0||high<0)continue boxes;continue;}
          near=Math.max(near,(v>0?low:high)/v);
          far=Math.min(far,(v>0?high:low)/v);
          if(near>far)continue boxes;
        }
        if(near<h.t){target=q;zone=part;h.t=near;h.pos=add(src,dir,near);}
      }
    }
    sound('shot',src,{id:p.id,gun:p.gun,zone,to:h.pos,axis:target?'':h.axis,sign:h.sign});
    if(target){
      harm(target,p,w[zone]??w.damage,0,zone==='head');
    }
    if(!p.ammo)reload(p);
  }
  function detonate(g){
    const {x,y,z,type,owner}=g,pos={x,y,z},a=get(owner);
    if(type===1){
      sound('blast',g);
      for(const p of state.players){
        const target={...p,y:p.y+.78},d=length(pos,target);
        if(d<7.5&&geo.visible(pos,target))harm(p,a,Math.round(128*(1-d/7.5)),1);
      }
    }else if(type===2){
      sound('smoke',g);
      state.smokes.push({...pos,y:y+1.22,life:14,radius:0,key:serial++});
    }else if(type===3){
      sound('flash',g);
      for(const p of state.players)if(p.hp&&length(pos,eye(p))<=19&&geo.visible(pos,eye(p))&&!inSmoke(state.smokes,pos,eye(p))){
        p.blind=5;sound('blind',p);
      }
    }else{
      state.decoys.push({...pos,life:9,next:0,left:4,owner});
    }
  }
  function botInput(p,dt){
    const c=empty();
    c.yaw=p.yaw;c.pitch=p.pitch;
    if(state.stage!=='live')return c;
    if(p.slot)c.pick=p.gun===p.sidearm?2:1;
    if(p.blind>0){c.low=true;p.delay=.6;return c;}
    const active=state.site>=0,carrier=get(state.carrier);
    if(!p.team&&!active&&carrier&&!carrier.bot&&carrier.z<22){
      const choice=carrier.x< -11?1:carrier.x>11?0:plan;
      if(choice!==plan){
        plan=choice;
        for(const a of state.players)if(!a.team){a.route=99;a.goal=null;}
      }
    }
    const index=active?state.site:p.team?(p.id===3?1:p.id===1?0:plan):plan;
    const site=points[index],canUse=interaction(geo,state,p);
    let threat=null,range=45;
    const src=eye(p);
    for(const o of state.players){
      const d=dist(o,p);
      if(!o.hp||p.team===o.team||d>range||!geo.visible(src,eye(o))||inSmoke(state.smokes,src,eye(o)))continue;
      threat=o;range=d;
    }
    if(canUse&&(!threat||p.progress>.38||(active&&state.time<6))){
      if(canUse==='plant'){c.pick=5;c.fire=true;}
      else c.use=true;
      return c;
    }
    if(threat){
      const t=eye(threat);
      c.yaw=Math.atan2(p.x-t.x,p.z-t.z);
      c.pitch=Math.atan2(t.y-src.y-.28,range);
      p.delay-=dt;
      c.fire=p.delay<=0;
      if(range>8&&!canUse)c.mx=Math.sin(state.clock*2.35+p.id)*.43;
      if(range>21)c.mz=.45;
      return c;
    }
    p.delay=.42+(p.id%3)*.14;
    const lure=state.decoys.find(d=>get(d.owner).team!==p.team&&dist(p,d)<13&&d.life>6);
    let goal=site;
    if(active&&p.team)goal=state.bomb;
    else if(!active&&!p.team&&!carrier)goal=state.bomb;
    else if(lure&&!active&&state.time>19)goal=lure;
    else if(!!p.team!==active){
      goal=pos(map.guard[index][p.id>>1]);
      if(dist(p,goal)<1.55){c.yaw=p.team?Math.PI:0;c.reload=p.ammo<guns[p.gun].mag/2;return c;}
    }else if(!p.team){
      const route=map.routes[index][(p.id/2+state.round-1)%3];
      p.route??=0;
      if(p.route<route.length&&dist(p,pos(route[p.route]))<1.6){p.route++;p.goal=null;}
      if(p.route<route.length&&state.time>25&&dist(p,site)>8)goal=pos(route[p.route]);
      else if(state.carrier!==p.id)goal=pos(map.guard[index][p.id>>1]);
      if(dist(p,goal)<.8)return c;
    }
    if(!p.goal||state.clock>p.think||dist(p,p.goal)<.45){
      p.goal=geo.waypoint(p,goal);p.think=state.clock+.21;
    }
    c.yaw=Math.atan2(p.x-p.goal.x,p.z-p.goal.z);c.pitch=0;c.mz=.9;
    c.reload=p.ammo<guns[p.gun].mag*.43;
    return c;
  }
  function drop(p){
    const at=geo.nearestGround(p);
    state.carrier=-1;state.bomb={...at};
    p.progress=0;
    sound('drop',state.bomb,{id:p.id});
  }
  function use(p,action,dt){
    if(!p.progress){sound('use',p);p.reload=0;}
    const planting=action==='plant';
    const last=Math.floor(p.progress*10);
    p.progress+=dt/(planting?plantTime:defuseTime);
    if(planting&&Math.floor(p.progress*10)>last&&p.progress<.99)sound('keypad',p);
    if(p.progress<1-1e-8)return;
    p.progress=0;p.awaitRelease=true;
    if(planting){
      state.site=siteAt(map,p);state.bomb={x:p.x,y:0,z:p.z};
      selectGun(p,p.gun);state.carrier=-1;state.time=bombTime;beep=0;sound('armed',p,{site:state.site});
    }else{
      sound('defused',p);
      if(practice)resetBomb();
      else win(1,'Бомба обезврежена');
    }
  }
  function resetBomb(){
    state.time=0;state.site=-1;state.bomb=null;state.carrier=0;
    get(0).progress=0;get(0).awaitRelease=true;
  }
  function explode(){
    const at=state.bomb;
    sound('boom',at);
    if(practice){resetBomb();return;}
    for(const p of state.players)if(p.hp){
      const damage=Math.max(0,Math.round(265-10*dist(p,at)));
      p.hp=Math.max(0,p.hp-damage);
      if(!p.hp){p.deaths++;p.moving=false;}
    }
    win(0,'Бомба взорвалась');
  }
  function tick(dt){
    if(state.stage==='done')return;
    state.clock+=dt;
    if(!practice||state.site>=0)state.time-=dt;
    if(state.stage==='end'){
      if(state.time<=0){
        if(state.score.includes(4)){state.stage='done';emit({kind:'finish'});}
        else round();
      }
      return;
    }
    if(state.stage==='ready'&&state.time<=1e-8){
      for(const p of state.players)if(!human(p.id)&&!p.primary){
        const id=['ak','ump','ssg','k17','ak','ump'][(p.id+state.round)%6];
        if(!buy(p,id,false))buy(p,'ump',false);
      }
      state.time=115;state.stage='live';emit({kind:'go'});
    }
    for(const p of state.players){
      p.bot=!human(p.id);
      if(!p.hp)continue;
      const c=p.bot?botInput(p,dt):inputs.get(p.id);
      if(!c)continue;
      p.yaw=c.yaw;p.pitch=c.pitch;
      p.cool=Math.max(0,p.cool-dt);p.blind=Math.max(0,p.blind-dt);
      if(p.reload>0&&(p.reload=Math.max(0,p.reload-dt))===0){p.ammo=guns[p.gun].mag;sound('loaded',p);}
      if(c.pick&&selectItem(state,p,c.pick,c.cycles||1)){
        p.progress=0;sound('equip',p,{gun:p.gun,slot:p.slot});
      }
      c.pick=null;c.cycles=0;
      if(state.stage!=='live'){c.tap=0;c.jump=false;c.reload=false;continue;}
      if(!c.use&&!c.fire)p.awaitRelease=false;
      const canUse=interaction(geo,state,p);
      const planting=canUse==='plant'&&p.slot===BOMB&&c.fire;
      const action=planting?'plant':canUse==='defuse'&&c.use?'defuse':'';
      const aiming=!!c.aim&&!p.slot&&!p.reload&&!action;
      const low=!!(c.low||planting);
      if(!p.bot&&p.aim!==aiming)sound(aiming?'aim':'lower',p);
      if(!p.bot&&!!p.crouching!==low)sound(low?'crouch':'rise',p);
      p.crouching=low;p.aim=aiming;
      geo.move(p,action?{...c,mx:0,mz:0,jump:false,low}:c,dt,sound);
      c.jump=false;
      if(!p.team&&state.site<0&&state.carrier<0&&dist(p,state.bomb)<1.45&&
        Math.abs(p.y-state.bomb.y)<1.7&&geo.visible(eye(p),{...state.bomb,y:state.bomb.y+.16})){
        state.bomb=null;state.carrier=p.id;p.route=99;sound('pickup',p);
      }
      if(action){
        use(p,action,dt);c.tap=0;c.reload=false;
        if(state.stage==='end')return;
        continue;
      }
      p.progress=0;
      if(c.reload)reload(p);
      c.reload=false;
      if(!p.awaitRelease&&!p.cool&&!p.reload){
        if(p.slot===KNIFE&&(c.tap===1||c.fire))slash(p);
        else if(grenade(p.slot)&&c.tap){
          const g=geo.toss(p,p.slot,c.tap===2);
          g.key=serial++;state.grenades.push(g);
          sound('throw',p,{slot:p.slot});
          if(!practice)p.stock[p.slot]=0;
          p.slot=0;p.cool=.48;p.awaitRelease=!!c.fire;
        }else if(!p.slot&&(c.tap===1||c.fire&&(p.bot||guns[p.gun].auto)))shoot(p,p.bot);
      }
      c.tap=0;
    }
    for(const g of state.grenades){geo.fly(g,dt,sound);if(g.age>=g.fuse)detonate(g);}
    state.grenades=state.grenades.filter(g=>g.age<g.fuse);
    for(const s of state.smokes){s.life-=dt;s.radius=3.45*clamp(Math.min((14-s.life)*1.7,s.life*.8),0,1);}
    state.smokes=state.smokes.filter(s=>s.life>0);
    for(const d of state.decoys){
      d.life-=dt;d.next-=dt;
      if(d.next<=0){
        sound('decoy',d);
        d.next=--d.left>0?.108:.58+Math.random()*.54;if(!d.left)d.left=3+Math.floor(Math.random()*4);
      }
    }
    state.decoys=state.decoys.filter(d=>d.life>0);
    if(state.stage!=='live')return;
    if(state.site>=0){
      if(state.time<=1e-8){explode();return;}
      beep-=dt;
      if(beep<=0){sound('beep',state.bomb);beep=state.time<4?.19:state.time<12?.42:state.time<24?.68:1;}
    }
    if(practice)return;
    if(!state.players.some(p=>p.team&&p.hp))win(0,'Защита выбыла');
    else if(state.site<0&&!state.players.some(p=>!p.team&&p.hp))win(1,'Атака выбыла');
    else if(state.time<=0)win(1,'Время вышло');
  }
  round();
  return {state,tick,inputs,order};
}
