import {huts,scanners,angle,halfAngle} from './east.js';
import {T,group,lit,flat,box,bake,face,texture,mesh,rod,pi} from '../south/shape.js';
import {actor} from './models.js';
import {closed,floors} from './access.js';
const cream=0xffe6b6,gold=0xffae3d,ink=0x142434,teal=0x10616a,aqua=0x67ffe2,wood=0xb46d45,iron=0x46596a,red=0xf95330;
function build(z){
 const root=group(),src=group(),materials=new Map(),jail=z.kind==='jail',roof=z.kind==='roof',upper=z.kind==='upper';
 const mat=(col,bright=false)=>{
  const key=col+(bright?16777216:0);
  if(!materials.has(key))materials.set(key,bright?flat(col):lit(col));return materials.get(key)
 };
 const B=(col,x,y,v,w,h,d,bright=false)=>box(src,mat(col,bright),x,y,v,w,h,d);
 const L=(col,...q)=>B(col,...q,true);
 const rail=(a,b,r=.045,col=gold)=>rod(src,mat(col),a,b,r);
 function sign(x,y,v,w,h,text,col='#ffdc88',yaw=0){
  const t=texture(768,144,(c,W,H)=>{
   c.fillStyle='#0b2130';c.fillRect(0,0,W,H);c.strokeStyle=c.fillStyle=col;c.lineWidth=6;c.strokeRect(6,6,W-12,H-12);
   c.textAlign='center';c.textBaseline='middle';c.font='900 87px Arial';c.fillText(text,W/2,77,W-44)
  });
  face(root,flat(0xffffff,{map:t,side:T.DoubleSide}),x,y,v,w,h,yaw)
 }
 function stripe(x,v,w,y=0){
  for(let i=0;i<w;i++)B(i%2?ink:gold,x-w*.5+i+.5,y+.014,v,.97,.025,.35)
 }
 function plant(x,v){
  B(wood,x,.4,v,.86,.8,.86);B(gold,x,.81,v,.9,.07,.9);
  for(let k=-3;k<=3;k++)rail([x,.75,v],[x+k*.22,2.36-Math.abs(k)*.27,v+Math.cos(k*2)*.33],.14,k%2?0x1f8461:0x195741)
 }
 function lift(v,front){
  const f=front?1:-1;
  B(ink,0,1.68,v,4.36,3.36,.39);
  for(let j of [-1,1]){
   B(0x688c99,j*.85,1.44,v+f*.22,1.66,2.88,.09);
   B(0x436572,j*.85,.23,v+f*.28,1.64,.18,.05);
   B(gold,j*1.79,1.55,v+f*.26,.095,3.1,.18);
   L(aqua,j*1.94,1.57,v+f*.26,.048,3.12,.11)
  }
  L(aqua,0,2.95,v+f*.27,3.42,.06,.12);
  L(gold,2.36,1.23,v+f*.1,.21,.4,.18);
  sign(0,3.37,v+f*.32,3.7,.68,front?'ЛИФТ   ↑   '+floors(z.b):'ЛИФТ   ↓   1','#85ffee',front?0:pi)
 }
 let swing,bars,card,cone;const sweeps=[];
 if(!jail&&!roof){
  const wall=upper?0x416170:teal;
  B(0xd1bd9f,0,-.15,0,14,.3,16);
  for(let j=-6;j<7;j++)B(0x967863,j,.002,0,.018,.005,16);
  for(let j=-7;j<8;j++)B(0x967863,0,.002,j,14,.005,.018);
  B(0x184356,0,.008,upper?3.48:0,3.52,.008,upper?8.99:16);
  B(ink,0,upper?5.6:4.35,0,14.3,.26,16.4);
  for(const j of [-1,1]){
   B(wall,j*7.1,2.75,0,.24,5.5,16);
   B(wall,0,2.75,j*8.09,14,5.5,.2);
   B(gold,j*1.66,.016,upper?3.48:0,.055,.012,upper?9:16);
   for(const n of [-6,-3,0,3,6]){
    B(ink,6.91*j,2.2,n,.18,3,2.5);
    L(n%2?0xf7b361:0xffdb92,6.8*j,2.2,n,.08,2.6,2.15);
    for(let k=0;k<7;k++)B(wood,j*6.7,1.22+k*.34,n,.12,.06,2.26);
    B(wood,j*6.75,2.15,n+1.46,.4,4.3,.18)
   }
   for(let k=-3;k<=3;k++)B(wood,0,upper?5.38:4.15,k*2.4,14,.22,.21);
   L(cream,j*2.25,upper?5.23:3.98,0,.16,.08,16);
   B(ink,0,.28,j*7.94,14,.56,.1);
   for(let k=-6;k<=6;k++)B(wood,k,2.12,j*7.91,.09,4.2,.12)
  }
  if(upper){
   lift(7.61,false);
   for(const j of [-1,1]){
    B(iron,4.6*j,2.7,-4.5,5,5.4,7);
    B(ink,j*4.6,.97,-.94,4.99,1.94,.13);L(gold,j*4.6,1.92,-.85,4.97,.08,.06);
    sign(j*4.6,2.96,-.86,3.28,.97,j===1?'← КРЫША':'ЭТАЖ   '+floors(z.b));
    for(let k=0;k<5;k++)B(ink,1.89*j,.53+k*.18,-1-k,.062,1.05,.062);
    rail([1.89*j,1.04,-1],[1.89*j,2.48,-5],.068);
    for(let k=0;k<5;k++)B(0x747f7e,5*j,1.3,1.4+k*.8,1.16,2.6,.77);
    L(cream,1.76*j,3.13,-7.7,.14,2.5,.19)
   }
   for(let k=0;k<8;k++){
    const y=.18*(k+1);
    B(0x899396,0,y*.5,-1.25-k*.5,4.2,y,.5);
    L(0xffbf58,0,y,-1.015-k*.5,4.18,.025,.058)
   }
   B(iron,0,.72,-6.5,4.2,1.44,3);B(ink,0,2.83,-7.85,2.8,2.82,.19);
   sign(0,4.53,-7.66,3.2,.63,'НА КРЫШУ ↑','#8cffe4');
   const skyline=texture(320,384,(c,w,h)=>{
    const sky=c.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#71bfff');sky.addColorStop(.62,'#fff1d6');sky.addColorStop(1,'#93bed2');
    c.fillStyle=sky;c.fillRect(0,0,w,h);
    c.fillStyle='#fff6bf';c.beginPath();c.arc(214,115,39,0,2*pi);c.fill();
    for(let i=0;i<12;i++){
     const y=182+Math.sin(i*7)*48;c.fillStyle=i%2?'#99b5c7':'#7994aa';c.fillRect(i*28,y,32,h-y);
     c.fillStyle='#ebebd1';for(let j=0;j<8;j++)c.fillRect(i*28+3,y+5+9*j,18,3)
    }
    c.fillStyle='#c2dcec';c.fillRect(0,267,w,117)
   });
   face(root,flat(0xffffff,{map:skyline}),0,2.79,-7.725,2.34,2.65);
   swing=group(root,-1.2,1.44,-7.67);
   box(swing,mat(red),1.2,1.34,0,2.4,2.68,.15);
   box(swing,mat(ink),1.2,1.86,.09,.88,.62,.09);
   box(swing,mat(0x7cede6,true),1.2,1.86,.15,.72,.49,.04);
   box(swing,mat(cream),1.99,1.07,.14,.41,.11,.13)
  }else{
   lift(-7.63,true);
   if(z.b.east)sign(0,2.03,-7.21,3.15,.71,'ВОСТОК  /  152','#ffca73');
   B(ink,0,1.53,7.77,3.33,3.06,.32);
   for(const j of [-1,1]){
    B(teal,j*.77,1.39,7.55,1.47,2.77,.13);
    B(gold,j*.16,1.34,7.45,.07,.66,.12);
    plant(3.62*j,-6.61);
    B(0x203a44,4.76*j,1.99,-7.83,3.91,3.98,.16);
    for(let k=0;k<9;k++){
     let height=1+1.9*Math.sin(k*2.78)**2;
     B(k%2?wood:gold,4.76*j+(k-4)*.38,height/2,-7.69,.23,height,.11)
    }
   }
   sign(0,3.36,7.5,3.46,.71,'ВЫХОД','#94ffe0',pi);
   B(wood,-5.1,.56,-2,2.2,1.12,5);B(ink,-5.1,1.16,-2,2.35,.11,5.22);
   for(let i=0;i<19;i++)B(gold,-3.99,.55,-4.3+i*.255,.056,1.02,.037);
   B(ink,-4.6,1.54,-1,.13,.66,1.13);
   for(let k=-1;k<=1;k++){B(0xaf5337,5,.38,1+k*1.61,1.5,.73,1.58);B(0xdb8750,5.53,.9,1+k*1.61,.37,.9,1.58)}
   plant(-4.8,5);plant(4.8,-5)
  }
 }else if(jail){
  const concrete=0x88959b;
  B(0x566776,0,-.12,0,29,.24,29);
  for(let k=-6;k<=6;k++){
   B(iron,2*k,.006,0,.032,.01,28);B(iron,0,.006,2*k,28,.01,.032)
  }
  for(let j of [-1,1]){
   for(let k=-3;k<=3;k++){
    B(concrete,j*14.2,3.46,k*4,.42,7,3.96);B(concrete,k*4,3.46,j*14.2,3.96,7,.42);
    B(iron,j*13.9,3.46,k*4+2,.32,7,.22);B(iron,k*4+2,3.46,13.9*j,.22,7,.32);
    B(ink,j*14,7.44,k*4,.14,1.34,.14);B(ink,k*4,7.44,14*j,.14,1.34,.14)
   }
   for(let i=0;i<4;i++){
    B(iron,14*j,7.22+i*.25,0,.055,.046,28);B(iron,0,7.22+i*.25,j*14,28,.046,.055)
   }
   B(0x30465b,13.85*j,1.21,0,.28,2.42,28);B(0x30465b,0,1.21,13.85*j,28,2.42,.28);
   L(gold,13.68*j,2.46,0,.12,.1,28);L(gold,0,2.46,13.68*j,28,.1,.12);
   B(iron,j*4,2,11,.24,4.1,6);
   B(ink,j*7.74,1.88,8,12.64,3.76,.16);
   B(concrete,j*7.74,2.18,8,12.57,3.5,.38);
   B(ink,j*7.74,1.09,8,12.62,2.18,.46);
   B(ink,j*1.5,1.74,8,.26,3.45,.58);
   for(let k=-1;k<=1;k++)B(0x8a9fac,j*1.54,1.53+k,8.28,.25,.11,.13);
   B(ink,j*12.98,5.4,-11,1.24,10.8,1.24);B(ink,j*12.98,9.42,-11,4.5,.45,4.5);
   L(cream,j*12.98,10.6,-11,3.45,2.04,3.45);B(ink,j*12.98,11.77,-11,4.3,.38,4.3);
   for(let a of [-1,1])for(let b of [-1,1])B(iron,j*12.98+a*1.64,10.6,-11+b*1.64,.29,2.3,.29);
   B(gold,0,.012,6*j,26,.021,.09)
  }
  B(iron,0,4,11,28,.28,6.44);L(cream,0,3.82,11,2.49,.07,.31);
  B(gold,0,3.57,8,3.24,.91,.48);sign(0,3.53,8.27,2.86,.64,'БЛОК  07');
  B(ink,-3,.4,11.7,1.5,.65,3);B(0x87999a,-3,.86,11.7,1.47,.27,3);B(cream,-3,1.07,12.63,1,.17,.54);
  B(0xa1a699,3,.58,12,1.3,1.16,1.2);B(ink,3,1.17,12,.94,.05,.81);
  bars=group(root,0,0,8);
  for(let j=-4;j<=4;j++)box(bars,mat(ink),j*.305,1.55,0,.07,3.1,.09);
  for(const y of [.13,1.15,2.91])box(bars,mat(iron),0,y,0,2.8,.12,.14);
  box(bars,mat(gold,true),.96,1.25,.14,.52,.69,.19);
  for(const [x,v,w,d] of z.layout.blocks.slice(6,11)){
   B(iron,x,.86,v,w,1.72,d);B(ink,x,1.76,v,w+.13,.15,d+.13);
   for(let j of [-1,1])B(wood,x,.82,v+j*d/2,w-.16,1.45,.09);
   for(let j of [-1,1])B(gold,x+j*w*.36,.86,v,.085,1.76,d+.13)
  }
  B(ink,10,.78,2.1,1.65,1.56,.72);
  sign(10,2.21,2.1,3.36,.73,'ПРОПУСК','#7cfde1');
  card=group(root,10,1.84,2.62);
  box(card,mat(aqua,true),0,0,0,.76,.5,.08);box(card,mat(ink),0,.08,.05,.76,.089,.03);
  B(ink,-10,2.13,-13.42,5.27,4.26,.48);
  for(let j=0;j<12;j++)B(iron,-10,.18+.3*j,-13.14,4.7,.24,.19);
  sign(-10,4.01,-13,4.6,.82,'ВЫХОД   02','#7bffe1');
  sign(0,4.81,-13.79,7.1,1.51,'САН-БРИСА  /  07');
  stripe(-10,-12.79,6);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([0,0,0,-3.77,0,8.2,3.77,0,8.2],3));
  cone=mesh(root,geo,flat(0xff4035,{transparent:true,opacity:.42,side:T.DoubleSide,depthWrite:false}))
 }else{
  const b=z.b,front=3-b.d*.15;
  B(0x81909c,0,.009,0,b.w,.016,b.d);
  for(let i=-3;i<=3;i++){
   B(0x667583,i*4,.021,0,.036,.006,b.d);
   B(0x667583,0,.021,i*4,b.w,.006,.036)
  }
  for(let j of [-1,1]){
   for(let i=-2;i<=2;i++){
    B(iron,i*b.w*.24,.72,j*(b.d/2-.14),.11,.88,.11);
    B(iron,j*(b.w/2-.14),.72,i*b.d*.24,.11,.88,.11)
   }
   B(ink,0,1.13,j*(b.d/2-.14),b.w,.08,.08);
   B(ink,j*(b.w/2-.14),1.13,0,.08,.08,b.d);
   for(let k of [-1,1]){
    B(iron,j*(b.w*.5-.4),.84,k*(b.d*.5-.4),.34,1.68,.34);
    L(red,j*(b.w*.5-.4),1.84,k*(b.d*.5-.4),.23,.32,.23)
   }
  }
  for(let i=0;i<4;i++)for(const j of [-1,1]){
   B(gold,1+i*3,.032,-8+j*.32,1,.018,.19).rotation.y=j*.64
  }
  B(iron,-4,1.53,3,b.w*.34+.04,3.06,b.d*.3+.05);
  B(ink,-4,3.1,3,b.w*.34+.36,.24,b.d*.3+.39);
  B(teal,-4,1.25,front-.09,2.35,2.51,.14);
  L(aqua,-4,2.47,front-.18,2.35,.09,.17);
  sign(-4,2.82,front-.25,2.76,.52,'В ДОМ','#7dffce',pi);
  for(const j of [-1,1]){
   B(iron,0,.21,j*(b.d/2-.11),b.w,.42,.27);
   B(iron,j*(b.w/2-.11),.21,0,.27,.42,b.d);
   B(gold,b.w/2-.39,.73,-8+j*.76,.13,1.46,.13);
   B(red,b.w/2-.66,1.53,-8+j*.76,.71,.14,.14)
  }
  for(let i=0;i<4;i++)B(gold,b.w/2-.38,.18+i*.35,-8,.13,.08,1.64);
  stripe(b.w/2-2.2,-9.44,4,.024);
  sign(b.w/2-.35,2.07,-8,3.45,.73,'СПУСК   ↓','#ffce5e',-pi/2);
  for(const v of [6,9]){
   B(iron,7,.75,v,3,1.5,2);
   for(let j=0;j<13;j++)B(ink,5.7+j*.216,1.52,v,.12,.04,1.72)
  }
  if(b.east){
   for(const [i,hut] of huts.entries()){
    const {x,z:v,face:f}=hut,q=v+2*f;
    B(ink,x,1.67,v-2*f,5.4,3.34,.18);
    B(iron,x,3.36,v,5.78,.22,4.36);
    L(aqua,x,3.19,q,5.61,.1,.22);
    for(const j of [-1,1]){
     B(teal,x+2.62*j,1.62,v,.18,3.24,4);
     B(ink,x+1.93*j,1.64,q,1.53,3.26,.19);
     L(aqua,x+1.15*j,1.34,q+.11*f,.1,2.68,.09);
     for(let k=0;k<9;k++)B(iron,x+1.94*j,.66+k*.22,q+.14*f,1.06,.088,.09);
     B(gold,x+2.59*j,1.24,q+.12*f,.11,2.48,.09)
    }
    B(teal,x,.52,q,2.3,1.04,.17);B(teal,x,2.66,q,2.3,1.14,.17);
    B(ink,x,1.04,q,2.34,.12,.33);B(ink,x,2.09,q,2.34,.13,.33);
    L(aqua,x,1.12,q-.095*f,2.31,.035,.12);
    sign(x,2.73,q+.24*f,4.16,.73,'УКРЫТИЕ   0'+(i+1),'#6fffc2',f>0?0:pi);
    for(let k=0;k<5;k++)B(cream,x+(k-2)*.44,.05,q+f*.62,.23,.02,.79)
   }
   for(const s of scanners){
    B(ink,s.x,1.31,s.z,.18,2.62,.18);B(iron,s.x,.23,s.z,.8,.46,.8);
    B(cream,s.x,2.64,s.z,.58,.32,.55);
    const beacon=box(root,flat(red),s.x,2.97,s.z,.25,.29,.25);
    const points=[];
    for(let j=0;j<28;j++){
     points.push(0,0,0);
     for(let k=0;k<2;k++){
      const a=((j+k)/14-1)*halfAngle;points.push(s.r*Math.sin(a),0,-s.r*Math.cos(a))
     }
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    const sector=mesh(root,geo,flat(0xff3037,{transparent:true,opacity:.36,side:T.DoubleSide,depthWrite:false}),s.x,.052,s.z);
    sector.castShadow=false;sweeps.push({s,sector,beacon})
   }
  }
  root.position.set(b.x,b.h+.48,b.z)
 }
 root.add(bake(src));
 const rings=z.stops.map((o,i)=>{
  const m=mesh(root,new T.RingGeometry(.97,1.1,36),flat(i?aqua:gold,{side:T.DoubleSide}));
  m.rotation.x=-pi/2;return m
 });
 return {root,update(g){
  const z=g.zone;
  for(const {s,sector,beacon} of sweeps){
   sector.visible=!z.secured;sector.rotation.y=-angle(s,z.time);
   beacon.visible=!z.secured&&Math.sin(z.time*9)>.1;
  }
  if(swing)swing.rotation.y=(z.opening||0)*2.14;
  if(bars)bars.position.x=z.unlocked?Math.min(3.2,bars.position.x+.22):0;
  if(card){card.visible=!z.card;card.rotation.y=g.time*2}
  if(cone){cone.position.set(z.guard.x,.024,z.guard.z);cone.material.opacity=z.alert?.76:.38}
  rings.forEach((m,i)=>{
   const d=z.stops[i];
   if(d.hut)m.visible=z.hideout!==d.hut;
   m.position.set(d.x-z.layout.x,upper&&i===0?1.473:.037,d.z-z.layout.z);
   m.scale.setScalar(1+.055*Math.sin(g.time*4))
  })
 }}
}
export function interiors(scene,cam,ren){
 const inside=new T.Scene();
 const sun=new T.DirectionalLight(0xffdeae,2.35);sun.position.set(7,14,-4);
 inside.add(sun,new T.HemisphereLight(0xd2eaff,0x9d8778,2.08));
 const warden=actor(inside,21),officer=actor(scene,21);
 let last,model;
 return (g,camera,dt)=>{
  const z=g.zone;
  if(z!==last){
   if(model){
    model.root.removeFromParent();
    model.root.traverse(o=>{
     if(!o.isMesh)return;
     if(!o.geometry.isBoxGeometry&&!o.geometry.isPlaneGeometry)o.geometry.dispose();
     o.material.map?.dispose();o.material.dispose()
    })
   }
   model=z?build(z):null;last=z;
   if(z)(closed(g)?inside:scene).add(model.root)
  }
  model?.update(g);
  officer(z?.guard,g.time,dt,!!z?.guard&&z.kind==='roof');
  if(!closed(g))return false;
  warden(z.guard,g.time,dt,z.kind==='jail');
  inside.background=new T.Color(z.kind==='jail'?0x8fbdd4:ink);
  const p=g.foot;
  cam.position.set(p.x,p.y+1.6,p.z);cam.rotation.set(-camera.pitch,-camera.yaw,0,'YXZ');
  cam.fov=75;cam.updateProjectionMatrix();cam.updateMatrixWorld(true);ren.render(inside,cam);return true
 }
}
