export function audio(){
 let ctx,mix,motor,rev,wind,noise,wash,osc,beat=0,step=0,allowed=true;
 function init(){
  if(ctx){ctx.resume().catch(()=>{});return}
  if(!window.AudioContext)return;
  ctx=new AudioContext();
  mix=ctx.createGain();mix.gain.value=allowed?.52:0;mix.connect(ctx.destination);
  const gain=()=>{let g=ctx.createGain();g.gain.value=0;g.connect(mix);return g};
  motor=gain();rev=ctx.createOscillator();rev.type='triangle';rev.connect(motor);rev.start();
  osc=ctx.createOscillator();osc.type='sine';osc.connect(motor);osc.start();
  noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
  const samples=noise.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  const src=ctx.createBufferSource();src.loop=true;src.buffer=noise;
  wind=gain();wash=ctx.createBiquadFilter();wash.frequency.value=500;src.connect(wash).connect(wind);src.start()
 }
 function note(a,b,d,v,type='sine',delay=0){
  if(!ctx||!allowed)return;
  const t=ctx.currentTime+delay,s=type==='wash'?ctx.createBufferSource():ctx.createOscillator(),env=ctx.createGain();
  if(type==='wash'){
   const f=ctx.createBiquadFilter();s.buffer=noise;f.frequency.value=a;s.connect(f).connect(env)
  }else{s.type=type;s.frequency.setValueAtTime(a,t);s.frequency.exponentialRampToValueAtTime(b,t+d);s.connect(env)}
  env.connect(mix);env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(v,t+.013);
  env.gain.exponentialRampToValueAtTime(.0001,t+d);s.start(t);s.stop(t+d+.018)
 }
 function fx(e){
  if(e==='go')note(660,1160,.36,.2);
  if(e==='click')note(550,840,.1,.12);
  if(e==='ping')for(let i=0;i<3;i++)note(990,952,.87,.18/(1+2*i),'sine',i*.32);
  if(e==='radio'){note(900,220,.22,.4,'wash');note(655,845,.12,.11)}
  if(e==='crash'||e==='fail'){note(98,25,.72,.58,'triangle');note(3450,240,.49,.37,'wash')}
  if(e==='jump')note(132,660,.46,.09);
  if(e==='splash')note(3900,0,.75,.54,'wash');
  if(e==='pickup'||e==='box'||e==='pass'||e==='found'){note(523,523,.22,.115);note(784,784,.33,.107,'sine',.089)}
  if(e==='win'||e==='chapter')[262,330,392,523,659,784].forEach((a,i)=>note(a,a,.84,.12,'triangle',i*.135))
 }
 function update(g,music){
  if(!ctx)return;
  const t=ctx.currentTime,p=g?.boat,v=Math.abs(p?.v||0),f=41+v*1.83+(p?.power?19:0)+Math.sin(t*17)*1.6;
  rev.frequency.setTargetAtTime(f*1.5,t,.06);osc.frequency.setTargetAtTime(f,t,.08);
  motor.gain.setTargetAtTime(p?.hp?.042+v*.0017:0,t,.115);
  wash.frequency.setTargetAtTime(550+v*48,t,.1);
  wind.gain.setTargetAtTime(g?.boat?.07+v*.004+(g.ch===4?.09:0):0,t,.14);
  if(!g||!allowed||!music||t<beat)return;
  const bass=[146.83,116.54,174.61,130.81][Math.floor(step/8)%4],i=step%8;
  if(i===0||i===4)note(bass*.5,bass*.5,.91,.097,'triangle');
  if(i%2===0||g.ch>=3)note(bass*[2,3,4,3,1.5,2,4,3][i],bass*[2,3,4,3,1.5,2,4,3][i],.6,.036);
  if(i===0||i===4)note(119,44,.34,.19);
  if(i%4===2)note(3400,1,.121,.049,'wash');
  step++;beat=t+(g.ch>=3?.195:.278)
 }
 return {init,fx,update,enable(v){allowed=v;if(mix)mix.gain.value=v?.52:0}}
}
