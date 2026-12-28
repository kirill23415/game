import {belt} from './road.js';
import {T,V,pi,texture,group,mesh,box,face,rod,oval,bake,lit,flat,wheel,rgb} from '../south/shape.js';
import {clamp,rng} from '../south/world.js';
const tau=2*pi, rnd=rng(71);
const shadow=flat(0x11091c,{map:texture(128,128,c=>{const g=c.createRadialGradient(64,64,20,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.6,'#ffffff99');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,128,128)}),transparent:true,opacity:.84,depthWrite:false});
export function blob(root,w,d){return face(root,shadow,0,.064,0,w,d,0,-pi/2)}
const glowMap=texture(128,128,c=>{const g=c.createRadialGradient(64,64,1,64,64,64);g.addColorStop(0,'white');g.addColorStop(.16,'#ffffff99');g.addColorStop(.48,'#ffffff24');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,128,128)});
export function glow(root,c,x,y,z,w,h=w){
 const s=new T.Sprite(new T.SpriteMaterial({color:c,map:glowMap,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));s.position.set(x,y,z);s.scale.set(w,h,1);root.add(s);return s
}
const metal=lit(0xa8a8b9),black=lit(0x141222),rubber=lit(0x1f1a26),ivory=lit(0xffecd1),white=flat(rgb(0xcaffff).multiplyScalar(4.6));
const cold=flat(rgb(0x00edff).multiplyScalar(2.45)),red=flat(rgb(0xff113c).multiplyScalar(2.75)),warm=flat(rgb(0xff7526).multiplyScalar(3.1));
const mirror=texture(512,256,(c,w,h)=>{
 const g=c.createLinearGradient(0,0,0,h);['#20558d','#7eadcc','#ffda9d','#33475b','#030419'].forEach((a,i)=>g.addColorStop([0,.37,.51,.55,1][i],a));c.fillStyle=g;c.fillRect(0,0,w,h);
 for(let i=0;i<w;i+=10){const n=43*rnd();c.fillStyle='#191831';c.fillRect(i,138-n,10,4+n);
  c.fillStyle=['#ff286e','#08f8ff','#ffaa52','#7742ff'][Math.floor(rnd()*4)];
  c.fillRect(i+2,139-n,1.4,n*.84);c.fillRect(i,139-n,10,1.35);
  for(let k=0;k<6;k++)if(rnd()<.57)c.fillRect(i+5,142-n+k*5,3,2)
 }
});mirror.mapping=T.EquirectangularReflectionMapping;
const paint=(color,reflectivity=.38)=>new T.MeshPhongMaterial({color,specular:0x97ebff,shininess:86,envMap:mirror,combine:T.MixOperation,reflectivity});
const glass=paint(0x0d1020,.61);
// Adjacent chamfered sections form the continuous sheet metal and cabin.
function shell(root,mat,sections,sideWindow=false){
 const coords=[];
 const verts=sections.map(([z,w,l,h,k=.06])=>[
 [-w+k,l,z],[-w,l+k,z],[-w,h-k,z],[-w+k,h,z],[w-k,h,z],[w,h-k,z],[w,l+k,z],[w-k,l,z]]);
 for(let k=1;k<verts.length;k++)for(let i=0;i<8;i++){
  if(sideWindow&&k===2&&i===1)continue;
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
const plateMat=lit(0xffffff,{map:texture(256,80,(c,w,h)=>{c.fillStyle='#fff4cf';c.fillRect(0,0,w,h);c.fillStyle='#d3435a';c.font='bold 19px Arial';c.textAlign='center';c.fillText('BRISA',128,20);c.fillStyle='#261637';c.font='bold 54px Arial';c.fillText('VC  008',128,68)})});
const templates=new Map();
const mistMat=flat(0x92e8ff,{transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
 map:texture(128,256,(c,w,h)=>{
  for(let i=0;i<h;i++){const a=1-i/h; c.fillStyle='rgba(255,255,255,'+(.091*a*a)+')';c.fillRect(0,i,w,1)}
 })});
const beamShape=new T.CylinderGeometry(.114,1.4,8.2,15,1,true);
function frame(color,style){
 let b=group(),suv=style==='suv',cop=style==='patrol',sport=!suv&&!cop,m=paint(color,.30),trim=cop?ivory:m;
 const h=suv?1.84:sport?1.35:1.52,k=suv?1.95:sport?1.42:1.34,belt=suv?1.08:.91;
 shell(b,m,[[-2.46,.89,.25,.72],[-2.24,1.025,.21,suv?1:.79],[-1.34,1.055,.21,belt],[-.7,1.02,.21,belt],[1.3,1.065,.21,belt+.06],[2.19,1.045,.23,belt+.06],[2.39,.96,.27,belt]]);
 shell(b,glass,[[-1.12,.948,belt-.05,belt+.06,.025],[-.39,.815,belt-.05,h-.032,.04],[.45,.818,belt-.045,h-.03,.04],[suv?1.7:.76,.82,belt-.04,h-.025,.04],[k,.958,belt-.05,belt+.12,.02]],true);
 box(b,black,-.246,(belt+h)/2,.032,.06,h-belt,.88);
 box(b,black,-.56,(belt+h)/2,.429,.67,h-belt,.049);
 box(b,black,-.55,belt-.018,0,.71,.08,.96);
 box(b,black,-.895,belt+.019,0,.199,.046,.9);
 box(b,metal,-.99,belt+.026,.035,.026,.02,.91);
 box(b,black,-.82,(h+belt)*.5,-.388,.05,h-belt,.045);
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
  box(b,red,j*.73,.69,2.425,.35,.158,.04);
  box(b,flat(0xffad59),j*.883,.705,2.449,.066,.128,.02);
  for(let i=-1;i<=1;i++)box(b,black,j*.73,.69+i*.055,2.45,.33,.014,.009);
  rod(b,metal,[j*.71,.239,2.19],[j*.71,.239,2.47],.077);
  rod(b,black,[j*.71,.239,2.47],[j*.71,.239,2.48],.06);
  if(sport)box(b,black,j*.73,1.01,2,.071,.18,.21);
  if(suv)box(b,metal,j*.678,h+.07,.59,.063,.08,2)
 }
 if(sport){
  for(let j of [-1,1]){
   box(b,black,j*.148,1.393,.19,.248,.012,1.19);
   box(b,black,j*.148,.974,1.815,.248,.027,.734);
   box(b,black,j*.148,.851,-1.81,.248,.021,1.065).rotation.x=-.117
  }
  box(b,black,0,1.12,2,2.1,.068,.33);box(b,m,0,1.165,2,2.1,.029,.32);
  box(b,red,0,1.115,2.17,1.68,.021,.016);
  box(b,black,0,.831,2.406,1.81,.069,.071);
  box(b,red,0,.835,2.449,1.8,.028,.024);
  box(b,black,0,.237,2.341,1.23,.13,.185);
  for(let i=-3;i<=3;i++)box(b,metal,i*.175,.22,2.38,.021,.13,.17).rotation.x=-.26;
  for(let j of [-1,1]){
   box(b,cold,j*.981,.25,0,.027,.026,2.35);
   box(b,black,j*.91,1.164,2,.053,.115,.39);
   box(b,metal,j*.914,1.201,2,.059,.021,.37);
   box(b,black,j*.44,.67,2.44,.239,.14,.03);
   for(let i=0;i<4;i++)box(b,red,j*(.344+i*.057),.67,2.463,.022,.117,.013).rotation.z=-.22*j;
   rod(b,cold,[j*.71,.239,2.475],[j*.71,.239,2.488],.044);
   box(b,black,j*.37,1.401,.19,.032,.009,1.17)
  }
  for(let i=0;i<4;i++)box(b,black,0,1.26-i*.054,.904+i*.103,1.57,.03,.064)
 }
 if(cop){box(b,black,0,h+.09,0,1.45,.122,.34);for(let j of [-1,1])box(b,flat(j===1?0xff3033:0x608bff),j*.37,h+.16,0,.67,.133,.3)}
 bake(b);face(b,plateMat,0,.662,2.425,.538,.18);
 return b
}
export function car(parent,c){
 const root=group(parent),body=group(root),key=c.color+c.type;
 if(!templates.has(key))templates.set(key,frame(c.color,c.type));
 body.add(templates.get(key).clone());const shadow=blob(root,3.86,7.2);
 const wheels=[],lights=[],beacons=[];
 const bottom=belt(c),top=c.type==='suv'?1.84:c.type==='sport'?1.35:1.52;
 const pane=group(body,-.824,bottom+.027,.036);
 const height=top-bottom-.074;
 box(pane,glass,0,height*.5,0,.018,height,.829);
 box(pane,metal,-.012,height,.0,.015,.013,.837);
 const reflection=flat(0x99cee6,{transparent:true,opacity:.38});
 box(pane,reflection,-.013,height*.84,.05,.008,.019,.61);
 for(let i of [-1,1]){
  for(let j of [-1,1]){const w=group(body,i*.973,.4,j*1.52);w.add(wheelBase.clone());wheels.push(w)}
  lights.push(glow(body,0xff0f32,i*.72,.69,2.52,1.62,.95));lights.push(glow(body,0xacf4ff,i*.65,.63,-2.54,2.2,.99));
  if(c.type==='patrol'){
   const fog=mesh(body,beamShape,mistMat,.65*i,.57,-6.61);fog.rotation.x=pi/2;fog.castShadow=false;fog.userData.omitMirror=true
  }
  if(c.type==='patrol')beacons.push(glow(body,i>0?0xff1233:0x187aff,i*.44,1.75,0,3.9,2));
 }
 let roll=0;
 const render=(t,dt,near,current)=>{
  c=current;
  root.visible=near&&c.active;if(!root.visible)return;
  root.position.set(c.x,0,c.z);root.rotation.y=-c.a;
  body.position.y=c.y||0;body.rotation.z=-(c.tilt||0);body.rotation.x=c.pitch||0;shadow.visible=!c.y;
  pane.scale.y=1-(c.glass||0);pane.visible=pane.scale.y>.018;
  if(c.broken){
   const f=c.flat;
   body.position.y-=.032*(f[0]+f[1]+f[2]+f[3]);
   body.rotation.z+=.04*(f[0]+f[1]-f[2]-f[3]);
   body.rotation.x+=.025*(f[1]+f[3]-f[0]-f[2])
  }
  beacons.forEach((l,i)=>l.visible=Math.sin(16*t)*(i?1:-1)>.07);
  roll-=c.v*dt/.37;
  wheels.forEach((o,i)=>{o.visible=true;o.rotation.y=i%2?0:-(c.steer||0)*.34;const flatness=c.flat[i];
   const compressed=1-flatness*.31;
   o.scale.set(1+.11*flatness,compressed,compressed);
   o.position.y=.4-.117*flatness-(body.position.y-c.y)-o.position.x*(body.rotation.z+(c.tilt||0))+o.position.z*(body.rotation.x-(c.pitch||0));
   o.children[0].rotation.x=roll});
  lights.forEach((l,i)=>l.material.opacity=i%2?.82:c.brake?1.85:.86)
 };
 render.mount={body};return render
}
export function actor(parent,id){
 const root=group(parent),hips=group(root),torso=group(hips),niko=id===0,maya=id===1,cop=id===21,gang=id===22;
 const skin=lit(maya?0x9a5238:niko?0xc5825b:pick([0x92533b,0xebad83,0xa66547])),hair=lit(0x211924),pants=lit(maya?0x32455c:niko?0x292438:0x414765),jacket=lit(cop?0x203352:gang?0xb52231:maya?0x16b9b3:niko?0xe7621f:pick([0xfad787,0xcc4664,0x3b96b2,0x8954ad])),gold=lit(0xffce61);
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
  oval(torso,hair,0,.752,.041,.116,.111,.117);
  box(torso,black,0,.723,-.11,.215,.043,.04);
  for(let j of [-1,1]){
   box(torso,ivory,j*.137,.509,.075,.057,.019,.063);
   rod(torso,ivory,[j*.084,.53,-.065],[0,.336,-.144],.008)
  }
  taper(torso,black,.048,.108,.17,.17);
  box(torso,black,0,.266,-.12,.145,.41,.05);
  box(torso,ivory,0,.378,.124,.102,.016,.019)
 }
 if(cop||gang){
  box(torso,black,0,.305,.019,.343,.354,.292);
  if(cop){
   box(torso,gold,.11,.4,-.144,.064,.083,.023);
   oval(torso,jacket,0,.834,0,.135,.069,.13);
   box(torso,black,0,.803,-.111,.247,.012,.162)
  }else{
   taper(torso,black,.634,.713,.119,.126,-.018,1.02);
   taper(torso,jacket,.786,.852,.129,.122,.0,1.03)
  }
 }
 const head=group();
 for(const m of [...torso.children])if(m.position.y>.62)head.add(m);
 bake(head);for(const part of head.children)part.position.y-=.602;
 bake(torso);torso.add(head);head.position.y=.602;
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
  if(id<2){
   box(arm,ivory,j*.067,-.132,0,.029,.234,.044);
   box(leg,black,j*.077,-.18,.012,.052,.14,.132);
   box(shin,ivory,0,-.402,-.064,.13,.056,.226)
  }
  for(let s of [leg,shin,arm,hand])bake(s);
  leg.position.set(.096*j,-.05,0);arm.position.set(.221*j,.462,0);arm.rotation.z=.13*j;shin.position.y=-.41;hand.position.y=-.3;
  hips.add(arm,leg);arm.add(hand);leg.add(shin);limbs.push({leg,shin,arm,hand,j})
 }
 const shadow=blob(root,1.24,1.47);
 const armory=id<2||gang||cop?buildWeapons(hips):[];
 let phase=0;
 return (p,t,dt,visible,mount)=>{
  root.visible=visible;if(!visible)return;
  shadow.visible=!mount;head.rotation.set(0,0,0);
  const armament=p.armed||0,aimed=p.raised||gang||cop;
  armory.forEach((o,i)=>o.visible=i===armament-1);
  if(p.seat){
   shadow.visible=false;
   root.position.set(p.x,p.y,p.z);root.rotation.set(-p.pitch,-p.a,-p.bank,'YXZ');root.scale.setScalar(1);
   if(p.seat==='wheel'){
    root.position.x+=.97*Math.cos(p.a);root.position.z+=.97*Math.sin(p.a);
    root.rotation.y=Math.PI/2-p.a
   }
   hips.position.set(0,.53,0);hips.rotation.set(0,0,0);torso.rotation.set(-.08,0,0);
   for(const {leg,shin,arm,hand,j} of limbs){
    leg.visible=true;leg.position.set(j*.105,-.036,0);
    leg.rotation.set(1.49,0,0);shin.rotation.set(-1.5,0,0);
    arm.position.set(.22*j,.462,0);arm.rotation.set(.7,0,.1*j);hand.rotation.set(.97,0,0)
   }
   return
  }
  if(mount){
   if(mount.body)driverPose(root,hips,torso,limbs,p,mount);
   else seated(root,hips,torso,limbs,p,mount);
   const gun=armory[armament-1];
   if(gun){
    const yaw=Math.atan2(Math.sin(p.aimYaw-p.a),Math.cos(p.aimYaw-p.a));
    head.rotation.set(-.42*p.aimPitch,-clamp(yaw,-1.48,1.48)*p.lean,-.65*torso.rotation.z,'ZYX');
    shootingPose(root,hips,torso,limbs,p,gun,!!mount.body)
   }
   return
  }
  for(const part of limbs)part.leg.visible=true;
  root.scale.setScalar(1);
  root.position.set(p.x,p.y||0,p.z);root.rotation.set(0,-p.a,0);hips.position.set(0,0,0);
  torso.rotation.set(0,0,0);
  const w=Math.min(1,p.v/5.5),run=Math.min(p.v/2,1);
  phase+=dt*(4.3+w*7);
  hips.position.y=.93+.045*run*Math.abs(Math.sin(phase))+.006*Math.sin(t*2.8);
  hips.rotation.y=.1*run*Math.sin(phase);torso.rotation.x=-.19*w;torso.rotation.y=-.19*run*Math.sin(phase);
  for(let {leg,shin,arm,hand,j} of limbs){
   leg.position.set(.096*j,-.05,0);arm.position.set(.221*j,.462,0);
   for(const o of [leg,shin,arm,hand])o.rotation.set(0,0,0);
   const a=j*Math.sin(phase)*run;
   leg.rotation.x=a*(.46+.45*w)+.07;shin.rotation.x=-.085-Math.max(0,-j*Math.cos(phase))*run*(.56+.7*w);
   arm.rotation.x=-a*.74-w*.36;hand.rotation.x=.22+w;
   if(p.y>(p.floor||0)+.1){leg.rotation.x=j*.53;shin.rotation.x=-.68;arm.rotation.z=j*.82}else arm.rotation.z=j*.13
  }
  if(p.hp<=0){
   let f=clamp((t-p.fall)*4,0,1);hips.rotation.z=f*1.52;hips.position.y=.92-.72*f
  }else hips.rotation.z=0;
  const gun=armory[armament-1];
  if(gun){
   const a=p.loading?.82:aimed?(p.pitch||0)-(p.kick||0)*1.67:1.22;
   const target=aimed?V(.18,.422,-.56):V(.331,-.041,-.297);
   if(p.loading)target.set(.16,.24,-.267);
   gun.position.copy(target);gun.rotation.x=-a;
   for(const {arm,hand,j} of limbs){
    if(j<0&&!aimed&&!p.loading)continue;
    const elbow=V(j*.194,.465,0);
    const hold=j>0?target.clone():target.clone().add(V(-.082,-.043,-.046));
    reach(arm,hand,elbow,hold,V(j*.54,-1,.25),.3,.284)
   }
  }
 }
}

const down=V(0,-1,0);
// Two-link limb solver keeps hands on the moving grips, even in countersteer.
function reach(upper,lower,start,end,bend,l1,l2){
 const dir=end.clone().sub(start);
 const len=clamp(dir.length(),Math.abs(l1-l2)+.002,l1+l2-.0002);
 dir.normalize();bend.addScaledVector(dir,-dir.dot(bend)).normalize();
 const along=(len*len+l1*l1-l2*l2)/(2*len);
 const joint=start.clone().addScaledVector(dir,along).addScaledVector(bend,Math.sqrt(Math.max(0,l1*l1-along*along)));
 upper.position.copy(start);
 upper.quaternion.setFromUnitVectors(down,joint.clone().sub(start).normalize());
 lower.quaternion.setFromUnitVectors(down,end.clone().sub(joint).normalize()).premultiply(upper.quaternion.clone().invert())
}

function seated(root,hips,torso,limbs,c,mount){
 const {hull,front}=mount;
 hull.updateWorldMatrix(true,false);
 root.position.setFromMatrixPosition(hull.matrixWorld);
 hull.getWorldQuaternion(root.quaternion);
 const crouch=.32+clamp(c.v/53,0,1)*.16-c.lift*.125;
 root.scale.setScalar(1);hips.position.set(0,.914,.092);hips.rotation.set(0,0,0);
 torso.rotation.set(-crouch,0,-c.tilt*.17);
 for(const {leg,shin,arm,hand,j} of limbs){
  leg.visible=true;const shoulder=V(j*.207,.455,0).applyQuaternion(torso.quaternion);
  const grip=V(j*.314,1.03,0).applyQuaternion(front.quaternion).add(front.position).sub(hips.position);
  reach(arm,hand,shoulder,grip,V(j*.76,-1,.46),.3,.284);
  const foot=V(j*.245,.406,.12).sub(hips.position);
  reach(leg,shin,V(j*.115,-.047,0),foot,V(j*.18,0,-1),.41,.403)
 }
}

function driverPose(root,hips,torso,limbs,c,{body}){
 const t=c.lean||0,base=belt(c);
 body.updateWorldMatrix(true,false);root.position.setFromMatrixPosition(body.matrixWorld);body.getWorldQuaternion(root.quaternion);
 root.scale.setScalar(.94);
 const rise=clamp((t-.5)*2,0,1);
 // First tuck below the roof edge, then brace against the door and straighten.
 hips.position.set(-.55-.32*t,base-.46+.24*t+.22*rise,.1);
 hips.rotation.set(0,0,0);torso.rotation.set(-.07,0,.06+.98*t-.25*rise);
 for(const {leg,arm,hand,j} of limbs){
  leg.visible=false;
  const shoulder=V(j*.207,.455,0).applyQuaternion(torso.quaternion);
  const target=V(j*.16,.34,-.4);
  if(j>0)target.lerp(V(.19,.18,-.05),t);
  else target.lerp(V(-.43,.47,-.19),t);
  reach(arm,hand,shoulder,target,V(-.34,-.95,.5),.3,.284)
 }
}
function shootingPose(root,hips,torso,limbs,c,gun,car){
 const yaw=c.aimYaw||0,angle=(c.aimPitch||0)-(c.kick||0)*1.74;
 const aim=new T.Quaternion().setFromEuler(new T.Euler(c.loading?-.68:-angle,-yaw,c.loading?-.44:0,'YXZ'));
 const inv=root.quaternion.clone().multiply(hips.quaternion).invert();
 gun.quaternion.copy(inv.multiply(aim));
 const direction=V(0,0,-1).applyQuaternion(gun.quaternion);
 const side=car||Math.sin(yaw-c.a)<-.24?-1:1,arm=limbs.find(o=>o.j===side);
 const start=V(side*.207,.455,0).applyQuaternion(torso.quaternion);
 const forward=c.loading?.3:car?.436:.533;
 const target=start.clone().addScaledVector(direction,forward);
 target.y+=c.loading?-.11:car?.244:.054;
 if(car&&direction.x>.08)target.y+=direction.x*.14;
 target.x+=side*.05;
 const t=clamp((c.lean-.05)*1.32,0,1);
 const location=V(side*.31,.266,-.206).lerp(target,t);
 gun.position.copy(location);
 reach(arm.arm,arm.hand,start,location,V(.63*side,-1,.31),.3,.284)
}
function buildWeapons(parent){
 return [1,2,3,4].map(i=>{
  const gun=group(),body=i===2?metal:black;
  box(gun,black,0,0,0,.054,.175,.079).rotation.x=-.15;
  box(gun,body,0,.084,-.065,.066,.079,.26);
  box(gun,metal,0,.125,-.049,.04,.012,.185);
  rod(gun,black,[0,.081,-.14],[0,.081,-(i===2?.316:i===4?.574:i===3?.385:.228)],.024);
  if(i===2)rod(gun,black,[-.05,.074,-.055],[.05,.074,-.055],.044);
  if(i>=3){
   box(gun,black,0,.076,-.216,.072,.095,.231);
   box(gun,black,0,.058,.11,.063,.095,.197);
   box(gun,black,0,-.035,-.138,.046,.165,.068).rotation.x=.15;
   box(gun,i===4?lit(0x815233):metal,0,.057,-.257,.078,.076,.124);
   box(gun,metal,0,.14,-.14,.034,.03,.074)
  }
  parent.add(bake(gun));return gun
 })
}

// Distant traffic keeps the same colours and footprint, without reflective materials.
const trafficCache=new Map();
export function trafficModel(parent,c){
 const key=c.color+c.type;
 if(!trafficCache.has(key)){
  const b=group(),m=lit(c.color);
  box(b,m,0,.63,0,2.09,.79,4.8);
  box(b,lit(0x25374c),0,1.22,c.type==='suv'?.4:0,1.87,c.type==='suv'?.86:.57,c.type==='suv'?3.38:2.44);
  for(const s of [-1,1]){
   box(b,red,.65*s,.73,2.41,.64,.16,.04);box(b,white,.65*s,.73,-2.41,.59,.14,.04);
   for(const j of [-1,1])box(b,black,s,.37,j*1.47,.21,.72,.73)
  }
  trafficCache.set(key,bake(b))
 }
 const proxy=trafficCache.get(key).clone();parent.add(proxy);
 return (v,near)=>{proxy.visible=near&&v.active;if(proxy.visible){proxy.position.set(v.x,v.y,v.z);proxy.rotation.y=-v.a}}
}
export function handView(cam){
 const root=group(cam),guns=buildWeapons(root),glove=lit(0x302a31);
 const sleeve=lit(0xd75920),arm=group(root);
 rod(arm,glove,[0,0,0],[.045,-.054,.097],.051,.047);
 rod(arm,sleeve,[.045,-.054,.097],[.17,-.14,.34],.057,.082);
 oval(arm,glove,0,-.022,.012,.053,.08,.055);
 for(let j=0;j<4;j++)box(arm,glove,.003,.011-j*.021,-.031,.085,.017,.026);
 const flare=glow(root,0xffb42d,0,.084,-.24,.35);
 root.traverse(o=>{if(o.material){o.material=o.material.clone();o.material.depthTest=false;o.material.depthWrite=false;o.renderOrder=22;o.castShadow=false;o.receiveShadow=false}});
 flare.renderOrder=24;flare.material.opacity=.55;
 return (g,show)=>{
  root.visible=show&&g.armed&&!g.dead;
  if(!root.visible)return;
  const t=g.time,w=Math.min(1,g.foot.v/6),r=!!g.reloading,a=g.aim&&!r;
  guns.forEach((o,i)=>o.visible=g.gun===i);
  root.position.set(a?.025:.17+Math.sin(10*t)*w*.016,(a?-.144:-.213)+Math.sin(17*t)*w*.01,-.54+g.flash*.8);
  root.rotation.set(r?-.46:g.flash*1.91,a?.01:.135,r?-.75:0);
  arm.children[1].material.color.set(g.hero?0x168c86:0xd75920);
  flare.position.z=[-.24,-.33,-.4,-.59][g.gun];flare.visible=g.flash>.018
 }
}
