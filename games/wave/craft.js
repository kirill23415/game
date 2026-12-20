import {T,group,mesh,box,oval,rod,bake,V,texture,flat,lit,face,pi} from '../south/shape.js';
import {sin,cos,dist,approach,swell} from './ocean.js';
const dark=lit(0x162b38),coal=lit(0x19212d),black=lit(0x090e15),steel=lit(0x91a7b5),white=lit(0xf3f4ef),red=lit(0xe93216),orange=lit(0xff6807),signal=flat(0xffb029),yellow=lit(0xffcf25),skin=lit(0xc77d50),helmet=lit(0xffe4af);
export function label(root,text,x,y,z,w,h,fg='#fff',bg='transparent',a=0){
 const map=texture(512,128,c=>{
  c.fillStyle=bg;c.fillRect(0,0,512,128);c.fillStyle=fg;c.font='italic 900 117px Arial';c.textAlign='center';c.fillText(text,256,106,485)
 });
 return face(root,flat(0xffffff,{map,transparent:true,depthWrite:false}),x,y,z,w,h,a)
}
function hoop(p,m,x,y,z,r,s,rx=0,ry=0){
 const a=mesh(p,new T.TorusGeometry(r,s,9,32),m,x,y,z);
 a.rotation.set(rx,ry,0);return a
}
function driver(p,x,z,vest,hat){
 const b=group(p,x,.78,z);
 box(b,dark,0,.23,.04,.49,.63,.32);
 oval(b,vest,0,.58,0,.31,.49,.23);
 box(b,vest,0,.68,.02,.51,.51,.36);
 oval(b,skin,0,1.101,-.04,.178,.225,.18);
 oval(b,black,0,1.16,.036,.19,.183,.144);
 oval(b,hat,0,1.242,-.026,.202,.126,.19);
 box(b,hat,0,1.235,-.198,.28,.031,.18);
 box(b,coal,0,1.111,-.196,.344,.055,.038);
 for(let s of [-1,1]){
  rod(b,dark,[.256*s,.837,0],[s*.31,.527,-.24],.09);
  rod(b,skin,[s*.31,.527,-.24],[s*.189,.68,-.54],.064);
  box(b,black,.175*s,.67,.201,.046,.465,.04);
  box(b,white,.175*s,.787,.225,.054,.15,.025)
 }
 box(b,dark,0,.19,.27,.59,.74,.17);
 box(b,coal,0,.47,.29,.56,.18,.2);
 box(b,steel,0,.38,.38,.43,.045,.023)
}
// Join changing hull sections, keel first. The bow narrows and rises towards -Z.
function hull(p,m){
 const strips=[[-4.48,.09,.92,1.22],[-4.04,.71,.18,1.18],[-3.5,1.16,-.18,1.08],[-2.1,1.54,-.66,.92],[-.34,1.63,-.83,.84],[2.83,1.56,-.79,.81],[3.42,1.4,-.46,.77]];
 const verts=[];
 const rings=strips.map(([z,w,b,t])=>[[0,b,z],[-w*.87,b+(t-b)*.37,z],[-w,t-.18,z],[-w*.88,t,z],[w*.88,t,z],[w,t-.18,z],[w*.87,b+(t-b)*.37,z]]);
 for(let i=1;i<rings.length;i++){
  const a=rings[i-1],b=rings[i];
  for(let j=0;j<7;j++){let k=(j+1)%7;verts.push(...a[j],...b[j],...a[k],...b[j],...b[k],...a[k])}
 }
 const end=rings.at(-1);
 for(let j=1;j<6;j++)verts.push(...end[0],...end[j+1],...end[j]);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.computeVertexNormals();
 mesh(p,geo,m);
 for(let j of [-1,1]){
  const points=strips.map(([z,w,b,t])=>V(j*w,t-.16,z));
  const curve=new T.CatmullRomCurve3(points);
  mesh(p,new T.TubeGeometry(curve,42,.33,16,false),m);
  mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q=>q.clone().add(V(j*.039,-.19,0)))),42,.32,16,false),coal);
  for(let t of [.23,.29,.73,.88]){
   const a=curve.getPoint(t),b=curve.getPoint(t+.028);
   rod(p,white,a.toArray(),b.toArray(),.342,.342,20)
  }
  const last=points.at(-1);
  oval(p,m,...last.toArray(),.33,.33,.41);
  box(p,white,1.4*j,.89,2.41,.12,.14,1.42);
  for(let [z,h] of [[-3.2,1.55],[-1.53,1.39],[.7,1.33],[2.6,1.27]]){
   const x=(z<-3?1.19:1.51)*j;
   rod(p,steel,[x,.93,z],[x,h,z],.034)
  }
  rod(p,steel,[1.19*j,1.55,-3.2],[1.51*j,1.39,-1.53],.039);
  rod(p,steel,[1.51*j,1.39,-1.53],[1.51*j,1.27,2.6],.037)
 }
}
export function speedboat(parent,paint=0xff5806,npc=false){
 const root=group(parent),boat=group(),m=lit(paint);
 hull(boat,m);
 box(boat,dark,0,.845,.6,2.73,.065,4.9);
 box(boat,m,0,1.045,-1.16,2.37,.47,.86);
 box(boat,coal,0,1.236,-1.12,2.46,.15,.86);
 box(boat,m,0,1.04,2.59,2.63,.44,.78);box(boat,white,0,1.29,2.59,2.48,.075,.61);
 for(let j of [-1,1]){
  box(boat,m,j*1.263,.965,.48,.19,.268,4.53);
  box(boat,black,j*.668,1.37,-.854,.498,.14,.24);
  rod(boat,steel,[j*1.177,.88,1.91],[j*1.107,2.415,1.59],.059);
  rod(boat,steel,[j*1.177,.88,2.594],[j*1.107,2.415,1.92],.059);
  rod(boat,white,[j*1.107,2.415,1.59],[j*1.107,2.415,1.92],.075);
  box(boat,j>0?flat(0x0dff82):flat(0xff2a18),j*1.09,2.512,1.78,.12,.114,.168);
  rod(boat,steel,[j*1.13,1.274,-1.45],[j*1.08,1.826,-1.21],.042);
  if(!npc||j===-1)driver(boat,j*.59,.19,j===1?orange:red,j===1?white:coal)
 }
 rod(boat,steel,[-1.08,1.826,-1.21],[1.08,1.826,-1.21],.037);
 box(boat,white,0,2.41,1.758,2.29,.154,.457);
 rod(boat,dark,[.91,2.4,1.766],[.98,3.71,1.91],.026,.011);
 rod(boat,dark,[-.903,2.4,1.766],[-.975,3.006,1.856],.029,.011);
 box(boat,signal,0,2.58,1.775,.62,.136,.29);box(boat,black,0,2.494,1.775,.689,.068,.32);
 hoop(boat,red,.85,1.638,2.51,.342,.091);
 for(let j=0;j<4;j++){
  const a=j*pi/2+.74;box(boat,white,.85+.34*cos(a),1.638+.34*sin(a),2.516,.179,.112,.178).rotation.z=a
 }
 box(boat,coal,-.684,1.508,2.557,.854,.39,.532);
 box(boat,yellow,-.684,1.731,2.557,.868,.082,.542);
 for(let s of [-1,1]){
  const x=.492*s;
  box(boat,black,x,.201,3.53,.49,1.245,.54);
  box(boat,coal,x,.746,3.76,.716,.763,.79);
  oval(boat,dark,x,1.086,3.76,.362,.169,.398);
  box(boat,black,x,.9,4.154,.638,.332,.014);
  box(boat,white,x,.967,4.17,.53,.081,.018);box(boat,red,x,.878,4.17,.41,.049,.019);
  for(let k=0;k<4;k++)box(boat,steel,x,.533+.036*k,4.158,.451,.009,.03)
 }
 root.add(bake(boat));
 const glass=new T.MeshPhongMaterial({color:0x14485e,specular:0xdefaff,transparent:true,opacity:.72,side:T.DoubleSide});
 box(root,glass,0,1.56,-1.331,2.22,.56,.042).rotation.x=.416;
 label(root,npc?'T–2':'09',0,1.088,2.99,1.45,.347);
 return root
}
export function raft(parent){
 const p=group();
 const r=hoop(p,orange,0,.31,0,2.04,.45,pi/2);
 r.scale.y=1.23;
 rod(p,coal,[0,-.06,0],[0,.24,0],2.15,2.15,16);
 for(let j=0;j<3;j++){
  let k=group(p);k.rotation.y=j*2.094;
  driver(k,0,.83,j===0?red:orange,j===1?white:yellow);
  k.position.y=-.565
 }
 for(let k=0;k<8;k++){
  let a=k*pi/4;box(p,white,2.047*cos(a),.315,2.51*sin(a),.944,.87,.29).rotation.y=-a
 }
 const root=group(parent);root.add(bake(p));return root
}
export function beacon(parent){
 const p=group();rod(p,dark,[0,-.5,0],[0,.55,0],1.25,1.46,16);rod(p,yellow,[0,.56,0],[0,.85,0],1.45,1.06,16);
 rod(p,white,[0,.8,0],[0,2.55,0],.31,.19);oval(p,signal,0,2.65,0,.25,.28,.25);
 const root=group(parent);root.add(bake(p));return root
}
export function rig(root,b,t,storm){
 const {x,z,a,h=0,v=0}=b;
 const sea=(u,w)=>swell(x+sin(a)*u+cos(a)*w,z-cos(a)*u+sin(a)*w,t)*(storm?1.52:1);
 const y=sea(0,0);
 root.position.set(x,y+.06+h,z);
 root.rotation.set(h?.025*b.vy:(sea(2,0)-sea(-2,0))*.235+v*.00195,-a,(sea(0,1)-sea(0,-1))*.36-(b.bank||0),'YXZ')
}
