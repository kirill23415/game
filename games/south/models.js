import {T,V,pi,texture,group,mesh,box,face,rod,oval,bake,lit,flat,wheel,rgb} from './shape.js';
import {rng} from './world.js';
const tau=2*pi, rnd=rng(71);
const shadow=flat(0x11091c,{map:texture(128,128,c=>{const g=c.createRadialGradient(64,64,20,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.6,'#ffffff99');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,128,128)}),transparent:true,opacity:.84,depthWrite:false});
export function blob(root,w,d){return face(root,shadow,0,.064,0,w,d,0,-pi/2)}
const glowMap=texture(128,128,c=>{const g=c.createRadialGradient(64,64,1,64,64,64);g.addColorStop(0,'white');g.addColorStop(.16,'#ffffff99');g.addColorStop(.48,'#ffffff24');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,128,128)});
export function glow(root,c,x,y,z,w,h=w){
 const s=new T.Sprite(new T.SpriteMaterial({color:c,map:glowMap,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));s.position.set(x,y,z);s.scale.set(w,h,1);root.add(s);return s
}
const metal=lit(0xa8a8b9),black=lit(0x141222),rubber=lit(0x1f1a26),ivory=lit(0xffecd1),white=flat(0xffebbb);
const mirror=texture(512,256,(c,w,h)=>{
 const g=c.createLinearGradient(0,0,0,h);['#3d3d74','#cb7491','#ffeab9','#362c4d','#121523'].forEach((a,i)=>g.addColorStop([0,.37,.51,.55,1][i],a));c.fillStyle=g;c.fillRect(0,0,w,h);
 for(let i=0;i<w;i+=10){const n=29*rnd();c.fillStyle='#312847';c.fillRect(i,138-n,10,4+n);c.fillStyle='#efae89';c.fillRect(i+2,140-n,3,5)}
});mirror.mapping=T.EquirectangularReflectionMapping;
const paint=(color,reflectivity=.38)=>new T.MeshPhongMaterial({color,specular:0xffc9b0,shininess:47,envMap:mirror,combine:T.MixOperation,reflectivity});
const glass=paint(0x0d1020,.61);
// Adjacent chamfered sections form the continuous sheet metal and cabin.
function shell(root,mat,sections){
 const coords=[];
 const verts=sections.map(([z,w,l,h,k=.06])=>[
 [-w+k,l,z],[-w,l+k,z],[-w,h-k,z],[-w+k,h,z],[w-k,h,z],[w,h-k,z],[w,l+k,z],[w-k,l,z]]);
 for(let k=1;k<verts.length;k++)for(let i=0;i<8;i++){
  let a=verts[k-1],b=verts[k],j=(i+1)%8;
  coords.push(...a[i],...b[i],...a[j],...b[i],...b[j],...a[j])
 }
 for(let i=1;i<7;i++){let a=verts[0],b=verts.at(-1);coords.push(...a[0],...a[i],...a[i+1],...b[0],...b[i+1],...b[i])}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(coords,3));g.computeVertexNormals();
 return mesh(root,g,mat)
}
const wheelBase=group();
for(let [r,h,z,m] of [[.374,.255,0,rubber],[.29,.27,0,black],[.263,.277,0,metal],[.225,.28,0,black],[.092,.312,0,metal]])mesh(wheelBase,wheel,m,0,0,z,r,h,r).rotation.z=pi/2;
for(let i=0;i<6;i++)box(wheelBase,metal,0,0,0,.292,.46,.034).rotation.x=i*pi/6;
bake(wheelBase);
const plateMat=lit(0xffffff,{map:texture(256,80,(c,w,h)=>{c.fillStyle='#fff4cf';c.fillRect(0,0,w,h);c.fillStyle='#d3435a';c.font='bold 19px Arial';c.textAlign='center';c.fillText('SOL   BAY',128,20);c.fillStyle='#261637';c.font='bold 54px Arial';c.fillText('FM  974',128,68)})});
const templates=new Map();
function frame(color,style){
 let b=group(),suv=style==='suv',cop=style==='patrol',sport=!suv&&!cop,m=paint(color,.22),trim=cop?ivory:m;
 const h=suv?1.84:sport?1.35:1.52,k=suv?1.95:sport?1.42:1.34,belt=suv?1.08:.91;
 shell(b,m,[[-2.46,.89,.25,.72],[-2.24,1.025,.21,suv?1:.79],[-1.34,1.055,.21,belt],[-.7,1.02,.21,belt],[1.3,1.065,.21,belt+.06],[2.19,1.045,.23,belt+.06],[2.39,.96,.27,belt]]);
 shell(b,glass,[[-1.12,.948,belt-.05,belt+.06,.025],[-.39,.815,belt-.05,h-.032,.04],[suv?1.7:.76,.82,belt-.04,h-.025,.04],[k,.958,belt-.05,belt+.12,.02]]);
 box(b,m,0,h-.02,suv?.66:.19,1.68,.08,suv?2.16:1.22);
 box(b,black,0,.5,-2.456,1.78,.25,.045);
 box(b,black,0,.35,2.37,1.96,.185,.11);
 box(b,metal,0,.39,2.43,1.9,.03,.026);
 box(b,black,0,.68,2.383,1.81,.303,.065);
 for(let j of [-1,1]){
  rod(b,m,[j*.933,belt,-1.14],[j*.8,h,-.4],.036,.04);
  rod(b,m,[j*.956,belt+.014,k],[j*.8,h-.01,suv?1.69:.75],suv?.08:.107,.054);
  rod(b,black,[j*.953,belt,.45],[j*.828,h,.45],.036);
  box(b,m,j*1.07,belt+.084,-.77,.28,.12,.16);
  box(b,black,j*1.07,belt+.084,-.68,.24,.089,.03);
  box(b,black,j*1.046,.31,0,.066,.135,2.48);
  box(b,trim,j*1.035,.638,0,.04,.51,2.12);
  box(b,black,j*1.058,.77,.54,.028,.045,.24);
  box(b,metal,j*1.058,.36,0,.022,.027,2.32);
  for(let i of [-1,1]){
   for(let n=0;n<8;n++){
    const a=(n+.5)*pi/8;
    box(b,black,1.047*j,.402+Math.sin(a)*.397,1.52*i+Math.cos(a)*.397,.057,.05,.174).rotation.x=pi/2-a
   }
   box(b,white,j*.632+i*.116,.576,-2.484,.198,.14,.024)
  }
  box(b,flat(0xff361a),j*.73,.69,2.425,.35,.158,.04);
  box(b,flat(0xffad59),j*.883,.705,2.449,.066,.128,.02);
  for(let i=-1;i<=1;i++)box(b,black,j*.73,.69+i*.055,2.45,.33,.014,.009);
  rod(b,metal,[j*.71,.239,2.19],[j*.71,.239,2.47],.077);
  rod(b,black,[j*.71,.239,2.47],[j*.71,.239,2.48],.06);
  if(sport)box(b,black,j*.73,1.01,2,.071,.18,.21);
  if(suv)box(b,metal,j*.678,h+.07,.59,.063,.08,2)
 }
 if(sport)box(b,m,0,1.12,2,2.06,.078,.29);
 if(cop){box(b,black,0,h+.09,0,1.45,.122,.34);for(let j of [-1,1])box(b,flat(j===1?0xff3033:0x608bff),j*.37,h+.16,0,.67,.133,.3)}
 bake(b);face(b,plateMat,0,.662,2.425,.538,.18);
 return b
}
export function car(parent,c){
 const root=group(parent),body=group(root),key=c.color+c.type;
 if(!templates.has(key))templates.set(key,frame(c.color,c.type));
 body.add(templates.get(key).clone());const shadow=blob(root,3.4,6.35);
 const wheels=[],lights=[],beacons=[];
 for(let i of [-1,1]){
  for(let j of [-1,1]){const w=group(body,i*.973,.4,j*1.52);w.add(wheelBase.clone());wheels.push(w)}
  lights.push(glow(body,0xff2a19,i*.72,.69,2.52,1.18,.68));lights.push(glow(body,0xffdaa8,i*.65,.63,-2.54,1.45,.74));
  if(c.type==='patrol')beacons.push(glow(body,i>0?0xff1233:0x187aff,i*.44,1.75,0,3.9,2));
 }
 let roll=0;
 return (t,dt,near,current)=>{
  c=current;
  root.visible=near&&c.active;if(!root.visible)return;
  root.position.set(c.x,0,c.z);root.rotation.y=-c.a;
  body.position.y=c.y||0;body.rotation.z=-(c.tilt||0);body.rotation.x=c.pitch||0;shadow.visible=!c.y;
  beacons.forEach((l,i)=>l.visible=Math.sin(16*t)*(i?1:-1)>.07);
  roll-=c.v*dt/.37;
  wheels.forEach((o,i)=>{o.visible=true;o.rotation.y=i%2?0:-(c.steer||0)*.34;o.children[0].rotation.x=roll});
  lights.forEach((l,i)=>l.material.opacity=i%2?.46:c.brake?1:.4)
 }
}
export function actor(parent,id){
 const root=group(parent),hips=group(root),torso=group(hips),maya=id===0,niko=id===1;
 const skin=lit(maya?0x9a5238:niko?0xc5825b:pick([0x92533b,0xebad83,0xa66547])),hair=lit(0x211924),pants=lit(maya?0x32455c:niko?0x292438:0x414765),jacket=lit(maya?0x16b9b3:niko?0xf56942:pick([0xfad787,0xcc4664,0x3b96b2,0x8954ad])),gold=lit(0xffce61);
 function pick(arr){return arr[Math.floor(rnd()*arr.length)]}
 function taper(p,m,y1,y2,r1,r2,z=0,depth=.68){
  const obj=rod(p,m,[0,y1,z],[0,y2,z],r1,r2,14);obj.scale.z*=depth;return obj
 }
 taper(torso,pants,-.12,.073,.162,.145);
 taper(torso,jacket,.035,.26,.157,.17);taper(torso,jacket,.259,.48,.17,.231);taper(torso,jacket,.476,.565,.23,.105);
 taper(torso,black,.026,.067,.169,.169);
 rod(torso,skin,[0,.519,0],[0,.646,-.013],.076,.073);
 oval(torso,skin,0,.722,-.018,.111,.144,.118);oval(torso,hair,0,.794,.002,.12,.109,.12);
 oval(torso,hair,0,.74,.046,.115,.116,.089);
 oval(torso,skin,0,.708,-.13,.02,.028,.019);
 for(let j of [-1,1]){
  oval(torso,skin,j*.112,.716,-.013,.021,.032,.021);oval(torso,black,j*.045,.739,-.127,.012,.007,.007);
  if(maya)oval(torso,gold,j*.116,.681,-.015,.009,.022,.016);
  if(niko){oval(torso,black,j*.05,.739,-.119,.055,.039,.024);oval(torso,black,j*.117,.555,-.043,.052,.044,.058)}
 }
 if(maya){
  oval(torso,hair,0,.921,.055,.138,.122,.135);
  for(let i=0;i<22;i++){const a=i*2.4;oval(torso,hair,.102*Math.cos(a),.914+rnd()*.068,.055+.098*Math.sin(a),.045,.049,.046)}
  taper(torso,black,.519,.576,.138,.127,0,.94);taper(torso,ivory,.525,.538,.14,.14,0,.95);
  for(let i of [-1,1])rod(torso,ivory,[i*.123,.525,.059],[i*.2,.476,.05],.019);
  for(let i=0;i<3;i++){box(torso,ivory,0,.328-i*.04,.137-i*.005,.147-i*.032,.017,.012).rotation.z=-.19}
 }
 if(niko){
  taper(torso,black,.523,.571,.14,.132,.003,.9);
  for(let i=0;i<36;i++){
   const h=.11+rnd()*.36,a=rnd()*tau,r=.143+(h-.1)*.205;
   oval(torso,black,Math.sin(a)*r,h,Math.cos(a)*r*.68,.021,.036,.013).rotation.z=a
  }
 }
 bake(torso);
 const limbs=[];
 for(let j of [-1,1]){
  const leg=group(),shin=group(),arm=group(),hand=group();
  rod(leg,pants,[0,.015,0],[0,-.417,0],.096,.071);oval(leg,pants,0,-.406,0,.071,.079,.075);
  rod(shin,pants,[0,0,0],[0,-.395,0],.071,.05);oval(shin,ivory,0,-.403,-.046,.071,.061,.137);box(shin,black,0,-.444,-.044,.135,.029,.21);
  oval(arm,jacket,0,0,0,.081,.093,.088);rod(arm,jacket,[0,.013,0],[0,niko?-.19:-.303,0],.083,.069);
  if(niko)rod(arm,skin,[0,-.18,0],[0,-.31,0],.059,.05);
  else for(let k=0;k<4;k++)box(arm,k%2?ivory:black,j*.074,-.075-k*.049,0,.017,.048,.072);
  oval(hand,niko?skin:jacket,0,0,0,.064,.067,.062);rod(hand,niko?skin:jacket,[0,0,0],[0,-.236,0],niko?.051:.068,.042);oval(hand,skin,0,-.284,0,.044,.084,.052);
  if(id<2)rod(hand,black,[0,-.205,0],[0,-.234,0],.049);
  for(let s of [leg,shin,arm,hand])bake(s);
  leg.position.set(.096*j,-.05,0);arm.position.set(.221*j,.462,0);arm.rotation.z=.13*j;shin.position.y=-.41;hand.position.y=-.3;
  hips.add(arm,leg);arm.add(hand);leg.add(shin);limbs.push({leg,shin,arm,hand,j})
 }
 blob(root,1.15,1.25);
 let phase=0;
 return (p,t,dt,visible)=>{
  root.visible=visible;if(!visible)return;
  root.position.set(p.x,p.y||0,p.z);root.rotation.y=-p.a;
  const w=Math.min(1,p.v/5.5),run=Math.min(p.v/2,1);
  phase+=dt*(4.3+w*7);
  hips.position.y=.93+.045*run*Math.abs(Math.sin(phase))+.006*Math.sin(t*2.8);
  hips.rotation.y=.1*run*Math.sin(phase);torso.rotation.x=-.19*w;torso.rotation.y=-.19*run*Math.sin(phase);
  for(let {leg,shin,arm,hand,j} of limbs){
   const a=j*Math.sin(phase)*run;
   leg.rotation.x=a*(.46+.45*w)+.07;shin.rotation.x=-.085-Math.max(0,-j*Math.cos(phase))*run*(.56+.7*w);
   arm.rotation.x=-a*.74-w*.36;hand.rotation.x=.22+w;
   if(p.y>.1){leg.rotation.x=j*.53;shin.rotation.x=-.68;arm.rotation.z=j*.82}else arm.rotation.z=j*.13
  }
 }
}
