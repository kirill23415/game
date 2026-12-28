import {T,pi,lit,flat,rod,box,bake,face,texture,mesh,group} from '../south/shape.js';
import {track,offset,cabin,length,deck,stations} from './park.js';
import {actor} from './models.js';
const {sin,cos}=Math;
const color={sea:0x008796,red:0xe4422e,gold:0xffb22f,cream:0xffebc5,ink:0x16354b};
const tube=(parent,m,a,b,r)=>rod(parent,m,a,b,r,r);
function makeCabin(c){
 const p=group(),enamel=lit(c),metal=lit(0xe6e4d2),ink=lit(color.ink),gold=flat(0xffdb72);
 box(p,ink,0,-.12,0,3.16,.2,2.42);
 box(p,enamel,0,-.025,0,3.22,.11,2.49);
 for(const i of [-1,1]){
  box(p,enamel,1.53*i,.28,0,.1,.59,2.42);
  box(p,gold,1.595*i,.43,0,.026,.07,2.43);
  box(p,metal,1.52*i,.83,0,.08,.075,2.39);
  box(p,ink,1.02*i,.43,0,.64,.14,1.95);
  box(p,ink,1.31*i,.65,0,.12,.46,1.96);
  for(const j of [-1,1]){
   const x=i*1.49,z=j*1.13;
   tube(p,metal,[x,.06,z],[x,2.25,z],.046);
   tube(p,ink,[x,2.24,z],[.0,2.87,z],.057)
  }
  box(p,enamel,i*1.027,.28,1.18,1.05,.6,.1);
  box(p,metal,i*1.027,.827,1.18,1.05,.07,.064);
  box(p,metal,i*.531,.432,1.181,.055,.81,.068)
 }
 // Clear central entrance on the platform side. No glazing in the observation bays.
 box(p,enamel,0,.28,-1.18,3.08,.6,.1);
 box(p,metal,0,.83,-1.18,3.11,.075,.07);
 box(p,enamel,0,2.21,0,3.26,.15,2.54);
 box(p,gold,0,2.119,0,3.24,.039,2.52);
 box(p,metal,0,2.076,0,3.16,.054,2.48);
 return bake(p)
}
function observationWheel(scene){
 const p=group(scene),rim=group(),front=group(),base=group(),gold=flat(0xffcb5c),ice=flat(0x8affff),red=lit(color.red),white=lit(color.cream),navy=lit(color.ink);
 const cy=deck+25+2.87;
 for(const side of [-1,1]){
  for(const [r,w,m] of [[25,.255,white],[24.12,.08,gold],[23,.14,red],[6.7,.18,red],[6.45,.055,ice]]){
   mesh(side>0?front:rim,new T.TorusGeometry(r,w,6,96),m,0,0,side*1.62)
  }
  for(const i of [-1,1]){
   tube(base,navy,[i*14,0,side*4],[0,cy-deck,side*2.12],.65);
   tube(base,white,[i*14,0,side*4.49],[0,cy-deck,side*2.5],.34);
   box(base,red,i*14,.36,side*4,2.6,.72,2.31)
  }
 }
 for(let i=0;i<24;i++){
  const a=pi*i/12,x=25*cos(a),y=25*sin(a);
  for(const j of [-1,1]){
   const brace=j>0?front:rim;
   tube(brace,white,[0,0,j*1.85],[x,y,j*1.62],.108);
   tube(brace,i%2?gold:ice,[6.74*cos(a),6.74*sin(a),j*1.76],[x,y,j*1.76],.039);
   for(const dir of [-1,1])tube(brace,white,[23*cos(a+pi/24*dir),23*sin(a+pi/24*dir),1.62*j],[x,y,1.62*j],.064);
   box(brace,gold,x,y,j*1.79,.43,.43,.25)
  }
  tube(rim,navy,[x,y,-1.88],[x,y,1.88],.108)
 }
 rod(rim,red,[0,0,-2.8],[0,0,2.8],2.73,2.73,32);
 rod(rim,gold,[0,0,-2.98],[0,0,2.98],2.3,2.3,32);
 rod(rim,navy,[0,0,-3.07],[0,0,3.07],1.65,1.65,32);
 p.add(bake(rim),bake(base));rim.add(bake(front));
 rim.position.set(496,cy,192);base.position.set(496,deck,192);
 rim.rotation.order='YXZ';rim.rotation.y=base.rotation.y=-.41;
 const templates=[color.red,color.sea,color.gold].map(makeCabin);
 const pods=Array.from({length:24},(_,i)=>{
  const pod=templates[i%3].clone();p.add(pod);pod.rotation.y=-.41;return pod
 });
 return (phase,rider)=>{
  // Cut away only the near spokes when looking out through the open doorway.
  front.visible=!rider;
  rim.rotation.z=phase;
  pods.forEach((pod,i)=>{const q=cabin(i,phase);pod.position.set(q.x,q.y,q.z)})
 }
}
function coasting(scene){
 const steel=lit(0x167b86),white=lit(0xd6e7e5),hot=lit(0xee4128),gold=flat(0xffc45a),ink=lit(color.ink);
 const solid=group(),fixed=group(scene);
 const n=Math.ceil(length/1.57),frames=Array.from({length:n},(_,i)=>track(i*length/n));
 // Adjacent hoops share vertices for continuous rails and track spine.
 function rail(m,x,y,r){
  const vertices=[],indices=[],k=7;
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){
   const a=pi*2*j/k,q=offset(frames[i],x+cos(a)*r,y+sin(a)*r);
   vertices.push(q.x,q.y,q.z);
   const u=i*k+j,v=i*k+(j+1)%k,b=(u+k)%(n*k),c=(v+k)%(n*k);
   indices.push(u,b,v,b,c,v)
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();
  const obj=mesh(fixed,geo,m);obj.castShadow=false
 }
 for(const j of [-1,1]){
  rail(hot,.81*j,0,.136);rail(gold,.807*j,.11,.044)
 }
 rail(hot,0,-.6,.235);
 frames.forEach((p,i)=>{
  const middle=offset(p,0,-.6);
  for(const j of [-1,1]){
   const end=offset(p,.81*j,-.044);
   tube(solid,hot,[middle.x,middle.y,middle.z],[end.x,end.y,end.z],.086)
  }
  if(i%7!==0||p.y<2.8)return;
  const x=middle.x,z=middle.z,y=middle.y;
  // Pairs of painted pylons taper towards the spine.
  for(const j of [-1,1]){
   const d=j*Math.min(4,y*.14);
   const u=x+cos(p.a)*d,v=z+sin(p.a)*d;
   tube(solid,steel,[u,-1,v],[x,y,z],.31);
   box(solid,ink,u,.04,v,1.37,.84,1.37);
   box(solid,gold,u,.5,v,1.35,.123,1.35);
   if(y>16){
    tube(solid,white,[x+(u-x)*.87,y*.13,z+(v-z)*.87],[x-(u-x)*.44,y*.56,z-(v-z)*.44],.13)
   }
  }
 });
 fixed.add(bake(solid));
 fixed.traverse(o=>{o.castShadow=false});
 const cart=group();
 for(const s of [-1,1]){
  box(cart,hot,s*.935,.564,0,.12,.78,2.46);box(cart,gold,s*1.002,.68,0,.024,.083,2.42);
  box(cart,ink,0,.33,s*.95,2.01,.47,.22);
  for(const j of [-1,1])rod(cart,ink,[s*.69,.135,j*.69],[s*.99,.135,j*.69],.164)
 }
 box(cart,steel,0,.19,0,1.97,.2,2.48);
 box(cart,hot,0,.71,-1.18,1.89,.81,.17);
 box(cart,gold,0,1.13,-1.18,1.93,.055,.2);
 box(cart,ink,0,.69,.07,1.18,.18,.75);box(cart,ink,0,1.01,.49,1.22,1.1,.22);
 tube(cart,ink,[-.88,1.04,-.49],[.88,1.04,-.49],.061);
 for(const j of [-1,1])tube(cart,white,[j*.84,.64,-.02],[j*.84,1.04,-.49],.058);
 bake(cart);
 const cars=[cart,cart.clone(),cart.clone()];scene.add(...cars);
 return (s,visible)=>{
  fixed.visible=visible;
  cars.forEach((car,i)=>{
   car.visible=visible;if(!visible)return;
   const p=track(s-i*2.85);
   car.position.set(p.x,p.y,p.z);car.rotation.set(-p.pitch,-p.a,-p.bank,'YXZ')
  })
 }
}
function promenade(scene){
 const ink=lit(color.ink),red=lit(color.red),cream=lit(color.cream),teal=lit(color.sea),lamp=flat(0xffe897);
 const src=group();
 const boards=texture(512,512,(c,w,h)=>{
  for(let i=0;i<12;i++){
   c.fillStyle=['#ce9262','#d5a073','#cca17d','#d4a174'][i%4];c.fillRect(0,i*h/12,w,h/12);
   c.fillStyle='#6a4239';c.fillRect(0,i*h/12,w,2);c.fillStyle='#fff0aa';c.fillRect(0,i*h/12+2,w,1);
   for(let j=0;j<7;j++){
    c.fillStyle='#75462a26';c.fillRect((i+j*3)*17%400,i*h/12+6+5*j,100,1)
   }
   c.fillStyle='#835e49';for(const x of [8,503])c.fillRect(x,i*h/12+20,3,3)
  }
 },true);
 const plank=lit(0xd1986e);
 function platform(x1,z1,x2,z2){
  const x=(x1+x2)/2,z=(z1+z2)/2,w=x2-x1,d=z2-z1;
  box(src,plank,x,deck-.44,z,w,.85,d);
  const map=boards.clone();map.repeat.set(w/5,d/4);
  face(scene,lit(0xffffff,{map}),x,deck,z,w,d,0,-pi/2);
  for(let i=x1+1;i<=x2;i+=7)for(const j of [z1+1,z2-1])box(src,ink,i,-.14,j,.51,1.46,.51)
 }
 platform(465,92,502,131);platform(465,131,479,168.5);platform(465,168.5,508,215.5);
 const ramp=boards.clone();ramp.repeat.set(1.4,31);
 const floor=face(scene,lit(0xffefd7,{map:ramp}),461.5,.658,153.75,7.13,123.5,0,-pi/2);floor.rotation.order='ZXY';
 floor.rotation.z=Math.atan2(1.26,7);
 function rail(x,z,X,Z){
  const n=Math.ceil(Math.hypot(X-x,Z-z)/3.35);
  for(let i=0;i<=n;i++)box(src,i%4?teal:cream,x+(X-x)*i/n,deck+.54,z+(Z-z)*i/n,.134,1.08,.134);
  for(const h of [.46,1.08])tube(src,h===1.08?cream:ink,[x,deck+h,z],[X,deck+h,Z],.055)
 }
 for(const line of [[465,92,490,92],[502,92,502,131],[502,131,495,131],[489,131,479,131],[479,131,479,168.5],[479,168.5,508,168.5],[508,168.5,508,215.5],[465,215.5,508,215.5]])rail(...line);
 for(const [x,z] of [[473,175],[474,102]]){
  box(src,teal,x,2.56,z,2.75,2.54,2.1);box(src,cream,x,3.19,z,2.79,.95,2.15);
  for(let j=-3;j<=3;j++)box(src,j%2?cream:red,x+j*.48,3.91,z,.48,.22,2.86)
 }
 for(let i=0;i<=12;i++){
  const z=95+i*9.7;
  box(src,ink,466.3,3.1,z,.145,3.76,.145);
  box(src,lamp,466.3,5,z,.49,.7,.49);box(src,ink,466.3,5.4,z,.61,.105,.61);
  if(i===12)continue;
  for(let j=0;j<7;j++){
   const h=k=>4.79-Math.sin(pi*k/7)*.72;
   tube(src,ink,[466.3,h(j),z+j*9.7/7],[466.3,h(j+1),z+(j+1)*9.7/7],.021);
   box(src,j%3?lamp:red,466.3,h(j)-.1,z+j*9.7/7,.129,.193,.129)
  }
 }
 // Neon entrance arches read from both the beach and the promenade.
 for(const [x,z,name,col] of [[467,196,'ВЫСОТА','#ffc45d'],[467,116,'ВИРАЖ','#72fff0']]){
  for(const i of [-1,1]){
   box(src,teal,x,3.96,z+4.15*i,.48,5.37,.48);
   box(src,lamp,x-.263,4,z+4.15*i,.065,5.33,.12)
  }
  box(src,red,x,6.57,z,.68,1.93,9.34);
  const mat=flat(0xffffff,{map:texture(768,160,(c,w,h)=>{
   c.fillStyle='#123749';c.fillRect(0,0,w,h);c.fillStyle=col;c.font='italic 900 104px Arial';c.textAlign='center';c.fillText(name,w/2,117);
   for(const sign of [-1,1])for(let i=-2;i<=2;i++){
    c.beginPath();c.arc(w/2+sign*(w/2-30),80+i*28,6.8,0,pi*2);c.fill()
   }
  })});
  for(const j of [-1,1])face(scene,mat,x+j*.35,6.57,z,9.04,1.72,j*pi/2)
 }
 scene.add(bake(src));
 for(const s of stations){
  const ring=mesh(scene,new T.RingGeometry(1.78,1.94,40),flat(0xffdc58,{side:T.DoubleSide}),s.x,deck+.06,s.z);
  ring.rotation.x=-pi/2
 }
}
export function boardwalk(scene){
 const wheel=observationWheel(scene),coaster=coasting(scene);
 promenade(scene);
 const guests=Array.from({length:10},(_,i)=>actor(scene,30+i));
 return (g,p,dt)=>{
  wheel(g.wheel,g.trip?.id===0&&!g.trip.outside);coaster(g.train,p.x>144&&p.z>-255);
  for(let i=0;i<guests.length;i++){
   const o=g.visitors[i],r=o.seat?168:g.lite?46:85;
   guests[i](o,g.time,dt,Math.hypot(o.x-p.x,o.z-p.z)<r)
  }
 }
}
