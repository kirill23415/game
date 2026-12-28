export const {sin,cos,PI,hypot,abs,min,max,atan2}=Math
export const clamp=(v,a,b)=>max(a,min(b,v))
export const mix=(a,b,t)=>a+(b-a)*t
export const rand=seed=>()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const random=rand(683)
export const solids=[],marks=[]
export const stops=[-884,-748,-612,-476,-340,-204,0,204,340,476,612,748,884]
export const names=['Депо','Заводская','Сосновая','Спортивная','Северная','Грузовая','Центральная','Речная','Озёрная','Садовая','Высотная','Ветровая','Маяк']
export const stationColors=[0x344968,0xc65232,0x196856,0x1769a7,0x3950a5,0x9b5820,0x183250,0x007786,0x247497,0x477132,0x6c4990,0x116981,0xb63835]
export const end=stops.at(-1),limit=end+96,bypass=-22
export const fastStops=[0,6,12]
export const places=[
 ['Центральная',0,1.24,5.2,0],['Депо',-end,1.24,5.2,0],['Маяк',end,1.24,5.2,0],
 ['Крыши',0,0,34,PI],['Телецентр',-70,0,-25,0],['Старый мост',76,0,23,PI/2],['Сапсан',-19.6,1.24,-10.65,PI]
]
export const localPlace=stops.map((x,i)=>{
 const known=places.findIndex(p=>p[0]===names[i])
 return known<0?places.push([names[i],x,1.24,5.2,0])-1:known
})
export const fastPlace=fastStops.map(i=>i===6?6:places.push([names[i]+' · Сапсан',stops[i]-19.6,1.24,-10.65,PI])-1)
export function block(type,x,z,w,d,top,base=0,color=0){
 const o={type,x,z,w,d,top,base,color,l:x-w/2,r:x+w/2,n:z-d/2,s:z+d/2}
 solids.push(o);return o
}
function medal(name,b,y=1.25){marks.push({name,x:b.x,z:b.z,y:b.top+y})}
const colors=[0xd76d48,0xe9b45d,0x649cab,0xe6d3ae,0xcc7860,0x739e8d]
export const river=x=>x>84&&x<122
export const bed=(x,z)=>river(x)&&!(z>=-29&&z<=3||abs(z-23)<=6||abs(z+75)<=6||abs(z-75)<=6)?-3.8:0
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
medal('Огонь маяка',block('beacon',end,-48,8,8,33,0,0xfbf2d9))
medal('Стрела',block('crane',-185,-37,4,5,29,0,0xf5a22c))
block('beam',-196,-37,32,3,30.2,29)
marks.at(-1).x=-209;marks.at(-1).y=31.45
for(let j=0;j<8;j++)for(const z of [-31,35])block('cargo',-226+j*11,z,8,4,3.1*(j%3+1),0,colors[j%6])
medal('Грузовой двор',solids.at(-1))
for(const x of [-815,-545,-130,46,169,409,679,815]){
 block('footbridge',x,-8,4,43,9.3,8.6)
 for(let k=0;k<2;k++)block('support',x,k?12:-28,3.6,2.7,8.6)
}
medal('Переход',solids.find(o=>o.type==='footbridge'&&o.x===46))
for(const x of [73,133]){
 for(const z of [14,32])block('pylon',x,z,3,3,23)
 block('beam',x,23,3,21,24,23)
}
marks.push({x:133,z:23,y:25.25,name:'Над рекой'})
for(const x of [249,269,-264,-952,-932,932,952]){
 block('tunnel',x,-11,20,33,9,8.1)
 for(const z of [5,-27])block('support',x,z,20,1,8.1)
}
marks.push({x:252,z:-3,y:1.25,name:'Тоннель'})
for(const x of [-23,-69,222,148])block('pad',x,32,5,5,.22)
medal('Перрон',solids.find(o=>o.type==='shelter'&&o.x===-18))
medal('Тихий дом',solids.find(o=>o.x===238&&o.z===53))
medal('За городом',solids.find(o=>o.x===-34&&o.z===-102))
// Outer districts leave the railway corridor and the parallel roads clear.
for(const [i,x] of stops.entries()){
 if(abs(x)<300)continue
 for(const j of [-1,1])block('pad',x+j*(i===0?53:49),33,5,5,.22)
 for(const side of [-1,1])for(const k of [-1,0,1]){
  const X=x+36*k,Z=side>0?54:-53
  if(i===1&&side<0){
   block('chimney',X,Z,6,6,26+(k+1)*6)
  }else if(i===11&&side<0){
   block('windmill',X,Z,2.4,2.4,22+4*k)
  }else if(i===0){
   block('shed',X,Z,29,26,8,colors[2+k])
   for(let h=-1;h<=1;h++)block('cargo',X+h*10,side>0?34:-33,8,4,3.1*(2+h),0,colors[2+h])
  }else if(![2,3,8,9,12].includes(i)||side>0&&i!==9){
   const high=i===10?31+(1+k)*9:i===4?18+4*k:7+random()*5
   block(high>15?'flat':'villa',X,Z,22,20,high,0,colors[(i+k+1)%6])
  }
 }
}
export const nearby=(x,z,r=4)=>solids.filter(b=>x>b.l-r&&x<b.r+r&&z>b.n-r&&z<b.s+r)
export const within=(b,x,z,r=0)=>x>b.l-r&&x<b.r+r&&z>b.n-r&&z<b.s+r
export function floorAt(list,x,y,z,r=0){
 let high=bed(x,z),obj=null
 for(const b of list)if(within(b,x,z,r)&&b.top<=y+.01&&b.top>high){high=b.top;obj=b}
 return {high,obj}
}
// All timetables use the same clock as the trains and platform countdowns.
function timetable(sequence,dwell,speed,ramp){
 let period=0
 const legs=sequence.map((from,i)=>{
  const to=sequence[(i+1)%sequence.length],x=stops[from],delta=stops[to]-x
  const start=period,wait=dwell(from),move=abs(delta)/speed+ramp
  period+=wait+move
  return {from,to,x,start,until:period,wait,move,v:Math.sign(delta)*speed}
 })
 function at(t){
  const phase=t%period
  const leg=legs.find(l=>phase<l.until)
  const {from,to,x,start,wait,move,v}=leg,u=phase-start-wait
  const distance=u<=0?0:u<ramp?u*u/(2*ramp):u>move-ramp?move-ramp-(move-u)**2/(2*ramp):u-ramp/2
  return {x:x+v*distance,v:v*clamp(min(u,move-u)/ramp,0,1),wait:max(0,-u),next:names[to],from:names[from],station:from}
 }
 function eta(t,i){
  const phase=t%period
  let seconds=Infinity
  for(const l of legs)if(l.from===i){
   if(phase>=l.start&&phase<l.start+l.wait)return 0
   seconds=min(seconds,(l.start-phase+period)%period)
  }
  return seconds
 }
 return {at,eta,period,legs}
}
const outbound=stops.map((_,i)=>i)
const all=outbound.concat(outbound.slice(1,-1).reverse())
const order=all.slice(6).concat(all.slice(0,6))
export const localLine=timetable(order,i=>i===6?12:7,24,2)
export const fastLine=timetable([6,0,6,12],()=>12,68,2)
const busLine=timetable(order,()=>8,15,2)
export function movers(t){
 const out=[]
 const local=localLine.at(t),bus=busLine.at(t+6)
 // Independent through track so the blue express never meets a reversing train.
 const edge=limit+80,express={x:edge-(t*37+edge-145)%(2*edge),v:-37,wait:0,next:'Запад'}
 for(const [type,q,z,count,w,d,top] of [['local',local,0,3,16,3.32,4.4],['express',express,bypass,4,16,3.34,4.28],['bus',bus,23,1,11,2.86,3.5],['sapsan',fastLine.at(t),-6,5,16,3.32,4.22]]){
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
