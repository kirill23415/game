// Software perspective renderer for older browsers without WebGL 2.
// Uses the same simulation, terrain, weapon rays and checkpoints as the 3D view.
import {xs,zs,solid,trees,dist,ramps,blocks,sight,clamp} from '../south/world.js';
import {boat,bags,places} from './places.js';
import {isBike} from '../south/bikes.js';
import {turn} from './sim.js';
const {sin,cos,abs,PI,tan,max,min}=Math;
const tau=PI*2;
export function display(canvas,level){
 const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
 const camera={yaw:0,pitch:.013,mode:0,delay:0,quality:level};
 let w,h,cx,cy,cz,fx,H,ca,sa,layers;
 function resize(){
  const k=min(1.3,Math.sqrt([520000,850000,1200000][camera.quality]/(innerWidth*innerHeight)));
  w=canvas.width=Math.floor(innerWidth*k);h=canvas.height=Math.floor(innerHeight*k)
 }
 function quality(q){camera.quality=q;resize()}
 resize();window.addEventListener('resize',resize);
 function line(x,y,a,b,col,size=1){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.strokeStyle=col;ctx.lineWidth=size;ctx.stroke()
 }
 function rect(x,y,a,b,c){ctx.fillStyle=c;ctx.fillRect(x,y,a,b)}
 function oval(x,y,a,b,c){
  ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,a,b,0,0,tau);ctx.fill()
 }
 function poly(list,c){
  ctx.beginPath();for(const v of list)ctx.lineTo(v[0],v[1]);ctx.closePath();ctx.fillStyle=c;ctx.fill()
 }
 function sky(y1,y2,a,b){
  const gr=ctx.createLinearGradient(0,y1,0,y2);gr.addColorStop(0,a);gr.addColorStop(1,b);return gr
 }
 function depth(x,z){return (x-cx)*sa-(z-cz)*ca}
 function project(x,y,z){
  const d=depth(x,z),k=fx/max(.16,d);
  return [w/2+((x-cx)*ca+(z-cz)*sa)*k,H+(cy-y)*k,k,d]
 }
 // Clip horizontal planes at the near edge before perspective division.
 function ground(x,z,sx,sz,col,y=0){
  if(depth(x,z)<-(sx+sz)*.5)return;
  let a=x-sx/2,b=z-sz/2;
  const vs=[[a,b],[a+sx,b],[a+sx,b+sz],[a,b+sz]],list=[];
  for(let j=0;j<4;j++){
   const v=vs[j],to=vs[(j+1)%4],d=depth(...v),e=depth(...to);
   if(d>.24)list.push(project(v[0],y,v[1]));
   if((d>.24)!==(e>.24)){
    const f=(.24-d)/(e-d);
    list.push(project(v[0]+f*(to[0]-v[0]),y,v[1]+f*(to[1]-v[1])))
   }
  }
  if(list.length)poly(list,col)
 }
 function sprite(o,draw,limit=123,r=3,bias=0){
  const [x,y,k,d]=project(o.x,o.y||0,o.z);
  if(d<.29||d>limit||x<-r*k||x>w+r*k)return;
  layers.push([d+bias,()=>{ctx.save();ctx.translate(x,y);ctx.scale(k,k);draw(k);ctx.restore()}])
 }
 function skyline(b,night){
  const d=depth(b.x,b.z),rad=(b.w+b.d)*.5;
  if(d+rad<.2||d>246)return;
  const i=b.id,mid=b.style==='glass';
  const paint=mid?'#5692a9':i==null?'#20858b':['#e89c79','#eed1a1','#e8c5af','#72b5b4'][i%4];
  for(const axis of [0,1]){
   const x=b.x,z=b.z,side=axis?cz-z:cx-x,edge=axis?b.d*.5:b.w*.5;
   if(abs(side)<edge)continue;
   const left=axis?x-b.w*.5:x+Math.sign(side)*edge,front=axis?z+Math.sign(side)*edge:z-b.d*.5;
   const dx=axis?b.w:0,dz=axis?0:b.d;
   const a=depth(left,front),e=depth(left+dx,front+dz);
   if(max(a,e)<.26)continue;
   const l=a<.26?(.26-a)/(e-a):0,r=e<.26?(.26-a)/(e-a):1;
   const pt=(t,y)=>project(left+dx*t,y,front+dz*t);
   const A=pt(l,0),B=pt(r,0);
   if(min(A[0],B[0])>w||max(A[0],B[0])<0)continue;
   layers.push([max(.6,(a+e)/2),()=>{
    function band(u,v,y0,y1,c){poly([pt(u,y0),pt(v,y0),pt(v,y1),pt(u,y1)],c)}
    band(l,r,0,b.h,paint);
    if(axis)band(l,r,0,b.h,'#0f284438');
    if(i==null||min(a,e)>164)return;
    const n=min(a,e)<70?7:2;
    for(let y=4.7;y<b.h-1;y+=mid?4.1:3.65){
     if(pt(l,y)[1]<0&&pt(r,y)[1]<0)break;
     for(let j=0;j<n;j++){
      const u=max(l,(j+.09)/n),v=min(r,(j+.89)/n);
      if(u<v)band(u,v,y,y+(mid?3.15:2.22),night&&(j+Math.floor(y)+i)%4===0?'#ffd797':mid?'#294e71':'#35455d')
     }
    }
    band(l,r,.08,3.35,'#49364a');band(l,r,3.18,3.48,i%2?'#ee5679':'#67dad2')
   }])
  }
 }
 function person(o,hero,cop,gang,t,raised){
  const skin='#d89869',tee=hero?(hero===2?'#13b1a7':'#ec6223'):cop?'#36537a':gang?'#ca2639':'#f1c976';
  ctx.lineCap='round';oval(0,-.02,.43,.082,'#18203455');
  const step=sin(t*10)*min(1,o.v/4)*.17;
  for(const s of [-1,1]){
   line(s*.085,-.85,s*(.113+step),-.094,'#22243b',.176);
   line(s*(.113+step)-.055,-.064,s*(.113+step)+.06,-.064,'#f4ece0',.097)
  }
  poly([[-.175,-.84],[-.256,-1.42],[0,-1.5],[.256,-1.42],[.175,-.84]],tee);
  oval(0,-1.64,.155,.196,skin);oval(0,-1.726,.174,.137,cop?'#142b49':'#271b2a');
  for(const s of [-1,1]){
   const end=raised?-1.35:-.833;
   line(.214*s,-1.37,.32*s,(-1.37+end)/2,tee,.148);
   line(.32*s,(-1.37+end)/2,.345*s,end,skin,.108)
  }
  if(o.armed){rect(.302,raised?-1.47:-.887,.105,.192,'#202333');if(raised)rect(.32,-1.47,.21,.083,'#1c2131')}
  if(gang||cop)poly([[0,-1.99],[-.13,-2.22],[.13,-2.22]],cop?'#2296fc':'#ff4936')
 }
 function auto(c,self,t){
  const bike=isBike(c),water=boat(c),police=c.type==='patrol',suv=c.type==='suv',a=c.a-camera.yaw;
  const col=police?'#f9fcff':'#'+c.color.toString(16).padStart(6,'0'),glass='#20384c';
  if(bike){
   oval(0,0,.49,.09,'#1c1a315f');ctx.rotate(-c.tilt);
   oval(0,-.305,.128,.334,'#202330');oval(.79*sin(a),-.41-c.lift,.115,.33,'#252a32');
   rect(-.267,-.942-c.lift/2,.54,.621,col);rect(-.187,-.824,.375,.086,'#ff394e');
   if(self||c.ai){
    ctx.translate(0,-.35-c.lift*.63);ctx.scale(.86,.85);
    person({v:0},self?1:0,false,false,t,true)
   }
   return
  }
  if(water){
   oval(0,-.22,2.27,.41,'#acf5ff');
   poly([[-2.21,-.97],[2.21,-.97],[1.46,.08],[-1.46,.08]],col);
   rect(-1.35,-1.72,2.7,.78,glass);for(let i of [-1,1])rect(i*.48-.31,-.75,.62,.89,'#202739');
   return
  }
  const span=1.14+1.25*abs(sin(a)),top=suv?1.95:1.51;
  oval(0,-.04,span*1.15,.197,'#14253977');
  for(const s of [-1,1])rect(s*span*.81-.184,-.64,.374,.64,'#17202b');
  poly([[-span,-.24],[-span,-1.02],[-span*.69,-top],[span*.66,-top],[span,-1.02],[span,-.24]],col);
  poly([[-span*.68,-top+.095],[span*.63,-top+.095],[span*.85,-1.005],[-span*.85,-1.005]],glass);
  rect(-span,-.835,2*span,.39,'#162331');rect(-span,-.29,span*2,.139,glass);
  for(const s of [-1,1]){
   rect(s*span*.692-span*.235,-.773,span*.469,.182,cos(a)<0?'#fff6c1':c.brake?'#ff1d1b':'#ed4851');
   if(police)rect(s*.37-.32,-top-.134,.65,.14,s*sin(t*13)>0?'#228bff':'#ff3158')
  }
  rect(-.204,-.71,.408,.137,'#fff4cb')
 }
 function render(g,dt){
  const p=g.pos(),ride=g.ride,sea=boat(ride),t=g.time,dusk=g.dusk,night=dusk===2;
  camera.delay-=dt;
  if(ride&&camera.delay<=0){
   camera.yaw+=turn(camera.yaw,p.a)*(1-Math.exp(-dt*5.6));
   camera.pitch+=(.201-camera.pitch)*(1-Math.exp(-dt*4))
  }
  const first=camera.mode===2,far=camera.mode===1;
  const a=camera.yaw,angle=clamp(camera.pitch,-.55,.69);
  sa=sin(a);ca=cos(a);
  let r=first?-.16:ride?(sea?13:isBike(p)?5.2:7.4)+(far?3.55:0):far?6.2:g.aim?2.31:3.99;
  const side=ride||first?0:g.aim?.46:.55;
  while(!sea&&r>.64&&!sight(p,{x:p.x-r*sa+side*ca,z:p.z+r*ca+side*sa}))r-=.28;
  cx=p.x-r*sa+side*ca;cz=p.z+r*ca+side*sa;cy=max(.46,(ride&&!first?1.1:1.51)+p.y+tan(angle)*r);
  fx=h*(g.aim?1.24:.855);H=h/2-fx*tan(angle);
  camera.ray={x:cx,y:cy,z:cz,dx:sa*cos(angle),dy:-sin(angle),dz:-ca*cos(angle),a,pitch:angle};
  g.lite=true;layers=[];
  const colors=[['#3785d8','#ffefd3','#409bc5'],['#70529a','#ffb768','#8a6173'],['#071027','#324560','#123456']][dusk];
  rect(0,0,w,h,sky(H-.85*h,H,colors[0],colors[1]));
  const sun=w*.5+fx*turn(a,.46);
  oval(sun,H-h*.24,h*.064,h*.064,night?'#edfaff':'#fff5bd');
  for(let i=0;i<56;i++){
   const x=w*.5+fx*turn(a,i*tau/56),d=h*(.052+.17*sin(i*23)**2);
   if(cos(i*tau/56-PI*.5)>.68)continue;
   rect(x,H-d,w*.072,d,night?'#18263f':'#8b94a8')
  }
  rect(0,H,w,max(0,h-H),sky(H,h,colors[2],night?'#063451':'#1ab7bb'));
  ground(12,0,910,770,'#b4b1ac');ground(448,0,37,770,'#f6dcac');
  for(const b of blocks)if(b.park)ground(b.x,b.z,95,95,'#6ba568');
  for(const x of xs)ground(x,0,20,740,'#565967');
  for(const z of zs)ground(0,z,860,20,'#565967');
  for(const x of xs)for(const z of zs){
   if(abs(cx-x)>174||abs(cz-z)>175)continue;
   if(z<360)ground(x,z+60,.29,100,'#f7c55a');
   if(x<420)ground(x+60,z,100,.29,'#f7c55a');
   for(let i of [-1,1]){
    if(z<360)ground(x+i*9.6,z+60,.21,98,'#ffffec');
    if(x<420)ground(x+60,z+i*9.6,98,.21,'#ffffec')
   }
  }
  for(const b of solid)skyline(b,night);
  for(const [x,z,v] of trees)sprite({x,z},()=>{
   const height=5+v*5;
   line(0,0,-.35,-height,'#765345',.37);
   for(let i=-3;i<=3;i++)poly([[-.3,-height],[.7*i,-height-1+.15*i*i],[1.14*i,-height-1.53+.34*i*i],[.49*i,-height-.3+.145*i*i]],i%2?'#206744':'#478650')
  },104,4);
  sprite({x:496,z:192},()=>{
   for(let j of [-1,1])line(0,-30,j*12,0,'#be594c',1);
   ctx.translate(0,-30);ctx.rotate(t*.105);ctx.strokeStyle='#e8d6b3';ctx.lineWidth=.88;
   ctx.beginPath();ctx.arc(0,0,24,0,tau);ctx.stroke();
   for(let i=0;i<24;i++){
    ctx.rotate(tau/24);line(0,0,0,24,'#eee2ca',.23);
    rect(-1.5,22,3,2.2,i%2?'#d85834':'#239391')
   }
  },245,28);
  for(const r of ramps)sprite(r,()=>{poly([[-3,0],[3,0],[3,-1.45],[-3,-1.45]],'#323744');rect(-3,-1.46,6,.17,'#f7aa39')});
  g.visiblePeople=new Set();
  for(const v of g.peds)if(!v.out&&dist(p,v)<38){
   g.visiblePeople.add(v);sprite(v,()=>person(v,0,false,false,t,false))
  }
  for(const e of g.enemies)if(e.active&&e.hp>0&&dist(p,e)<96)sprite(e,()=>person(e,0,e.cop,!e.cop,t,e.armed));
  for(const c of [...g.cars,...g.cops,g.boat])if(c.active&&c!==ride&&dist(c,p)<(isBike(c)?46:boat(c)?169:71))sprite(c,()=>auto(c,false,t),175);
  for(const b of g.targets)if(!b.down)sprite({x:b.x,z:b.z},()=>{
   line(0,0,0,-b.y,'#293339',.09);
   for(let j=5;j>0;j--)oval(0,-b.y,j*.14,j*.14,j%2?'#e83823':'white')
  });
  for(let i=0;i<bags.length;i++)if(!g.got.includes(i))sprite(bags[i],()=>{
   rect(-.5,-1.03,1,.46,'#148d6d');rect(-.5,-.93,1,.1,'#fbdf61')
  });
  for(let o of places)if(o.id>0)sprite(o,()=>oval(0,0,2.1,.18,'#48f4dd88'),56,2,3);
  if(g.goal)sprite(g.goal,()=>{
   const r=g.race?12:4;
   rect(-r,-4,r*2,4,'#ffcb3540');oval(0,0,r,1,'#ffd655ba');
   poly([[-2,-6],[2,-6],[0,-4]],'#ffd455')
  },300,15);
  if(g.heat>=4)sprite({x:p.x+sin(t*.56)*27,z:p.z-cos(t*.56)*27,y:16},()=>{
   oval(0,0,2.51,1.4,'#28304a');line(0,-1.68,0,.2,'#273042',.17);line(-5,-1.74,5,-1.74,'#182138',.17);
   line(1,0,6,-1.1,'#222d43',.65);oval(6,-1.1,.4,.34,'#ff2441')
  });
  layers.sort((a,b)=>b[0]-a[0]);for(let [,draw] of layers)draw();
  if(dusk)rect(0,0,w,h,night?'#030d375e':'#ec653624');
  if(!first&&!g.dead){
   const [x,y,k]=project(p.x,p.y,p.z);ctx.save();ctx.translate(x,y);ctx.scale(k,k);
   if(ride)auto(p,true,t);else person(p,g.hero+1,false,false,t,p.raised);
   ctx.restore()
  }else if(!ride&&first&&g.armed){
   const x=w/2+h*.14;poly([[x,h*.72],[x+h*.13,h*.7],[x+h*.21,h],[x,h]],'#422d2b');
   rect(x,h*.635,h*.123,h*.154,'#23283c');rect(x,h*.64,h*.123,h*.029,'#60657a')
  }
  for(const l of g.lines){
   const m=project(l.a.x,l.a.y,l.a.z),u=project(l.b.x,l.b.y,l.b.z);
   if(u[3]>.1)line(m[3]>.2?m[0]:w*.6,m[3]>.2?m[1]:h*.67,u[0],u[1],l.foe?'#ff6847':'#ffde76',1.7)
  }
 }
 return {camera,render,resize,quality}
}
