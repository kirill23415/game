import {T,lit,flat,group,mesh,box,rod,oval,bake,V,rgb,face} from '../south/shape.js';
import {PI,cos,sin,rng,islands,ramps,dist} from './ocean.js';
import {label} from './craft.js';
const salt=lit(0xfff8de),rust=lit(0xc04429),red=lit(0xf23e1a),steel=lit(0x58687a),dark=lit(0x162d38),glass=lit(0x25749a),gold=lit(0xffae14),wood=lit(0xb27446),lime=flat(0x44ffd6),sun=flat(0xffef9b);
const random=rng(421),pick=a=>a[Math.floor(random()*a.length)];
const surface=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true});
const rock=[0x565463,0x767573,0x6d685d,0xa4876e],grass=[0x3d7d40,0x85ac42,0x669d3e,0x34794a];
function landscape(parent,o){
 const {r,h,kind}=o,p=group(parent,o.x,0,o.z);
 const pos=[],cols=[],idx=[];
 const vertex=(x,y,z,c,f=1)=>{pos.push(x,y,z);cols.push(c.r*f,c.g*f,c.b*f);return pos.length/3-1};
 // Irregular rings describe a sandbar, vegetated slopes and basalt peaks.
 const rings=kind==='rock'?[[1,-.26,0x605756],[.91,.28,0x71625a],[.67,.74,0x827165],[.25,.96,0x827767],[0,1,0x8d8179]]:
 [[1.015,-.1,0xcbb788],[.97,.015,0xffda97],[.876,.058,0xf8d796],[.806,.106,0xb9c85a],[.715,.178,0x549244],[.665,.33,0x35733e],[.548,.365,0x71992f],[.49,.53,0x71685b],[.445,.68,0x746458],[.381,.76,0x536538],[.325,.9,0x45813c],[.252,.976,0x558f3b],[.132,1,0x70a74c],[0,1,0x88a940]];
 const n=kind==='rock'?11:30,phase=random()*5;
 for(let j=0;j<rings.length;j++){
  let [s,y,c]=rings[j];
  for(let i=0;i<n;i++){
   const a=i*PI*2/n,w=.127*sin(a*3+phase)+.07*sin(a*7+phase*3)+.092*(random()-.5),k=r*s*(1+w*(s>.78?.21:1));
   const zoff=j>3&&s>.14?(random()-.5)*.081:0;
   const id=vertex(cos(a)*k,h*(y+zoff),sin(a)*k,rgb(c),.8+random()*.34);
   if(j){const b=i===n-1?id-i:id+1;idx.push(id-n,id,b,b,b-n,id-n)}
  }
 }
 function boulder(x,y,z,size,height,color){
  const start=pos.length/3;
  for(let j=0;j<3;j++)for(let i=0;i<6;i++){
   const a=i*PI/3,k=size*(.86+random()*.25)*(j===2?.62:1),c=rgb(color);
   const q=vertex(x+cos(a)*k,y+height*([-.56,.49,.83][j]+random()*.21),z+sin(a)*k,c,(.55+j*.26)*(.72+random()*.39));
   const b=i===5?q-5:q+1;
   if(j)idx.push(q-6,q,b,b,b-6,q-6)
  }
  for(let i=1;i<5;i++)idx.push(start+12,start+13+i,start+12+i)
 }
 function palm(x,y,z,H){
  const dx=(random()-.5)*H*.44,dz=(random()-.5)*H*.44;
  for(let j=0;j<5;j++)for(let i=0;i<5;i++){
   const a=i*PI*.4,k=H*(.024-j*.002),u=j/4;
   const q=vertex(x+dx*u*u+cos(a)*k,y+u*H,z+dz*u*u+sin(a)*k,rgb(0x996239),.68+random()*.5);
   if(j){const b=i===4?q-4:q+1;idx.push(q-5,q,b,b,b-5,q-5)}
  }
  for(let j=0;j<12;j++){
   const a=j*2.4,l=H*(random()*.22+.34),c=rgb(pick(grass)),lift=random()*.32-.04;
   for(let i=0;i<6;i++){
    const u=i*.2,wx=x+dx+cos(a)*l*u,wz=z+dz+sin(a)*l*u;
    for(let s=-1;s<=1;s++){
     const k=H*.078*sin(PI*u)*s;
     const yy=y+H*(1+.17*sin(PI*u)+u*lift-u*u*.232)-Math.abs(k)*.54;
     const q=vertex(wx-sin(a)*k,yy,wz+cos(a)*k,c,1.18-.5*u);
     if(i&&s>-1)idx.push(q,q-1,q-3,q-3,q-1,q-4)
    }
   }
  }
 }
 if(kind!=='rock'){
  for(let i=0;i<Math.min(85,r*1.5);i++){
   const a=i*2.4,k=.37+random()*.37,s=r*(.048+random()*.113);
   boulder(r*k*cos(a),h*(.74-k)*1.5+h*.077,r*k*sin(a),s,s*(.67+random()),k>.49?pick(grass):pick(rock))
  }
  for(let i=0;i<13;i++){
   const a=random()*6.28,k=r*(.9+.068*random()),s=r*(.03+random()*.084);
   boulder(k*cos(a),.02*h,k*sin(a),s,s*1.18,pick(rock))
  }
  for(let i=0;i<Math.min(18,Math.round(r/3));i++){
   const a=random()*6.28,k=r*(.793+.077*random());
   palm(k*cos(a),.038*h,k*sin(a),Math.min(16,r*.29)*(.54+random()*.65))
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(cols,3));geo.setIndex(idx);geo.computeVertexNormals();
 mesh(p,geo,surface);
 return p
}
function lighthouse(parent,x,y,z,s=1){
 const b=group();
 rod(b,steel,[0,-2,0],[0,1.4,0],6,5.2,24);
 for(let i=0;i<5;i++){
  rod(b,i%2?red:salt,[0,i*5+1.4,0],[0,i*5+6.4,0],4.8-i*.34,4.46-i*.34,24);
  for(let j=0;j<4;j++){let a=j*PI/2;box(b,dark,(4.72-i*.34)*sin(a),3.8+i*5,(4.72-i*.34)*cos(a),.86,1.66,.38).rotation.y=a}
 }
 rod(b,dark,[0,26,0],[0,26.8,0],4.49,4.49,24);rod(b,sun,[0,26.8,0],[0,31.5,0],2.56,2.56,20);
 rod(b,red,[0,31.4,0],[0,34,0],3.86,.45,24);rod(b,dark,[0,34,0],[0,37,0],.125);
 for(let i=0;i<12;i++){
  const a=i*PI/6;
  rod(b,dark,[2.57*cos(a),26,2.57*sin(a)],[2.57*cos(a),31.5,2.57*sin(a)],.139);
  rod(b,salt,[4.22*cos(a),26,4.22*sin(a)],[4.22*cos(a),28,4.22*sin(a)],.068);
  rod(b,salt,[4.22*cos(a),28,4.22*sin(a)],[4.22*cos(a+PI/6),28,4.22*sin(a+PI/6)],.079)
 }
 box(b,salt,5,1.4,3,8,6,7);box(b,red,5,4.57,3,9,.95,8);box(b,glass,5,1.8,6.57,5,2,.25);
 bake(b);parent.add(b);b.position.set(x,y,z);b.scale.setScalar(s);
 const beam=group(parent,x,y+29*s,z);
 const mist=new T.MeshBasicMaterial({color:0xffefad,transparent:true,opacity:.112,depthWrite:false,side:T.DoubleSide});
 rod(beam,mist,[0,0,0],[148,-11,0],1.3,12,24);
 return beam
}
function port(parent){
 const p=group();
 // Storm doors. The central channel is open for the rescue vessel.
 for(let j of [-1,1]){
  box(p,steel,39*j,9,911,16,23,13);box(p,salt,39*j,20,911,18,5,16);
  for(let k=0;k<5;k++)box(p,dark,39*j,4+3.2*k,911,16.45,.36,13.4);
  box(p,lime,30.8*j,9,911,.67,15,13.42);box(p,gold,39*j,23,911,18.4,1.1,16.3);
  box(p,glass,39*j,20.6,911,18.3,2.26,16.17);
  rod(p,gold,[39*j,23,911],[39*j,34,911],.28);
  box(p,lime,39*j,34,911,.7,1,.7)
 }
 box(p,dark,0,18,911,69,3,9);
 for(let i=-10;i<=10;i++)box(p,gold,i*2.7,17.25,911,1.3,1.34,9.26).rotation.z=.48;
 // Working pier with crane and stacked cargo.
 box(p,dark,44,1,108,44,4,27);box(p,steel,44,3,108,44.6,.5,27.6);
 for(let i=0;i<17;i++)box(p,pick([red,gold,glass]),26+(i%8)*4.7,5.1+3.4*Math.floor(i/8),112,4.5,3.59,10);
 rod(p,gold,[53,2,99],[53,33,99],1.9);box(p,gold,53,30,99,4,4,35);
 box(p,dark,53,31,114,6,5,9);box(p,glass,53,27,96,5,5,7);
 rod(p,steel,[53,29,86],[53,9,86],.12);box(p,red,53,8,86,1.6,1.67,1.6);
 // Hospital ship.
 box(p,dark,-568,.39,650,47,5,17);box(p,salt,-568,3,650,46,4,16);
 box(p,salt,-571,7,650,33,6,13);box(p,salt,-574,12,650,18,5,12);
 box(p,glass,-574,13,650,18.3,2.3,12.3);box(p,salt,-574,15,650,20,.9,14);
 for(let i=0;i<9;i++)box(p,glass,-586+i*3.5,8,650,2,2,13.3);
 for(let w of [1,4])box(p,red,-561,4,650,w*1.1,4.4/w,16.45);
 rod(p,steel,[-577,15,650],[-577,23,650],.19);
 for(let o of ramps){
  const b=group(p,o.x,0,o.z);b.rotation.y=-o.a;
  box(b,dark,0,.62,1,17.8,1.53,14.5).rotation.x=.235;
  for(let i of [-1,1]){
   box(b,gold,i*8.2,1.4,1,1,1.18,14.5).rotation.x=.235;
   for(let k=-1;k<2;k++){
    const chevron=group(b,0,1.53-k*.761,1+k*3.25);chevron.rotation.x=.235;
    box(chevron,lime,3.26*i,0,0,7.35,.12,1.32).rotation.y=-i*.39
   }
  }
 }
 parent.add(bake(p))
}
export function coast(scene){
 const land=islands.map(o=>landscape(scene,o)),beams=[lighthouse(scene,219,28,-937,1.44),lighthouse(scene,83,32,704,.84)];
 port(scene);
 const birds=Array.from({length:18},()=>{let p=group(scene);for(let j of [-1,1]){const wing=box(p,dark,j*.67,0,0,1.32,.078,.32);wing.rotation.y=.22*j}return p});
 return (p,t,high)=>{
  land.forEach((m,i)=>m.visible=dist(islands[i],p)<(high?1020:575)+islands[i].r);
  for(let b of beams)b.rotation.y=t*.61;
  birds.forEach((b,i)=>{
   const a=i*2.4+t*.092;
   b.position.set(p.x+120*sin(a+i*.3),22+12*sin(a),p.z+161*cos(a+i*.3));b.rotation.y=a-PI*.5;
   b.children.forEach((w,j)=>w.rotation.z=(j?1:-1)*(.12+sin(i+t*4)*.34))
  })
 }
}
