import {T,V,pi,rgb,lit,flat,group,box,mesh,rod,oval,bake} from './shape.js';
import {blob,glow} from './models.js';

const steel=lit(0xb4bdcc),alloy=lit(0x535a72),rubber=lit(0x151420),seat=lit(0x242439),carbon=lit(0x0c1220);
const diode=(c,p=1.9)=>flat(rgb(c).multiplyScalar(p));
const blue=diode(0x17edff),red=diode(0xff1535,3),light=diode(0xdcffff,4),gold=diode(0xff6c12);
const axle=.785,radius=.353,frames=new Map();
function ring(p,m,x,y,z,major,minor,thickness=1){
 const o=mesh(p,new T.TorusGeometry(major,minor,9,32),m,x,y,z);
 o.rotation.y=pi/2;o.scale.z=thickness;return o
}
function wheel(back){
 const w=group(),half=back?.097:.069;
 ring(w,rubber,0,0,0,.267,.086,half/.086);
 for(let j of [-1,1]){
  const side=j*half*.82;
  ring(w,carbon,side,0,0,.213,.029);
  ring(w,blue,side+j*.02,0,0,.224,.005);
  ring(w,steel,side,0,0,.126,.019);
  for(let i=0;i<6;i++){
   const a=i*pi/3;
   rod(w,alloy,[0,.047*Math.cos(a),.047*Math.sin(a)],[side,.21*Math.cos(a+.24),.21*Math.sin(a+.24)],.022,.014,5)
  }
 }
 rod(w,steel,[-half-.034,0,0],[half+.034,0,0],.052);
 return bake(w)
}
const tires=[wheel(false),wheel(true)];

// Faceted fairings built from transverse profiles [longitudinal, width, bottom, top].
function cowl(root,mat,profile){
 const pos=[];
 const slices=profile.map(([z,w,b,t])=>[
  [-w*.64,b,z],[-w,b+(t-b)*.56,z],[-w*.68,t,z],[w*.68,t,z],[w,b+(t-b)*.56,z],[w*.64,b,z]
 ]);
 for(let i=1;i<slices.length;i++){
  const a=slices[i-1],b=slices[i];
  for(let k=0;k<6;k++){
   const j=(k+1)%6;
   pos.push(...a[k],...b[k],...a[j],...b[k],...b[j],...a[j])
  }
 }
 const a=slices[0],b=slices.at(-1);
 for(let i=1;i<=4;i++)pos.push(...a[0],...a[i],...a[i+1],...b[0],...b[i+1],...b[i]);
 const shape=new T.BufferGeometry();
 shape.setAttribute('position',new T.Float32BufferAttribute(pos,3));shape.computeVertexNormals();mesh(root,shape,mat)
}
function build(paint){
 const fairing=new T.MeshPhongMaterial({color:paint,shininess:45,specular:0x8de5ff});
 const rear=group(),fork=group();
 cowl(rear,carbon,[[-.52,.125,.24,.56],[-.32,.215,.16,.75],[.12,.184,.17,.63],[.39,.093,.33,.68]]);
 cowl(rear,fairing,[[-.535,.115,.61,.86],[-.31,.212,.49,.946],[-.182,.19,.52,.925],[.037,.128,.645,.815]]);
 cowl(rear,seat,[[-.085,.124,.74,.806],[.18,.166,.726,.816],[.41,.142,.793,.913],[.61,.12,.85,.95]]);
 cowl(rear,fairing,[[.16,.121,.697,.779],[.495,.197,.734,.894],[.82,.14,.824,.925],[.925,.098,.866,.914]]);
 cowl(rear,carbon,[[.382,.155,.75,.786],[.75,.166,.785,.875],[.933,.109,.828,.883]]);
 box(rear,red,0,.864,.941,.229,.036,.016);
 box(rear,carbon,0,.786,.852,.146,.08,.024).rotation.x=-.48;
 for(let i=0;i<4;i++)box(rear,steel,0,.78+i*.014,.865,.115,.005,.01);
 for(let s of [-1,1]){
  const beam=(m,u,v,r,rb)=>rod(rear,m,[s*u[0],u[1],u[2]],[s*v[0],v[1],v[2]],r,rb);
  beam(alloy,[.103,radius,axle],[.131,.415,.07],.041,.065);
  beam(steel,[.115,.394,.43],[.149,.703,.225],.032);
  beam(fairing,[.128,.423,.12],[.149,.756,.43],.036);
  beam(alloy,[.145,.762,.42],[.204,.617,-.294],.035);
  beam(blue,[.143,.769,.438],[.206,.63,-.299],.011);
  beam(blue,[.144,.821,.62],[.114,.885,.913],.012);
  beam(red,[.093,.86,.939],[.15,.843,.79],.015);
  beam(steel,[.128,.21,-.32],[.172,.231,.177],.031);
  beam(alloy,[.161,.245,.153],[.209,.44,.49],.053,.072);
  beam(carbon,[.209,.44,.49],[.213,.534,.698],.074,.061);
  beam(steel,[.213,.534,.698],[.213,.548,.73],.062);
  beam(carbon,[.213,.548,.73],[.213,.552,.741],.044);
  beam(blue,[.213,.552,.741],[.213,.553,.744],.028);
  beam(alloy,[.105,.33,.106],[.29,.33,.106],.022);
  box(rear,alloy,.18*s,.448,-.048,.039,.21,.27);
  for(let i=0;i<6;i++)box(rear,carbon,.207*s,.377+i*.028,-.041,.022,.011,.23);
  beam(steel,[.181,.331,-.024],[.204,.331,-.024],.081);
  const pole=(m,a,b,r)=>rod(fork,m,[s*a[0],a[1],a[2]],[s*b[0],b[1],b[2]],r);
  pole(steel,[.087,radius,-axle],[.091,.743,-.606],.029);
  pole(fairing,[.092,.54,-.702],[.111,.934,-.502],.042);
  pole(blue,[.126,.562,-.702],[.15,.85,-.581],.008);
  pole(alloy,[.056,.949,-.559],[.27,1.03,-.52],.022);
  pole(rubber,[.213,1.03,-.52],[.388,1.03,-.52],.028);
  pole(blue,[.384,1.03,-.52],[.398,1.03,-.52],.025);
  pole(steel,[.24,1.05,-.519],[.36,1.139,-.545],.009);
  oval(fork,carbon,s*.365,1.147,-.545,.073,.042,.024);
  pole(light,[.022,.838,-.892],[.161,.893,-.808],.024);
  pole(gold,[.168,.883,-.806],[.185,.889,-.791],.013)
 }
 cowl(fork,carbon,[[-.922,.091,.784,.86],[-.781,.193,.711,.963],[-.56,.149,.721,1.085]]);
 cowl(fork,fairing,[[-.918,.073,.82,.876],[-.816,.17,.794,.939],[-.652,.191,.842,.982]]);
 cowl(fork,fairing,[[-1.033,.054,.601,.648],[-.802,.103,.704,.742],[-.637,.09,.664,.709]]);
 return {rear:bake(rear),fork:bake(fork)}
}

export function motorcycle(scene,b){
 if(!frames.has(b.color))frames.set(b.color,build(b.color));
 const kit=frames.get(b.color),root=group(scene),hull=group(root),front=group(hull,0,0,-.52);
 hull.add(kit.rear.clone());
 const fork=kit.fork.clone();front.add(fork);fork.position.z=.52;
 const rearTire=tires[1].clone(),frontTire=tires[0].clone();
 hull.add(rearTire);rearTire.position.set(0,radius,axle);
 front.add(frontTire);frontTire.position.set(0,radius,-axle+.52);
 const tail=glow(hull,0xff143e,0,.855,.966,.87,.43),lamp=glow(front,0x9bffff,0,.87,-.41,1.41,.7);
 lamp.material.opacity=.72;
 const contact=blob(root,1.49,3.12);
 let back=0,ahead=0;
 const render=(t,dt,near,c)=>{
  root.visible=near&&c.active;if(!root.visible)return;
  root.position.set(c.x,0,c.z);root.rotation.y=-c.a;
  const wheelie=c.lift+(c.y>0?c.pitch:0),lean=c.owned||c.ai?c.tilt:-.095;
  hull.rotation.set(wheelie,0,-lean,'ZXY');
  // Keep the rear tyre on the ground while pitching about its axle and leaning.
  const rc=V(0,radius,axle).applyQuaternion(hull.quaternion);
  hull.position.set(-rc.x,radius+c.y-rc.y-.219*(1-Math.cos(lean)),axle-rc.z);
  front.rotation.y=c.steer*(c.drifting?.215:-.24);
  back-=dt*c.v/radius*(c.drifting?1.6:1);
  ahead-=dt*c.v/radius*(c.lift>.16?.83:1);
  rearTire.rotation.x=back;frontTire.rotation.x=ahead;
  contact.visible=c.y<.2;contact.scale.y=3.12-c.lift*.85;
  tail.material.opacity=c.brake?1.75:.72
 };
 render.mount={hull,front};
 return render
}

