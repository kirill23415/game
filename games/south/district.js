import {T,pi,V,group,face,flat,lit,texture,rgb,mesh,box,rod,batch,bake} from './shape.js';
import {houses,xs,zs,rng} from './world.js';

const random=rng(207);
const cyan=0x00e8ff,rose=0xff1060,amber=0xff8422,ice=0x80ebff,purple=0x8139ff;
const lights=[cyan,rose,amber,ice,purple];
const led=(c,intensity=2.65)=>flat(rgb(c).multiplyScalar(intensity));
const ink=0x151729;
const signWords=[['ЛУНА','#ff2264','MOTEL'],['РАДИО','#20f1ff','97.4 FM'],['ПОРТ','#ff8124','DOCK 8'],['РИТМ','#16fdff','AUDIO'],['КЛУБ','#ff1b77','CORAL'],['ОТЕЛЬ','#ffa02c','HOTEL'],['ТАКСИ','#ffe549','24 H'],['ВОЛНА','#07c3ff','WAVE'],['КИНО','#ff429c','FILM'],['СЕТЬ','#80ffe3','LINK']];
function lightbox([word,color,foot],index){
 const map=texture(192,768,(c,w,h)=>{c.scale(.75,.75);w=256;h=1024;
  c.fillStyle='#06081a';c.fillRect(0,0,w,h);c.strokeStyle=color;c.lineWidth=5;c.strokeRect(10,10,w-20,h-20);
  c.fillStyle=color;c.font='900 39px Arial';c.textBaseline='middle';c.textAlign='center';
  c.fillRect(18,17,220,66);c.fillStyle='#160d26';c.fillText('SB   /   0'+index,128,54,203);
  const n=word.length;
  for(let j=0;j<n;j++){
   const y=113+(j+.5)*(757/n);
   c.shadowColor=color;c.shadowBlur=0;c.font='900 '+Math.min(188,730/n)+'px Arial';
   c.fillStyle=color;c.fillText(word[j],130,y,180);
   c.shadowBlur=0;c.strokeStyle='#ffedd9';c.lineWidth=1.6;c.strokeText(word[j],130,y,180)
  }
  c.font='bold 47px Arial';c.fillStyle='#fff5cc';c.fillText(foot,128,918,206);
  for(let i=0;i<15;i++){c.fillStyle=color;c.fillRect(26+i*14,961,4+random()*5,29)}
  c.fillStyle='#00000056';for(let y=0;y<h;y+=5)c.fillRect(0,y,w,1)
 });
 return flat(rgb(0xffffff).multiplyScalar(2.5),{map,side:T.DoubleSide})
}
function poster(type){
 const map=texture(1024,512,(c,w,h)=>{
  const t=['#ff206b','#19d7ff','#ff8220','#9a49ff'][type];
  const grad=c.createLinearGradient(0,0,w,h);grad.addColorStop(0,'#07132b');grad.addColorStop(.51,'#130925');grad.addColorStop(1,t);
  c.fillStyle=grad;c.fillRect(0,0,w,h);
  c.strokeStyle=t;
  for(let j=0;j<35;j++){c.lineWidth=1.6;c.beginPath();c.moveTo(0,190+j*12);c.bezierCurveTo(580,120+j*5,500,630-j*18,1024,16+j*7);c.stroke()}
  c.fillStyle='#070c21';c.beginPath();c.arc(760,238,196,0,2*pi);c.fill();
  c.save();c.translate(760,236);c.rotate(-.34);
  c.lineWidth=5;
  for(let i=1;i<=22;i++){c.strokeStyle=i%7?'#7bf9ff':t;c.beginPath();c.ellipse(0,0,178,14+i*6.75,i*.11,0,pi*2);c.stroke()}
  c.restore();
  c.fillStyle=t;c.fillRect(42,52,278,44);c.fillStyle='#14142c';c.font='900 25px Arial';c.fillText('S O L    B A Y   /   0'+(type+1),57,83);
  c.font='italic 900 158px Arial';c.fillStyle='#fff9ed';c.fillText(['CORAL','97.4','LUNA','NOVA'][type],34,270,532);
  c.font='bold 52px Arial';c.fillStyle=t;c.fillText(['К Л У Б','В   Э Ф И Р Е','М О Т Е Л Ь','С И Т И'][type],54,349,510);
  c.fillStyle='#faffee';for(let i=0;i<47;i++)c.fillRect(54+8*i,428,random()*6,32);
  c.fillStyle='#05032259';for(let j=0;j<511;j+=4)c.fillRect(0,j,w,1)
 });
 return flat(rgb(0xffffff).multiplyScalar(1.68),{map})
}
// A translucent animated light sculpture. The scales and fin rays are drawn
// once, the wave along the spine travels from head to tail in the vertex shader.
function koi(scene,clock){
 const map=texture(1024,512,c=>{
  c.lineJoin='round';c.lineCap='round';
  function stroke(path,color,w,fill){
   const p=new Path2D(path);if(fill){c.fillStyle=fill;c.fill(p)}
   c.lineWidth=w;c.strokeStyle=color;c.stroke(p)
  }
  const rim='#7fffff',skin=c.createLinearGradient(159,102,330,408);skin.addColorStop(0,'#240d63');skin.addColorStop(.42,'#148db6');skin.addColorStop(1,'#042455');
  for(const [path,anchors] of [
   ['M689 226 Q855 278 999 101 Q988 231 858 292 Q945 367 982 460 Q862 321 680 295 Z',[692,270,993,115,957,450]],
   ['M220 177 Q360 6 587 65 Q477 103 440 173 Z',[284,167,544,65,451,157]],
   ['M422 322 Q533 460 673 411 L547 300 Z',[456,328,645,405,539,309]],
   ['M231 296 Q154 366 197 464 Q359 400 348 290 Z',[259,331,197,447,341,312]]
  ]){
   stroke(path,rim,4,'#104097aa');c.save();c.clip(new Path2D(path));
   const [u,v,x,y,x1,y1]=anchors;
   for(let i=0;i<24;i++){let f=i/23;c.beginPath();c.moveTo(u,v);c.quadraticCurveTo((u+x)*.5,v+f*22,x+(x1-x)*f,y+(y1-y)*f);c.strokeStyle=i%3?'#41ebff':'#ff6894';c.lineWidth=2;c.stroke()}
   c.restore()
  }
  const body='M54 265 Q73 146 281 127 C525 88 588 238 766 245 L770 286 C590 259 508 400 244 366 Q91 363 54 283 L91 267 Z';
  stroke(body,rim,5,skin);c.save();c.clip(new Path2D(body));
  for(let i=0;i<125;i++){
   let u=109+random()*570,v=132+random()*217;
   if(Math.sin(u*.030+v*.017)>.35){
    c.fillStyle='#ff4b52c9';c.beginPath();c.ellipse(u,v,random()*54+12,random()*37+17,-.3,0,pi*2);c.fill()
   }
  }
  for(let i=0;i<28;i++)for(let j=0;j<12;j++){
   const x=278+i*17+(j%2)*9,y=125+j*23;
   stroke('M'+x+' '+y+'q22 10 0 21',i%3?'#a2ffffb8':'#ffe3c7',2)
  }
  c.restore();stroke('M195 163 Q304 285 182 341','#b8ffff',4);
  stroke('M321 289 Q432 297 484 397 Q360 389 302 298Z',rim,4,'#3055a0c4');
  for(let i=0;i<9;i++)stroke('M317 295 Q390 '+(310+i*7)+' 465 387','#94ffff',2);
  stroke('M78 269 Q46 365 159 405 M94 263 Q20 252 26 168 M98 274 Q45 328 13 309',rim,3);
  for(let [r,col] of [[22,'#ff9560'],[15,'#010931'],[6,rim]]){c.fillStyle=col;c.beginPath();c.arc(140,234,r,0,pi*2);c.fill()}
  c.fillStyle='#00113c85';for(let i=0;i<512;i+=5)c.fillRect(0,i,1024,1.6)
 });
 const m=flat(rgb(0xffffff).multiplyScalar(1.92),{map,transparent:true,side:T.DoubleSide,opacity:.83,blending:T.AdditiveBlending,depthWrite:false});
 m.onBeforeCompile=s=>{
  s.uniforms.seconds=clock;s.vertexShader='uniform float seconds;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   transformed.z+=sin(uv.x*6.1-seconds*1.96)*uv.x*uv.x*.22;
   transformed.y+=sin(uv.x*5.3-seconds*1.96)*uv.x*.12;
  `)
 };
 const geo=new T.PlaneGeometry(1,1,44,12),shoal=[];
 for(let [x,y,z,dir,w] of [[450,12.6,239,-.42,24],[445,11,-67,-.5,21],[127,9,54,-1.16,19],[-422,13,-155,1.55,20],[-36,18,46,-.4,27]]){
  const fish=mesh(scene,geo,m,x,y,z,w,w*.5,w*.62);fish.rotation.set(0,dir,-.18);fish.castShadow=false;
  shoal.push({fish,y,x})
 }
 return t=>{clock.value=t;for(const {fish,x,y} of shoal){fish.position.y=y+.56*Math.sin(t*.97+x);fish.rotation.z=-.18+.063*Math.sin(t*1.26)}}
}

function transit(scene,B,L){
 const rail=group(),cars=group(),body=lit(0x373c54),joint=lit(0x0b1422),glass=led(0x64e6ff,1.46),strip=led(rose);
 for(let i=0;i<4;i++){
  const x=i*12.3;
  box(cars,body,x,0,0,11.92,2.67,2.7);box(cars,joint,x,-1.23,0,12,.39,2.83);
  box(cars,joint,x,1.427,0,11.3,.18,2.5);box(cars,joint,x+6,0,0,.56,2.42,2.39);
  for(let j of [-1,1]){
   box(cars,strip,x,-.7,j*1.362,11.8,.095,.064);
   for(let k=-4;k<=4;k++)box(cars,glass,x+k*1.25,.29,j*1.365,1.03,1.03,.048)
  }
 }
 bake(cars);rail.add(cars);
 const trains=[];
 for(let z of [-180,180]){
  B(0x323750,0,12,z,888,1.43,4);
  B(0x080f20,0,11.35,z,888,.53,3.2);
  for(let j of [-1,1])L(j<0?rose:cyan,0,12.1,z+2.03*j,888,.112,.07);
  for(let x of xs)for(let j of [-1,1]){
   B(0x4e5066,x+j*12.6,5.72,z,1.6,11.45,2.5);
   L(ice,x+j*12.6,7,z,1.72,.47,2.54);
   for(let k of [-1,1])B(0x44415a,x+j*12.6+k*1.5,10,z,1.13,4.3,2.5).rotation.z=-k*.73
  }
  const r=rail.clone();scene.add(r);r.position.set(0,14.31,z);trains.push(r)
 }
 return t=>{trains[0].position.x=((t*31+202)%970)-515;trains[1].position.x=471-((t*29+74)%970)}
}

export function districtLights(scene,src,B,L,mats){
 const labels=signWords.map(lightbox),boards=[0,1,2,3].map(poster);
 const fly=transit(scene,B,L),fish=koi(scene,{value:0});
 // Tall service towers, rooftop beacons and vented cladding.
 function tower(x,z,h,w,d,i){
  const tint=lights[i%5],o=box(src,mats[0],x,h/2,z,w,h,d);o.tint=0x83a6df;
  B(0x252e4b,x,h*.68,z,w+.6,1.7,d+.67);
  L(tint,x,h-.39,z,w+.6,.42,d+.64);
  B(0x15192c,x,h+3,z,w*.79,6,d*.82);
  L(tint,x,h+6,z,w*.81,.23,d*.83);
  B(0x415070,x,h+11,z,.28,17,.27);L(rose,x,h+19.6,z,.48,.67,.48);
  for(let j of [-1,1]){
   B(0x16203c,x+j*w*.49,h*.52,z,w*.084,h+1,d*.25);
   L(tint,x+j*w*.483,h*.69,z+d*.51,.42,h*.57,.26);
   L(tint,x+j*w*.539,h*.71,z,.28,h*.48,.54)
  }
 }
 for(let i=0;i<35;i++){
  const z=-388+i*23;
  tower(531+random()*65,z,32+random()*119,18+random()*20,17+random()*8,i);
  if(i%2===0)tower(-385+i*21,-423-random()*31,65+random()*104,31,32,i)
 }
 for(let b of houses){
  const {x,z,w,d,h,face:f,id,sign}=b,X=x+f*(w*.5+1.25),j=z>0?1:-1;
  const col=lights[(id*7)%5];
  if(b.style!=='port'&&((id%4===2&&h<26)||id%9===1)){
   tower(x-f*3,z,42+random()*70,w*.51,d*.58,id)
  }
  if(b.style==='port'){
   for(let j of [-1,1])L(amber,X-.95*f,4,z+j*d*.45,.49,6.7,.17)
  }
  for(let k of [-1,1]){
   const v=z+k*(d*.5-1.94);
   B(0x20223b,X-.54*f,h*.5,v,.89,h,1.65);
   L(col,X-.062*f,h*.55,v,.16,h*.89,.145);
   B(0x25253a,x+k*(w*.5-2),h*.49,z+j*d*.505,.96,h*.98,.49);
   L(id%2===0?ice:col,x+k*(w*.5-2),h*.49,z+j*(d*.5+.38),.096,h*.91,.22)
  }
  if(id%3!==1||sign){
   const height=Math.max(7.5,Math.min(17.8,h*.73)),v=z+j*(d*.5-4.4),u=X+f*1.36;
   const idx=sign?.includes('LUNA')?0:sign?.includes('CORAL')?4:sign?.includes('RADIO')?1:sign?.includes('WAVE')?7:b.style==='port'?2:(id*7+3)%labels.length;
   B(0x171b2d,u,4.9+height/2,v,height*.275,height+.45,.54);
   for(let k of [-1,1]){
    const o=face(src,labels[idx],u,4.9+height/2,v+k*.29,height*.25,height,k<0?pi:0);
    o.rotation.y-=f*k*.045
   }
   for(let a of [6.1,3.97+height])B(0x171d37,X,a,v,2.92,.29,.4)
  }
  if(b.style==='glass'||id%4===3||sign){
   const y=Math.min(h-3,12)+3.4,Z=z+j*(d*.5+.44);
   B(0x13172c,x,y,Z,16.8,8.65,.57);
   face(src,boards[sign?1:(id+2)%4],x,y,Z+.33*j,16,8,j>0?0:pi);
   for(let a of [-1,1])L(col,x+a*8.35,y,Z,.125,8.05,.8)
  }
  if(h>15&&id%3===0){
   B(0x121c37,X,11.78,z,1.1,8.69,15.5);
   face(src,boards[sign?.includes('CORAL')?0:id%4],X+f*.6,11.78,z,15.25,7.55,f*pi/2)
  }
  // Equipment banks, louver strips and small utility pillars at street level.
  if(!sign){
   const z1=z+d*.29;
   B(0x232837,X-.4*f,1.25,z1,1.3,2.5,3.21);
   for(let k=0;k<7;k++)B(0x495473,X+.32*f,.55+k*.18,z1,.23,.079,2.98);
   L(ice,X+.31*f,2.08,z1,.09,.08,2.87)
  }
  if(x===385||id%3===0){
   for(let k of [-1,1]){
    B(0x282f47,X+1.38*f,.72,z+10*k,.37,1.44,.34);
    L(col,X+1.38*f,1.25,z+10*k,.42,.2,.39)
   }
  }
 }
 // Street-edge illuminated bollards and compact suspended lane signs.
 for(let x of xs)for(let z of zs){
  if(z===360)continue;
  for(let j of [-1,1]){
   for(let i=0;i<6;i++){
    const u=x+j*10.3,v=z+17+i*16.8;
    L(j<0?amber:ice,u,.18,v,.14,.057,2.15)
   }
   if((x===420&&j>0)||x===60){
    const u=x+j*11.78,v=z+49;
    B(0x20283b,u,4.86,v,.23,9.72,.27);
    B(0x29314d,u-j*1.96,9.54,v,4.19,.37,.3);
    L(ice,u-j*3.37,9.3,v,1.46,.19,.29);
    L(cyan,u,5.25,v,.26,7.78,.28)
   }
  }
  if(x===420){
   for(let u of [17,44,70,96]){
    const v=z+u;
    B(0x16273a,436,.64,v,.46,1.27,.44);L(cyan,436,1.33,v,.58,.18,.58)
   }
  }
 }
 const drone=group(),hull=lit(0x2d3a4d),light=led(cyan),other=led(rose);
 box(drone,hull,0,0,0,1.31,.39,.79);
 for(let j of [-1,1]){
  box(drone,hull,1.03*j,0,0,.86,.19,1.22);
  box(drone,light,1.03*j,-.12,0,.71,.08,.86);
  box(drone,other,.87*j,.13,.6,.74,.081,.1)
 }
 bake(drone);
 const patrols=[];
 for(let x of xs){
  const d=drone.clone();d.position.set(x,8.3,0);scene.add(d);patrols.push(d)
 }
 return t=>{
  fly(t);fish(t);
  for(let i=0;i<patrols.length;i++){
   const d=patrols[i];d.position.z=391-((t*13+i*142)%790);d.position.y=8.6+Math.sin(t+i)*.48;d.rotation.z=.096*Math.sin(t*1.2+i)
  }
 }
}
