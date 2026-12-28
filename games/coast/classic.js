import {scanners,angle as scanAngle,halfAngle} from './east.js';
import {closed,entries} from './access.js';
import {plan} from './plan.js';
import {rideCamera,gates,stations,track,length,offset,cabin} from './park.js';
import {wheelPosition} from './road.js';
import {focusPoint} from './driveby.js';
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
  ctx.lineCap='round';if(!o.seat)oval(0,-.02,.43,.082,'#18203455');
  const step=sin(t*10)*min(1,o.v/4)*.17;
  for(const s of [-1,1]){
   if(o.seat){line(s*.09,-.84,s*.16,-.63,'#22243b',.17);continue}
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
 function axle(c,i){
  const [x,y,k]=project(c.x,c.y,c.z),v=wheelPosition(c,i),[u,f,p,d]=project(v.x,v.y,v.z);
  const r=(isBike(c)?.35:.39)*(1-.31*c.flat[i]);
  if(d<.3)return {x:0,y:-r,r,s:1};
  return {x:(u-x)/k,y:(f-y)/k,r:r*p/k,s:p/k}
 }
 function rim(c,i,v,side){
  const width=v.r*(abs(side)*.72+(isBike(c)?.32:.39));
  oval(v.x,v.y,width,v.r,'#17212c');
  if(abs(side)>.23||c.broken)oval(v.x,v.y,width*.7,v.r*.65,c.flat[i]?'#e0a377':'#829199')
 }
 function auto(c,self,t){
  const bike=isBike(c),water=boat(c),police=c.type==='patrol',suv=c.type==='suv',a=c.a-camera.yaw;
  const col=police?'#f9fcff':'#'+c.color.toString(16).padStart(6,'0'),glass='#20384c';
  if(bike){
   const rear=axle(c,1),front=axle(c,0),side=-sin(a);
   oval(0,0,.57,.105,'#1c1a315f');
   for(const [v,i] of [[rear,1],[front,0]]){
    line(v.x,v.y,0,-.84-c.lift*.66,'#172336',.155);rim(c,i,v,side)
   }
   ctx.translate(rear.x*.43,rear.y*.3);ctx.rotate(-c.tilt);
   rect(-.267,-.942-c.lift/2,.54,.66,col);rect(-.187,-.824,.375,.086,'#ff394e');
   if(self||c.ai){
    ctx.translate(0,-.89-c.lift*.62);
    for(const sign of [-1,1]){
     line(.125*sign,.02,.285*sign,.16,'#222338',.157);
     line(.285*sign,.16,.24*sign,.42,'#26283d',.132);
     line(.206*sign,.438,.287*sign,.438,'#f9f0d3',.078)
    }
    line(0,-.025,0,-.44,self?'#df5b27':'#459aa2',.413);
    oval(0,-.61,.164,.183,'#2f2326');
    for(const s of [-1,1]){
     const shooting=self&&s===1&&c.lean>.22;
     line(.21*s,-.413,.356*s,shooting?-.49:-.139,'#c77956',.119);
     if(shooting)line(.356,-.49,.49,-.583,'#252332',.088)
    }
   }
   return
  }
  if(water){
   oval(0,-.22,2.27,.41,'#acf5ff');
   poly([[-2.21,-.97],[2.21,-.97],[1.46,.08],[-1.46,.08]],col);
   rect(-1.35,-1.72,2.7,.78,glass);for(let i of [-1,1])rect(i*.48-.31,-.75,.62,.89,'#202739');
   return
  }
  const side=-sin(a),indices=abs(side)>.52?(side>0?[0,1]:[2,3]):cos(a)>0?[1,3]:[0,2];
  const v=axle(c,indices[0]),u=axle(c,indices[1]);
  const dx=(v.x+u.x)*.5,dy=(v.y+u.y+v.r+u.r)*.5,scale=clamp((v.s+u.s)*.5,.65,1.85);
  ctx.save();ctx.translate(dx,dy);ctx.scale(scale,scale);
  const span=max(1.12+.97*abs(side),abs(u.x-v.x)/scale*.5+.17),top=suv?1.86:1.46;
  oval(0,-.04,span*1.15,.197,'#14253977');

  poly([[-span,-.24],[-span,-1.02],[-span*.69,-top],[span*.66,-top],[span,-1.02],[span,-.24]],col);
  poly([[-span*.68,-top+.095],[span*.63,-top+.095],[span*.85,-1.005],[-span*.85,-1.005]],glass);
  rect(-span,-.835,2*span,.39,'#162331');rect(-span,-.29,span*2,.139,glass);
  for(const s of [-1,1]){
   rect(s*span*.692-span*.235,-.773,span*.469,.182,cos(a)<0?'#fff6c1':c.brake?'#ff1d1b':'#ed4851');
   if(police)rect(s*.37-.32,-top-.134,.65,.14,s*sin(t*13)>0?'#228bff':'#ff3158')
  }
  rect(-.204,-.71,.408,.137,'#fff4cb');
  if(self&&c.opening){
   const side=cos(a)>=0?-1:1,f=c.lean;
   const x=-.65*cos(a)-.58*cos(a)*f,y=-(suv?1.26:1.11)-.39*f;
   const glassX=-.65*cos(a)-.28;
   rect(glassX,-top+.08,.56,top-1.14,'#111722');
   if(f>0){
    line(-.75*cos(a),-1.04,x,y+.12,'#eb6331',.33);
    oval(x,y,.148,.19,'#c48864');oval(x,y-.1,.16,.122,'#261826');
    line(x,y+.19,x+.29*side,y+.19,'#ce8961',.107);
    rect(x+.26*side-.075,y+.073,.154,.177,'#262438')
   }
   const height=(top-1.14)*(1-c.glass);
   if(height>0){rect(glassX,-1.06-height,.56,height,'#4b798e');rect(glassX,-1.06-height,.56,.017,'#aadbff')}
  }
  ctx.restore();
  rim(c,indices[0],v,side);rim(c,indices[1],u,side)
 }
 // Paint the same rides on computers without WebGL. Reuse all fixed rail endpoints.
 const trackSegments=[];
 const railCount=214;
 const rails=Array.from({length:railCount},(_,i)=>{
  const q=track(i*length/railCount);
  return [offset(q,-.81,0),offset(q,.81,0),offset(q,0,-.54)]
 });
 rails.forEach(([left,right,m],i)=>{
  const [a,b]=rails[(i+1)%railCount];
  trackSegments.push([left,a,.25,'#f24324'],[right,b,.25,'#f24324'],[left,right,.13,'#a03827']);
  if(i%5===0&&m.y>2)for(const s of [-1,1]){
   const foot=offset(track(i*length/railCount),s*min(3,m.y*.16),0);
   trackSegments.push([{...foot,y:-1},m,.52,'#137e88'],[m,s<0?left:right,.25,'#ec4628'])
  }
 });
 function beam(a,b,width,color){
  let d=depth(a.x,a.z),e=depth(b.x,b.z);
  if(max(d,e)<.22||min(d,e)>294)return;
  const clip=()=>{
   const f=(.22-d)/(e-d);
   return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,z:a.z+(b.z-a.z)*f}
  };
  if(d<.22)a=clip();else if(e<.22)b=clip();
  const u=project(a.x,a.y,a.z),v=project(b.x,b.y,b.z);
  const k=clamp(width*2*fx/(u[3]+v[3]),.61,h*.24);
  if(max(u[0],v[0])< -k||min(u[0],v[0])>w+k||max(u[1],v[1])< -k||min(u[1],v[1])>h+k)return;
  layers.push([(u[3]+v[3])*.5,()=>line(u[0],u[1],v[0],v[1],color,k)])
 }
 function park(g){
  if(cx<178||cz< -261||cz>490)return;
  for(const [lo,hi,end] of gates){
   ground((end+458)/2,(lo+hi)/2,end-458,hi-lo,'#d39c6a',min(1.28,cy-.14));
   for(let z=lo;z<hi;z+=1.4)ground((end+458)/2,z,end-458,.027,'#ae754d',min(1.28,cy-.14))
  }
  for(const s of stations){
   const at=i=>({x:s.x+1.89*sin(i*PI/12),z:s.z+1.89*cos(i*PI/12),y:1.34});
   for(let i=0;i<24;i++)beam(at(i),at(i+1),.14,'#ffe071')
  }
  const hub={x:496,z:192,y:29.15};
  for(const j of [-1,1])beam(hub,{x:496+13*j,z:192+5.6*j,y:1.28},1.1,'#164361');
  const pivot=i=>offset(cabin(i,g.wheel),0,2.87);
  for(let i=0;i<24;i++){
   const q=cabin(i,g.wheel),bar=pivot(i),paint=['#dc3e25','#0a8b94','#ffb732'][i%3];
   beam(bar,pivot(i+1),.47,'#fff3b7');beam(hub,bar,.14,'#fff1bd');
   if(g.trip?.pod===i&&!g.trip.outside)continue;
   sprite(q,()=>{
    for(const j of [-1,1]){
     line(1.46*j,0,j*1.46,-2.14,'#ece9cc',.099);
     line(1.46*j,-2.14,0,-2.88,'#213957',.097);
     rect(j*1.04-.5,-.76,1,.76,paint);rect(j*1.04-.5,-.87,1,.08,'#fff2d9')
    }
    rect(-1.61,-2.25,3.22,.19,paint);rect(-1.57,-2.09,3.14,.05,'#ffe697');rect(-1.55,-.09,3.1,.27,'#173d52')
   },285,3)
  }
  for(const data of trackSegments)beam(...data);
  for(let i=0;i<3;i++){
   if(i===0&&g.trip?.id===1&&!g.trip.outside)continue;
   const q=track(g.train-2.85*i);
   sprite(q,()=>{
    rect(-1,-.92,2,.77,'#ed4229');rect(-1,-1,2,.1,'#ffcf59');rect(-.63,-1.47,1.26,.55,'#19334a');
    for(const j of [-1,1])oval(.74*j,-.12,.19,.19,'#19334a')
   },238,2)
  }
  for(const o of g.visitors.concat(g.trip?.outside?[g.foot]:[])){
   if(o.seat)sprite(o,()=>{
    ctx.translate(0,-.06);ctx.scale(.94,.83);person(o,o===g.foot?g.hero+1:1+o.id%2,false,false,g.time,false)
   },117,2,-.18);
   else sprite(o,()=>person(o,o.id%3,false,false,g.time,false))
  }
 }
 function render(g,dt){
  if(closed(g))return plan(canvas,g,camera.yaw,true);
  const p=g.pos(),ride=g.ride,sea=boat(ride),t=g.time,dusk=g.dusk,night=dusk===2;
  camera.delay-=dt;
  const focus=g.focus||0;
  if(ride&&!focus&&camera.delay<=0){
   camera.yaw+=turn(camera.yaw,p.a)*(1-Math.exp(-dt*5.6));
   camera.pitch+=(.201-camera.pitch)*(1-Math.exp(-dt*4))
  }
  const first=!!g.zone?.hideout||camera.mode===2&&!focus,far=camera.mode===1;
  const eye=g.trip&&rideCamera(g);
  if(eye)camera.yaw=eye.a;
  const a=camera.yaw,angle=eye?clamp(eye.pitch,-.97,1.02):clamp(camera.pitch,-.55,.69);
  sa=sin(a);ca=cos(a);
  let r=first?-.16:ride?(sea?13:isBike(p)?5.2:7.4)+(far?3.55:0):far?6.2:g.aim?2.31:3.99;
  const side=ride||first?0:g.aim?.46:.55;
  const q=focus?focusPoint(p,a,focus):{x:0,z:0,y:1.1};
  if(focus)r+=((isBike(p)?3.25:5.3)-r)*focus;
  while(!sea&&!g.zone&&r>.64&&!sight(p,{x:p.x+q.x-r*sa+side*ca,z:p.z+q.z+r*ca+side*sa})){r-=.28;q.x*=.94;q.z*=.94}
  cx=p.x+q.x-r*sa+side*ca;cz=p.z+q.z+r*ca+side*sa;cy=max(.46,(ride&&!first?1.1+focus*(q.y-1.1):1.51)+p.y+tan(angle)*r);
  fx=h*(g.aim?1.24:.855);H=h/2-fx*tan(angle);
  if(eye){
   cx=eye.x;cy=eye.y;cz=eye.z;
   fx=h/(2*tan(eye.fov*PI/360));H=h/2-fx*tan(angle)
  }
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
  for(const b of solid)if(b!==g.zone?.b)skyline(b,night);
  const cityLayers=layers;
  if(g.zone){
   const b=g.zone.b;layers=[];
   layers.push([999,()=>{
    ground(b.x,b.z,b.w,b.d,'#9aa9b2',p.y);
    for(let i=-3;i<=3;i++){
     ground(b.x+i*4,b.z,.036,b.d,'#6c8191',p.y+.01);
     ground(b.x,b.z+i*4,b.w,.036,'#6c8191',p.y+.01)
    }
   }]);
   if(b.east&&!g.zone.secured)for(const s of scanners){
    const u={x:b.x+s.x,z:b.z+s.z,y:p.y+.09},a=scanAngle(s,t);
    sprite(u,()=>{rect(-.09,-2.6,.18,2.6,'#162d39');rect(-.28,-2.88,.56,.33,'#ff524b')});
    for(let i=0;i<=12;i++){
     const v=a+(i/6-1)*halfAngle;
     beam(u,{x:u.x+s.r*sin(v),z:u.z-s.r*cos(v),y:u.y},.052,'#ff4649aa')
    }
   }
   for(const d of g.zone.stops)if(!d.hut||d.hut!==g.zone.hideout)sprite({...d,y:p.y},()=>{
    if(d.hut){
     rect(-2.65,-3.3,5.3,3.3,'#183447');rect(-1.22,-2.4,2.44,2.4,'#167367');
     rect(-1.14,-2.08,2.28,1.05,'#0e2232');rect(-2.66,-3.34,5.32,.14,'#6cffbf');
     ctx.fillStyle='#76ffdf';ctx.textAlign='center';ctx.font='bold .48px Arial';ctx.fillText('УКРЫТИЕ',0,-2.59);return
    }
    const exit=d.op==='ladder';
    rect(-1.4,-3,2.8,3,exit?'#ffc64e':'#173451');rect(-1.2,-2.7,2.4,2.7,'#284861');
    if(exit){for(let i=0;i<7;i++)rect(-1.2,-i*.4,2.4,.1,'#ffce46')}
    else rect(-1,-2.64,2,.24,'#3cfbe4')
   });
   const guard=g.zone.guard;if(guard)sprite(guard,()=>person(guard,0,true,false,t,false))
  }else for(const d of entries)if(dist(p,d)<66&&d.b.face*(p.x-d.x)>-1.5)sprite(d,()=>{
   rect(-1.48,-3.37,2.96,3.37,'#122640');rect(-1.28,-2.84,2.56,2.84,'#097776');
   rect(-1.36,-3.25,2.72,.29,'#5bfdd8');rect(-.04,-2.85,.08,2.85,'#b7d3d9');
   oval(0,0,1.7,.17,'#64ffce')
  },74,2,-1);
  const roofLayers=g.zone?layers:null;
  layers=cityLayers;
  for(const [x,z,v] of trees)sprite({x,z},()=>{
   const height=5+v*5;
   line(0,0,-.35,-height,'#765345',.37);
   for(let i=-3;i<=3;i++)poly([[-.3,-height],[.7*i,-height-1+.15*i*i],[1.14*i,-height-1.53+.34*i*i],[.49*i,-height-.3+.145*i*i]],i%2?'#206744':'#478650')
  },104,4);
  park(g);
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
  if(g.heat>=4&&!g.eastAlert)sprite({x:p.x+sin(t*.56)*27,z:p.z-cos(t*.56)*27,y:16},()=>{
   oval(0,0,2.51,1.4,'#28304a');line(0,-1.68,0,.2,'#273042',.17);line(-5,-1.74,5,-1.74,'#182138',.17);
   line(1,0,6,-1.1,'#222d43',.65);oval(6,-1.1,.4,.34,'#ff2441')
  });
  layers.sort((a,b)=>b[0]-a[0]);for(let [,draw] of layers)draw();
  if(roofLayers)for(const [,draw] of roofLayers.sort((a,b)=>b[0]-a[0]))draw();
  if(g.zone?.hideout){
   rect(0,0,w,h*.22,'#10293b');rect(0,h*.78,w,h*.22,'#10293b');
   rect(0,h*.78,w,4,'#57efbf');rect(0,h*.22,w,4,'#57efbf')
  }
  if(dusk)rect(0,0,w,h,night?'#030d375e':'#ec653624');
  if(g.trip){
   if(!g.trip.outside){
    const train=g.trip.id===1,y=h*(train?.82:.926)+g.trip.tilt*h*.33;
    if(train&&cos(g.trip.look)>.48){
     poly([[w*.21,h],[w*.24,y],[w*.76,y],[w*.79,h]],'#d6412a');rect(w*.24,y,w*.52,h*.028,'#ffcb4b')
    }else if(!train){
     for(const s of [-1,1]){
      const x=s<0?0:w*.63;
      rect(x,y,w*.37,h*.26,'#187682');rect(x,y,w*.37,.015*h,'#ebdfb8')
     }
    }
   }
  }else if(!first&&!g.dead){
   const [x,y,k]=project(p.x,p.y,p.z);ctx.save();ctx.translate(x,y);ctx.scale(k,k);
   if(ride)auto(p,true,t);else person(p,g.hero+1,false,false,t,p.raised);
   ctx.restore()
  }else if(!g.zone&&!ride&&first&&g.armed){
   const x=w/2+h*.14;poly([[x,h*.72],[x+h*.13,h*.7],[x+h*.21,h],[x,h]],'#422d2b');
   rect(x,h*.635,h*.123,h*.154,'#23283c');rect(x,h*.64,h*.123,h*.029,'#60657a')
  }
  for(const s of g.sparks){
   const v=project(s.x,s.y,s.z),a=project(s.x-.048*s.dx,s.y-.048*s.dy,s.z-.048*s.dz);
   if(v[3]>.3&&a[3]>.3)line(v[0],v[1],a[0],a[1],s.life>.16?'#ffed8b':'#ff972c',clamp(v[2]*.021,1,4))
  }
  for(const l of g.lines){
   const m=project(l.a.x,l.a.y,l.a.z),u=project(l.b.x,l.b.y,l.b.z);
   if(u[3]>.1)line(m[3]>.2?m[0]:w*.6,m[3]>.2?m[1]:h*.67,u[0],u[1],l.foe?'#ff6847':'#ffde76',1.7)
  }
 }
 return {camera,render,resize,quality}
}
