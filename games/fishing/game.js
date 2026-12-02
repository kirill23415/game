
'use strict';
const W=1280,H=720;
const $=id=>document.getElementById(id);
const cv=$('c'),ctx=cv.getContext('2d');

/* ================= утилиты ================= */
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const rand=(a,b)=>a+Math.random()*(b-a);
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const pick=(R,arr)=>arr[Math.floor(R()*arr.length)];
function gauss(){let u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);}
function hexToRgb(h){h=h.replace('#','');return[parseInt(h.substr(0,2),16),parseInt(h.substr(2,2),16),parseInt(h.substr(4,2),16)];}
function rgba(h,a){const c=hexToRgb(h);return`rgba(${c[0]},${c[1]},${c[2]},${a})`;}
function toHex(c){return'#'+c.map(v=>clamp(Math.round(v),0,255).toString(16).padStart(2,'0')).join('');}
function shade(h,k){return toHex(hexToRgb(h).map(v=>v*(1+k)));}
function mixHex(a,b,t){const x=hexToRgb(a),y=hexToRgb(b);return toHex(x.map((v,i)=>lerp(v,y[i],t)));}
function makeCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

/* ================= звук (всё синтезируется, без файлов) ================= */
const AU={ctx:null,on:true,wind:0};
function auInit(){
  if(AU.ctx){AU.ctx.resume();return;}
  const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
  const c=AU.ctx=new C();
  AU.master=c.createGain();AU.master.gain.value=AU.on?.9:0;AU.master.connect(c.destination);
  const len=c.sampleRate*2;
  const wb=c.createBuffer(1,len,c.sampleRate),wd=wb.getChannelData(0);for(let i=0;i<len;i++)wd[i]=Math.random()*2-1;
  const bb=c.createBuffer(1,len,c.sampleRate),bd=bb.getChannelData(0);let l=0;for(let i=0;i<len;i++){l=(l+.02*(Math.random()*2-1))/1.02;bd[i]=l*3.5;}
  AU.noise=wb;AU.brown=bb;
  AU.river=auLoop(bb,'lowpass',650,.05,.7);
  AU.ripple=auLoop(wb,'bandpass',1700,.008,.9);
  AU.windN=auLoop(wb,'bandpass',380,.015,.6);
  AU.fire=auLoop(bb,'lowpass',320,0,.7);
  AU.sizzle=auLoop(wb,'highpass',3800,0,.7);
  AU.rain=auLoop(wb,'bandpass',2600,0,.35);AU.rainLow=auLoop(bb,'lowpass',500,0,.7);
}
function auLoop(buf,type,f,vol,q){
  const c=AU.ctx,s=c.createBufferSource();s.buffer=buf;s.loop=true;
  const fl=c.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;
  const g=c.createGain();g.gain.value=vol;s.connect(fl);fl.connect(g);g.connect(AU.master);s.start(0,Math.random()*1.5);
  return{g,fl};
}
function auOut(node,pan,t){
  if(pan!=null&&AU.ctx.createStereoPanner){const p=AU.ctx.createStereoPanner();p.pan.setValueAtTime(clamp(pan,-1,1),t);node.connect(p);p.connect(AU.master);}
  else node.connect(AU.master);
}
function sN(o){ // шумовой звук
  if(!AU.ctx||!AU.on)return;const c=AU.ctx,t=c.currentTime+(o.d||0),a=o.a||.005,dur=o.dur||.2;
  const s=c.createBufferSource();s.buffer=AU.noise;
  const f=c.createBiquadFilter();f.type=o.type||'lowpass';f.frequency.setValueAtTime(o.f||1000,t);
  if(o.f2)f.frequency.exponentialRampToValueAtTime(o.f2,t+a+dur);f.Q.value=o.q||1;
  const g=c.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(o.vol||.2,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+dur);
  s.connect(f);f.connect(g);auOut(g,o.pan,t);s.start(t,Math.random());s.stop(t+a+dur+.05);
}
function sT(o){ // тональный звук
  if(!AU.ctx||!AU.on)return;const c=AU.ctx,t=c.currentTime+(o.d||0),a=o.a||.005,dur=o.dur||.2;
  const s=c.createOscillator();s.type=o.type||'sine';s.frequency.setValueAtTime(o.f,t);
  if(o.f2)s.frequency.exponentialRampToValueAtTime(o.f2,t+a+dur);
  const g=c.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(o.vol||.1,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+dur);
  s.connect(g);auOut(g,o.pan,t);s.start(t);s.stop(t+a+dur+.05);
}
const panX=x=>clamp(x/W*2-1,-1,1)*.8;
const SFX={
  cast(){sN({type:'bandpass',f:700,f2:3200,q:2,dur:.35,vol:.16,a:.06});},
  splash(x,k=1){sN({f:1700*k,f2:280,dur:.32*k,vol:.22*k,pan:panX(x)});sT({f:430,f2:170,dur:.12,vol:.07,pan:panX(x)});},
  bubble(x){sT({f:rand(450,800),f2:rand(1100,1700),dur:.045,vol:.04,pan:panX(x)});},
  bite(x){sT({f:950,f2:520,dur:.04,vol:.035,pan:panX(x)});},
  reel(){sN({type:'highpass',f:3600,dur:.018,vol:.05});},
  catchOk(){[523,659,784,1046].forEach((f,i)=>sT({f,type:'triangle',dur:.25,vol:.1,d:i*.08}));},
  lose(){[392,330,247].forEach((f,i)=>sT({f,type:'triangle',dur:.25,vol:.09,d:i*.11}));},
  chop(x){sN({f:900,dur:.1,vol:.35,pan:panX(x)});sT({f:150,f2:75,type:'triangle',dur:.12,vol:.25,pan:panX(x)});sN({type:'highpass',f:2600,dur:.04,vol:.1,d:.01,pan:panX(x)});},
  woodFall(x){[0,.09,.17].forEach(d=>sT({f:rand(170,250),f2:110,type:'triangle',dur:.08,vol:.16,d,pan:panX(x)}));},
  pickup(){sT({f:620,f2:930,type:'triangle',dur:.08,vol:.09});},
  clink(){sT({f:1850,dur:.45,vol:.07});sT({f:2780,dur:.25,vol:.04});},
  fireAdd(){sN({f:380,f2:1800,dur:.5,vol:.22,a:.08});},
  crackle(v,x){sN({type:'highpass',f:1500+Math.random()*2800,dur:.012+Math.random()*.03,vol:v,pan:panX(x)});},
  sizzle(){sN({type:'highpass',f:4200,dur:.6,vol:.1,a:.02});},
  steam(){sN({type:'highpass',f:5200,dur:.9,vol:.04,a:.2});},
  burnt(){sN({type:'bandpass',f:550,dur:.7,vol:.12,a:.12});},
  fireOut(){sN({type:'highpass',f:1800,f2:6000,dur:1.3,vol:.1,a:.25});},
  eat(){for(let i=0;i<4;i++)sN({type:'bandpass',f:1100+Math.random()*900,q:1.5,dur:.06,vol:.2,d:i*.15});},
  zip(){for(let i=0;i<14;i++)sN({type:'highpass',f:3000,dur:.014,vol:.07,d:i*.028});},
  step(){sN({type:'bandpass',f:2300+Math.random()*800,q:.8,dur:.05,vol:.025});},
  bird(){const x=rand(0,W),n=2+Math.floor(Math.random()*4),b=rand(2500,3800);for(let i=0;i<n;i++)sT({f:b*rand(.9,1.1),f2:b*rand(1.2,1.5),dur:rand(.05,.1),vol:.03,d:i*rand(.1,.16),pan:panX(x)});},
  cricket(){const x=rand(0,W),f=rand(4200,4900);for(let r=0;r<3;r++)for(let i=0;i<4;i++)sT({f,dur:.012,vol:.018,d:r*.25+i*.026,pan:panX(x)});},
  owl(){const x=rand(0,W);sT({f:390,f2:360,dur:.35,vol:.045,a:.08,pan:panX(x)});sT({f:380,f2:340,dur:.5,vol:.045,a:.08,d:.5,pan:panX(x)});},
  thunder(near){sN({type:'lowpass',f:near?260:140,f2:45,dur:2.6,vol:near?.55:.35,a:.04});if(near)sN({type:'highpass',f:1500,dur:.25,vol:.2});sN({type:'lowpass',f:90,dur:3.2,vol:.3,a:.6,d:.3});},
  roar(x,far){const v=far?.35:1,p=panX(x);[92,118,71].forEach((f,i)=>sT({f,f2:f*.72,type:'sawtooth',dur:1.5,vol:.11*v,a:.12,d:i*.03,pan:p}));sN({type:'bandpass',f:320,q:.7,dur:1.4,vol:.22*v,a:.15,pan:p});sN({type:'lowpass',f:180,dur:1.6,vol:.25*v,a:.2,pan:p});},
  shot(){sN({f:2600,f2:160,dur:.45,vol:.8,a:.002});sT({f:95,f2:38,type:'triangle',dur:.5,vol:.5});
    [.45,.95,1.5].forEach((d,i)=>sN({f:600,f2:150,dur:.6,vol:.18/(i+1),a:.05,d}));},
  dryClick(){sN({type:'highpass',f:3000,dur:.02,vol:.15});},
  bearDie(x){[110,82].forEach((f,i)=>sT({f,f2:f*.45,type:'sawtooth',dur:1.6,vol:.12,a:.1,d:i*.05,pan:panX(x)}));sN({f:200,dur:.5,vol:.4,d:1.1,pan:panX(x)});},
  heart(){[0,.22].forEach((d,i)=>sT({f:58,f2:40,dur:.14,vol:i?.22:.32,d}));},
  smash(x){sN({f:700,f2:120,dur:.5,vol:.4,pan:panX(x)});sN({type:'highpass',f:1800,dur:.45,vol:.16,d:.05,pan:panX(x)});[0,.08,.2].forEach(d=>sT({f:rand(140,220),f2:70,type:'triangle',dur:.12,vol:.2,d,pan:panX(x)}));},
  tear(x){for(let i=0;i<10;i++)sN({type:'bandpass',f:2500+Math.random()*1500,q:2,dur:.05,vol:.12,d:i*.04,pan:panX(x)});},
  chomp(){[0,.35,.7].forEach(d=>sN({type:'bandpass',f:380,q:1.2,dur:.18,vol:.35,d}));},
  fall(){sN({f:300,f2:60,dur:.35,vol:.45,d:.55});sT({f:90,f2:45,type:'triangle',dur:.3,vol:.3,d:.55});},
  growl(){sT({f:85,f2:55,type:'sawtooth',dur:.7,vol:.035,a:.15});},
  death(){[330,262,196,131].forEach((f,i)=>sT({f,type:'triangle',dur:.6,vol:.11,d:i*.3}));},
  win(){[523,659,784,1046,784,1046,1318].forEach((f,i)=>sT({f,type:'triangle',dur:.35,vol:.11,d:i*.13}));},
};

/* ================= акварельные кисти ================= */
function blob(g,cx,cy,rx,ry,R,jag=.3,n=14){
  const p=[];
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2,r=1+(R()-.5)*jag;p.push([cx+Math.cos(a)*rx*r,cy+Math.sin(a)*ry*r]);}
  g.beginPath();g.moveTo((p[0][0]+p[1][0])/2,(p[0][1]+p[1][1])/2);
  for(let i=1;i<n;i++){const q=p[(i+1)%n];g.quadraticCurveTo(p[i][0],p[i][1],(p[i][0]+q[0])/2,(p[i][1]+q[1])/2);}
  g.quadraticCurveTo(p[0][0],p[0][1],(p[0][0]+p[1][0])/2,(p[0][1]+p[1][1])/2);g.closePath();
}
function wash(g,cx,cy,rx,ry,col,a,R,layers=2,edge=true){
  for(let l=0;l<layers;l++){blob(g,cx+(R()-.5)*rx*.15,cy+(R()-.5)*ry*.15,rx*(.85+R()*.2),ry*(.85+R()*.2),R,.38);g.fillStyle=rgba(col,a);g.fill();}
  if(edge){g.strokeStyle=rgba(shade(col,-.25),Math.min(1,a*1.1));g.lineWidth=.8+R()*1.2;g.stroke();}
}
function washPoly(g,pts,col,a,R,layers=3,edge=true,j=3){
  for(let l=0;l<layers;l++){g.beginPath();pts.forEach((p,i)=>{const x=p[0]+(R()-.5)*j,y=p[1]+(R()-.5)*j;i?g.lineTo(x,y):g.moveTo(x,y);});g.closePath();g.fillStyle=rgba(col,a);g.fill();}
  if(edge){g.strokeStyle=rgba(shade(col,-.3),Math.min(1,a*1.3));g.lineWidth=1.2;g.stroke();}
}
function band(g,topF,botF,fill,alpha,R,layers=2,step=8,jit=3){
  g.save();g.globalAlpha=alpha;g.fillStyle=fill;
  for(let l=0;l<layers;l++){g.beginPath();for(let x=-10;x<=W+10;x+=step)g.lineTo(x,topF(x)+(R()-.5)*jit);for(let x=W+10;x>=-10;x-=step)g.lineTo(x,botF(x)+(R()-.5)*jit);g.closePath();g.fill();}
  g.restore();
}
function rrect(g,x,y,w,h,r){r=Math.min(r,w/2,h/2);g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}

/* ================= география ================= */
function farShore(x){return 270+70*smooth(1-x/600)+5*Math.sin(x*.02)+3*Math.sin(x*.051);}
function nearShore(x){return 468+18*Math.sin(x*.005+.6)+7*Math.sin(x*.021+1.3);}
function depthScale(y){return .5+(y-260)/460*.62;}
function inWater(x,y){return x>0&&x<W&&y>farShore(x)+6&&y<nearShore(x)-5;}
const FIRE={x:470,y:592},TENT={x:800,y:566};
const BOUND={x0:95,x1:1185,y1:692};
const colliders=[{x:FIRE.x,y:FIRE.y,rx:34,ry:16},{x:TENT.x+30,y:TENT.y-14,rx:92,ry:20}];

/* ================= спрайты ================= */
function makeDeciduous(h,R,birch){
  const w=Math.ceil(h*.8),c=makeCanvas(w,h+10),g=c.getContext('2d'),cx=w/2,base=h;
  g.lineCap='round';g.strokeStyle=birch?'rgba(236,232,222,.95)':'rgba(92,72,52,.85)';g.lineWidth=Math.max(3,h*.035);
  const tx=cx+(R()-.5)*h*.06;g.beginPath();g.moveTo(cx,base);g.quadraticCurveTo(cx+(R()-.5)*h*.05,base-h*.3,tx,base-h*.65);g.stroke();
  if(birch){g.strokeStyle='rgba(40,40,40,.6)';g.lineWidth=1.3;for(let k=0;k<10;k++){const y=base-R()*h*.45;g.beginPath();g.moveTo(cx-h*.017,y);g.lineTo(cx+(R()-.3)*h*.03,y+1);g.stroke();}}
  g.strokeStyle=birch?'rgba(90,80,70,.6)':'rgba(80,62,45,.7)';g.lineWidth=Math.max(1.5,h*.012);
  for(let k=0;k<5;k++){const y=base-h*(.35+R()*.3),d=R()<.5?-1:1;g.beginPath();g.moveTo(cx,y);g.quadraticCurveTo(cx+d*h*.08,y-h*.05,cx+d*h*(.12+R()*.1),y-h*(.08+R()*.1));g.stroke();}
  const ccy=base-h*.6,rx=w*.42,ry=h*.38;
  for(let i=0;i<220;i++){const a=R()*Math.PI*2,d=Math.sqrt(R()),x=cx+Math.cos(a)*rx*d,y=ccy+Math.sin(a)*ry*d,light=((cx-x)/rx)*.55+((ccy-y)/ry)*.75;
    const col=light>.4?pick(R,['#a9bc7a','#97ae68','#b6c58a']):light>-.25?pick(R,['#6f8b4f','#7e9759','#5f7c46','#87a061']):pick(R,['#465f38','#3a5132','#52693e']);
    wash(g,x,y,h*(.03+R()*.05),h*(.025+R()*.04),col,.42,R,1,R()<.15);}
  return{cv:c,ox:cx,oy:base};
}
function makeConifer(h,R){
  const w=Math.ceil(h*.6),c=makeCanvas(w,h+10),g=c.getContext('2d'),cx=w/2,base=h;
  g.strokeStyle='rgba(70,52,38,.85)';g.lineWidth=Math.max(3,h*.03);g.lineCap='round';g.beginPath();g.moveTo(cx,base);g.lineTo(cx,base-h*.9);g.stroke();
  for(let i=0;i<200;i++){const t=R(),y=base-h*.07-(1-t)*h*.88,half=(t*.9+.06)*w*.46,x=cx+(R()*2-1)*half,side=(x-cx)/(half+1);
    const col=side<-.3?pick(R,['#6d8a5c','#7b956a']):side>.35?pick(R,['#2c4230','#344b36']):pick(R,['#3f5a40','#4a6648','#3a5238']);
    wash(g,x,y,h*(.025+R()*.035)*(.6+t*.7),h*.018*(.6+t),col,.45,R,1,R()<.12);}
  return{cv:c,ox:cx,oy:base};
}
function makeBush(sz,R){
  const w=Math.ceil(sz*2.4),h=Math.ceil(sz*1.4),c=makeCanvas(w,h),g=c.getContext('2d'),cx=w/2,base=h-4;
  for(let i=0;i<60;i++){const a=R()*Math.PI,d=Math.sqrt(R()),x=cx+Math.cos(a)*sz*1.05*d*(R()<.5?-1:1),y=base-Math.sin(a)*sz*.9*d;
    wash(g,x,y,sz*(.12+R()*.15),sz*(.1+R()*.12),y<base-sz*.5?pick(R,['#8ea764','#7b965a']):pick(R,['#4e693d','#5d7848','#425a36']),.32,R,1,R()<.4);}
  return{cv:c,ox:cx,oy:base};
}
function drawLog(g,x1,y1,x2,y2,th,R){
  const L=Math.hypot(x2-x1,y2-y1),a=Math.atan2(y2-y1,x2-x1);
  g.save();g.translate(x1,y1);g.rotate(a);
  wash(g,L/2,th*.5,L*.52,th*.32,'#2f3d25',.16,R,2,false);
  for(let k=0;k<3;k++){rrect(g,0,-th/2+(R()-.5)*2,L,th,th/2);g.fillStyle=rgba(k?'#5c4431':'#755740',.45);g.fill();}
  rrect(g,th*.3,-th/2+2,L-th*.6,th*.26,th*.13);g.fillStyle=rgba('#b8977a',.35);g.fill();
  rrect(g,th*.3,th*.12,L-th*.6,th*.3,th*.15);g.fillStyle=rgba('#3c2c20',.25);g.fill();
  g.strokeStyle=rgba('#3b2a1e',.45);g.lineWidth=1.2;
  for(let i=0;i<L/5;i++){const x=R()*L*.95,y=(R()-.5)*th*.8;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.min(6+R()*14,L*.3),y+(R()-.5)*2);g.stroke();}
  for(let i=0;i<L/30;i++)wash(g,R()*L,-th*.33,6+R()*12,3+R()*3,'#6d8a47',.35,R,1,false);
  g.beginPath();g.ellipse(L,0,th*.28,th*.5,0,0,Math.PI*2);g.fillStyle=rgba('#cfae80',.92);g.fill();g.strokeStyle=rgba('#7a5a3a',.8);g.lineWidth=1.5;g.stroke();
  g.lineWidth=.8;for(let r=.75;r>.1;r-=.2){g.beginPath();g.ellipse(L,0,th*.28*r,th*.5*r,0,0,Math.PI*2);g.strokeStyle=rgba('#8a6844',.45);g.stroke();}
  g.restore();
}
function makeTent(R){
  const c=makeCanvas(260,180),g=c.getContext('2d');
  wash(g,130,160,118,15,'#33402a',.22,R,2,false);
  washPoly(g,[[95,26],[175,10],[245,140],[172,160]],'#a9692f',.55,R,3,true,3);
  washPoly(g,[[95,26],[18,160],[172,160]],'#d39352',.6,R,3,true,3);
  washPoly(g,[[95,26],[50,110],[90,108]],'#e8b679',.25,R,2,false,4);
  washPoly(g,[[96,62],[66,160],[126,160]],'#3a2a20',.7,R,3,true,2);
  washPoly(g,[[96,62],[126,160],[138,160],[104,64]],'#c98845',.55,R,2,false,2);
  g.strokeStyle=rgba('#6d4420',.6);g.lineWidth=1.5;g.beginPath();g.moveTo(95,26);g.lineTo(175,10);g.stroke();
  g.strokeStyle='rgba(80,70,60,.55)';g.lineWidth=1;
  [[95,26,4,150],[175,10,252,64],[18,160,4,168],[245,140,258,150]].forEach(l=>{g.beginPath();g.moveTo(l[0],l[1]);g.lineTo(l[2],l[3]);g.stroke();});
  return{cv:c,ox:95,oy:160};
}
function makeStones(R){
  const c=makeCanvas(110,50),g=c.getContext('2d');
  wash(g,55,30,48,13,'#2e2a24',.35,R,2,false);
  for(let i=0;i<11;i++){const a=i/11*Math.PI*2;wash(g,55+Math.cos(a)*40,28+Math.sin(a)*11,8+R()*4,5+R()*3,pick(R,['#8d8a84','#a19d95','#77736c']),.75,R,2,true);}
  return{cv:c,ox:55,oy:28};
}
function makeTentInside(R){
  const c=makeCanvas(W,H),g=c.getContext('2d');
  g.fillStyle='#2a1d14';g.fillRect(0,0,W,H);
  washPoly(g,[[-40,H],[640,40],[1320,H]],'#b8722f',.55,R,4,true,6);
  washPoly(g,[[-40,H],[640,40],[300,H]],'#9a5c26',.35,R,3,false,8);
  washPoly(g,[[1320,H],[640,40],[980,H]],'#d08a43',.25,R,3,false,8);
  g.strokeStyle='rgba(90,55,25,.5)';g.lineWidth=2;for(let i=1;i<6;i++){g.beginPath();g.moveTo(640,40);g.lineTo(i*W/6,H);g.stroke();}
  washPoly(g,[[640,330],[560,H],[720,H]],'#1c2620',.85,R,3,true,4);
  for(let i=0;i<40;i++)wash(g,640+(R()-.5)*120,560+R()*150,8+R()*12,5+R()*8,pick(R,['#3d5a3a','#2e4430','#5a6f4a']),.25,R,1,false);
  wash(g,330,620,240,70,'#3d5a6a',.7,R,4,true);wash(g,330,605,220,45,'#55788a',.4,R,3,false);
  wash(g,160,600,60,30,'#d7cdb8',.8,R,3,true);
  wash(g,860,620,70,55,'#5d6a3c',.75,R,3,true);wash(g,860,595,50,25,'#77854f',.5,R,2,false);
  g.strokeStyle='rgba(50,35,20,.8)';g.lineWidth=1.5;g.beginPath();g.moveTo(900,250);g.lineTo(900,450);g.stroke();
  g.fillStyle='rgba(60,40,25,.9)';g.fillRect(886,450,28,46);wash(g,900,470,13,20,'#f3d28b',.85,R,2,true);
  return c;
}
function drawAxe(g,x,y,len,ang,s,side){
  const ex=x+Math.cos(ang)*len,ey=y+Math.sin(ang)*len;
  g.lineCap='round';g.strokeStyle='#7a5636';g.lineWidth=4*s;g.beginPath();g.moveTo(x,y);g.lineTo(ex,ey);g.stroke();
  g.strokeStyle='rgba(60,40,25,.6)';g.lineWidth=1.2*s;g.beginPath();g.moveTo(x,y);g.lineTo(ex,ey);g.stroke();
  g.save();g.translate(ex,ey);g.rotate(ang);g.scale(s,s*side);
  g.beginPath();g.moveTo(-7,-3);g.lineTo(3,-4);g.lineTo(8,-15);g.quadraticCurveTo(13,-5,11,6);g.lineTo(3,4);g.lineTo(-7,3);g.closePath();
  g.fillStyle='#8d9298';g.fill();g.strokeStyle='#4a4e54';g.lineWidth=1;g.stroke();
  g.strokeStyle='rgba(235,240,245,.8)';g.lineWidth=1.5;g.beginPath();g.moveTo(9,-13);g.quadraticCurveTo(12,-4,10,4);g.stroke();
  g.restore();
}
function drawGun(g,x,y,len,ang,s){
  g.save();g.translate(x,y);g.rotate(ang);g.scale(s,s);const L=len/s;
  g.fillStyle='#6b4428';g.beginPath();g.moveTo(0,-4);g.lineTo(L*.34,-3);g.lineTo(L*.36,3);g.lineTo(L*.06,7);g.lineTo(0,6);g.closePath();g.fill();
  g.strokeStyle='rgba(40,25,15,.7)';g.lineWidth=1;g.stroke();
  g.fillStyle='#3a3c40';g.fillRect(L*.33,-3.5,L*.13,6);
  g.strokeStyle='#2a2c30';g.lineWidth=1.3;g.beginPath();g.arc(L*.4,4.5,2.6,0,Math.PI);g.stroke();
  g.fillStyle='#2b2d31';g.fillRect(L*.45,-2.6,L*.55,2.4);g.fillRect(L*.45,.2,L*.5,2);
  g.fillStyle='rgba(200,205,215,.4)';g.fillRect(L*.46,-2.4,L*.52,.7);
  g.restore();
}
function drawWoodPiece(g,x,y,s){
  g.save();g.translate(x,y);g.scale(s,s);
  g.fillStyle='rgba(40,50,30,.25)';g.beginPath();g.ellipse(0,4,16,4,0,0,7);g.fill();
  for(const [ox,oy] of [[-4,0],[4,-5]]){
    rrect(g,ox-12,oy-4,24,8,4);g.fillStyle='#6e5139';g.fill();g.strokeStyle='#3b2a1e';g.lineWidth=.8;g.stroke();
    g.beginPath();g.ellipse(ox+12,oy,2.5,4,0,0,7);g.fillStyle='#d2b184';g.fill();g.stroke();
  }
  g.restore();
}

/* ================= фон ================= */
const bg=makeCanvas(W,H),fg=makeCanvas(W,H),paper=makeCanvas(W,H),nightCv=makeCanvas(W,H);
const trees=[],stars=[];
function buildWorld(){
  const g=bg.getContext('2d'),R=mulberry32(7);
  g.fillStyle='#f3efe6';g.fillRect(0,0,W,H);
  let gr=g.createLinearGradient(0,0,0,320);gr.addColorStop(0,'#a3a3c0');gr.addColorStop(.55,'#cbc7d6');gr.addColorStop(1,'#ebe2e2');
  g.globalAlpha=.9;g.fillStyle=gr;g.fillRect(0,0,W,330);g.globalAlpha=1;
  for(let i=0;i<80;i++)wash(g,R()*W,R()*210,80+R()*220,14+R()*40,pick(R,['#7d7aa0','#8f8aac','#9b9ab5','#6f6d92']),.05+R()*.06,R,2,true);
  for(let i=0;i<28;i++)wash(g,R()*W,130+R()*120,100+R()*180,10+R()*18,'#f6eeea',.14,R,2,false);
  for(let x=-10;x<W+10;x+=5){const base=farShore(x)-(x<600?24*smooth(1-x/600)+4:3),hz=x>420?18+R()*30:8+R()*14,col=pick(R,['#8d9ea2','#7f9296','#9aa8a8']);
    for(let j=0;j<3;j++){blob(g,x,base-hz*(.25+.22*j),hz*.2*(1-j*.22),hz*.17,R,.5,9);g.fillStyle=rgba(col,.17);g.fill();}}
  for(let x=-10;x<640;x+=7){const k=smooth(1-x/640),base=farShore(x)-22*k-4,hz=(40+R()*60)*(.4+k*.8),col=pick(R,['#4e6b4a','#5f7a52','#3f5a40','#6b8458']);
    for(let j=0;j<4;j++){blob(g,x+(R()-.5)*4,base-hz*(.15+.21*j),hz*.22*(1-j*.2),hz*.17,R,.5,9);g.fillStyle=rgba(col,.2);g.fill();}}
  band(g,x=>farShore(x)-(x<600?24*smooth(1-x/600)+5:4),x=>farShore(x)+2,'#8ea86a',.55,R,2,8,3);
  for(let i=0;i<500;i++){const x=R()*620,y=farShore(x)-R()*(24*smooth(1-x/600)+4);g.strokeStyle=rgba(pick(R,['#6e8a4c','#9db47a']),.35);g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(x+(R()-.5)*2,y-3-R()*4);g.stroke();}
  band(g,x=>farShore(x)-6,x=>x<330?farShore(x)+2:farShore(x)-6,'#d3bf98',.5,R,2,8,2);
  gr=g.createLinearGradient(0,260,0,490);gr.addColorStop(0,'#9fa3bb');gr.addColorStop(.4,'#c3c3d3');gr.addColorStop(.75,'#aeb0c4');gr.addColorStop(1,'#8f93a8');
  band(g,x=>farShore(x)+1,x=>nearShore(x)+4,gr,1,R,2,6,2);
  for(let x=-10;x<W+10;x+=6){const k=smooth(1-x/640),hz=x<640?18+50*k:10+R()*10;g.fillStyle=rgba(x<640?pick(R,['#4b6650','#58705a']):'#7d8f92',.12);g.fillRect(x,farShore(x)+2,6,hz*(.6+R()*.5));}
  for(let i=0;i<30;i++){const x=R()*W,y=lerp(farShore(x),nearShore(x),.25+R()*.5);wash(g,x,y,60+R()*140,3+R()*5,'#eeeaf1',.22,R,2,false);}
  for(let i=0;i<20;i++){const x=R()*W,y=lerp(farShore(x),nearShore(x),.55+R()*.4);wash(g,x,y,40+R()*120,3+R()*4,'#7c809a',.12,R,2,false);}
  band(g,x=>nearShore(x)-2,x=>nearShore(x)+16,'#b9a98a',.6,R,2,6,3);
  gr=g.createLinearGradient(0,470,0,H);gr.addColorStop(0,'#94aa6c');gr.addColorStop(.45,'#7b9656');gr.addColorStop(1,'#56713f');
  band(g,x=>nearShore(x)+10,()=>H+10,gr,.95,R,2,6,4);
  for(let i=0;i<160;i++){const x=R()*W,y=nearShore(x)+20+R()*(H-nearShore(x));wash(g,x,y,30+R()*90,8+R()*18,pick(R,['#a6b97c','#6d8a4f','#5a7744','#8aa262']),.09,R,1,false);}
  const path=x=>nearShore(x)+52+22*Math.sin(x*.004+.8);band(g,x=>path(x)-5,x=>path(x)+6,'#cdbb98',.42,R,2,8,3);
  for(let i=0;i<26;i++){const x=R()*W;if(Math.abs(x-640)<120&&R()<.7)continue;const y=nearShore(x)+6,sz=6+R()*10;
    for(let k=0;k<8;k++)wash(g,x+(R()-.5)*sz*2,y-R()*sz,sz*.5,sz*.4,pick(R,['#4f6b3c','#5f7b47','#3f5833']),.35,R,1,false);}
  for(let i=0;i<6500;i++){const x=R()*W,y=nearShore(x)+8+R()*(H-nearShore(x)),s=depthScale(y),len=(4+R()*10)*s;
    g.strokeStyle=rgba(pick(R,['#4d6a39','#6a8648','#8ea766','#3f5a31','#a2b67c']),.22+R()*.25);g.lineWidth=.8+s*.5;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+(R()-.5)*3,y-len*.6,x+(R()-.5)*6,y-len);g.stroke();}
  for(let i=0;i<60;i++){const x=R()*W,y=560+R()*150;if(Math.hypot(x-FIRE.x,y-FIRE.y)<70||Math.abs(x-TENT.x-30)<120&&Math.abs(y-TENT.y)<40)continue;const s=depthScale(y);
    g.strokeStyle='rgba(80,100,60,.5)';g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(x,y-14*s);g.stroke();
    for(let k=0;k<7;k++){g.fillStyle=rgba('#fbfaf4',.85);g.beginPath();g.arc(x+(R()-.5)*8*s,y-14*s+(R()-.5)*3*s,1.6*s,0,7);g.fill();}}
  for(let i=0;i<120;i++){const x=R()*W,y=nearShore(x)+30+R()*(H-nearShore(x)-30);g.fillStyle=rgba(pick(R,['#e2c85a','#d6d0e6','#f0ece0']),.7);g.beginPath();g.arc(x,y,1+R()*1.4,0,7);g.fill();}
  drawLog(g,55,478,105,716,30,R);drawLog(g,1232,474,1198,716,32,R);

  const placed=[],RT=mulberry32(42);
  function addTree(x,y){
    for(const p of placed)if(Math.hypot(p.x-x,(p.y-y)*1.6)<42)return;
    if(y<nearShore(x)+14)return;
    placed.push({x,y});
    const s=depthScale(y),r=RT();
    const spr=r<.45?makeConifer((210+RT()*130)*s,RT):makeDeciduous((190+RT()*120)*s,RT,r>.78);
    const collide=x>BOUND.x0-10&&x<BOUND.x1+10;
    const t={x,y,spr,collide,hits:0,need:3+Math.floor(Math.random()*3),wood:2,gone:false,fade:1,shake:0};
    if(collide){t.col={x,y,rx:11,ry:6};colliders.push(t.col);}
    trees.push(t);
  }
  for(let i=0;i<26;i++)addTree(1030+RT()*260,480+RT()*235);
  for(let i=0;i<20;i++)addTree(-20+RT()*215,480+RT()*235);
  const fgc=fg.getContext('2d'),fgItems=[];
  for(let i=0;i<14;i++)fgItems.push({x:RT()*W,y:714+RT()*10,spr:makeBush(18+RT()*20,RT)});
  [[-30,712,330,704,34],[290,716,690,709,36],[650,709,1010,717,34],[960,710,1320,703,36]].forEach(l=>fgItems.push({y:(l[1]+l[3])/2,log:l}));
  fgItems.sort((a,b)=>a.y-b.y);const RL=mulberry32(9);
  for(const it of fgItems){if(it.log)drawLog(fgc,...it.log.slice(0,5),RL);else fgc.drawImage(it.spr.cv,it.x-it.spr.ox,it.y-it.spr.oy);}
  for(let i=0;i<500;i++){const x=RL()*W,y=712+RL()*12,len=6+RL()*12;fgc.strokeStyle=rgba(pick(RL,['#4d6a39','#6a8648','#3f5a31']),.45);fgc.lineWidth=1.2;fgc.beginPath();fgc.moveTo(x,y+10);fgc.quadraticCurveTo(x+(RL()-.5)*4,y,x+(RL()-.5)*7,y-len+8);fgc.stroke();}

  const pg=paper.getContext('2d'),RP=mulberry32(3),id=pg.createImageData(W,H),d=id.data;
  for(let i=0;i<d.length;i+=4){const v=255-Math.floor(RP()*RP()*38);d[i]=v;d[i+1]=v-2;d[i+2]=v-6;d[i+3]=255;}
  pg.putImageData(id,0,0);
  for(let i=0;i<260;i++)wash(pg,RP()*W,RP()*H,20+RP()*90,10+RP()*50,'#d4cab8',.06,RP,1,false);
  const vg=pg.createRadialGradient(W/2,H/2,H*.42,W/2,H/2,H);vg.addColorStop(0,'rgba(255,255,255,0)');vg.addColorStop(1,'rgba(120,105,90,.55)');pg.fillStyle=vg;pg.fillRect(0,0,W,H);
  const RS=mulberry32(77);for(let i=0;i<140;i++)stars.push({x:RS()*W,y:RS()*250,r:.5+RS()*1.3,ph:RS()*7});
}
let tentSpr,stonesSpr,tentIn;
const shimmer=[];

/* ================= рыбы ================= */
// spawn — как часто попадается; bite — шанс клюнуть; diff — сложность вываживания; beh — характер движения
const SPECIES=[
  {id:'gudgeon',name:'Пескарь',fem:false,spawn:20,bite:.90, diff:.12,beh:'smooth', w:[.02,.08],col:'#a89f84',fin:'#8f8466',spots:true,deep:-.5,shape:.27},
  {id:'roach',  name:'Плотва', fem:true, spawn:18,bite:.85, diff:.24,beh:'mixed',  w:[.1,.35], col:'#b4b9c0',fin:'#c0503a',deep:-.3,shape:.34},
  {id:'crucian',name:'Карась', fem:false,spawn:15,bite:.775,diff:.32,beh:'floater',w:[.2,.8],  col:'#c7a64e',fin:'#a8823a',deep:-.1,shape:.5},
  {id:'perch',  name:'Окунь',  fem:false,spawn:15,bite:.81,diff:.42,beh:'dart',   w:[.15,.7], col:'#8fa05a',fin:'#d0643a',stripes:true,deep:0,shape:.36},
  {id:'bream',  name:'Лещ',    fem:false,spawn:10,bite:.75, diff:.54,beh:'sinker', w:[.6,2.2], col:'#b49a64',fin:'#8a7a5a',deep:.4,shape:.52},
  {id:'chub',   name:'Голавль',fem:false,spawn:8, bite:.71,diff:.66,beh:'dart',   w:[.4,1.8], col:'#9aa0a6',fin:'#c25a3a',deep:.1,shape:.3},
  {id:'zander', name:'Судак',  fem:false,spawn:7, bite:.685,diff:.78,beh:'mixed',  w:[.8,3.5], col:'#9a9e86',fin:'#7a7a62',stripes:true,deep:.5,shape:.24},
  {id:'pike',   name:'Щука',   fem:true, spawn:5, bite:.66,diff:.9, beh:'dart',   w:[1.2,4.8],col:'#6f8050',fin:'#9a7a4a',spots:true,deep:.6,shape:.2},
];
const fishFood=sp=>Math.round((14+sp.diff*42)/1.5);
const fishCook=sp=>clamp(20+sp.diff*26+rand(-4,6),20,50);

/* ================= состояние ================= */
const MAX_CAST=620,INV_MAX=5,GRILL_MAX=3,BURN_AFTER=10,DAY_LEN=360,DAYS=3,MG_T=380;
const hero={x:630,y:578,face:1,moving:false,walk:0,tool:'rod',swing:0,stepPh:0,recoil:0};
const keys={},mouse={x:640,y:330,sx:640,sy:330,down:false};
let started=false,paused=false,dead=false,won=false,inTent=false,time=0,clock=0;
let state='idle',lure={x:0,y:0},cast=null,waitT=0,fish=null,nibbleT=0,biteT=0,biteDur=1.1,fight=null,reel=null;
let ripples=[],bubbles=[],smoke=[],embers=[],leaving=[],steam=[],chips=[],woods=[];
let fullT=0,sel=0,inv=[{type:'rod'}],grill=[],satiety=100,starve=0,fuel=65,axeTaken=false,gunTaken=false,gunAmmo=1,muzzle=0,bearCorpse=null;
let warned={hunger:false,fire:false},smokeT=0,growlT=0,reelT=0,fireSampleT=0;
const fireHist=[];
let MODE='2d',G3=null;
let warmth=100,freeze=0,rainK=0,stormK=0,flash=0,thunderT=3,rainPlan=Array.from({length:6},()=>Math.random()<.5);
const DROPS=Array.from({length:420},()=>({x:Math.random()*1400,y:Math.random()*720,l:10+Math.random()*14,v:700+Math.random()*400}));
let noiseBearT=0,shake=0,heartT=0,bear=null,bearT=0,bearGrowl=false,tentBroken=false,fireBroken=false,fadeK=0;
const STONES_SCATTER=Array.from({length:11},(_,i)=>{const a=i/11*Math.PI*2+Math.random()*.5,r=50+Math.random()*60;return{dx:Math.cos(a)*r,dy:Math.sin(a)*r*.45};});
function heroScreen(){if(MODE==='3d'&&G3)return G3.heroScreen();const s=heroScale();return{x:hero.x,top:hero.y-80*s};}
function drawFireGraph(){
  const c=$('fireG'),g=c.getContext('2d'),w=c.width,h=c.height;g.clearRect(0,0,w,h);
  g.fillStyle='rgba(120,100,80,.12)';rrect(g,0,0,w,h,5);g.fill();
  const pts=fireHist.concat([fuel]),n=120;
  if(pts.length<2)return;
  const X=i=>w-(pts.length-1-i)*(w/n),Y=v=>h-2-v/100*(h-5);
  g.beginPath();g.moveTo(X(0),h);pts.forEach((v,i)=>g.lineTo(X(i),Y(v)));g.lineTo(X(pts.length-1),h);g.closePath();
  const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'rgba(226,130,58,.75)');gr.addColorStop(1,'rgba(242,184,75,.25)');g.fillStyle=gr;g.fill();
  g.beginPath();pts.forEach((v,i)=>i?g.lineTo(X(i),Y(v)):g.moveTo(X(i),Y(v)));g.strokeStyle=fuel>0?'#b8622a':'#7a7066';g.lineWidth=1.5;g.stroke();
  g.fillStyle=fuel>0?'#c2492a':'#6a625a';g.beginPath();g.arc(X(pts.length-1)-2,Y(fuel),2.5,0,7);g.fill();
}
let dying=null;
const running=()=>started&&!paused&&!dead&&!won&&!dying;
function startDeath(why){if(dying||dead||won)return;dying={t:0,why};if(isLineOut()&&state!=='reeling')fishLeaves();state='idle';mouse.down=false;inTent=false;releaseLock();SFX.fall();}
const isLineOut=()=>state!=='idle'&&state!=='aiming';
const nightK=()=>{const p=(clock%DAY_LEN)/DAY_LEN;return p<.5?smooth(p/.5):smooth((1-p)/.5);};

/* ================= герой ================= */
function heroScale(){return depthScale(hero.y)*1.15;}
function heroHand(){const s=heroScale();return{x:hero.x+hero.face*10*s,y:hero.y-42*s};}
function norm(x,y){const l=Math.hypot(x,y)||1;return{x:x/l,y:y/l};}
function rodTip(){
  const s=heroScale(),h=heroHand();let d;
  if(state==='aiming')d=norm(-hero.face*.5,-1);
  else if(state==='casting'){const k=smooth(cast.t/.2),f=norm(cast.ex-h.x,cast.ey-h.y),fw=norm(f.x*.8,-.6),bk=norm(-hero.face*.5,-1);d=norm(lerp(bk.x,fw.x,k),lerp(bk.y,fw.y,k));}
  else if(isLineOut()){const f=norm(lure.x-h.x,lure.y-h.y);d=norm(f.x*.8,-.65+f.y*.15);}
  else d=norm(hero.face*.55,-.8);
  const tip={x:h.x+d.x*78*s,y:h.y+d.y*78*s};
  if(state==='fight'){const pull=fight.inZone?.6:.25,f=norm(lure.x-tip.x,lure.y-tip.y);tip.x+=f.x*pull*14*s;tip.y+=f.y*pull*14*s+pull*8*s;}
  return tip;
}
function drawHeroBody(g,x,y,s,f,moving,walk){
  const sw=moving?Math.sin(walk)*6*s:0;
  g.fillStyle='rgba(40,50,30,.28)';g.beginPath();g.ellipse(x,y,17*s,5*s,0,0,7);g.fill();
  g.lineCap='round';g.strokeStyle=rgba('#414a5a',.92);g.lineWidth=6.5*s;
  g.beginPath();g.moveTo(x-3*s,y-30*s);g.lineTo(x-3*s+sw,y-3*s);g.moveTo(x+3*s,y-30*s);g.lineTo(x+3*s-sw,y-3*s);g.stroke();
  g.fillStyle='#3a2f28';g.beginPath();g.ellipse(x-3*s+sw+f*2*s,y-2*s,5*s,3*s,0,0,7);g.ellipse(x+3*s-sw+f*2*s,y-2*s,5*s,3*s,0,0,7);g.fill();
  g.fillStyle=rgba('#6a5a3a',.95);rrect(g,x-f*16*s-5*s,y-55*s,11*s,22*s,4*s);g.fill();
  g.beginPath();g.moveTo(x-10*s,y-28*s);g.quadraticCurveTo(x-12*s,y-45*s,x-8*s,y-56*s);g.lineTo(x+8*s,y-56*s);g.quadraticCurveTo(x+12*s,y-45*s,x+10*s,y-28*s);g.closePath();
  g.fillStyle=rgba('#7a7d4e',.95);g.fill();g.strokeStyle=rgba('#4e5130',.8);g.lineWidth=1.2;g.stroke();
  g.fillStyle='#e1b48e';g.beginPath();g.arc(x+f*1.5*s,y-63*s,7*s,0,7);g.fill();
  g.fillStyle='#3a2f28';g.beginPath();g.arc(x+f*5*s,y-63*s,1*s,0,7);g.fill();
  g.fillStyle=rgba('#bfae82',.97);g.beginPath();g.ellipse(x+f*1.5*s,y-67*s,12*s,3.2*s,0,0,7);g.fill();g.beginPath();g.ellipse(x+f*1.5*s,y-70*s,7*s,5*s,0,Math.PI,0);g.fill();
  const h={x:x+f*10*s,y:y-42*s};
  g.strokeStyle=rgba('#6e7146',.98);g.lineWidth=5*s;g.beginPath();g.moveTo(x+f*3*s,y-52*s);g.lineTo(h.x,h.y);g.stroke();
  return h;
}
function drawHeroAxe(g,h,s,f){
  let a;if(hero.swing>0){const k=1-hero.swing/.32;a=k<.35?lerp(-1.2,-2.5,k/.35):lerp(-2.5,.5,smooth((k-.35)/.65));}else a=-1.15;
  if(f<0)a=Math.PI-a;
  drawAxe(g,h.x,h.y,30*s,a,s,f);
}
function drawHero(g){
  const s=heroScale(),f=hero.face;
  const h=drawHeroBody(g,hero.x,hero.y,s,f,hero.moving,hero.walk);
  if(hero.tool==='gun'){const a=Math.atan2(mouse.y-h.y,mouse.x-h.x),ca=f>0?clamp(a,-1.2,.6):(a<0?clamp(a,-Math.PI,-Math.PI+1.2):clamp(a,Math.PI-.6,Math.PI));
    const back=hero.recoil*10*s;drawGun(g,h.x-Math.cos(ca)*(14*s+back),h.y-Math.sin(ca)*(14*s+back),58*s,ca,s*.9);
    if(muzzle>0){const tx=h.x+Math.cos(ca)*(44*s),ty=h.y+Math.sin(ca)*(44*s);const gl=g.createRadialGradient(tx,ty,0,tx,ty,18*s);gl.addColorStop(0,'rgba(255,240,180,1)');gl.addColorStop(.4,'rgba(255,170,60,.8)');gl.addColorStop(1,'rgba(255,120,30,0)');g.fillStyle=gl;g.fillRect(tx-18*s,ty-18*s,36*s,36*s);}}
  else if(hero.tool==='axe')drawHeroAxe(g,h,s,f);
  else{
    const tip=rodTip(),bt=norm(tip.x-h.x,tip.y-h.y),butt={x:h.x-bt.x*12*s,y:h.y-bt.y*12*s};
    const bend=state==='fight'?(fight.inZone?16:8)*s:0;
    const mx=(butt.x+tip.x)/2-bt.y*bend*f,my=(butt.y+tip.y)/2+Math.abs(bt.x)*bend;
    g.strokeStyle='#4a3626';g.lineWidth=2.8*s;g.beginPath();g.moveTo(butt.x,butt.y);g.quadraticCurveTo(mx,my,tip.x,tip.y);g.stroke();
    g.fillStyle='#2e2e2e';g.beginPath();g.arc(h.x+bt.x*4*s,h.y+bt.y*4*s,2.2*s,0,7);g.fill();
  }
  g.fillStyle='#e1b48e';g.beginPath();g.arc(h.x,h.y,2.6*s,0,7);g.fill();
}
function drawBear(g,x,y,s,f,walk,rear,roar,t,snarl,deadB){
  const fur='#2a1d15',dark='#140d09',mid='#3d2a1e',muz='#6a4e36';
  const E=(cx,cy,rx,ry,c,a=1)=>{g.beginPath();g.ellipse(cx,cy,rx,ry,0,0,7);g.fillStyle=rgba(c,a);g.fill();};
  const shag=(cx,cy,rx,ry,n,a0,a1)=>{g.strokeStyle=rgba(fur,.85);g.lineWidth=1.8*s;g.lineCap='round';n*=2;for(let i=0;i<n;i++){const a=lerp(a0,a1,i/(n-1)),jx=Math.sin(i*7.3)*2.5*s,len=(2.5+Math.abs(Math.sin(i*3.1))*5)*s;
    const px=cx+Math.cos(a)*rx,py=cy+Math.sin(a)*ry;g.beginPath();g.moveTo(px,py);g.lineTo(px+Math.cos(a)*len+jx,py+Math.sin(a)*len);g.stroke();}};
  const eyes=(ex,ey)=>{const gl=g.createRadialGradient(ex,ey,0,ex,ey,7*s);gl.addColorStop(0,'rgba(255,200,80,.9)');gl.addColorStop(1,'rgba(255,160,40,0)');g.fillStyle=gl;g.fillRect(ex-7*s,ey-7*s,14*s,14*s);E(ex,ey,2.4*s,1.8*s,'#ffcf5a');E(ex,ey,1*s,1.4*s,'#1a0a00');};
  const maw=(mx,my,open)=>{E(mx,my,9*s,(3+open*5)*s,'#1c0806');g.fillStyle='#ece4d2';
    for(const k of[-6,-2,2,6]){g.beginPath();g.moveTo(mx+k*s-1.5*s,my-(2+open*4)*s);g.lineTo(mx+k*s,my-(2+open*4)*s+(Math.abs(k)>4?6:3)*s);g.lineTo(mx+k*s+1.5*s,my-(2+open*4)*s);g.fill();}};
  g.fillStyle='rgba(10,12,8,.4)';g.beginPath();g.ellipse(x,y,64*s,12*s,0,0,7);g.fill();
  if(rear<.5){
    const sw=Math.sin(walk)*8*s;g.lineCap='round';
    [[30,sw],[-30,-sw],[20,-sw],[-38,sw]].forEach(([ox,o],i)=>{g.strokeStyle=i<2?dark:fur;g.lineWidth=16*s;g.beginPath();g.moveTo(x+f*ox*s,y-32*s);g.lineTo(x+f*ox*s+o,y-5*s);g.stroke();
      g.strokeStyle='#d8cfbd';g.lineWidth=1.4*s;for(let k=0;k<3;k++){g.beginPath();g.moveTo(x+f*(ox+3+k*3)*s+o,y-4*s);g.lineTo(x+f*(ox+6+k*3)*s+o,y);g.stroke();}});
    E(x,y-40*s,56*s,28*s,fur);E(x+f*18*s,y-56*s,30*s,24*s,fur);shag(x,y-40*s,54*s,26*s,16,Math.PI*1.05,Math.PI*1.95);shag(x+f*18*s,y-56*s,28*s,22*s,8,Math.PI*1.2,Math.PI*1.8);
    E(x-f*8*s,y-52*s,34*s,8*s,mid,.6);
    const hx=x+f*58*s,hy=y-46*s+(snarl?Math.sin(t*6)*2*s:0);
    E(hx,hy,20*s,17*s,fur);E(hx+f*16*s,hy+4*s,12*s,9*s,muz);E(hx+f*26*s,hy+1*s,4*s,3.2*s,'#050505');
    E(hx-f*8*s,hy-15*s,6*s,6*s,dark);E(hx+f*2*s,hy-16*s,5*s,5*s,dark);
    if(deadB){g.strokeStyle='#0a0604';g.lineWidth=1.5*s;g.beginPath();g.moveTo(hx+f*2*s,hy-5*s);g.lineTo(hx+f*10*s,hy-4*s);g.stroke();}
    else{eyes(hx+f*6*s,hy-5*s);if(snarl||roar)maw(hx+f*16*s,hy+11*s,roar?1:.35);}
  }else{
    const sw=Math.sin(t*14)*(roar?.15:1);g.lineCap='round';
    g.strokeStyle=dark;g.lineWidth=18*s;g.beginPath();g.moveTo(x-12*s,y-34*s);g.lineTo(x-14*s,y-3*s);g.moveTo(x+12*s,y-34*s);g.lineTo(x+14*s,y-3*s);g.stroke();
    E(x,y-70*s,33*s,52*s,fur);shag(x,y-70*s,31*s,50*s,18,Math.PI*.55,Math.PI*2.45);E(x+f*5*s,y-66*s,16*s,30*s,mid,.5);
    for(const side of[-1,1]){const ax=x+side*24*s,ay=y-100*s,ang=-1.9+side*.5+sw*.6*side;
      const hx=ax+Math.cos(ang)*42*s*(side===f?1:.85),hy=ay+Math.sin(ang)*42*s;
      g.strokeStyle=fur;g.lineWidth=16*s;g.beginPath();g.moveTo(ax,ay);g.lineTo(hx,hy);g.stroke();
      g.strokeStyle='#e6dcc8';g.lineWidth=2*s;for(let k=-1;k<=1;k++){g.beginPath();g.moveTo(hx+k*5*s,hy-2*s);g.quadraticCurveTo(hx+k*6*s,hy-10*s,hx+k*8*s,hy-15*s);g.stroke();}}
    const hx=x+f*5*s,hy=y-128*s;
    E(hx,hy,23*s,20*s,fur);shag(hx,hy,21*s,18*s,9,Math.PI*1.1,Math.PI*1.9);E(hx-f*10*s,hy-17*s,7*s,7*s,dark);E(hx+f*14*s,hy-17*s,7*s,7*s,dark);
    E(hx+f*14*s,hy+7*s,13*s,9*s,muz);E(hx+f*24*s,hy+3*s,4.2*s,3.4*s,'#050505');
    eyes(hx+f*4*s,hy-5*s);eyes(hx+f*14*s,hy-6*s);
    maw(hx+f*14*s,hy+15*s,roar?1:.3);
  }
}
function bearVignette(g){
  if(!bear||!['toFire','smashFire','toHero','roarHero','eat'].includes(bear.phase))return;
  const a=.35+.15*Math.sin(time*6);const vg=g.createRadialGradient(W/2,H/2,H*.25,W/2,H/2,H*.85);
  vg.addColorStop(0,'rgba(20,0,0,0)');vg.addColorStop(1,`rgba(20,0,0,${a})`);g.fillStyle=vg;g.fillRect(0,0,W,H);
}
function drawBrokenTent(g){
  const x=TENT.x,y=TENT.y,R=mulberry32(55);
  g.fillStyle='rgba(40,50,30,.25)';g.beginPath();g.ellipse(x+40,y,110,13,0,0,7);g.fill();
  washPoly(g,[[x-70,y],[x-30,y-34],[x+10,y-18],[x+60,y-40],[x+140,y-4],[x+60,y+6]],'#c98845',.6,R,3,true,5);
  washPoly(g,[[x-20,y-6],[x+20,y-30],[x+50,y-12]],'#a9692f',.5,R,2,true,4);
  g.strokeStyle='#5a4028';g.lineWidth=3;g.beginPath();g.moveTo(x+20,y-30);g.lineTo(x+48,y-70);g.moveTo(x+80,y-6);g.lineTo(x+110,y-44);g.stroke();
  for(let i=0;i<6;i++)washPoly(g,[[x+i*28-60,y+8],[x+i*28-50,y+2],[x+i*28-40,y+10]],'#d39352',.6,R,1,false,4);
}
function drawFloatAt(g,x,y,s,sub,air){
  const r=4.2*s;
  if(!air){g.strokeStyle='rgba(250,250,255,.4)';g.lineWidth=1;g.beginPath();g.ellipse(x,y+1,r*2.2,r*.7,0,0,7);g.stroke();}
  if(sub>.85)return;const yy=y+sub*r*1.6;
  g.strokeStyle='#2b2b2b';g.lineWidth=1;g.beginPath();g.moveTo(x,yy-r);g.lineTo(x,yy-r-5*s);g.stroke();
  g.fillStyle='#c8402e';g.beginPath();g.arc(x,yy,r,Math.PI,0);g.fill();
  if(air){g.fillStyle='#f4f1ea';g.beginPath();g.arc(x,yy,r,0,Math.PI);g.fill();}
  else{g.fillStyle='rgba(244,241,234,.6)';g.beginPath();g.ellipse(x,yy,r,r*.35,0,0,Math.PI);g.fill();}
}
function floatOffset(){
  let dx=0,dy=Math.sin(time*2.2),sub=0;
  if(state==='nibble')dx=Math.sin(time*7)*.25;
  if(state==='bite'){const j=Math.sin(time*37)*Math.sin(time*11.3);sub=j>.35?.3:.04;dx=Math.sin(time*43)*1.1;}
  if(state==='fight')sub=.6;
  return{dx,dy,sub};
}

/* ================= рыбалка ================= */
function splash(x,y,k=1){
  for(let i=0;i<3;i++)ripples.push({x,y,r:2+i*3,max:(18+i*8)*k,sp:22+i*6,a:.6});
  for(let i=0;i<Math.round(6*k);i++)bubbles.push({x:x+(Math.random()-.5)*10,y:y+(Math.random()-.5)*4,r:1+Math.random()*1.6,life:.6+Math.random()*.4,t:0,vy:-14-Math.random()*20});
}
function addBubble(x,y,spread=10,snd=true){bubbles.push({x:x+(Math.random()-.5)*spread,y:y+(Math.random()-.5)*spread*.4,r:1+Math.random()*2,life:.7+Math.random()*.7,t:0,vy:0});if(snd&&Math.random()<.5)SFX.bubble(x);}
function pickSpecies(depth){
  const ws=SPECIES.map(s=>Math.max(1,s.spawn*(1+s.deep*(depth-.5)*2)));
  let r=Math.random()*ws.reduce((a,b)=>a+b,0);
  for(let i=0;i<ws.length;i++){r-=ws[i];if(r<=0)return SPECIES[i];}
  return SPECIES[0];
}
function spawnFish(){
  const depth=clamp((nearShore(lure.x)-lure.y)/(nearShore(lure.x)-farShore(lure.x)),0,1);
  const sp=pickSpecies(depth),weight=Math.round(rand(sp.w[0],sp.w[1])*(.85+depth*.3)*100)/100;
  let sx=lure.x,sy=lure.y;
  for(let i=0;i<12;i++){const a=Math.random()*Math.PI*2,x=lure.x+Math.cos(a)*140,y=lure.y+Math.sin(a)*48;if(inWater(x,y)){sx=x;sy=y;break;}}
  fish={sp,weight,x:sx,y:sy,sx,sy,t:0,dur:rand(2,3.4),ang:Math.atan2(lure.y-sy,lure.x-sx),a:1};
  state='approach';
}
function fishLeaves(){if(!fish)return;const a=fish.ang+Math.PI+(Math.random()-.5);leaving.push({...fish,vx:Math.cos(a)*70,vy:Math.sin(a)*25,a:1,ang:a});fish=null;}
function startReel(delay=0){reel={x:lure.x,y:lure.y,t:0,delay};state='reeling';}
function aimTarget(){const h=heroHand();let tx=mouse.x,ty=mouse.y,dx=tx-h.x,dy=ty-h.y,d=Math.hypot(dx,dy);if(d>MAX_CAST){tx=h.x+dx/d*MAX_CAST;ty=h.y+dy/d*MAX_CAST;d=MAX_CAST;}return{x:tx,y:ty,d};}
function doCast(){
  const t=aimTarget();if(t.d<30){state='idle';return;}
  const sig=3+t.d*.03,tip=rodTip();
  cast={sx:tip.x,sy:tip.y,ex:t.x+gauss()*sig,ey:t.y+gauss()*sig*.5,t:0,dur:.45+t.d/900,arc:60+t.d*.35};
  state='casting';SFX.cast();
}
function hook(){
  const late=1-biteT/biteDur;
  if(late>.55&&Math.random()<.5){toast('Поздно подсёк — рыба сорвалась');SFX.lose();fishLeaves();startReel(.15);return;}
  // характер конкретной рыбы: большинство спокойные, резвые попадаются редко
  const r=Math.random(),temper=r<.45?1:r<.9?.7:.45;
  const d=fish.sp.diff*temper,barH=(125-d*40)*.85;
  fight={d,progress:.35,barY:MG_T-barH,barV:0,barH,fishY:MG_T*.6,fishV:0,target:MG_T*.5,inZone:false,sx:lure.x,sy:lure.y,
    px:(()=>{const hs=heroScreen();return hs.x<W-260?hs.x+70:hs.x-170;})(),hold:0};
  state='fight';splash(lure.x,lure.y,1.3);SFX.splash(lure.x,1);
}
// мини-игра в духе Stardew Valley: рыба мечется по шкале, игрок держит её в зелёной зоне
function updateFight(dt){
  const F=fight,sp=fish.sp,d=F.d,holding=mouse.down||keys.Space;
  // зона игрока: тяга вверх / гравитация вниз, отскок от дна
  F.barV+=(holding?-1:1)*1000*dt;F.barV=clamp(F.barV,-560,560);F.barY+=F.barV*dt;
  if(F.barY>MG_T-F.barH){F.barY=MG_T-F.barH;F.barV=Math.abs(F.barV)>60?-F.barV*.45:0;}
  if(F.barY<0){F.barY=0;F.barV=0;}
  // рыба
  let freq=.5+d*3.3,stiff=4+d*22,damp=Math.max(1.8,5.5-d*3);
  if(sp.beh==='dart'){freq*=1.35;stiff*=1.7;}
  if(sp.beh==='smooth'){freq*=.7;stiff*=.6;}
  if(Math.random()<freq*dt){
    let t;
    if(sp.beh==='dart')t=F.fishY+(Math.random()<.5?-1:1)*rand(70,220)*(.5+d);
    else if(sp.beh==='smooth')t=F.fishY+rand(-100,100);
    else if(sp.beh==='sinker')t=rand(MG_T*.35,MG_T);
    else if(sp.beh==='floater')t=rand(0,MG_T*.65);
    else t=rand(0,MG_T);
    F.target=clamp(t,14,MG_T-14);
  }
  F.fishV+=((F.target-F.fishY)*stiff-F.fishV*damp)*dt;
  F.fishY+=F.fishV*dt+Math.sin(time*23)*d*.8;
  if(F.fishY<14){F.fishY=14;F.fishV=0;}if(F.fishY>MG_T-14){F.fishY=MG_T-14;F.fishV=0;}
  // прогресс
  F.inZone=F.fishY>F.barY&&F.fishY<F.barY+F.barH;
  F.progress+=F.inZone?.27*dt:-(.11+d*.13)*dt;
  if(holding){reelT-=dt;if(reelT<=0){reelT=.07;SFX.reel();}}
  // мир: поплавок тянется к берегу вместе с прогрессом, рыба мотает его в стороны
  const tx=hero.x+hero.face*14,ty=nearShore(hero.x)-7,k=F.progress*.7,side=(F.fishY/MG_T-.5)*90*(1-k);
  lure.x=lerp(F.sx,tx,k)+side+Math.sin(time*9)*2;lure.y=lerp(F.sy,ty,k)+Math.sin(time*7)*1.5;
  fish.x=lure.x;fish.y=lure.y+2;fish.ang=Math.atan2(F.sy-ty,F.sx-tx)+Math.sin(time*6)*.5;
  if(Math.random()<dt*5)addBubble(lure.x,lure.y,14,false);
  if(Math.random()<dt*(F.inZone?1.5:3)){ripples.push({x:lure.x,y:lure.y,r:3,max:22,sp:30,a:.5});if(!F.inZone&&Math.random()<.4)SFX.splash(lure.x,.4);}
  if(F.progress>=1)endFight(true);
  else if(F.progress<=0)endFight(false,pick(Math.random,['Рыба сорвалась с крючка','Ушла! Только хвостом плеснула','Сошла у самого берега… нет, на глубине','Рыба ушла']));
}
function endFight(win,msg){
  if(win){
    const it={type:'fish',sp:fish.sp,weight:fish.weight,cooked:false};fish=null;
    if(inv.length<INV_MAX){inv.push(it);showCatch(it);renderInv();SFX.catchOk();}
    else{toast('Инвентарь полон — рыбу пришлось отпустить');SFX.lose();}
    splash(lure.x,lure.y,1);startReel(0);
  }else{toast(msg);SFX.lose();splash(lure.x,lure.y,1);SFX.splash(lure.x,1);fishLeaves();startReel(.2);}
}
function updateFishing(dt){
  if(state==='casting'){
    cast.t+=dt;const k=Math.min(1,cast.t/cast.dur);
    lure.x=lerp(cast.sx,cast.ex,k);lure.y=lerp(cast.sy,cast.ey,k)-cast.arc*4*k*(1-k);
    if(k>=1){lure.x=cast.ex;lure.y=cast.ey;
      if(inWater(lure.x,lure.y)){splash(lure.x,lure.y,1);SFX.splash(lure.x,.8);state='waiting';waitT=rand(2.5,7);}
      else{toast('Мимо воды!');startReel(.5);}}
  }else if(state==='waiting'){
    waitT-=dt;if(Math.random()<dt*.3)ripples.push({x:lure.x,y:lure.y,r:3,max:14,sp:12,a:.4});
    if(waitT<=0)spawnFish();
  }else if(state==='approach'){
    fish.t+=dt;const k=smooth(fish.t/fish.dur),nx=lerp(fish.sx,lure.x,k),ny=lerp(fish.sy,lure.y+3,k);
    fish.ang=Math.atan2(ny-fish.y,nx-fish.x)||fish.ang;fish.x=nx;fish.y=ny;
    if(Math.random()<dt*3)addBubble(fish.x+Math.cos(fish.ang)*8,fish.y+Math.sin(fish.ang)*3,6);
    if(fish.t>=fish.dur){state='nibble';nibbleT=rand(1.2,2.6);}
  }else if(state==='nibble'){
    nibbleT-=dt;if(Math.random()<dt*9)addBubble(lure.x,lure.y,12);
    if(Math.random()<dt*2)ripples.push({x:lure.x,y:lure.y,r:3,max:16,sp:20,a:.5});
    fish.ang+=Math.sin(time*5)*dt;
    if(nibbleT<=0){
      if(Math.random()<fish.sp.bite){state='bite';biteDur=1.35-fish.sp.diff*.5;biteT=biteDur;ripples.push({x:lure.x,y:lure.y,r:2,max:12,sp:18,a:.45});SFX.bite(lure.x);}
      else{fishLeaves();state='waiting';waitT=rand(3,7);}
    }
  }else if(state==='bite'){
    biteT-=dt;if(Math.random()<dt*2)addBubble(lure.x,lure.y,8,false);
    if(Math.random()<dt*3)ripples.push({x:lure.x,y:lure.y,r:2,max:12,sp:20,a:.4});
    if(biteT<=0){toast('Не успел подсечь — рыба объела наживку');fishLeaves();state='waiting';waitT=rand(3,8);}
  }else if(state==='fight')updateFight(dt);
  else if(state==='reeling'){
    reel.t+=dt;
    if(reel.t>reel.delay){const k=Math.min(1,(reel.t-reel.delay)/.35),tip=rodTip();lure.x=lerp(reel.x,tip.x,k);lure.y=lerp(reel.y,tip.y,k)-Math.sin(k*Math.PI)*20;if(k>=1)state='idle';}
  }
  for(const f of leaving){f.x+=f.vx*dt;f.y+=f.vy*dt;f.a-=dt*.6;}
  leaving=leaving.filter(f=>f.a>0);
}

/* ================= топор, деревья, дрова ================= */
function nearestTree(){
  let best=null,bd=1e9;
  for(const t of trees){if(!t.collide||t.gone)continue;const d=Math.hypot(hero.x-t.x,(hero.y-t.y)*1.5);if(d<bd){bd=d;best=t;}}
  return bd<60?best:null;
}
function chop(){
  if(hero.swing>0)return;
  const t=nearestTree();
  hero.swing=.32;
  if(!t){toast('Подойди вплотную к дереву на краю поляны',1600);return;}
  hero.face=t.x>=hero.x?1:-1;
  setTimeout(()=>{
    if(t.gone)return;
    t.shake=.3;SFX.chop(t.x);
    for(let i=0;i<6;i++)chips.push({gy:t.y,x:t.x-hero.face*4,y:t.y-30,vx:-hero.face*rand(20,90),vy:-rand(40,120),t:0,life:rand(.4,.8)});
    t.hits++;
    if(t.hits>=t.need){
      t.hits=0;t.need=3+Math.floor(Math.random()*3);t.wood--;
      if(t.wood<=0){t.gone=true;const ci=colliders.indexOf(t.col);if(ci>=0)colliders.splice(ci,1);SFX.woodFall(t.x);toast('Дерево срублено',1200);}
      const sp=safeDrop(t.x+(hero.x-t.x)*.5+rand(-14,14),t.y+rand(6,18));woods.push({x:sp.x,y:sp.y,z:40,vz:0});
      SFX.woodFall(t.x);
    }
  },110);
}
// полено всегда падает туда, куда герой может дойти
function safeDrop(x,y){
  const cl=(x,y)=>{x=clamp(x,BOUND.x0+10,BOUND.x1-10);y=clamp(y,nearShore(x)+24,BOUND.y1-6);return{x,y};};
  let p=cl(x,y);if(canStand(p.x,p.y))return p;
  for(let k=1;k<=8;k++){const q=cl(lerp(p.x,hero.x,k/8),lerp(p.y,hero.y,k/8));if(canStand(q.x,q.y))return q;}
  return{x:hero.x,y:hero.y};
}
function addWood(){if(inv.length>=INV_MAX)return false;inv.push({type:'wood'});return true;}
function selItem(){return inv[sel];}
function fixSel(){if(!inv[sel]){const t=inv.findIndex(i=>i.type===hero.tool);sel=t<0?0:t;}}
function removeItem(it){const i=inv.indexOf(it);if(i<0)return;inv.splice(i,1);if(sel>i)sel--;fixSel();renderInv();}
function burnWood(w){
  if(fireBroken){fireBroken=false;removeItem(w);fuel=32;warned.fire=false;SFX.fireAdd();toast('Сложил костёр заново и разжёг',2000);return true;}
  removeItem(w);
  const wasOut=fuel<=0;fuel=Math.min(100,fuel+32);warned.fire=false;SFX.fireAdd();
  for(let i=0;i<12;i++)embers.push({x:FIRE.x+rand(-12,12),y:FIRE.y-10,vx:rand(-25,25),vy:-rand(40,110),t:0,life:rand(.5,1.4)});
  toast(wasOut?'Костёр снова разгорелся':'Подбросил дров',1500);return true;
}
function aimedAtBear(){
  if(!bear||bear.phase==='eat')return false;
  if(MODE==='3d'&&G3)return G3.aimBear();
  const s=depthScale(bear.y)*1.45,bx=bear.x,by=bear.y-(bear.rear>.5?80:40)*s;
  return Math.hypot(mouse.x-bx,mouse.y-by)<(bear.rear>.5?70:62)*s&&Math.hypot(bear.x-hero.x,bear.y-hero.y)<750;
}
function shoot(){
  if(hero.recoil>0)return;
  if(gunAmmo<=0){SFX.dryClick();toast('Щёлк… Патронов больше нет',1500);return;}
  gunAmmo=0;hero.recoil=.45;muzzle=.12;shake=Math.max(shake,.7);flash=Math.max(flash,.25);SFX.shot();
  // ружьё одноразовое: после выстрела пропадает (чуть позже, чтобы была видна отдача)
  setTimeout(()=>{const g=inv.find(i=>i.type==='gun');if(g){removeItem(g);if(hero.tool==='gun'){hero.tool='rod';const r=inv.findIndex(i=>i.type==='rod');if(r>=0)sel=r;}renderInv();}},450);
  if(aimedAtBear())killBear();
  else if(bear)toast('Мимо!',1000);
  else if(!noiseBearT)noiseBearT=rand(4,6);
}
function killBear(){
  bearCorpse={x:bear.x,y:bear.y,face:bear.face,t:0};bear=null;fadeK=0;bearT=-15;bearGrowl=false;
  SFX.bearDie(bearCorpse.x);toast('Медведь повержен. Скорее разожги костёр!',3200);
}
function takeGun(){if(inv.length>=INV_MAX){toast('Инвентарь полон — ружьё не взять',1800);return;}gunTaken=true;inv.push({type:'gun'});SFX.clink();toast(gunAmmo>0?'Взял ружьё. В стволе один патрон':'Взял ружьё. Патронов нет',2200);renderInv();}
function stashInTent(it){
  removeItem(it);if(it.type==='axe')axeTaken=false;if(it.type==='gun')gunTaken=false;
  if(hero.tool===it.type){hero.tool='rod';sel=inv.findIndex(i=>i.type==='rod');}
  SFX.clink();toast(it.type==='axe'?'Положил топор в палатку':'Положил ружьё в палатку',1500);renderInv();
}
function takeAxe(){if(inv.length>=INV_MAX){toast('Инвентарь полон — топор не взять',1800);return;}axeTaken=true;inv.push({type:'axe'});SFX.clink();toast('Взял топор — выбери его в инвентаре');renderInv();}
function equip(tool){
  const ti=inv.findIndex(i=>i.type===tool);if(ti>=0)sel=ti;
  if(hero.tool===tool){renderInv();return;}
  if(state==='fight'){toast('Сначала вытащи рыбу');return;}
  if(isLineOut()&&state!=='reeling'){fishLeaves();startReel();}
  if(state==='aiming')state='idle';
  hero.tool=tool;SFX.pickup();
}

/* ================= костёр и палатка ================= */
function nearFire(){return Math.hypot(hero.x-FIRE.x,(hero.y-FIRE.y)*1.3)<105;}
function nearTent(){return Math.hypot(hero.x-TENT.x,(hero.y-(TENT.y+18))*1.4)<70;}
function fishName(it){const n=it.sp.name;return it.cooked?(it.sp.fem?'жареная ':'жареный ')+n.toLowerCase():n;}
function putOnGrill(item){
  if(fireBroken){toast('Сначала сложи костёр — брось в него полено',1800);return;}
  if(grill.length>=GRILL_MAX){toast('На вертеле нет места');return;}
  removeItem(item);grill.push({item,t:0,cookT:fishCook(item.sp),st:'raw',after:0});SFX.sizzle();
  toast(fuel>0?`${item.sp.name} на вертеле`:`${item.sp.name} на вертеле, но костёр погас`);
}
function eat(item){
  const add=fishFood(item.sp);satiety=Math.min(100,satiety+add);starve=0;warned.hunger=false;
  removeItem(item);SFX.eat();toast(`Ммм, ${fishName(item)} — вкусно!`);
}
function interact(){
  if(!running())return;
  if(inTent){inTent=false;SFX.zip();return;}
  if(nearTent()&&!isLineOut()&&tentBroken){toast('От палатки остались одни лохмотья',1600);return;}
  if(nearTent()&&!isLineOut()){inTent=true;SFX.zip();releaseLock();return;}
  if(!nearFire()){const it=selItem();if(it&&it.type==='fish'&&it.cooked)eat(it);else if(it&&(it.type==='wood'||it.type==='fish'))toast('Подойди к костру',1300);return;}
  // сначала — то, что выбрано в инвентаре
  const it=selItem();
  if(it&&it.type==='wood'){burnWood(it);return;}
  if(it&&it.type==='fish'&&!it.cooked){putOnGrill(it);return;}
  if(it&&it.type==='fish'&&it.cooked){eat(it);return;}
  // иначе (в руках удочка или топор) — снять готовое/сгоревшее с вертела
  const burnt=grill.filter(g=>g.st==='burnt');
  if(burnt.length){grill=grill.filter(g=>g.st!=='burnt');toast('Снял с вертела угольки — рыба сгорела');SFX.burnt();}
  const ready=grill.filter(g=>g.st==='cooked');
  if(ready.length){let took=0;for(const gi of ready){if(inv.length<INV_MAX){inv.push(gi.item);grill.splice(grill.indexOf(gi),1);took++;}}
    if(took){toast(took===ready.length?'Снял жареную рыбу с вертела':'Снял, сколько влезло — инвентарь полон');SFX.pickup();renderInv();}
    else toast('Инвентарь полон — освободи ячейку');return;}
  if(!burnt.length)toast(grill.length?'Рыба ещё жарится':'Выбери в инвентаре дрова или рыбу',1500);
}
function spawnBear(){
  const fromRight=hero.x<640;
  bear={x:fromRight?1250:30,y:600,face:fromRight?-1:1,phase:'toTent',t:0,walk:0,rear:0,roar:false};
  SFX.roar(bear.x,true);
}
function bearMoveTo(tx,ty,sp,dt){const dx=tx-bear.x,dy=ty-bear.y,d=Math.hypot(dx,dy);if(d<4)return true;bear.x+=dx/d*sp*dt;bear.y+=dy/d*sp*dt*.85;bear.face=dx>=0?1:-1;bear.walk+=dt*8;return false;}
function updateBear(dt){
  if(!bear&&noiseBearT>0){noiseBearT-=dt;if(noiseBearT<=0){noiseBearT=0;spawnBear();bear.cause='shot';return;}}
  if(!bear){
    if(fuel<=0){bearT+=dt;if(bearT>7&&!bearGrowl){bearGrowl=true;SFX.roar(hero.x<640?W:0,true);}if(bearT>=15)spawnBear();}
    else{bearT=0;bearGrowl=false;}
    return;
  }
  const B=bear;B.t+=dt;
  if(['toFire','smashFire','toHero','roarHero'].includes(B.phase)){const d=Math.hypot(hero.x-B.x,hero.y-B.y);heartT-=dt;if(heartT<=0){heartT=clamp(d/500,.38,1.1);SFX.heart();}}const sp=MODE==='3d'?95:125;
  B.rear=clamp(B.rear+(['roarTent','smashTent','smashFire','roarHero','eat'].includes(B.phase)?1:-1)*dt*3,0,1);
  if(B.phase==='smashTent'||B.phase==='smashFire')shake=Math.max(shake,.5);
  if(B.phase==='toTent'){if(bearMoveTo(TENT.x+40,TENT.y+26,sp,dt)){B.phase='roarTent';B.t=0;B.face=-1;SFX.roar(B.x);shake=1;}}
  else if(B.phase==='roarTent'){B.roar=true;if(B.t>1.5){B.phase='smashTent';B.t=0;B.roar=false;}}
  else if(B.phase==='smashTent'){
    if(!tentBroken&&B.t>.35){tentBroken=true;SFX.smash(B.x);SFX.tear(B.x);if(inTent){inTent=false;}}
    if(B.t>1.8){B.phase='toFire';B.t=0;}
  }
  else if(B.phase==='toFire'){if(bearMoveTo(FIRE.x+55,FIRE.y+12,sp,dt)){B.phase='smashFire';B.t=0;B.face=-1;}}
  else if(B.phase==='smashFire'){
    if(!fireBroken&&B.t>.35){fireBroken=true;fuel=0;grill=[];SFX.smash(B.x);for(let i=0;i<10;i++)smoke.push({x:FIRE.x+rand(-30,30),y:FIRE.y-10,r:8,a:.35,vx:rand(-20,20),vy:-rand(10,25)});}
    if(B.t>1.6){B.phase='toHero';B.t=0;if(isLineOut()&&state!=='reeling'){fishLeaves();startReel();}if(state==='fight')state='idle';}
  }
  else if(B.phase==='toHero'){const d=Math.hypot(hero.x-B.x,(hero.y-B.y)*1.3);if(d<(MODE==='3d'?100:48)){B.phase='roarHero';B.t=0;SFX.roar(B.x);shake=1;}else bearMoveTo(hero.x-Math.sign(hero.x-B.x)*30,hero.y+4,sp*1.45,dt);B.face=hero.x>=B.x?1:-1;}
  else if(B.phase==='roarHero'){B.roar=true;if(B.t>1.3){B.phase='eat';B.t=0;B.roar=false;SFX.chomp();}}
  else if(B.phase==='eat'){fadeK=clamp(B.t/1.6,0,1);if(B.t>2.2&&!dead)endGame(false,'bear');}
}
function updateFire(dt){
  if(fuel>0){
    fuel=Math.max(0,fuel-dt*.42*(1+rainK*.95));
    if(fuel<22&&!warned.fire){warned.fire=true;toast('Костёр догорает — нужны дрова');}
    if(fuel<=0){toast('Костёр погас');SFX.fireOut();for(let i=0;i<10;i++)smoke.push({x:FIRE.x+rand(-8,8),y:FIRE.y-14,r:6,a:.3,vx:rand(-6,8),vy:-rand(20,30)});}
  }
  for(const gi of grill){
    if(fuel<=0)continue;
    gi.t+=dt;
    if(gi.st==='raw'&&gi.t>=gi.cookT){gi.st='cooked';gi.item.cooked=true;SFX.steam();}
    else if(gi.st==='cooked'){gi.after+=dt;if(gi.after>=BURN_AFTER){gi.st='burnt';SFX.burnt();for(let i=0;i<6;i++)smoke.push({x:FIRE.x+rand(-20,20),y:FIRE.y-34,r:5,a:.35,vx:rand(-4,6),vy:-rand(18,28),dark:true});}}
  }
}

/* ================= инвентарь и интерфейс ================= */
function drawFish(g,cx,cy,len,sp,k,burnt){
  const h=len*sp.shape,body=burnt?'#1e1a17':mixHex(sp.col,'#9b5b26',k),fin=burnt?'#141110':mixHex(sp.fin,'#6a3a18',k);
  g.beginPath();g.moveTo(cx+len*.36,cy);g.lineTo(cx+len*.55,cy-h*.55);g.lineTo(cx+len*.5,cy);g.lineTo(cx+len*.55,cy+h*.55);g.closePath();g.fillStyle=rgba(fin,.88);g.fill();
  g.beginPath();g.moveTo(cx-len*.05,cy-h*.45);g.quadraticCurveTo(cx+len*.12,cy-h*.85,cx+len*.25,cy-h*.38);g.closePath();g.fill();
  g.beginPath();g.ellipse(cx,cy,len*.42,h/2,0,0,7);g.fillStyle=rgba(body,.93);g.fill();g.strokeStyle=rgba(shade(body,-.4),.8);g.lineWidth=1;g.stroke();
  if(!burnt){g.beginPath();g.ellipse(cx-len*.05,cy+h*.17,len*.3,h*.2,0,0,7);g.fillStyle=rgba('#ffffff',.25*(1-k)+.05);g.fill();}
  if(sp.stripes&&!burnt){g.strokeStyle=rgba('#2f3a20',.45*(1-k*.6));g.lineWidth=Math.max(1,len*.03);for(let i=0;i<5;i++){const x=cx-len*.2+i*len*.1;g.beginPath();g.moveTo(x,cy-h*.45);g.lineTo(x-len*.02,cy+h*.1);g.stroke();}}
  if(sp.spots&&!burnt){g.fillStyle=rgba('#e8e2c0',.5*(1-k));for(let i=0;i<9;i++){g.beginPath();g.arc(cx+(i%5-2)*len*.12,cy+((i*37)%7-3)*h*.06,Math.max(.8,len*.015),0,7);g.fill();}}
  if(k>.3&&!burnt){g.strokeStyle=rgba('#3a1e0c',.5*k);g.lineWidth=Math.max(1,len*.025);for(let i=0;i<3;i++){const x=cx-len*.15+i*len*.14;g.beginPath();g.moveTo(x-len*.05,cy+h*.35);g.lineTo(x+len*.05,cy-h*.35);g.stroke();}}
  g.fillStyle=burnt?'#3a3330':'#1e1e1e';g.beginPath();g.arc(cx-len*.3,cy-h*.08,Math.max(1,len*.028),0,7);g.fill();
}
function drawIcon(g,it){
  if(it.type==='fish')drawFish(g,24,24,40,it.sp,it.cooked?1:0);
  else if(it.type==='rod'){g.strokeStyle='#4a3626';g.lineWidth=2.5;g.lineCap='round';g.beginPath();g.moveTo(8,42);g.lineTo(40,8);g.stroke();
    g.strokeStyle='rgba(90,90,90,.7)';g.lineWidth=1;g.beginPath();g.moveTo(40,8);g.quadraticCurveTo(44,24,38,34);g.stroke();
    g.fillStyle='#c8402e';g.beginPath();g.arc(38,35,3,0,7);g.fill();g.fillStyle='#2e2e2e';g.beginPath();g.arc(14,36,4,0,7);g.fill();}
  else if(it.type==='axe')drawAxe(g,10,42,32,-.85,1.2,1);
  else if(it.type==='gun'){drawGun(g,4,40,46,-.62,1,1);if(gunAmmo<=0){g.fillStyle='rgba(120,40,30,.8)';g.font='bold 10px Georgia';g.fillText('пусто',22,46);}}
  else if(it.type==='wood')drawWoodPiece(g,24,26,1.2);
}
function selectSlot(i){
  if(!running())return;const it=inv[i];if(!it)return;
  if(sel===i&&it.type==='fish'&&it.cooked){eat(it);return;}
  if(inTent&&(it.type==='axe'||it.type==='gun')){stashInTent(it);return;}
  sel=i;if(it.type==='rod'||it.type==='axe'||it.type==='gun')equip(it.type);renderInv();
}
function renderInv(){
  const box=$('inv');box.innerHTML='';
  for(let i=0;i<INV_MAX;i++){
    const d=document.createElement('div');d.className='slot';const it=inv[i];
    if(it){
      const c=makeCanvas(48,48);drawIcon(c.getContext('2d'),it);d.appendChild(c);
      const n=document.createElement('span');n.className='n';n.textContent=i+1;n.style.cssText='left:4px;right:auto;top:1px;bottom:auto;font-weight:normal;opacity:.6';d.appendChild(n);
      if(i===sel)d.classList.add('sel');
      d.title=it.type==='rod'?'Удочка':it.type==='axe'?'Топор — руби деревья по краям поляны\nВ палатке: клик — положить обратно':it.type==='gun'?(gunAmmo>0?'Ружьё, один патрон':'Ружьё, патронов нет')+'\nВ палатке: клик — положить обратно':it.type==='wood'?'Дрова — выбери и нажми E у костра\nПКМ — выбросить':
        `${fishName(it)}, ${it.weight.toFixed(2)} кг\n`+(it.cooked?'Выбери и нажми E (или кликни ещё раз) — съесть':'Выбери и нажми E у костра — на вертел')+'\nПКМ — выбросить';
      d.addEventListener('click',()=>selectSlot(i));
      d.addEventListener('contextmenu',e=>{e.preventDefault();if(!running()||(it.type!=='fish'&&it.type!=='wood'))return;removeItem(it);
        if(it.type==='wood'){{const sp=safeDrop(hero.x+hero.face*20,hero.y+6);woods.push({x:sp.x,y:sp.y,z:0,vz:0,noPick:1.2});}toast('Выбросил полено',1200);}else toast(`${fishName(it)} — выбросил`,1400);});
    }
    box.appendChild(d);
  }
}
let toastTimer=0;
function toast(t,ms=2300){const el=$('toast');el.textContent=t;el.style.opacity=1;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.style.opacity=0,ms);}
let catchTimer=0;
function showCatch(it){
  const g=$('catchCv').getContext('2d');g.clearRect(0,0,180,80);drawFish(g,90,40,150,it.sp,0);
  $('catchT').textContent=`Поймал: ${it.sp.name}`;$('catchS').textContent=`${it.weight.toFixed(2)} кг`;
  const el=$('catch');el.classList.add('show');clearTimeout(catchTimer);catchTimer=setTimeout(()=>el.classList.remove('show'),2000);
}
function endGame(win,why){releaseLock();
  if(win){won=true;SFX.win();$('endT').textContent='Ты продержался трое суток!';$('endS').textContent='Река, костёр и удочка — всё, что было нужно. Можно возвращаться домой.';}
  else if(why==='cold'){dead=true;SFX.death();$('endT').textContent='Ты замёрз…';$('endS').textContent='Холод пробрал до костей. У реки без огня и тёплого угла долго не продержаться.';}
  else if(why==='bear'){dead=true;$('endT').textContent='Пришёл медведь…';$('endS').textContent=bear&&bear.cause==='shot'?'Выстрел прокатился по лесу эхом, и хозяин тайги пришёл на шум. Посмотреть, кто здесь стреляет.':'Костёр погас, и хозяин тайги вышел из леса. Без огня у реки не выжить.';}
  else{dead=true;SFX.death();$('endT').textContent='Силы кончились…';$('endS').textContent=`Голод оказался сильнее. Ты продержался до ${Math.floor(clock/DAY_LEN)+1}-го дня.`;}
  $('end').style.display='flex';
}

/* ================= обновление ================= */
function canStand(x,y){
  if(x<BOUND.x0||x>BOUND.x1||y>BOUND.y1||y<nearShore(x)+18)return false;
  for(const c of colliders){const dx=(x-c.x)/c.rx,dy=(y-c.y)/c.ry;if(dx*dx+dy*dy<1)return false;}
  return true;
}
function updateHero(dt){
  hero.moving=false;hero.run=!!(keys.ShiftLeft||keys.ShiftRight);
  if(hero.swing>0)hero.swing=Math.max(0,hero.swing-dt);
  if(MODE==='3d'&&G3&&running()&&!inTent){const ty=(keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0),tp=(keys.ArrowUp?1:0)-(keys.ArrowDown?1:0);
    if(ty)G3.look.yaw+=ty*dt*2.2;if(tp)G3.look.pitch=clamp(G3.look.pitch+tp*dt*1.4,-1.25,.95);}
  if(!running()||inTent||state==='fight'||state==='casting'||(bear&&['roarHero','eat'].includes(bear.phase)))return;
  const fp=MODE==='3d'&&G3;
  const mx=fp?(keys.KeyD?1:0)-(keys.KeyA?1:0):(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);
  const my=fp?(keys.KeyS?1:0)-(keys.KeyW?1:0):(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);
  if(mx||my){
    if(['waiting','approach','nibble','bite'].includes(state)){fishLeaves();startReel();}
    let nx,ny;
    if(MODE==='3d'&&G3){
      const yw=G3.look.yaw,f=-my,r=mx;let wx=-Math.sin(yw)*f+Math.cos(yw)*r,wz=-Math.cos(yw)*f-Math.sin(yw)*r;const l=Math.hypot(wx,wz)||1;
      const sp=4.2*(satiety<=0||warmth<=0?.55:1)*(hero.run?1.5:1);nx=hero.x+wx/l*sp*dt*12;ny=hero.y+wz/l*sp*dt*12/1.6;
    }else{
      const l=Math.hypot(mx,my),sp=150*depthScale(hero.y)*(satiety<=0||warmth<=0?.55:1)*(hero.run?1.5:1);nx=hero.x+mx/l*sp*dt;ny=hero.y+my/l*sp*dt*.8;
    }
    if(canStand(nx,hero.y))hero.x=nx;if(canStand(hero.x,ny))hero.y=ny;
    if(mx)hero.face=mx>0?1:-1;hero.moving=true;hero.walk+=dt*10*(hero.run?1.5:1);
    if(Math.floor(hero.walk/Math.PI)!==hero.stepPh){hero.stepPh=Math.floor(hero.walk/Math.PI);SFX.step();}
  }
  if(state==='aiming'||hero.tool==='gun')hero.face=mouse.x>=hero.x?1:-1;
  else if(isLineOut()&&state!=='reeling')hero.face=lure.x>=hero.x?1:-1;
}
function updateAmbience(dt){
  if(!AU.ctx)return;
  const menu=!started||paused,n=nightK(),t=AU.ctx.currentTime,tk=inTent||menu?.35:1,pf=clamp(1-dist(hero,FIRE)/650,.12,1);
  AU.wind=clamp(AU.wind+(Math.random()-.5)*dt*.8,0,1);
  AU.river.g.gain.setTargetAtTime(.05*tk,t,.4);
  AU.ripple.g.gain.setTargetAtTime(.008*tk,t,.4);
  AU.windN.g.gain.setTargetAtTime((.006+AU.wind*.03)*tk,t,.8);
  AU.fire.g.gain.setTargetAtTime(fuel>0?(.02+.07*fuel/100)*pf*tk:0,t,.3);
  AU.sizzle.g.gain.setTargetAtTime(fuel>0&&grill.some(g=>g.st!=='burnt')?.022*pf*tk:0,t,.4);
  AU.rain.g.gain.setTargetAtTime(rainK*(inTent?.028:.0176)*(1+stormK*.5),t,.5);AU.rainLow.g.gain.setTargetAtTime(rainK*.0144*(1+stormK),t,.5);
  if(!running()&&!menu)return;
  if(n<.55&&rainK<.3&&Math.random()<dt*.35*(1-n))SFX.bird();
  if(n>.4&&rainK<.3&&Math.random()<dt*1.3*n)SFX.cricket();
  if(n>.8&&Math.random()<dt*.03)SFX.owl();
}
function update(dt){
  if(running()){
    clock+=dt;
    satiety=Math.max(0,satiety-dt*(inTent?.12:.33)*(hero.run&&hero.moving?2.25:1)*.9);
    if(satiety<22&&!warned.hunger){warned.hunger=true;toast('Живот урчит — пора поесть');}
    if(satiety<25){growlT-=dt;if(growlT<=0){growlT=rand(12,25);SFX.growl();}}
    if(satiety<=0)startDeath('hunger');
    if(clock>=DAYS*DAY_LEN)endGame(true);
    // погода: каждый период (день или ночь) с шансом 60% дождливый; при медведе — гроза
    const per=Math.min(5,Math.floor(clock/(DAY_LEN/2))),wantRain=bear||stormK>.3?1:rainPlan[per]?1:0;
    const prevRain=rainK>.5;rainK+=(wantRain-rainK)*Math.min(1,dt*.25);
    if(!prevRain&&rainK>.5&&!bear)toast('Начался дождь',1800);
    if(!bear)stormK=Math.max(0,stormK-dt*.2);
    if(bear){stormK=Math.min(1,stormK+dt*.5);thunderT-=dt;if(thunderT<=0){thunderT=rand(3.5,8);flash=1;const near=Math.random()<.5;setTimeout(()=>SFX.thunder(near),near?150:rand(500,1400));}}
    if(rainK>.05){let k=rainK*45*dt;while(k>0){if(k>=1||Math.random()<k){const x=Math.random()*W,y=lerp(farShore(x)+8,nearShore(x)-8,Math.random());ripples.push({x,y,r:1,max:6+Math.random()*6,sp:14,a:.35});}k--;}}
    // тепло
    const warmAtFire=nearFire()&&fuel>0&&!fireBroken;
    let wr;
    if(inTent)wr=-.08;
    else if(warmAtFire)wr=3*(.4+.6*fuel/100)*(1-rainK*.3);
    else wr=-(isLineOut()?.5:.28);
    if(wr<0)wr*=(1+nightK()*.4)*(1+rainK*.6);
    warmth=clamp(warmth+wr*dt,0,100);
    if(warmth<25&&!warned.cold){warned.cold=true;toast('Холодно — погрейся у костра');}
    if(warmth>40)warned.cold=false;
    if(warmth<=0){freeze+=dt;if(freeze>45)startDeath('cold');}else freeze=0;
    fireSampleT-=dt;if(fireSampleT<=0){fireSampleT=1;fireHist.push(fuel);if(fireHist.length>120)fireHist.shift();}
    updateHero(dt);updateFishing(dt);updateFire(dt);updateBear(dt);
    for(const t of trees){if(t.shake>0)t.shake-=dt;if(t.gone&&t.fade>0)t.fade=Math.max(0,t.fade-dt*1.5);}
    for(const w of woods){if(w.z>0){w.vz+=600*dt;w.z=Math.max(0,w.z-w.vz*dt);}}
    fullT-=dt;
    woods=woods.filter(w=>{if(w.noPick>0){w.noPick-=dt;return true;}if(w.z===0&&!inTent&&Math.hypot(w.x-hero.x,(w.y-hero.y)*1.4)<30){if(addWood()){SFX.pickup();renderInv();return false;}if(fullT<=0){fullT=3;toast('Инвентарь полон — 5 ячеек',1500);}}return true;});
  }
  flash=Math.max(0,flash-dt*2.5);
  for(const d of DROPS){d.y+=d.v*dt;d.x-=d.v*dt*.18;if(d.y>H){d.y=-20;d.x=Math.random()*1400;}if(d.x<-20)d.x+=1400;}
  hero.recoil=Math.max(0,hero.recoil-dt);muzzle=Math.max(0,muzzle-dt);shake=Math.max(0,shake-dt*1.4);
  if(bearCorpse&&running()){bearCorpse.t+=dt;if(bearCorpse.t>5)bearCorpse=null;}
  if(dying&&!paused){dying.t+=dt;if(dying.t>2.6&&!dead)endGame(false,dying.why==='hunger'?undefined:dying.why);}
  for(const r of ripples)r.r+=r.sp*dt;ripples=ripples.filter(r=>r.r<r.max);
  for(const b of bubbles){b.t+=dt;b.y+=b.vy*dt;b.vy*=.9;}bubbles=bubbles.filter(b=>b.t<b.life);
  smokeT-=dt;
  if(smokeT<=0&&fuel>0){smokeT=.14/(.4+fuel/100);smoke.push({x:FIRE.x+rand(-6,6),y:FIRE.y-28*(.4+fuel/160),r:5,a:.2,vx:rand(-4,10),vy:-rand(22,34)});
    if(Math.random()<.5*fuel/100+.1)embers.push({x:FIRE.x+rand(-10,10),y:FIRE.y-14,vx:rand(-10,10),vy:-rand(30,60),t:0,life:rand(.6,1.4)});}
  for(const s of smoke){s.x+=s.vx*dt+Math.sin(time+s.y*.05)*.3;s.y+=s.vy*dt;s.r+=dt*9;s.a-=dt*.06;}smoke=smoke.filter(s=>s.a>0);
  for(const e of embers){e.t+=dt;e.x+=e.vx*dt;e.y+=e.vy*dt;}embers=embers.filter(e=>e.t<e.life);
  for(const c of chips){c.t+=dt;c.x+=c.vx*dt;c.y+=c.vy*dt;c.vy+=300*dt;}chips=chips.filter(c=>c.t<c.life);
  grill.forEach((gi,i)=>{if(gi.st==='cooked'&&Math.random()<dt*7)steam.push({x:FIRE.x+(i-1)*28+rand(-8,8),y:FIRE.y-34,r:3,a:.35,vy:-rand(25,40)});});
  for(const s of steam){s.y+=s.vy*dt;s.x+=Math.sin(time*3+s.y*.1)*.4;s.r+=dt*7;s.a-=dt*.3;}steam=steam.filter(s=>s.a>0);
  updateAmbience(dt);updateHUD();
}
let lastPrompt='';
function updateHUD(){
  $('satFill').style.width=satiety+'%';
  $('sat').classList.toggle('starving',satiety<=0||warmth<=0);
  const day=Math.min(DAYS,Math.floor(clock/DAY_LEN)+1),n=nightK(),p=(clock%DAY_LEN)/DAY_LEN;
  $('day').textContent=`День ${day} из ${DAYS} · `+(n<.25?'день':n>.8?'ночь':p<.5?'вечереет':'светает')+(stormK>.3?' · гроза':rainK>.5?' · дождь':'');
  let p2='';
  if(running()&&!inTent){
    if(nearTent()&&!isLineOut())p2='E — залезть в палатку';
    else if(nearFire())p2='E — у костра';
  }
  const el=$('prompt');
  if(p2!==lastPrompt){lastPrompt=p2;el.textContent=p2;el.style.display=p2?'block':'none';}
  if(p2){const hs=heroScreen();el.style.left=hs.x+'px';el.style.top=(hs.top-8)+'px';}
  $('fireFill').style.width=fuel+'%';$('warmFill').style.width=warmth+'%';$('sat').classList.toggle('cold',warmth<=0);
}

/* ================= отрисовка ================= */
function drawFire(g){
  const x=FIRE.x,y=FIRE.y,k=fuel/100;
  if(fireBroken){
    for(const st of STONES_SCATTER){g.fillStyle='#8d8a84';g.beginPath();g.ellipse(x+st.dx,y+st.dy,8,5,0,0,7);g.fill();g.strokeStyle='rgba(60,55,50,.6)';g.stroke();}
    g.fillStyle='rgba(40,35,32,.6)';g.beginPath();g.ellipse(x,y,30,8,0,0,7);g.fill();
    g.strokeStyle='#3a2c22';g.lineWidth=4;g.lineCap='round';g.beginPath();g.moveTo(x-60,y+10);g.lineTo(x-10,y+16);g.moveTo(x+20,y+6);g.lineTo(x+70,y-2);g.moveTo(x-30,y-6);g.lineTo(x+5,y-12);g.stroke();
    return;
  }
  g.drawImage(stonesSpr.cv,x-stonesSpr.ox,y-stonesSpr.oy);
  g.lineCap='round';g.strokeStyle=fuel>0?'rgba(70,50,35,.9)':'rgba(40,35,32,.9)';g.lineWidth=5;
  g.beginPath();g.moveTo(x-25,y+4);g.lineTo(x+25,y-6);g.moveTo(x-23,y-6);g.lineTo(x+23,y+6);g.stroke();
  g.strokeStyle='#5a4028';g.lineWidth=3;
  for(const sx of[-44,44]){g.beginPath();g.moveTo(x+sx,y+4);g.lineTo(x+sx,y-40);g.moveTo(x+sx,y-34);g.lineTo(x+sx-5,y-44);g.moveTo(x+sx,y-34);g.lineTo(x+sx+5,y-44);g.stroke();}
  if(fuel>0){
    const sc=.35+.65*k;
    g.save();g.globalCompositeOperation='screen';
    const gl=g.createRadialGradient(x,y-12,4,x,y-12,110*sc);gl.addColorStop(0,`rgba(255,170,80,${.35*sc})`);gl.addColorStop(1,'rgba(255,170,80,0)');
    g.fillStyle=gl;g.fillRect(x-130,y-140,260,260);g.restore();
    for(let i=0;i<7;i++){const ph=time*8+i*1.7,fx=x+(i-3)*5*sc+Math.sin(ph)*2,fh=(28+11*Math.sin(ph*1.3))*(1-Math.abs(i-3)/5)*sc,fw=(7-Math.abs(i-3))*(.6+.4*sc);
      g.beginPath();g.moveTo(fx-fw,y-4);g.quadraticCurveTo(fx-fw*1.1,y-4-fh*.5,fx+Math.sin(ph*1.7)*3,y-4-fh);g.quadraticCurveTo(fx+fw*1.1,y-4-fh*.5,fx+fw,y-4);g.closePath();
      g.fillStyle=rgba(i%2?'#e8823a':'#f2b84b',.62);g.fill();}
    for(let i=0;i<3;i++){const ph=time*10+i*2.1,fx=x+(i-1)*5,fh=(12+5*Math.sin(ph))*sc;g.beginPath();g.moveTo(fx-3,y-4);g.quadraticCurveTo(fx,y-4-fh*1.2,fx+3,y-4);g.fillStyle='rgba(253,227,160,.8)';g.fill();}
  }else{g.fillStyle='rgba(60,55,50,.5)';g.beginPath();g.ellipse(x,y-2,16,5,0,0,7);g.fill();}
  g.strokeStyle='#4a3420';g.lineWidth=3;g.beginPath();g.moveTo(x-50,y-36);g.lineTo(x+50,y-36);g.stroke();
  grill.forEach((gi,i)=>{
    const fx=x+(i-1)*28,p=gi.t/gi.cookT,kk=gi.st==='raw'?smooth((p-.5)/.5)*.7:1;
    drawFish(g,fx,y-30,30,gi.item.sp,kk,gi.st==='burnt');
  });
  for(const e of embers){g.fillStyle=`rgba(255,${150+Math.random()*80|0},70,${1-e.t/e.life})`;g.fillRect(e.x,e.y,2,2);}
}
function drawWater(g){
  for(const s of shimmer){const a=.1+.1*Math.sin(time*1.3+s.ph),ox=Math.sin(time*.4+s.ph)*5;g.strokeStyle=rgba(s.dark?'#7f84a0':'#f3f0f6',s.dark?a*.6:a);g.lineWidth=s.w;g.beginPath();g.moveTo(s.x+ox,s.y);g.lineTo(s.x+ox+s.len,s.y);g.stroke();}
  const fishes=leaving.slice();if(fish)fishes.push(fish);
  for(const f of fishes){const s=depthScale(f.y),L=(16+Math.min(f.weight,3)*9)*s,al=.3*(f.a??1);
    g.save();g.translate(f.x,f.y);g.scale(1,.45);g.rotate(f.ang+Math.PI);g.fillStyle=`rgba(40,48,62,${al})`;
    g.beginPath();g.ellipse(0,0,L,L*.32,0,0,7);g.fill();const tw=Math.sin(time*12)*L*.15;g.beginPath();g.moveTo(L*.9,0);g.lineTo(L*1.35,-L*.3+tw);g.lineTo(L*1.35,L*.3+tw);g.closePath();g.fill();g.restore();}
  for(const r of ripples){const s=depthScale(r.y),k=1-r.r/r.max;g.strokeStyle=`rgba(250,250,255,${r.a*k})`;g.lineWidth=1.2;g.beginPath();g.ellipse(r.x,r.y,r.r*s,r.r*s*.35,0,0,7);g.stroke();}
  for(const b of bubbles){const k=b.t/b.life;g.strokeStyle=`rgba(255,255,255,${.8*(1-k)})`;g.lineWidth=1;g.beginPath();g.arc(b.x,b.y,b.r*(1+k*.6),0,7);g.stroke();g.fillStyle=`rgba(255,255,255,${.25*(1-k)})`;g.fill();}
  if(['waiting','approach','nibble','bite','fight'].includes(state)){const o=floatOffset();drawFloatAt(g,lure.x+o.dx,lure.y+o.dy,depthScale(lure.y),o.sub,false);}
}
function drawLine(g){
  if(hero.tool!=='rod')return;
  const tip=rodTip();g.strokeStyle='rgba(245,245,240,.75)';g.lineWidth=1;
  if(!isLineOut()){const s=heroScale();g.beginPath();g.moveTo(tip.x,tip.y);g.lineTo(tip.x+Math.sin(time*2)*1.5,tip.y+16*s);g.stroke();drawFloatAt(g,tip.x+Math.sin(time*2)*1.5,tip.y+18*s,s*.8,0,true);return;}
  const o=(state==='casting'||state==='reeling')?{dx:0,dy:0}:floatOffset(),lx=lure.x+o.dx,ly=lure.y+o.dy;
  const sag=state==='fight'?(fight.inZone?1:6):(state==='casting'||state==='reeling')?6:22;
  g.beginPath();g.moveTo(tip.x,tip.y);g.quadraticCurveTo((tip.x+lx)/2,(tip.y+ly)/2+sag,lx,ly);g.stroke();
  if(state==='casting'||state==='reeling')drawFloatAt(g,lure.x,lure.y,depthScale(lure.y),0,true);
}
function drawAim(g){
  const tip=rodTip(),t=aimTarget(),water=inWater(t.x,t.y),arc=60+t.d*.35;
  g.save();g.setLineDash([3,9]);g.strokeStyle=water?'rgba(250,248,240,.45)':'rgba(190,80,60,.5)';g.lineWidth=1.2;
  g.beginPath();for(let i=0;i<=24;i++){const k=i/24,x=lerp(tip.x,t.x,k),y=lerp(tip.y,t.y,k)-arc*4*k*(1-k);i?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();g.restore();
  const s=depthScale(t.y);g.strokeStyle=water?'rgba(250,248,240,.8)':'rgba(190,80,60,.8)';g.lineWidth=1.5;g.beginPath();g.ellipse(t.x,t.y,10*s,3.5*s,0,0,7);g.stroke();
}
function drawNight(g){
  const n=nightK();if(n<.02)return;
  const ng=nightCv.getContext('2d');ng.globalCompositeOperation='source-over';ng.clearRect(0,0,W,H);
  ng.fillStyle=`rgba(10,14,38,${n*.8})`;ng.fillRect(0,0,W,H);
  if(fuel>0){
    const fl=1+Math.sin(time*9)*.03+Math.sin(time*23)*.02,r=(140+fuel*2.4)*fl;
    ng.globalCompositeOperation='destination-out';
    const gr=ng.createRadialGradient(FIRE.x,FIRE.y-20,10,FIRE.x,FIRE.y-20,r);gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(.45,'rgba(0,0,0,.75)');gr.addColorStop(1,'rgba(0,0,0,0)');
    ng.fillStyle=gr;ng.fillRect(0,0,W,H);
  }
  g.drawImage(nightCv,0,0);
  for(const s of stars){const a=n*(1-rainK)*(.5+.5*Math.sin(time*2+s.ph))*.9;if(a<.05)continue;g.fillStyle=`rgba(255,250,230,${a})`;g.beginPath();g.arc(s.x,s.y,s.r,0,7);g.fill();}
  g.fillStyle=`rgba(250,245,220,${n*.85*(1-rainK)})`;g.beginPath();g.arc(1040,90,18,0,7);g.fill();
  g.fillStyle=`rgba(250,245,220,${n*.12*(1-rainK)})`;g.beginPath();g.arc(1040,90,40,0,7);g.fill();
  if(fuel>0){g.save();g.globalCompositeOperation='screen';const r=(120+fuel*2)*(1+Math.sin(time*9)*.04);
    const gl=g.createRadialGradient(FIRE.x,FIRE.y-20,5,FIRE.x,FIRE.y-20,r);gl.addColorStop(0,`rgba(255,150,60,${.35*n})`);gl.addColorStop(1,'rgba(255,150,60,0)');
    g.fillStyle=gl;g.fillRect(0,0,W,H);g.restore();}
}
function drawMinigame(g){
  const F=fight,T=MG_T,sh=F.inZone?0:Math.sin(time*55)*1.6;
  g.save();g.translate(F.px+sh,150);
  rrect(g,-14,-22,108,T+44,14);g.fillStyle='rgba(246,240,228,.94)';g.fill();g.strokeStyle='rgba(110,80,50,.6)';g.lineWidth=2;g.stroke();
  const tg=g.createLinearGradient(0,0,0,T);tg.addColorStop(0,'#b5cbd4');tg.addColorStop(1,'#4c6c80');
  rrect(g,0,0,52,T,9);g.fillStyle=tg;g.fill();
  g.save();rrect(g,0,0,52,T,9);g.clip();
  for(let i=0;i<5;i++){g.strokeStyle='rgba(60,90,60,.5)';g.lineWidth=2;g.beginPath();const bx=6+i*10;g.moveTo(bx,T);g.quadraticCurveTo(bx+Math.sin(time*2+i)*5,T-25,bx+Math.sin(time*2+i)*3,T-45-i*5);g.stroke();}
  rrect(g,3,F.barY,46,F.barH,8);g.fillStyle=F.inZone?'rgba(160,215,110,.8)':'rgba(130,180,100,.55)';g.fill();g.strokeStyle='rgba(60,100,40,.9)';g.lineWidth=2;g.stroke();
  g.save();g.translate(26,F.fishY);g.rotate(Math.sin(time*14)*.12);drawFish(g,0,0,32,fish.sp,0);g.restore();
  g.restore();
  g.strokeStyle='rgba(60,50,40,.5)';g.lineWidth=1.5;rrect(g,0,0,52,T,9);g.stroke();
  rrect(g,64,0,14,T,7);g.fillStyle='rgba(120,100,80,.25)';g.fill();
  const ph=T*clamp(F.progress,0,1),pc=F.progress<.3?'#c2493a':F.progress<.65?'#d6a04a':'#7d9a5c';
  if(ph>2){rrect(g,64,T-ph,14,ph,7);g.fillStyle=pc;g.fill();}
  g.restore();
}
function render(){
  const g=ctx;g.globalCompositeOperation='source-over';g.globalAlpha=1;
  const sk=shake*6;g.setTransform(1,0,0,1,(Math.random()-.5)*sk,(Math.random()-.5)*sk);
  g.drawImage(bg,0,0);drawWater(g);
  const list=trees.filter(t=>t.fade>0).map(t=>({y:t.y,draw:()=>{const ox=t.shake>0?Math.sin(time*70)*3*t.shake/.3:0;g.globalAlpha=t.fade;g.drawImage(t.spr.cv,t.x-t.spr.ox+ox+(1-t.fade)*20,t.y-t.spr.oy+(1-t.fade)*10);g.globalAlpha=1;}}));
  list.push({y:TENT.y,draw:()=>tentBroken?drawBrokenTent(g):g.drawImage(tentSpr.cv,TENT.x-tentSpr.ox,TENT.y-tentSpr.oy)});
  if(bearCorpse)list.push({y:bearCorpse.y,draw:()=>{const c=bearCorpse,s=depthScale(c.y)*1.45;g.save();g.globalAlpha=clamp((5-c.t)/1.5,0,1);g.translate(c.x,c.y);g.scale(1,.55);drawBear(g,0,0,s,c.face,0,0,false,time,false,true);g.restore();}});
  if(bear)list.push({y:bear.y,draw:()=>drawBear(g,bear.x,bear.y,depthScale(bear.y)*1.45,bear.face,bear.walk,bear.rear,bear.roar,time,bear.phase==='toHero')});
  list.push({y:FIRE.y+6,draw:()=>drawFire(g)});
  for(const w of woods)list.push({y:w.y,draw:()=>drawWoodPiece(g,w.x,w.y-w.z,depthScale(w.y)*1.1)});
  if(!inTent&&!(bear&&bear.phase==='eat'&&bear.t>.5))list.push({y:hero.y,draw:()=>{if(dying){const k=smooth(dying.t/.75);g.save();g.translate(hero.x,hero.y);g.rotate(-hero.face*Math.PI/2*k*.97);g.translate(-hero.x,-hero.y);drawHero(g);g.restore();}else drawHero(g);}});
  list.sort((a,b)=>a.y-b.y).forEach(o=>o.draw());
  for(const c of chips){g.fillStyle=`rgba(200,170,120,${1-c.t/c.life})`;g.fillRect(c.x,c.y,3,2);}
  if(!inTent&&!dying)drawLine(g);
  g.drawImage(fg,0,0);
  for(const s of smoke){g.fillStyle=s.dark?`rgba(50,45,45,${s.a})`:`rgba(150,150,165,${s.a})`;g.beginPath();g.arc(s.x,s.y,s.r,0,7);g.fill();}
  for(const s of steam){g.fillStyle=`rgba(255,255,255,${s.a})`;g.beginPath();g.arc(s.x,s.y,s.r,0,7);g.fill();}
  drawNight(g);
  if(rainK>.02&&!inTent){g.fillStyle=`rgba(55,62,82,${.22*rainK})`;g.fillRect(0,0,W,H);
    g.strokeStyle=`rgba(225,230,245,${.35*rainK})`;g.lineWidth=1;g.beginPath();const nd=Math.round(DROPS.length*rainK);
    for(let i=0;i<nd;i++){const d=DROPS[i];g.moveTo(d.x,d.y);g.lineTo(d.x+d.l*.18,d.y-d.l);}g.stroke();}
  if(flash>0){g.fillStyle=`rgba(235,240,255,${flash*.55})`;g.fillRect(0,0,W,H);}
  if(state==='aiming'&&!inTent)drawAim(g);
  g.globalCompositeOperation='multiply';g.drawImage(paper,0,0);g.globalCompositeOperation='source-over';
  if(warmth<=0&&running()){const a=.18+.12*Math.sin(time*4);const vg=g.createRadialGradient(W/2,H/2,H*.35,W/2,H/2,H*.9);vg.addColorStop(0,'rgba(120,20,10,0)');vg.addColorStop(1,`rgba(120,20,10,${a})`);g.fillStyle=vg;g.fillRect(0,0,W,H);}
  if(state==='fight')drawMinigame(g);
  if(inTent)drawTentInterior(g);
  g.setTransform(1,0,0,1,0,0);
  bearVignette(g);
  if(fadeK>0){g.fillStyle=`rgba(8,6,6,${fadeK})`;g.fillRect(0,0,W,H);}
}
function drawTentBg(g,hover){
    g.globalCompositeOperation='source-over';g.drawImage(tentIn,0,0);
    if(!gunTaken){drawGun(g,190,655,290,-.13,2.4);if(hover&&Math.hypot(mouse.sx-330,mouse.sy-615)<120){g.strokeStyle='rgba(255,240,200,.5)';g.lineWidth=2;g.beginPath();g.ellipse(335,628,160,42,-.13,0,7);g.stroke();}}
    if(!axeTaken){drawAxe(g,1010,650,150,-1.35,3.2,1);if(hover&&Math.hypot(mouse.sx-1050,mouse.sy-520)<90){g.strokeStyle='rgba(255,240,200,.5)';g.lineWidth=2;g.beginPath();g.ellipse(1040,540,60,120,0,0,7);g.stroke();}}
    g.save();g.globalCompositeOperation='screen';const fl=.85+Math.sin(time*7)*.05+Math.sin(time*13)*.04;
    const gl=g.createRadialGradient(900,470,5,900,470,360*fl);gl.addColorStop(0,'rgba(255,200,120,.45)');gl.addColorStop(1,'rgba(255,200,120,0)');g.fillStyle=gl;g.fillRect(0,0,W,H);g.restore();
    g.globalCompositeOperation='multiply';g.drawImage(paper,0,0);g.globalCompositeOperation='source-over';
}
function drawTentInterior(g){{
    drawTentBg(g,true);
    g.font='22px Georgia';g.textAlign='center';g.fillStyle='rgba(246,236,214,.95)';
    g.fillText('В палатке тепло и тихо. Слышно, как шумит река…',W/2,160);
    const here=[!gunTaken&&'ружьё',!axeTaken&&'топор'].filter(Boolean);
    g.font='16px Georgia';g.fillText((here.length?'Здесь лежит '+here.join(' и ')+' — кликни, чтобы взять. ':'')+'Предмет из инвентаря можно положить сюда кликом. E — вылезти',W/2,190);
  }
}

/* ================= 3D-режим (Three.js) =================
   Логика игры одна и та же: всё считается в координатах 2D-карты,
   3D только по-другому показывает тот же мир. */
function init3D(T){
  const S3=12,ZK=1.6,HS=40;
  const X=x=>(x-640)/S3,Z=y=>(y-470)/S3*ZK,fX=v=>v*S3+640,fZ=v=>v/ZK*S3+470;
  const game=$('game');
  const renderer=new T.WebGLRenderer({antialias:true});
  renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
  renderer.setSize(W,H,false);
  renderer.outputColorSpace=T.SRGBColorSpace;
  const glc=renderer.domElement;glc.style.cssText='position:absolute;left:0;top:0;width:1280px;height:720px';
  game.insertBefore(glc,cv);
  paper.style.cssText='position:absolute;left:0;top:0;width:1280px;height:720px;pointer-events:none;mix-blend-mode:multiply;opacity:.85';
  game.insertBefore(paper,cv);
  // в палатке 3D для axe-коллайдера: палатка в 3D компактнее
  colliders[1]={x:TENT.x,y:TENT.y-18,rx:48,ry:19};

  const scene=new T.Scene();
  const fogDay=new T.Color('#cdc9d6'),fogNight=new T.Color('#0b0f22');
  scene.fog=new T.Fog(fogDay.clone(),45,190);
  const cam=new T.PerspectiveCamera(55,W/H,.1,800);
  const tex=(c,rep)=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;return t;};
  const tint=[];
  const R=mulberry32(101);

  /* ---------- свет ---------- */
  const hemi=new T.HemisphereLight(0xe6e4f0,0x5f6f45,1.3);scene.add(hemi);
  const sun=new T.DirectionalLight(0xfff1dd,1.2);sun.position.set(-40,60,30);scene.add(sun);
  const fireLight=new T.PointLight(0xffa050,0,30,1.2);fireLight.position.set(X(FIRE.x),1,Z(FIRE.y));scene.add(fireLight);
  const hemiDay=new T.Color(0xe6e4f0),hemiNight=new T.Color(0x3a4470);

  /* ---------- небо ---------- */
  const skyC=makeCanvas(2048,1024),sg=skyC.getContext('2d');
  let gr=sg.createLinearGradient(0,0,0,1024);
  gr.addColorStop(0,'#8a8aae');gr.addColorStop(.32,'#b5b2c8');gr.addColorStop(.49,'#ebe2e2');gr.addColorStop(1,'#d6d2da');
  sg.fillStyle=gr;sg.fillRect(0,0,2048,1024);
  for(let i=0;i<260;i++)wash(sg,R()*2048,150+R()*340,80+R()*260,12+R()*40,pick(R,['#7d7aa0','#8f8aac','#9b9ab5','#6f6d92']),.05+R()*.06,R,2,true);
  for(let i=0;i<80;i++)wash(sg,R()*2048,360+R()*140,100+R()*200,8+R()*16,'#f6eeea',.14,R,2,false);
  const skyMat=new T.MeshBasicMaterial({map:tex(skyC),side:T.BackSide,fog:false});
  scene.add(new T.Mesh(new T.SphereGeometry(520,48,24),skyMat));
  const sp=[];for(let i=0;i<600;i++){const a=R()*Math.PI*2,e=.06+R()*1.3,r=500;sp.push(Math.cos(a)*Math.cos(e)*r,Math.sin(e)*r,Math.sin(a)*Math.cos(e)*r);}
  const starG=new T.BufferGeometry();starG.setAttribute('position',new T.Float32BufferAttribute(sp,3));
  const starM=new T.PointsMaterial({color:0xfff6dc,size:2,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false});
  scene.add(new T.Points(starG,starM));
  const dotC=makeCanvas(64,64),dg=dotC.getContext('2d');
  gr=dg.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.5,'rgba(255,255,255,.6)');gr.addColorStop(1,'rgba(255,255,255,0)');
  dg.fillStyle=gr;dg.fillRect(0,0,64,64);const dotT=tex(dotC);
  const moon=new T.Sprite(new T.SpriteMaterial({map:dotT,color:0xfaf3dc,fog:false,transparent:true,opacity:0,depthWrite:false}));
  moon.position.set(140,180,-430);moon.scale.set(40,40,1);scene.add(moon);

  /* ---------- дальний лес (задник) ---------- */
  const ffC=makeCanvas(2048,256),fg2=ffC.getContext('2d');
  for(let x=0;x<2048;x+=4){const hz=40+R()*120,base=252,col=pick(R,['#8d9ea2','#7f9296','#9aa8a8']);
    for(let j=0;j<3;j++){blob(fg2,x,base-hz*(.25+.22*j),hz*.17*(1-j*.22),hz*.17,R,.5,9);fg2.fillStyle=rgba(col,.2);fg2.fill();}}
  for(let x=0;x<2048;x+=6){const hz=30+R()*70,base=256,col=pick(R,['#5e7a5a','#6b8458','#4e6b4a']);
    for(let j=0;j<3;j++){blob(fg2,x,base-hz*(.2+.25*j),hz*.2*(1-j*.22),hz*.17,R,.5,9);fg2.fillStyle=rgba(col,.22);fg2.fill();}}
  const ffM=new T.MeshBasicMaterial({map:tex(ffC),transparent:true,depthWrite:false});
  const ff=new T.Mesh(new T.PlaneGeometry(460,56),ffM);ff.position.set(0,25,Z(150)-34);scene.add(ff);
  tint.push({m:ffM,x:0,z:-999});

  /* ---------- земля (тот же рисунок, что в 2D, но плоской текстурой) ---------- */
  const GX0=-400,GY0=150,GW=2080,GH=760;
  const gC=makeCanvas(GW,GH),g=gC.getContext('2d'),RG=mulberry32(202);
  const bandG=(topF,botF,fill,alpha,step=8,jit=3,layers=2)=>{g.save();g.globalAlpha=alpha;g.fillStyle=fill;
    for(let l=0;l<layers;l++){g.beginPath();for(let x=GX0-10;x<=GX0+GW+10;x+=step)g.lineTo(x-GX0,topF(x)-GY0+(RG()-.5)*jit);for(let x=GX0+GW+10;x>=GX0-10;x-=step)g.lineTo(x-GX0,botF(x)-GY0+(RG()-.5)*jit);g.closePath();g.fill();}g.restore();};
  g.fillStyle='#6f8a52';g.fillRect(0,0,GW,GH);
  bandG(()=>GY0,x=>farShore(x)+2,'#7f9a5e',.9);
  bandG(()=>GY0,x=>farShore(x)-30,'#5d7548',.6);
  gr=g.createLinearGradient(0,470-GY0,0,GH);gr.addColorStop(0,'#94aa6c');gr.addColorStop(.5,'#7b9656');gr.addColorStop(1,'#56713f');
  bandG(x=>nearShore(x)+8,()=>GY0+GH+10,gr,.95,6,4);
  for(let i=0;i<500;i++){const x=GX0+RG()*GW,y=GY0+RG()*GH;wash(g,x-GX0,y-GY0,30+RG()*90,10+RG()*24,pick(RG,['#a6b97c','#6d8a4f','#5a7744','#8aa262']),.09,RG,1,false);}
  const path=x=>nearShore(x)+52+22*Math.sin(x*.004+.8);
  bandG(x=>path(x)-6,x=>path(x)+7,'#cdbb98',.45);
  for(let i=0;i<42000;i++){const x=GX0+RG()*GW,y=GY0+RG()*GH,len=2+RG()*4;
    g.strokeStyle=rgba(pick(RG,['#4d6a39','#6a8648','#8ea766','#3f5a31','#a2b67c']),.18+RG()*.22);g.lineWidth=.7;
    g.beginPath();g.moveTo(x-GX0,y-GY0);g.quadraticCurveTo(x-GX0+(RG()-.5)*3,y-GY0-len*.6,x-GX0+(RG()-.5)*6,y-GY0-len);g.stroke();}
  for(let i=0;i<160;i++){const x=GX0+RG()*GW,y=520+RG()*360;if(Math.hypot(x-FIRE.x,y-FIRE.y)<60)continue;
    for(let k=0;k<6;k++){g.fillStyle=rgba('#fbfaf4',.9);g.beginPath();g.arc(x-GX0+(RG()-.5)*4,y-GY0+(RG()-.5)*2,.9,0,7);g.fill();}}
  for(let i=0;i<300;i++){const x=GX0+RG()*GW,y=GY0+RG()*GH;g.fillStyle=rgba(pick(RG,['#e2c85a','#d6d0e6','#f0ece0']),.7);g.beginPath();g.arc(x-GX0,y-GY0,.6+RG()*.7,0,7);g.fill();}
  g.globalCompositeOperation='destination-out';
  g.beginPath();for(let x=GX0-10;x<=GX0+GW+10;x+=6)g.lineTo(x-GX0,farShore(x)+1-GY0+(RG()-.5)*2);
  for(let x=GX0+GW+10;x>=GX0-10;x-=6)g.lineTo(x-GX0,nearShore(x)-2-GY0+(RG()-.5)*2);g.closePath();g.fill();
  g.globalCompositeOperation='source-over';
  bandG(x=>nearShore(x)-2,x=>nearShore(x)+15,'#b9a98a',.65,6,3);
  bandG(x=>farShore(x)-7,x=>farShore(x)+2,'#cdb995',.55,6,2);
  const groundM=new T.MeshLambertMaterial({map:tex(gC),alphaTest:.5});
  const gGeo=new T.PlaneGeometry(GW/S3,GH/S3*ZK);gGeo.rotateX(-Math.PI/2);
  const ground=new T.Mesh(gGeo,groundM);ground.position.set(X(GX0+GW/2),0,Z(GY0+GH/2));scene.add(ground);

  /* ---------- вода ---------- */
  const WY0=200,WH=320,wC=makeCanvas(1024,512),wg=wC.getContext('2d');
  const wy=y=>(y-WY0)/WH*512,wx=x=>(x-GX0)/GW*1024;
  gr=wg.createLinearGradient(0,0,0,512);gr.addColorStop(0,'#9ea2ba');gr.addColorStop(.3,'#b9bacd');gr.addColorStop(.6,'#c3c3d3');gr.addColorStop(1,'#8f93a8');
  wg.fillStyle=gr;wg.fillRect(0,0,1024,512);
  for(let x=-400;x<1680;x+=5){const k=x<640?smooth(1-x/640):.2;wg.fillStyle=rgba(x<640?'#4b6650':'#7d8f92',.14);wg.fillRect(wx(x),wy(farShore(x)),3,(10+60*k)*(.6+R()*.5));}
  for(let i=0;i<120;i++)wash(wg,R()*1024,R()*512,30+R()*90,2+R()*3,R()<.7?'#eeeaf1':'#7c809a',.2,R,2,false);
  // глубина: середина реки темнее, у берегов светлее
  for(let x=-400;x<1680;x+=4){const y1=wy(farShore(x)),y2=wy(nearShore(x));if(y2<=y1)continue;
    const dgr=wg.createLinearGradient(0,y1,0,y2);dgr.addColorStop(0,'rgba(40,52,70,0)');dgr.addColorStop(.18,'rgba(40,52,70,.18)');dgr.addColorStop(.55,'rgba(34,44,66,.42)');dgr.addColorStop(.85,'rgba(40,52,70,.2)');dgr.addColorStop(1,'rgba(40,52,70,0)');
    wg.fillStyle=dgr;wg.fillRect(wx(x),y1,Math.ceil(4/GW*1024)+1,y2-y1);}
  for(let i=0;i<60;i++){const x=-400+R()*2080,y=lerp(farShore(x),nearShore(x),.3+R()*.4);wash(wg,wx(x),wy(y),20+R()*60,1.5+R()*2,'#f4f0f6',.18,R,1,false);}
  const WL=-.45;
  const envT=new T.CanvasTexture(skyC);envT.mapping=T.EquirectangularReflectionMapping;envT.colorSpace=T.SRGBColorSpace;
  const waterM=new T.MeshPhongMaterial({map:tex(wC),transparent:true,opacity:.86,shininess:35,specular:0x50566a,envMap:envT,combine:T.MixOperation,reflectivity:.42});
  const wGeo=new T.PlaneGeometry(GW/S3,WH/S3*ZK,140,34);wGeo.rotateX(-Math.PI/2);
  const wBase=wGeo.attributes.position.array.slice();
  // дно реки
  const bedC=makeCanvas(256,256),bdg=bedC.getContext('2d');bdg.fillStyle='#2c3634';bdg.fillRect(0,0,256,256);
  for(let i=0;i<80;i++)wash(bdg,R()*256,R()*256,10+R()*40,6+R()*20,pick(R,['#3a4640','#24302e','#46503e']),.35,R,1,false);
  const bedT=tex(bedC,true);bedT.repeat.set(30,6);
  const bed=new T.Mesh(new T.PlaneGeometry(GW/S3,WH/S3*ZK).rotateX(-Math.PI/2),new T.MeshLambertMaterial({map:bedT}));
  bed.position.set(X(GX0+GW/2),-2.6,Z(WY0+WH/2));scene.add(bed);
  // подводные откосы берегов
  const mudC=makeCanvas(256,128),mg=mudC.getContext('2d');
  gr=mg.createLinearGradient(0,0,0,128);gr.addColorStop(0,'#a8966e');gr.addColorStop(.25,'#7a7052');gr.addColorStop(.6,'#4a5040');gr.addColorStop(1,'#26302c');
  mg.fillStyle=gr;mg.fillRect(0,0,256,128);
  for(let i=0;i<90;i++)wash(mg,R()*256,R()*128,6+R()*20,2+R()*6,pick(R,['#5a5a42','#8a7a58','#3a4434','#6d8a47']),.3,R,1,false);
  const mudT=tex(mudC,true);
  function slope(shoreF,dir){
    const pos=[],uv=[],idx=[];let n=0;
    for(let x=GX0-10;x<=GX0+GW+10;x+=8){
      const z=Z(shoreF(x));pos.push(X(x),.02,z, X(x),-2.65,z+dir*3.1);uv.push(x/160,1, x/160,0);
      if(n>0){const a=(n-1)*2;idx.push(a,a+1,a+2, a+1,a+3,a+2);}n++;
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
    scene.add(new T.Mesh(geo,new T.MeshLambertMaterial({map:mudT,side:T.DoubleSide})));
  }
  slope(x=>nearShore(x)-1,-1);slope(x=>farShore(x)+1,1);
  const water=new T.Mesh(wGeo,waterM);water.position.set(X(GX0+GW/2),WL,Z(WY0+WH/2));water.renderOrder=2;scene.add(water);
  const shC=makeCanvas(512,512),shg=shC.getContext('2d');
  for(let i=0;i<260;i++){const x=R()*512,y=R()*512,l=10+R()*50;shg.strokeStyle=`rgba(248,246,252,${.25+R()*.4})`;shg.lineWidth=1+R()*1.5;shg.beginPath();shg.moveTo(x,y);shg.lineTo(x+l,y);shg.stroke();}
  const shT=tex(shC,true);shT.repeat.set(8,3);
  const shM=new T.MeshBasicMaterial({map:shT,transparent:true,opacity:.45,depthWrite:false});
  const shim=new T.Mesh(wGeo.clone(),shM);shim.position.copy(water.position);shim.position.y=WL+.05;shim.renderOrder=3;scene.add(shim);

  /* ---------- спрайты: деревья, кусты ---------- */
  function addSprite(cvs,ox,oy,x,y,ds){
    const m=new T.SpriteMaterial({map:tex(cvs),alphaTest:.08});
    const s=new T.Sprite(m),w=cvs.width,h=cvs.height,k=1/(ds*HS);
    s.scale.set(w*k,h*k,1);s.center.set(ox/w,(h-oy)/h);s.position.set(X(x),0,Z(y));scene.add(s);
    tint.push({m,x:s.position.x,z:s.position.z});return s;
  }
  for(const t of trees)t.s3=addSprite(t.spr.cv,t.spr.ox,t.spr.oy,t.x,t.y,depthScale(t.y));
  const RD=mulberry32(303);
  const deco=(x,y,h)=>{const r=RD(),spr=r<.5?makeConifer(h,RD):makeDeciduous(h*.9,RD,r>.82);addSprite(spr.cv,spr.ox,spr.oy,x,y,1);};
  for(let i=0;i<30;i++)deco(-380+RD()*370,470+RD()*420,200+RD()*130);
  for(let i=0;i<30;i++)deco(1290+RD()*370,470+RD()*420,200+RD()*130);
  for(let i=0;i<70;i++){const x=-400+RD()*1040,y=farShore(x)-8-RD()*60;deco(x,y,160+RD()*120*(x<300?1:.6));}
  for(let i=0;i<40;i++){const x=600+RD()*1100,y=farShore(x)-6-RD()*30;deco(x,y,90+RD()*60);}
  for(let i=0;i<18;i++){const x=RD()*1280;if(Math.abs(x-640)<100)continue;const b=makeBush(10+RD()*8,RD);addSprite(b.cv,b.ox,b.oy,x,nearShore(x)+6,1);}

  const tuftTex=[0,1,2].map(v=>{const c=makeCanvas(64,48),q=c.getContext('2d'),RQ=mulberry32(600+v);
    for(let i=0;i<26;i++){const x=10+RQ()*44,h=14+RQ()*30;q.strokeStyle=rgba(pick(RQ,['#4d6a39','#6a8648','#8ea766','#3f5a31','#a2b67c']),.55+RQ()*.3);q.lineWidth=1.4;q.beginPath();q.moveTo(x,48);q.quadraticCurveTo(x+(RQ()-.5)*8,48-h*.6,x+(RQ()-.5)*16,48-h);q.stroke();}
    if(v===2)for(let k=0;k<3;k++){const fx=16+RQ()*32,fy=8+RQ()*14;q.strokeStyle='rgba(90,110,70,.7)';q.beginPath();q.moveTo(fx,48);q.lineTo(fx,fy);q.stroke();for(let j=0;j<8;j++){q.fillStyle='rgba(252,250,242,.95)';q.beginPath();q.arc(fx+(RQ()-.5)*9,fy+(RQ()-.5)*4,1.8,0,7);q.fill();}}
    return tex(c);});
  const RT2=mulberry32(707);
  for(let i=0;i<900;i++){const x=-60+RT2()*1400,y=nearShore(x)+14+RT2()*(760-nearShore(x));if(Math.hypot(x-FIRE.x,(y-FIRE.y)*1.3)<60||Math.abs(x-TENT.x)<70&&y<TENT.y+10&&y>TENT.y-45)continue;
    const m=new T.SpriteMaterial({map:tuftTex[RT2()<.12?2:RT2()<.5?1:0],alphaTest:.1}),sp2=new T.Sprite(m),k=.35+RT2()*.4;sp2.scale.set(k*1.33,k,1);sp2.center.set(.5,0);sp2.position.set(X(x),0,Z(y));scene.add(sp2);tint.push({m,x:sp2.position.x,z:sp2.position.z});}

  /* ---------- брёвна ---------- */
  const barkC=makeCanvas(256,64),bkg=barkC.getContext('2d'),RB=mulberry32(404);
  bkg.fillStyle='#6a4f38';bkg.fillRect(0,0,256,64);
  for(let i=0;i<90;i++)wash(bkg,RB()*256,RB()*64,10+RB()*30,4+RB()*8,pick(RB,['#5a4230','#7a5c42','#4a3626']),.35,RB,1,false);
  bkg.strokeStyle='rgba(40,28,20,.6)';bkg.lineWidth=1.2;for(let i=0;i<90;i++){const x=RB()*256,y=RB()*64;bkg.beginPath();bkg.moveTo(x,y);bkg.lineTo(x+(RB()-.5)*3,y+6+RB()*14);bkg.stroke();}
  for(let i=0;i<14;i++)wash(bkg,RB()*256,RB()*14,8+RB()*14,3+RB()*4,'#6d8a47',.4,RB,1,false);
  const cutC=makeCanvas(64,64),ctg=cutC.getContext('2d');ctg.fillStyle='#cfae80';ctg.fillRect(0,0,64,64);
  ctg.strokeStyle='rgba(138,104,68,.6)';for(let r=6;r<32;r+=5){ctg.beginPath();ctg.arc(32,32,r,0,7);ctg.stroke();}
  const logMats=[new T.MeshLambertMaterial({map:tex(barkC)}),new T.MeshLambertMaterial({map:tex(cutC)}),new T.MeshLambertMaterial({map:tex(cutC)})];
  const up=new T.Vector3(0,1,0);
  function log3(x1,y1,x2,y2,th){
    const a=new T.Vector3(X(x1),0,Z(y1)),b=new T.Vector3(X(x2),0,Z(y2)),r=th/HS*.55,len=a.distanceTo(b);
    const m=new T.Mesh(new T.CylinderGeometry(r,r*1.06,len,14),logMats);
    m.position.copy(a).add(b).multiplyScalar(.5);m.position.y=r*.9;
    m.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize());scene.add(m);
  }
  log3(55,478,105,716,30);log3(1232,474,1198,716,32);
  [[-30,712,330,704,34],[290,716,690,709,36],[650,709,1010,717,34],[960,710,1320,703,36]].forEach(l=>log3(...l));

  /* ---------- палатка ---------- */
  const fabC=makeCanvas(256,256),fbg=fabC.getContext('2d'),RF=mulberry32(505);
  fbg.fillStyle='#cf8d4c';fbg.fillRect(0,0,256,256);
  for(let i=0;i<70;i++)wash(fbg,RF()*256,RF()*256,20+RF()*50,10+RF()*30,pick(RF,['#b8722f','#e2a565','#c47f3c']),.25,RF,1,false);
  fbg.strokeStyle='rgba(110,65,30,.4)';fbg.lineWidth=2;for(let i=1;i<4;i++){fbg.beginPath();fbg.moveTo(0,i*64);fbg.lineTo(256,i*64);fbg.stroke();}
  const tw=7,td=4.6,th=3.6;
  const P=[[-tw/2,0,0],[tw/2,0,0],[0,th,0],[-tw/2,0,-td],[tw/2,0,-td],[0,th,-td]];
  const tris=[[0,1,2],[4,3,5],[0,2,5],[0,5,3],[1,4,5],[1,5,2]];
  const uvs=[[0,0],[1,0],[.5,1],[1,0],[0,0],[.5,1],[0,0],[0,1],[1,1],[0,0],[1,1],[1,0],[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]];
  const pos=[],uv=[];tris.forEach(t=>t.forEach(i=>pos.push(...P[i])));uvs.forEach(u=>uv.push(...u));
  const tGeo=new T.BufferGeometry();tGeo.setAttribute('position',new T.Float32BufferAttribute(pos,3));tGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));tGeo.computeVertexNormals();
  const tent=new T.Group();tent.position.set(X(TENT.x),0,Z(TENT.y));scene.add(tent);
  tent.add(new T.Mesh(tGeo,new T.MeshLambertMaterial({map:tex(fabC),side:T.DoubleSide})));
  const eGeo=new T.BufferGeometry();eGeo.setAttribute('position',new T.Float32BufferAttribute([-1,0,.03,1,0,.03,0,2.4,.03],3));eGeo.computeVertexNormals();
  tent.add(new T.Mesh(eGeo,new T.MeshLambertMaterial({color:0x2e2018,side:T.DoubleSide})));
  const guy=new T.BufferGeometry().setFromPoints([new T.Vector3(0,th,0),new T.Vector3(0,0,2),new T.Vector3(0,th,-td),new T.Vector3(0,0,-td-2)]);
  tent.add(new T.LineSegments(guy,new T.LineBasicMaterial({color:0x5a5046})));

  /* ---------- костёр ---------- */
  const F3=new T.Group();F3.position.set(X(FIRE.x),0,Z(FIRE.y));scene.add(F3);
  const stoneM=new T.MeshLambertMaterial({color:0x8d8a84,flatShading:true});
  for(let i=0;i<11;i++){const a=i/11*Math.PI*2,m=new T.Mesh(new T.DodecahedronGeometry(.22),stoneM);m.position.set(Math.cos(a)*.85,.1,Math.sin(a)*.6);m.scale.set(1+R()*.4,.7+R()*.3,1+R()*.3);m.rotation.set(R()*3,R()*3,R()*3);F3.add(m);}
  const woodM=new T.MeshLambertMaterial({color:0x4e3826}),charM=new T.MeshLambertMaterial({color:0x2a2420});
  for(const a of[.5,-.5,1.6]){const m=new T.Mesh(new T.CylinderGeometry(.07,.08,1.25,8),woodM);m.rotation.z=Math.PI/2;m.rotation.y=a;m.position.y=.12;F3.add(m);}
  const stickM=new T.MeshLambertMaterial({color:0x5a4028});
  for(const sx of[-1.15,1.15]){const m=new T.Mesh(new T.CylinderGeometry(.035,.045,1.15,6),stickM);m.position.set(sx,.57,0);F3.add(m);}
  const bar=new T.Mesh(new T.CylinderGeometry(.03,.03,2.6,6),stickM);bar.rotation.z=Math.PI/2;bar.position.y=1.08;F3.add(bar);
  const flC=makeCanvas(64,128),flg=flC.getContext('2d');
  gr=flg.createRadialGradient(32,96,2,32,84,40);gr.addColorStop(0,'rgba(255,240,180,1)');gr.addColorStop(.35,'rgba(250,180,70,.9)');gr.addColorStop(.7,'rgba(232,110,40,.5)');gr.addColorStop(1,'rgba(200,60,20,0)');
  flg.fillStyle=gr;flg.beginPath();flg.moveTo(32,4);flg.quadraticCurveTo(62,70,50,110);flg.quadraticCurveTo(32,128,14,110);flg.quadraticCurveTo(2,70,32,4);flg.fill();
  const flT=tex(flC),flames=[];
  for(let i=0;i<5;i++){const s=new T.Sprite(new T.SpriteMaterial({map:flT,blending:T.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));s.center.set(.5,.08);F3.add(s);flames.push(s);}
  const glow=new T.Sprite(new T.SpriteMaterial({map:dotT,color:0xff9a50,blending:T.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));glow.position.y=.5;F3.add(glow);
  const fishTex={};
  function getFishTex(sp,k,burnt){const kq=Math.round(k*6),key=sp.id+'_'+kq+(burnt?'b':'');if(!fishTex[key]){const c=makeCanvas(96,48);drawFish(c.getContext('2d'),48,24,80,sp,kq/6,burnt);fishTex[key]=tex(c);}return fishTex[key];}
  const grillS=[];for(let i=0;i<3;i++){const m=new T.SpriteMaterial({alphaTest:.05});const s=new T.Sprite(m);s.scale.set(1.1,.55,1);s.position.set((i-1)*.75,.86,0);s.visible=false;F3.add(s);grillS.push(s);tint.push({m,x:F3.position.x,z:F3.position.z,fireNear:true});}

  /* ---------- герой, удочка, леска, поплавок ---------- */
  const hC=makeCanvas(160,140),hg=hC.getContext('2d'),hT=tex(hC);
  const heroM=new T.SpriteMaterial({map:hT,alphaTest:.05}),heroS=new T.Sprite(heroM);
  heroS.scale.set(3.2,2.8,1);heroS.center.set(.5,8/140);scene.add(heroS);
  const heroTint={m:heroM,x:0,z:0};tint.push(heroTint);
  scene.add(cam);
  const gunG=new T.Group();cam.add(gunG);
  {const wm=new T.MeshLambertMaterial({color:0x6b4428}),mm=new T.MeshLambertMaterial({color:0x34363b});
   const st=new T.Mesh(new T.BoxGeometry(.07,.1,.34),wm);st.position.set(0,-.02,.17);gunG.add(st);
   const rc=new T.Mesh(new T.BoxGeometry(.06,.07,.14),mm);gunG.add(rc);
   for(const dy of[.018,-.018]){const b=new T.Mesh(new T.CylinderGeometry(.016,.016,.62,8),mm);b.rotation.x=Math.PI/2;b.position.set(0,dy+.02,-.36);gunG.add(b);}}
  const muz=new T.Sprite(new T.SpriteMaterial({map:dotT,color:0xffc070,blending:T.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));muz.position.set(0,.02,-.72);muz.scale.setScalar(.35);gunG.add(muz);
  const axeG=new T.Group();cam.add(axeG);
  const ah=new T.Mesh(new T.CylinderGeometry(.025,.03,.75,8),new T.MeshLambertMaterial({color:0x7a5636}));ah.position.y=.3;axeG.add(ah);
  const head=new T.Mesh(new T.BoxGeometry(.05,.13,.24),new T.MeshLambertMaterial({color:0x8d9298}));head.position.set(0,.64,-.08);axeG.add(head);
  const edge=new T.Mesh(new T.BoxGeometry(.052,.16,.03),new T.MeshLambertMaterial({color:0xd8dde2}));edge.position.set(0,.64,-.21);axeG.add(edge);
  const look={yaw:0,pitch:-.1};
  const rod=new T.Mesh(new T.CylinderGeometry(.006,.014,1,6),new T.MeshLambertMaterial({color:0x4a3626}));scene.add(rod);
  const lineG=new T.BufferGeometry().setFromPoints(Array.from({length:24},()=>new T.Vector3()));
  const lineM=new T.LineBasicMaterial({color:0xf4f2ea,transparent:true,opacity:.85});
  const line=new T.Line(lineG,lineM);line.frustumCulled=false;scene.add(line);
  const flo=new T.Group();
  flo.add(new T.Mesh(new T.SphereGeometry(.13,12,8,0,Math.PI*2,0,Math.PI/2),new T.MeshLambertMaterial({color:0xc8402e})));
  flo.add(new T.Mesh(new T.SphereGeometry(.13,12,8,0,Math.PI*2,Math.PI/2,Math.PI/2),new T.MeshLambertMaterial({color:0xf4f1ea})));
  const ant=new T.Mesh(new T.CylinderGeometry(.01,.01,.22,4),new T.MeshLambertMaterial({color:0x2b2b2b}));ant.position.y=.2;flo.add(ant);
  scene.add(flo);
  const aimRing=new T.Mesh(new T.RingGeometry(.75,.9,32).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xfaf8f0,transparent:true,opacity:.8,depthWrite:false}));scene.add(aimRing);
  const aimG=new T.BufferGeometry().setFromPoints(Array.from({length:25},()=>new T.Vector3()));
  const aimM=new T.LineDashedMaterial({color:0xfaf8f0,dashSize:.35,gapSize:.7,transparent:true,opacity:.55});
  const aimLine=new T.Line(aimG,aimM);aimLine.frustumCulled=false;scene.add(aimLine);

  /* ---------- пулы: рябь, пузыри, тени рыб, частицы, дрова ---------- */
  function pool(make){const arr=[];return{get(i){while(arr.length<=i){const o=make();scene.add(o);arr.push(o);}const o=arr[i];o.visible=true;return o;},hide(n){for(let i=n;i<arr.length;i++)arr[i].visible=false;}};}
  const ringGeo=new T.RingGeometry(.9,1,40).rotateX(-Math.PI/2);
  const ripP=pool(()=>new T.Mesh(ringGeo,new T.MeshBasicMaterial({color:0xfafaff,transparent:true,depthWrite:false})));
  const spr=(color,add)=>()=>new T.Sprite(new T.SpriteMaterial({map:dotT,color,transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending}));
  const bubP=pool(spr(0xffffff)),smokeP=pool(spr(0x9696a5)),steamP=pool(spr(0xffffff)),emberP=pool(spr(0xffa050,true)),chipP=pool(spr(0xc8aa78));
  const shC2=makeCanvas(128,64),s2=shC2.getContext('2d');s2.fillStyle='rgb(40,48,62)';s2.beginPath();s2.ellipse(50,32,44,14,0,0,7);s2.fill();s2.beginPath();s2.moveTo(88,32);s2.lineTo(124,14);s2.lineTo(124,50);s2.closePath();s2.fill();
  const shadowT=tex(shC2),shGeo=new T.PlaneGeometry(1,.5).rotateX(-Math.PI/2);
  const shadowP=pool(()=>new T.Mesh(shGeo,new T.MeshBasicMaterial({map:shadowT,transparent:true,depthWrite:false})));
  const wdC=makeCanvas(48,28);drawWoodPiece(wdC.getContext('2d'),22,14,1);const wdT=tex(wdC);
  const woodP=pool(()=>{const m=new T.SpriteMaterial({map:wdT,alphaTest:.05});const s=new T.Sprite(m);s.scale.set(1.1,.64,1);s.center.set(.5,.15);return s;});

  const bC=makeCanvas(360,340),bg3=bC.getContext('2d'),bT=tex(bC);
  const bearM=new T.SpriteMaterial({map:bT,alphaTest:.05,transparent:true}),bearS=new T.Sprite(bearM);bearS.scale.set(9.4,8.85,1);bearS.center.set(.5,12/340);bearS.visible=false;scene.add(bearS);
  const bearTint={m:bearM,x:0,z:0};tint.push(bearTint);
  let tentDone=false,fireDone=false;
  let bearPrev=null,bearFace=1;
  const RN=1600,rainPos=new Float32Array(RN*6),rainSeed=[];
  for(let i=0;i<RN;i++)rainSeed.push({x:(Math.random()-.5)*60,y:Math.random()*22,z:(Math.random()-.5)*60,v:16+Math.random()*8});
  const rainG=new T.BufferGeometry();rainG.setAttribute('position',new T.BufferAttribute(rainPos,3));
  const rainM=new T.LineBasicMaterial({color:0xdde3f0,transparent:true,opacity:0,depthWrite:false});
  const rainL=new T.LineSegments(rainG,rainM);rainL.frustumCulled=false;scene.add(rainL);
  /* ---------- служебное ---------- */
  const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0),v2=new T.Vector2(),hit=new T.Vector3(),tmp=new T.Vector3();
  function project(x,y,h){tmp.set(X(x),h,Z(y)).project(cam);return{x:(tmp.x+1)/2*W,y:(1-tmp.y)/2*H};}
  const camPos=new T.Vector3(),camLook=new T.Vector3();let camInit=false;
  let lure3=new T.Vector3(),lastFlame=0;
  const white=new T.Color(1,1,1),nightTint=new T.Color('#2a3156'),skyNight=new T.Color('#1a1f3a'),tc=new T.Color();
  function setCyl(m,a,b){const d=b.clone().sub(a),len=d.length();m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(up,d.normalize());m.scale.set(1,len,1);}

  function render3(dt){
    const n=nightK(),fl=1+Math.sin(time*9)*.06+Math.sin(time*23)*.04;
    const hx=X(hero.x),hz=Z(hero.y);
    // камера
    const bob=hero.moving?Math.sin(hero.walk*2)*.035:0;
    const dk=dying?smooth(dying.t/1.1):0;
    cam.position.set(hx+(Math.random()-.5)*shake*.12,lerp(1.65+bob,.28,dk)+(Math.random()-.5)*shake*.1,hz);cam.rotation.order='YXZ';cam.rotation.set(lerp(look.pitch,1.3,dk),look.yaw,dk*.35*hero.face);cam.updateMatrixWorld();
    const cDir=new T.Vector3(),cRight=new T.Vector3(),cUp=new T.Vector3();
    cam.getWorldDirection(cDir);cRight.crossVectors(cDir,up).normalize();cUp.crossVectors(cRight,cDir).normalize();
    // свет и ночь
    hemi.intensity=lerp(1.3,.12,n);sun.intensity=lerp(1.2,.03,n);hemi.color.lerpColors(hemiDay,hemiNight,n);
    scene.fog.color.lerpColors(fogDay,fogNight,n);skyMat.color.lerpColors(white,skyNight,n);
    // дождь и гроза
    const rk=rainK;hemi.intensity*=1-.35*rk;sun.intensity*=1-.7*rk;scene.fog.near=lerp(45,14,rk);scene.fog.far=lerp(190,85,rk);
    scene.fog.color.multiplyScalar(1-.25*rk);skyMat.color.multiplyScalar(1-.35*rk);
    if(flash>0){hemi.intensity+=flash*2.5;skyMat.color.lerp(white,flash*.7);}
    rainL.visible=rk>.02&&!inTent;
    if(rainL.visible){rainM.opacity=.4*rk;const cx=cam.position.x,cz=cam.position.z;
      for(let i=0;i<RN;i++){const d=rainSeed[i];d.y-=d.v*dt;if(d.y<0){d.y=20+Math.random()*4;d.x=(Math.random()-.5)*60;d.z=(Math.random()-.5)*60;}
        const x=cx+d.x,z=cz+d.z,o=i*6;rainPos[o]=x;rainPos[o+1]=d.y;rainPos[o+2]=z;rainPos[o+3]=x+.06;rainPos[o+4]=d.y+.55;rainPos[o+5]=z;}
      rainG.attributes.position.needsUpdate=true;}
    starM.opacity=n*.9*(1-rainK);moon.material.opacity=n*.95*(1-rainK);
    const fk=fuel/100;
    fireLight.intensity=fuel>0?(2+n*16)*(.35+.65*fk)*fl:0;fireLight.distance=14+fuel*.2;
    shM.opacity=.4*(1-n*.8);waterM.reflectivity=.42*Math.pow(1-n,2);waterM.color.setScalar(1-n*.35);shT.offset.x=(shT.offset.x+dt*.006)%1;
    {const pa=wGeo.attributes.position,arr=pa.array;for(let i=0;i<arr.length;i+=3){const x=wBase[i],z=wBase[i+2];
      arr[i+1]=.035*Math.sin(x*.5+time*1.1)+.025*Math.sin(z*.9-time*1.4)+.012*Math.sin((x+z)*1.7+time*2.1);}
     pa.needsUpdate=true;wGeo.computeVertexNormals();}
    // подкраска спрайтов: ночью темнеют, у костра — тёплый свет
    heroTint.x=hx;heroTint.z=hz;
    const base=tc.copy(white).lerp(nightTint,n),fx=F3.position.x,fz=F3.position.z,fr=8+fuel*.12;
    for(const t of tint){
      let f=0;
      if(fuel>0&&t.z>-900){const d=Math.hypot(t.x-fx,t.z-fz);f=Math.pow(clamp(1-d/fr,0,1),1.5)*n*fl*1.1;if(t.fireNear)f=Math.max(f,n*.6*fk);}
      t.m.color.setRGB(Math.min(1,base.r+f),Math.min(1,base.g+f*.62),Math.min(1,base.b+f*.32));
    }
    // деревья качаются от топора
    for(const t of trees)if(t.s3){t.s3.position.x=X(t.x)+(t.shake>0?Math.sin(time*70)*.12*t.shake/.3:0);
      if(t.gone){t.s3.visible=t.fade>0;t.s3.material.opacity=t.fade;t.s3.material.transparent=true;t.s3.material.alphaTest=.01;t.s3.material.needsUpdate=true;continue;}
      const front=t.s3.position.z>hz+.4&&Math.abs(t.s3.position.x-hx)<t.s3.scale.x*.45&&t.s3.position.z-hz<14;
      const m=t.s3.material,want=front?.3:1;m.opacity+=(want-m.opacity)*Math.min(1,dt*8);const tr=m.opacity<.99;if(tr!==m.transparent){m.transparent=tr;m.alphaTest=tr?.01:.08;m.needsUpdate=true;}}
    // медведь
    bearS.visible=!!bear||!!bearCorpse;
    if(!bear&&bearCorpse){const c=bearCorpse;bearS.position.set(X(c.x),0,Z(c.y));bearTint.x=bearS.position.x;bearTint.z=bearS.position.z;
      bg3.clearRect(0,0,360,340);bg3.save();bg3.translate(180,328);bg3.scale(1,.55);drawBear(bg3,0,0,1.6,bearFace,0,0,false,time,false,true);bg3.restore();bT.needsUpdate=true;
      bearM.opacity=clamp((5-c.t)/1.5,0,1);}else{bearM.opacity=1;}
    if(bear){bearS.position.set(X(bear.x),0,Z(bear.y));bearTint.x=bearS.position.x;bearTint.z=bearS.position.z;
      const bx=X(bear.x),bz=Z(bear.y);
      if(bearPrev){const vx=bx-bearPrev.x,vz=bz-bearPrev.z,dot=vx*cRight.x+vz*cRight.z;
        if(Math.abs(dot)>.002)bearFace=dot>0?1:-1;else if(Math.hypot(vx,vz)<1e-4){const d2=(hx-bx)*cRight.x+(hz-bz)*cRight.z;if(Math.abs(d2)>.3)bearFace=d2>0?1:-1;}}
      bearPrev={x:bx,z:bz};
      bg3.clearRect(0,0,360,340);drawBear(bg3,180,328,1.6,bearFace,bear.walk,bear.rear,bear.roar,time,bear.phase==='toHero');bT.needsUpdate=true;
      if(['roarHero','eat'].includes(bear.phase)){const want=Math.atan2(-(X(bear.x)-hx),-(Z(bear.y)-hz));let d=want-look.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));look.yaw+=d*Math.min(1,dt*4);look.pitch+=(0.2-look.pitch)*Math.min(1,dt*3);}}
    if(tentBroken&&!tentDone){tentDone=true;tent.scale.y=.22;tent.rotation.z=.12;tent.rotation.y=.25;tent.position.y=-.05;}
    if(!fireBroken&&fireDone){fireDone=false;F3.children.forEach(c=>{if(c.userData.p0){c.position.copy(c.userData.p0);c.rotation.copy(c.userData.r0);}});}
    if(fireBroken&&!fireDone){fireDone=true;F3.children.forEach((c,i)=>{if(c.isMesh){c.userData.p0=c.userData.p0||c.position.clone();c.userData.r0=c.userData.r0||c.rotation.clone();c.position.x*=2.2+Math.random();c.position.z*=2.2+Math.random();c.rotation.z+=Math.random()*1.4;c.position.y=Math.min(c.position.y,.1);}});glow.visible=false;}
    // костёр
    flames.forEach((s,i)=>{const ph=time*8+i*1.7,on=fuel>0;s.visible=on;if(!on)return;const sc=.35+.65*fk;
      s.position.set((i-2)*.13*sc+Math.sin(ph)*.04,.05,(i%2)*.05);s.scale.set((.5+.15*Math.sin(ph*1.3))*sc*(1-Math.abs(i-2)*.15),(1.1+.35*Math.sin(ph*1.7))*sc*(1-Math.abs(i-2)*.18),1);});
    glow.visible=fuel>0&&!fireBroken;glow.scale.setScalar((2.2+fk*2.5)*fl);glow.material.opacity=.25+n*.35;
    grill.forEach((gi,i)=>{const s=grillS[i];s.visible=true;const p=gi.t/gi.cookT,kk=gi.st==='raw'?smooth((p-.5)/.5)*.7:1;const t=getFishTex(gi.item.sp,kk,gi.st==='burnt');if(s.material.map!==t){s.material.map=t;s.material.needsUpdate=true;}});
    for(let i=grill.length;i<3;i++)grillS[i].visible=false;
    // герой
    heroS.visible=false;
    axeG.visible=hero.tool==='axe'&&!inTent&&!dying;
    gunG.visible=hero.tool==='gun'&&!inTent&&!dying;
    if(gunG.visible){gunG.scale.setScalar(.75);gunG.position.set(.24,-.27+bob*.5,-.62+hero.recoil*.3);gunG.rotation.set(hero.recoil*.6,0,0);muz.visible=muzzle>0;}
    if(axeG.visible){let a=-.25;if(hero.swing>0){const kk=1-hero.swing/.32;a=kk<.35?lerp(-.25,.9,kk/.35):lerp(.9,-1.3,smooth((kk-.35)/.65));}axeG.rotation.set(a,0,-.15);axeG.position.set(.42,-.42+bob*.5,-.75);}
    // удочка и поплавок
    const rodOn=hero.tool==='rod'&&!inTent&&!dying;rod.visible=line.visible=flo.visible=rodOn;
    if(rodOn){
      const hand=cam.position.clone().addScaledVector(cRight,.32).addScaledVector(cUp,-.4).addScaledVector(cDir,.7);
      const toward=(tx,ty)=>{const d=new T.Vector3(X(tx)-hx,0,Z(ty)-hz);if(d.lengthSq()<1e-4)d.set(cDir.x,0,cDir.z);return d.normalize();};
      const idleTip=hand.clone().addScaledVector(cDir,1.1).addScaledVector(cUp,.55).addScaledVector(cRight,.12);
      const backTip=hand.clone().addScaledVector(cUp,1.05).addScaledVector(cDir,.1).addScaledVector(cRight,.2);
      let tip;
      if(state==='aiming')tip=backTip;
      else if(state==='casting'){const kk=smooth(cast.t/.2),fw=hand.clone().add(toward(cast.ex,cast.ey).multiplyScalar(1.2)).add(new T.Vector3(0,.65,0));tip=backTip.clone().lerp(fw,kk);}
      else if(isLineOut()){tip=hand.clone().add(toward(lure.x,lure.y).multiplyScalar(1.2)).add(new T.Vector3(0,.65,0));if(state==='fight'){const pull=fight.inZone?.35:.15;tip.add(toward(lure.x,lure.y).multiplyScalar(pull));tip.y-=pull;}}
      else tip=idleTip;
      setCyl(rod,hand.clone().sub(tip.clone().sub(hand).multiplyScalar(.15)),tip);
      // позиция поплавка в 3D
      let sag=.6;
      if(state==='idle'||state==='aiming'){lure3.copy(tip).add(new T.Vector3(Math.sin(time*2)*.02,-.35,0));sag=0;}
      else if(state==='casting'){
        if(!cast.s3)cast.s3=tip.clone();
        const kk=Math.min(1,cast.t/cast.dur),end=new T.Vector3(X(cast.ex),inWater(cast.ex,cast.ey)?WL+.1:.05,Z(cast.ey)),d3=cast.s3.distanceTo(end);
        lure3.copy(cast.s3).lerp(end,kk);lure3.y+=(1+d3*.22)*4*kk*(1-kk);sag=.1;
      }else if(state==='reeling'){
        if(!reel.s3)reel.s3=lure3.clone();
        const kk=reel.t>reel.delay?Math.min(1,(reel.t-reel.delay)/.35):0,end=tip.clone().add(new T.Vector3(0,-.45,0));
        lure3.copy(reel.s3).lerp(end,kk);lure3.y+=Math.sin(kk*Math.PI)*.8;sag=.1;
      }else{const o=floatOffset();lure3.set(X(lure.x+o.dx),WL+.12-o.sub*.14+o.dy*.01,Z(lure.y));if(state==='fight')sag=fight.inZone?.02:.2;}
      flo.position.copy(lure3);flo.scale.setScalar(state==='idle'||state==='aiming'||(state==='reeling'&&reel.t>reel.delay+.3)?.3:1.3);
      const pts=lineG.attributes.position;
      for(let i=0;i<24;i++){const t=i/23;const p=tip.clone().lerp(lure3,t);p.y-=sag*4*t*(1-t);pts.setXYZ(i,p.x,p.y+(i===23?.1:0),p.z);}
      pts.needsUpdate=true;
      // прицел
      const aim=state==='aiming'&&!inTent;aimRing.visible=aimLine.visible=aim;
      if(aim){const t=aimTarget(),wtr=inWater(t.x,t.y),end=new T.Vector3(X(t.x),wtr?WL+.12:.03,Z(t.y)),d3=tip.distanceTo(end),c=wtr?0xfaf8f0:0xd05040;
        aimRing.position.copy(end);aimRing.material.color.set(c);aimM.color.set(c);
        const ap=aimG.attributes.position;for(let i=0;i<25;i++){const kk=i/24,p=tip.clone().lerp(end,kk);p.y+=(1+d3*.22)*4*kk*(1-kk);ap.setXYZ(i,p.x,p.y,p.z);}
        ap.needsUpdate=true;aimLine.computeLineDistances();}
    }else{aimRing.visible=aimLine.visible=false;}
    // вода: рябь, пузыри, тени рыб
    ripples.forEach((r,i)=>{const m=ripP.get(i);m.position.set(X(r.x),WL+.08,Z(r.y));m.renderOrder=4;m.scale.setScalar(Math.max(.01,r.r/S3*1.4));m.material.opacity=r.a*(1-r.r/r.max)*(1-n*.6);});ripP.hide(ripples.length);
    bubbles.forEach((b,i)=>{const s=bubP.get(i),kk=b.t/b.life;s.position.set(X(b.x),WL+.12+kk*.08,Z(b.y));s.renderOrder=4;s.scale.setScalar(b.r*.07*(1+kk*.6));s.material.opacity=.8*(1-kk)*(1-n*.5);});bubP.hide(bubbles.length);
    const fishes=leaving.slice();if(fish)fishes.push(fish);
    fishes.forEach((f,i)=>{const m=shadowP.get(i),L=(16+Math.min(f.weight,3)*9)/S3*1.8;m.position.set(X(f.x),WL-.4,Z(f.y));m.scale.set(L,1,L);m.renderOrder=1;
      m.rotation.y=Math.atan2(-Math.sin(f.ang)*ZK,Math.cos(f.ang))+Math.PI;m.material.opacity=.35*(f.a??1)*(1-n*.5);});shadowP.hide(fishes.length);
    // частицы
    const fireP=(p,pool,i,size,op)=>{const s=pool.get(i);s.position.set(X(FIRE.x)+(p.x-FIRE.x)/HS,(FIRE.y-p.y)/HS,Z(FIRE.y));s.scale.setScalar(size);s.material.opacity=op;};
    smoke.forEach((s,i)=>{fireP(s,smokeP,i,s.r/HS*2.4,s.a*(1-n*.5));smokeP.get(i).material.color.set(s.dark?0x322d2d:0x9696a5);});smokeP.hide(smoke.length);
    steam.forEach((s,i)=>fireP(s,steamP,i,s.r/HS*2.4,s.a));steamP.hide(steam.length);
    embers.forEach((e,i)=>fireP(e,emberP,i,.12,1-e.t/e.life));emberP.hide(embers.length);
    chips.forEach((c,i)=>{const s=chipP.get(i);s.position.set(X(c.x),(c.gy-c.y)/HS,Z(c.gy)+.3);s.scale.setScalar(.12);s.material.opacity=1-c.t/c.life;});chipP.hide(chips.length);
    woods.forEach((w,i)=>{const s=woodP.get(i);s.position.set(X(w.x),w.z/HS,Z(w.y));s.material.color.copy(base);});woodP.hide(woods.length);
    renderer.render(scene,cam);
    // 2D-слой поверх: мини-игра, палатка, голод
    ctx.clearRect(0,0,W,H);
    if(warmth<=0&&running()){const a=.18+.12*Math.sin(time*4);const vg=ctx.createRadialGradient(W/2,H/2,H*.35,W/2,H/2,H*.9);vg.addColorStop(0,'rgba(120,20,10,0)');vg.addColorStop(1,`rgba(120,20,10,${a})`);ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);}
    if(!inTent&&running()){
      if(locked()){if(state!=='fight'){ctx.strokeStyle='rgba(250,246,236,.8)';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(W/2,H/2,4,0,7);ctx.stroke();}}
    }
    if(state==='fight')drawMinigame(ctx);
    if(inTent)drawTentInterior(ctx);
    if(!inTent)bearVignette(ctx);
    if(flash>0&&!inTent){ctx.fillStyle=`rgba(235,240,255,${flash*.4})`;ctx.fillRect(0,0,W,H);}
    if(fadeK>0){ctx.fillStyle=`rgba(8,6,6,${fadeK})`;ctx.fillRect(0,0,W,H);}
  }
  return{
    render:render3,
    look,
    aimPoint(){
      const p=this.pick(W/2,H/2),f={x:-Math.sin(look.yaw)*S3,y:-Math.cos(look.yaw)*S3/ZK};
      if(p&&Math.hypot(p.x-hero.x,p.y-hero.y)<MAX_CAST+200)return p;
      const l=Math.hypot(f.x,f.y);return{x:hero.x+f.x/l*MAX_CAST*1.2,y:hero.y+f.y/l*MAX_CAST*1.2};
    },
    aimBear(){
      if(!bear)return false;const bx=X(bear.x),bz=Z(bear.y),by=bear.rear>.5?2.4:1.3;
      const v=new T.Vector3(bx-cam.position.x,by-cam.position.y,bz-cam.position.z),d=v.length();if(d>48)return false;
      const dir=new T.Vector3();cam.getWorldDirection(dir);const ang=dir.angleTo(v);return ang<Math.atan((bear.rear>.5?1.6:1.4)/d)+.02;
    },
    pick(sx,sy){v2.set(sx/W*2-1,-(sy/H)*2+1);ray.setFromCamera(v2,cam);if(!ray.ray.intersectPlane(plane,hit))return null;return{x:fX(hit.x),y:fZ(hit.z)};},
    heroScreen(){return{x:W/2,top:H/2+110};}
  };
}

/* ================= ввод ================= */
function updMouse(e){const r=cv.getBoundingClientRect();mouse.sx=(e.clientX-r.left)/r.width*W;mouse.sy=(e.clientY-r.top)/r.height*H;syncMouse();}
function syncMouse(){if(MODE==='3d'&&G3){const p=G3.aimPoint();mouse.x=p.x;mouse.y=p.y;}else{mouse.x=mouse.sx;mouse.y=mouse.sy;}}
const locked=()=>document.pointerLockElement===cv;
function pressAction(fromKey){
  mouse.down=true;
  if(!running())return;
  if(inTent){if(!axeTaken&&(fromKey||Math.hypot(mouse.sx-1050,mouse.sy-520)<90))takeAxe();else if(!gunTaken&&(fromKey||Math.hypot(mouse.sx-330,mouse.sy-615)<120))takeGun();return;}
  if(MODE==='3d'&&!locked()&&!fromKey&&!lockFailed){mouse.down=false;tryLock();return;}
  if(hero.tool==='axe'){chop();return;}
  if(hero.tool==='gun'){if(bear&&bear.phase==='eat')return;shoot();return;}
  switch(state){
    case'idle':state='aiming';break;
    case'waiting':startReel();break;
    case'approach':case'nibble':toast('Рано подсёк — рыбу спугнул');fishLeaves();SFX.splash(lure.x,.5);startReel();break;
    case'bite':hook();break;
  }
}
function releaseAction(){mouse.down=false;if(state==='aiming'&&running())doCast();}
cv.addEventListener('pointerdown',e=>{if(e.button!==0)return;updMouse(e);pressAction(false);});
window.addEventListener('pointerup',e=>{if(e.button!==0||keys.KeyL)return;releaseAction();});
// L — то же, что левая кнопка мыши
window.addEventListener('keydown',e=>{if(e.code==='KeyL'&&!e.repeat)pressAction(true);});
window.addEventListener('keyup',e=>{if(e.code==='KeyL')releaseAction();});
window.addEventListener('pointermove',updMouse);
document.addEventListener('mousemove',e=>{if(MODE==='3d'&&G3&&locked()){G3.look.yaw-=e.movementX*.0023;G3.look.pitch=clamp(G3.look.pitch-e.movementY*.0023,-1.25,.95);}});
let quietUnlock=false,lockFailed=false;
// если окно (например, предпросмотр) не даёт захватить мышь — ЛКМ всё равно работает, а смотреть можно стрелками
function lockFail(){if(lockFailed)return;lockFailed=true;toast('Захват мыши здесь недоступен: ЛКМ работает, осматриваться — стрелками',4000);}
function tryLock(){try{const r=cv.requestPointerLock();if(r&&r.catch)r.catch(lockFail);}catch(e){lockFail();}}
document.addEventListener('pointerlockerror',lockFail);
function releaseLock(){if(locked()){quietUnlock=true;document.exitPointerLock();}}
document.addEventListener('pointerlockchange',()=>{if(!locked()){mouse.down=false;if(state==='aiming')state='idle';if(!quietUnlock&&MODE==='3d'&&running()&&!inTent)pauseGame();quietUnlock=false;}});
function pauseGame(){if(!started||dead||won||paused)return;releaseLock();mouse.down=false;if(state==='aiming')state='idle';paused=true;$('introT').textContent='Пауза';$('introText').style.display='block';$('introPanel').classList.remove('bare');$('intro').style.display='flex';}
function resumeGame(){$('intro').style.display='none';paused=false;if(MODE==='3d'&&!inTent&&!lockFailed)tryLock();}
function restartGame(m){const u=new URL(location.href);u.searchParams.set('mode',m);location.href=u.toString();}
document.querySelectorAll('.restart').forEach(b=>b.addEventListener('click',()=>restartGame(b.dataset.m)));
cv.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('keydown',e=>{
  keys[e.code]=true;
  if(e.code==='KeyE'&&!e.repeat)interact();
  if(e.code==='KeyM'&&!e.repeat)toggleMute();
  const dg=/^Digit([1-5])$/.exec(e.code);if(dg&&!e.repeat)selectSlot(+dg[1]-1);
  if(e.code==='Escape'&&!e.repeat&&started&&!dead&&!won){if(paused)resumeGame();else pauseGame();}
  if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();
});
window.addEventListener('keyup',e=>{keys[e.code]=false;});
window.addEventListener('blur',()=>{for(const k in keys)keys[k]=false;mouse.down=false;});
function toggleMute(){AU.on=!AU.on;if(AU.master)AU.master.gain.value=AU.on?.9:0;$('muteBtn').style.opacity=AU.on?1:.45;}
$('muteBtn').addEventListener('click',toggleMute);
function begin(){$('game').classList.remove('menu');if(!fireHist.length)for(let i=0;i<120;i++)fireHist.push(fuel);$('intro').style.display='none';$('modes').style.display='none';$('pauseBtns').style.display='flex';started=true;paused=false;}
$('start2d').addEventListener('click',()=>{auInit();MODE='2d';begin();});
$('start3d').addEventListener('click',async()=>{
  auInit();$('loading').style.display='block';
  try{const THREE=await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');G3=init3D(THREE);MODE='3d';}
  catch(err){console.error(err);MODE='2d';toast('Не удалось загрузить 3D — запускаю 2D',3500);}
  $('loading').style.display='none';begin();
});
$('startBtn').addEventListener('click',resumeGame);
$('helpBtn').addEventListener('click',pauseGame);
// автозапуск после «Начать заново»
{const qm=new URLSearchParams(location.search).get('mode');
 if(qm==='2d'||qm==='3d'){const kick=()=>{auInit();window.removeEventListener('pointerdown',kick);window.removeEventListener('keydown',kick);};
   window.addEventListener('pointerdown',kick);window.addEventListener('keydown',kick);
   setTimeout(()=>$('start'+qm).click(),50);}}
function fit(){const k=Math.min(innerWidth/W,innerHeight/H);$('game').style.transform=`scale(${k})`;}
window.addEventListener('resize',fit);

/* ================= старт ================= */
buildWorld();
tentSpr=makeTent(mulberry32(5));stonesSpr=makeStones(mulberry32(6));tentIn=makeTentInside(mulberry32(8));
{const R=mulberry32(11);for(let i=0;i<170;i++){const x=R()*W,y=lerp(farShore(x)+8,nearShore(x)-8,R()),s=depthScale(y);shimmer.push({x,y,len:(10+R()*45)*s,ph:R()*7,w:.8+R()*1.2,dark:R()<.25});}}
renderInv();fit();
let last=performance.now();
const tentBgG=$('tentBg').getContext('2d');
{const wake=()=>{auInit();if(AU.ctx&&AU.ctx.state==='running'){['pointerdown','keydown','touchstart'].forEach(ev=>window.removeEventListener(ev,wake,true));}};
 ['pointerdown','keydown','touchstart'].forEach(ev=>window.addEventListener(ev,wake,true));
 try{auInit();}catch(e){}}
function frame(now){const dt=Math.min(.05,(now-last)/1000);last=now;time+=dt;if($('intro').style.display!=='none')drawTentBg(tentBgG,false);if(MODE==='3d'&&G3)syncMouse();update(dt);if(MODE==='3d'&&G3)G3.render(dt);else render();requestAnimationFrame(frame);}
requestAnimationFrame(frame);
