export const {sin,cos,PI,hypot,abs,min,max,atan2}=Math
export const clamp=(v,a,b)=>max(a,min(b,v))
export const mix=(a,b,t)=>a+(b-a)*t
export const rand=seed=>()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const random=rand(683)
export const solids=[],marks=[],stops=[-204,0,204],names=['Депо','Центральная','Маяк']
export const places=[
 ['Центральная',0,1.24,5.2,0],['Депо',-204,1.24,5.2,0],['Маяк',204,1.24,5.2,0],
 ['Крыши',0,0,34,PI],['Телецентр',-70,0,-25,0],['Старый мост',76,0,23,PI/2],['Сапсан',-19.6,1.24,-10.65,PI]
]
export function block(type,x,z,w,d,top,base=0,color=0){
 const o={type,x,z,w,d,top,base,color,l:x-w/2,r:x+w/2,n:z-d/2,s:z+d/2}
 solids.push(o);return o
}
function medal(name,b,y=1.25){marks.push({name,x:b.x,z:b.z,y:b.top+y})}
const colors=[0xd76d48,0xe9b45d,0x649cab,0xe6d3ae,0xcc7860,0x739e8d]
export const river=x=>x>84&&x<122
export const bed=(x,z)=>river(x)&&!(z>=-10&&z<=3||abs(z-23)<=6||abs(z+75)<=6||abs(z-75)<=6)?-3.8:0
for(const x of stops){
 block('platform',x,6,64,8,1.24)
 block('platform',x,-12,64,8,1.24)
 for(const sign of [1,-1]){
  const z=sign>0?10:-16
  for(let j=1;j<=4;j++)block('stair',x,z+sign*(j-.5)*.65,9,.65,1.24-j*.25)
 }
 block('shelter',x-18,7.7,17,3.9,5.1,4.7)
 block('kiosk',x+18,13.8,11,6,4.9)
}
for(let i=-8;i<=8;i++)for(const z of [-102,-54,53,103]){
 const x=i*34
 if(x===102||Math.abs(x)<35&&z===53||x===-68&&z===-54||x===204&&z===-54)continue
 const port=x<-138,village=x>137
 const top=port?6+random()*8:village?5+random()*5:10+Math.floor(random()*9)*3
 block(port?'shed':village?'villa':'flat',x,z,17+random()*9,17+random()*9,top,0,colors[Math.floor(random()*colors.length)])
}
for(let j=-3;j<=3;j++){
 const b=block('flat',j*18,46,14,14,14+3*j,0,colors[j+3]||0xa098bc)
 if(j===-3||j===0||j===3)medal(['Стартовая крыша','Над площадью','Верхний квартал'][(j+3)/3],b)
}
for(const x of [-54,-18,18,54])block('flat',x,62,16,11,8+random()*12,0,0xb7aaa0)
medal('Узел связи',block('tower',-68,-51,11,11,61,0,0xf5d7aa))
medal('Огонь маяка',block('beacon',204,-48,8,8,33,0,0xfbf2d9))
medal('Стрела',block('crane',-185,-32,4,5,29,0,0xf5a22c))
block('beam',-196,-32,32,3,30.2,29)
marks.at(-1).x=-209;marks.at(-1).y=31.45
for(let j=0;j<8;j++)for(const z of [-24,35])block('cargo',-226+j*11,z,8,4,3.1*(j%3+1),0,colors[j%6])
medal('Грузовой двор',solids.at(-1))
for(const x of [-130,46,169]){
 block('footbridge',x,-3,4,33,9.3,8.6)
 for(let k=0;k<2;k++)block('support',x,k?12:-18,3.6,2.7,8.6)
}
medal('Переход',solids.find(o=>o.type==='footbridge'&&o.x===46))
for(const x of [73,133]){
 for(const z of [14,32])block('pylon',x,z,3,3,23)
 block('beam',x,23,3,21,24,23)
}
marks.push({x:133,z:23,y:25.25,name:'Над рекой'})
for(const x of [244,264,-264]){
 block('tunnel',x,-3,20,17,9,8.1)
 for(const z of [5,-11])block('support',x,z,20,1,8.1)
}
marks.push({x:252,z:-3,y:1.25,name:'Тоннель'})
for(const x of [-23,-69,222,148])block('pad',x,32,5,5,.22)
medal('Перрон',solids.find(o=>o.type==='shelter'&&o.x===-18))
medal('Тихий дом',solids.find(o=>o.x===238&&o.z===53))
medal('За городом',solids.find(o=>o.x===-34&&o.z===-102))
export const nearby=(x,z,r=4)=>solids.filter(b=>x>b.l-r&&x<b.r+r&&z>b.n-r&&z<b.s+r)
export const within=(b,x,z,r=0)=>x>b.l-r&&x<b.r+r&&z>b.n-r&&z<b.s+r
export function floorAt(list,x,y,z,r=0){
 let high=bed(x,z),obj=null
 for(const b of list)if(within(b,x,z,r)&&b.top<=y+.01&&b.top>high){high=b.top;obj=b}
 return {high,obj}
}
// Reversing routes with dwell, acceleration and braking, plus through expresses.
const line=[0,1,2,1]
function route(t,wait,move,ramp){
 const cycle=wait+move,idx=Math.floor(t/cycle)%4,u=t%cycle-wait
 const a=stops[line[idx]],b=stops[line[(idx+1)%4]],v=(b-a)/(move-ramp)
 const s=u<0?0:u<ramp?u*u/(2*ramp):u>move-ramp?move-ramp-(move-u)**2/(2*ramp):u-ramp/2
 return {x:a+v*s,v:v*clamp(min(u,move-u)/ramp,0,1),wait:max(0,-u),next:names[line[(idx+1)%4]],from:names[line[idx]]}
}
// Track 2 is reserved for the through express while the fast train is off map.
export const fastStops=[17,0,53]
export const period=68
function fastLine(u){
 const station=(i,until)=>({x:stops[i],wait:until-u,v:0,from:names[i],next:names[(i+2)%3]})
 if(u<12)return station(1,12)
 if(u<17||u>=63){
  const first=u>=63,a=u-(first?63:12),v=68
  const dist=a<2?a*a/4:a>3?3-(5-a)**2/4:a-1
  return {x:(first?204:0)-v*dist,v:-v*min(1,a/2,(5-a)/2),next:names[first?1:0],wait:0}
 }
 if(u<25)return station(0,25)
 if(u>=53)return station(2,63)
 if(u>=29&&u<49)return {x:-510,v:0,wait:0}
 const exit=u<29,a=exit?u-25:53-u
 return {x:(exit?-1:1)*(204+60*(a<2?a*a/4:a-1)),v:-60*min(a/2,1),wait:0,next:exit?'Тоннель':names[2]}
}
export function movers(t){
 const out=[]
 const local=route(t+28,12,16,4),bus=route(t+36,9,20,4)
 const u=t%period,active=u>=29&&u<49
 const express={x:active?370-(u-29)*37:510,v:active?-37:0,wait:0,next:'Запад'}
 for(const [type,q,z,count,w,d,top] of [['local',local,0,3,16,3.32,4.4],['express',express,-6,4,16,3.34,4.28],['bus',bus,23,1,11,2.86,3.5],['sapsan',fastLine(u),-6,5,16,3.32,4.22]]){
  for(let i=0;i<count;i++){
   const x=q.x+(i-(count-1)/2)*(w+.32)
   out.push({...q,type,x,z,w,d,top,base:0,l:x-w/2,r:x+w/2,n:z-d/2,s:z+d/2,id:out.length,index:i})
  }
 }
 return out
}
export const moving=b=>b?.id!=null
export function rayBox(boxes,p,d,far){
 let hit=null
 for(const b of boxes){
  let a=0,end=far
  for(const [k,l,h] of [['x',b.l,b.r],['y',b.base,b.top],['z',b.n,b.s]]){
   const t=(l-p[k])/(d[k]||1e-7),u=(h-p[k])/(d[k]||1e-7)
   a=max(a,min(t,u));end=min(end,max(t,u))
  }
  if(end>=a&&a>.02&&a<far){far=a;hit={b,far,x:p.x+d.x*a,y:p.y+d.y*a,z:p.z+d.z*a}}
 }
 return hit
}
