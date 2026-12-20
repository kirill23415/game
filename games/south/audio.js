export function createSound(){
 let ctx,master,engine,motor,alarm,pol,noise,enabled=true,beat=0,count=0,skidAt=0;
 function init(){
  if(!ctx){
   ctx=new AudioContext();master=ctx.createGain();master.gain.value=enabled?.48:0;master.connect(ctx.destination);
   const filter=ctx.createBiquadFilter();filter.frequency.value=410;filter.connect(master);
   engine=ctx.createOscillator();engine.type='sawtooth';motor=ctx.createGain();motor.gain.value=0;engine.connect(motor).connect(filter);engine.start();
   alarm=ctx.createOscillator();alarm.type='sine';pol=ctx.createGain();pol.gain.value=0;alarm.connect(pol).connect(master);alarm.start();
   noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);let a=noise.getChannelData(0);
   for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  }
  ctx.resume().catch(()=>{})
 }
 function note(f,end,d=.2,v=.15,type='sine',delay=0){
  if(!ctx||!enabled)return;
  const t=ctx.currentTime+delay,src=type==='noise'?ctx.createBufferSource():ctx.createOscillator(),gain=ctx.createGain();
  if(type==='noise'){
   const b=ctx.createBiquadFilter();b.frequency.value=f;src.buffer=noise;src.connect(b).connect(gain)
  }else{src.type=type;src.frequency.setValueAtTime(f,t);src.frequency.exponentialRampToValueAtTime(end,t+d);src.connect(gain)}
  gain.connect(master);gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(v,t+.009);gain.gain.exponentialRampToValueAtTime(.0001,t+d);src.start(t);src.stop(t+d+.012)
 }
 function effect(e){
  if(e==='door'||e==='land'||e==='step'){note(126,36,.17,e==='step'?.17:.52);note(1450,0,.1,e==='step'?.09:.34,'noise')}
  if(e==='pass'||e==='repair'){note(587,587,.23,.17);note(880,880,.42,.14,'sine',.12)}
  if(e==='ignition'){note(94,225,.27,.18,'sawtooth');note(205,96,.4,.13,'triangle',.19)}
  if(e==='stand'){note(1450,0,.13,.11,'noise');note(195,58,.16,.12)}
  if(e==='jump'||e==='siren')note(225,450,.16,.094);
  if(e==='crash'){note(2100,0,.52,.77,'noise');note(110,24,.47,.87)}
  if(e==='horn'){note(342,342,.34,.2,'sawtooth');note(435,435,.31,.19,'sawtooth')}
  if(e==='miss'||e==='fail')note(260,78,.42,.22,'triangle');
  if(e==='click')note(820,460,.08,.13)
 }
 function update(g){
  if(!ctx)return;
  let c=g?.ride,t=ctx.currentTime,v=Math.abs(c?.v||0);
  const bike=c?.type==='bike';
  if(bike&&c.drifting&&t>=skidAt){
   skidAt=t+.091;note(3300,0,.22,.115,'noise');note(840+65*Math.sin(t*12),801,.17,.038)
  }
  const rev=bike?89+Math.min(10,v)*4+v*1.45+(v%13)*4+c.lift*45+Math.abs(c.slide)*1.13:44+Math.min(10,v)*4+(v%12)*5;
  engine.frequency.setTargetAtTime(rev,t,bike?.058:.12);
  motor.gain.setTargetAtTime(c?.active?.062+v*.0025:0,t,.1);
  pol.gain.setTargetAtTime(g?.heat?.092:0,t,.09);alarm.frequency.setTargetAtTime(708+236*Math.sin(t*4),t,.024);
  if(!c||!enabled||g.station===2||t<beat)return;
  const second=g.station===1,k=count%16,r=second?[49,58.27,43.65,55]:[55,41.2,49,43.65],bass=r[Math.floor(count/16)%4];
  if(!(k%4))note(128,40,.24,.38);
  if(k%4===2)note(5900,0,.063,.038,'noise');
  if(k%8===4)note(2400,0,.17,.125,'noise');
  if([0,3,6,8,11,14].includes(k))note(bass*2,bass*2,.23,.113,'triangle');
  if(k%2===0){let x=bass*[4,6,8,9.5,12,9,8,6][second?7-k/2:k/2];note(x,x,.36,.052,'triangle');note(x*2.005,x*2,.36,.025)}
  if(!k)for(let a of [4,4.75,6])note(bass*a,bass*a,1.9,.058);
  count++;beat=Math.max(beat+(second?.119:.15),t+.035)
 }
 return {init,effect,update,toggle(){enabled=!enabled;if(ctx)master.gain.value=enabled?.48:0;return enabled}}
}
