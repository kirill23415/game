// The room creator runs the simulation. Clients only submit controls.
import {clamp} from './match.js?v=2';
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const codeOf=text=>text.trim().toUpperCase().replace(/\s|-/g,'');
const randomCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>alphabet[n%32]).join('');
const prefix='drywind-v7-';
export function room(code,onStatus,onMessage,onPlayers,onExit){
  const host=!code;
  if(host)code=randomCode();
  let stopped=false,opened=false,id=host?0:-1,connection,timeout,retrying=false;
  const clients=new Map();
  const peer=new Peer(prefix+(host?code:randomCode()+randomCode()),{secure:true,debug:0});
  function stop(){
    if(stopped)return;
    stopped=true;clearTimeout(timeout);clearInterval(watch);
    peer.destroy();clients.clear();
  }
  function fail(s){if(stopped)return;stop();onExit(s);}
  const safeSend=(c,d,drop=false)=>{
    if(!c?.open||c.dataChannel?.readyState!=='open'||(drop&&c.dataChannel?.bufferedAmount>32000))return;
    try{c.send(d);}catch{c.close();}
  };
  function send(data,drop=false){
    if(stopped)return;
    if(host)for(const c of clients.values())safeSend(c,data,drop);
    else safeSend(connection,data,drop);
  }
  function roster(){
    if(!host||stopped)return;
    const ids=[0,...clients.keys()];
    send({k:'roster',ids});onPlayers(ids,0);
  }
  const watch=setInterval(()=>{
    if(stopped||!opened)return;
    const t=Date.now();
    for(const c of host?clients.values():[connection]){
      if(!c?.open)continue;
      if(t-c.last>18000){c.close();continue;}
      safeSend(c,{k:'ping'});
    }
  },3200);
  function attach(c){
    let slot;
    c.on('open',()=>{
      if(stopped)return c.close();
      c.last=Date.now();
      if(host){
        slot=[1,2,3,4,5].find(i=>!clients.has(i));
        if(!slot){safeSend(c,{k:'full'});setTimeout(()=>c.close(),300);return;}
        clients.set(slot,c);
        safeSend(c,{k:'hello',id:slot});roster();
      }
    });
    c.on('data',d=>{
      if(!d||stopped||typeof d!=='object')return;
      c.last=Date.now();
      if(d.k==='ping')return;
      if(host){
        if(clients.get(slot)===c&&(d.k==='input'||d.k==='buy'))onMessage(d,slot);
        return;
      }
      if(d.k==='full')return fail('В комнате уже шесть игроков.');
      if(d.k==='hello'&&!opened&&Number.isInteger(d.id)&&d.id>=1&&d.id<=5){
        id=d.id;opened=true;clearTimeout(timeout);onStatus(code,id);
      }
      if(!opened)return;
      if(d.k==='roster'&&Array.isArray(d.ids))onPlayers(d.ids,id);
      else if(d.k==='state'||d.k==='event'||d.k==='lobby')onMessage(d,id);
    });
    function closed(){
      if(stopped)return;
      if(host){
        if(clients.get(slot)===c){clients.delete(slot);roster();}
      }else fail('Связь с ведущим потеряна. Войди по коду ещё раз.');
    }
    c.on('close',closed);c.on('error',closed);
  }
  timeout=setTimeout(()=>fail('Нет соединения. Проверь код и сеть или выбери прямое соединение для двоих.'),18000);
  peer.on('open',()=>{
    if(stopped)return;
    retrying=false;
    if(host){opened=true;clearTimeout(timeout);onStatus(code,0);roster();}
    else if(!connection){
      connection=peer.connect(prefix+code,{serialization:'json',reliable:true});attach(connection);
    }
  });
  peer.on('connection',c=>{if(host)attach(c);else c.close();});
  peer.on('disconnected',()=>{
    if(stopped||retrying||peer.destroyed)return;
    retrying=true;
    setTimeout(()=>{if(!stopped&&!peer.destroyed&&peer.disconnected)try{peer.reconnect();}catch{}},1200);
  });
  peer.on('error',e=>{
    if(stopped)return;
    if(e.type==='peer-unavailable'&&!host)return fail('Комната не найдена. Проверь код и попроси ведущего не закрывать игру.');
    if(opened&&e.type!=='unavailable-id')return;
    fail(e.type==='unavailable-id'?'Код занят. Создай комнату ещё раз.':'Сервер связи недоступен. Попробуй прямое соединение для двоих.');
  });
  return {host,send,stop,code};
}
export function unpackInput(d,old){
  const num=(v,r)=>Number.isFinite(v)?clamp(v,-r,r):0;
  const pick=Number.isInteger(d.pick)&&d.pick>=1&&d.pick<=5?d.pick:null;
  // Do not lose rapid taps of 4 if two messages arrive in one server tick.
  const taps=Number.isInteger(d.cycles)?clamp(d.cycles,1,32):1;
  const cycles=pick===4?taps+(old?.pick===4?old.cycles:0):pick?1:old?.cycles||0;
  return {yaw:num(d.yaw,10000),pitch:num(d.pitch,1.48),mx:num(d.mx,1),mz:num(d.mz,1),
    low:!!d.low,use:!!d.use,aim:!!d.aim,walk:!!d.walk,fire:!!d.fire,jump:!!(d.jump||old?.jump),reload:!!(d.reload||old?.reload),
    tap:[1,2].includes(d.tap)?d.tap:old?.tap||0,
    pick:pick??old?.pick??null,cycles};
}
export function pack(state){
  // Omit private bot goals and ballistic velocities. Quantize positions.
  return JSON.parse(JSON.stringify(state,(key,value)=>{
    if(['goal','think','route','delay','cool','stride','vel','next'].includes(key))return undefined;
    return typeof value==='number'?Math.round(value*1000)/1000:value;
  }));
}

// Manual signaling for two players when the room broker cannot be reached.
export function pair(host,onKey,onOpen,onMessage,onExit){
  const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'}]});
  let channel,closed=false,timer;
  const stop=()=>{closed=true;clearTimeout(timer);channel?.close();pc.close();};
  const fail=text=>{if(!closed){stop();onExit(text);}};
  const deadline=()=>{clearTimeout(timer);timer=setTimeout(()=>fail('Соединение не установлено. Проверь ответ или попробуй вход по коду.'),90000);};
  function bind(dc){
    channel=dc;
    channel.onopen=()=>{if(!closed){clearTimeout(timer);onOpen(host?0:1);}};
    channel.onclose=()=>fail('Второй игрок отключился.');
    channel.onmessage=e=>{
      if(typeof e.data!=='string'||e.data.length>32000)return;
      try{const msg=JSON.parse(e.data);if(msg&&typeof msg==='object')onMessage(msg,host?1:0);}catch{}
    };
  }
  pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed')fail('Сети не удалось соединить напрямую. Попробуй обычную комнату.');};
  if(host)bind(pc.createDataChannel('game'));
  else pc.ondatachannel=e=>bind(e.channel);
  async function publish(){
    await pc.setLocalDescription(host?await pc.createOffer():await pc.createAnswer());
    await new Promise(resolve=>{
      const t=setTimeout(resolve,5600);
      pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);resolve();}};
      pc.onicegatheringstatechange();
    });
    if(closed)return;
    const s=pc.localDescription.sdp;
    if(!s.includes('a=candidate:'))return fail('Не найден сетевой маршрут. Попробуй другую сеть или комнату по коду.');
    onKey((host?'DW1.':'DW2.')+btoa(s));deadline();
  }
  async function accept(value){
    const text=value.replace(/\s/g,'');
    if(!text.startsWith(host?'DW2.':'DW1.')||text.length>24000)throw new Error('Проверь ключ подключения.');
    const sdp=atob(text.slice(4));
    if(!sdp.includes('m=application')||/m=(audio|video)/.test(sdp))throw new Error('Неверный тип приглашения.');
    await pc.setRemoteDescription({sdp,type:host?'answer':'offer'});
    if(!host)await publish();
  }
  return {host,stop,accept,publish,code:'',send(d,drop=false){
    if(channel?.readyState==='open'&&(!drop||channel.bufferedAmount<32000))channel.send(JSON.stringify(d));
  }};
}
