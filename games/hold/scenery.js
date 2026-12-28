import {T,group,mesh,box,flat,lit,face,texture,batch,bake,rod,pi} from '../south/shape.js'
import {solids,stops,names,rand,abs,sin,cos,river,limit,bypass,stationColors,fastStops} from './world.js'
const navy=0x203449,white=0xf4f4e5,yellow=0xffbf29,black=0x182430,orange=0xf04a1b
const labels=new Map()
function label(word,bg,fg){
 const key=[word,bg,fg].join("|")
 if(!labels.has(key))labels.set(key,makeLabel(word,bg,fg))
 return labels.get(key)
}
const makeLabel=(word,color='#183250',fg='#fff9e6')=>flat(0xffffff,{map:texture(512,96,(c,w,h)=>{
 c.fillStyle=color;c.fillRect(0,0,w,h);c.fillStyle=fg;c.font='bold 62px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(word,w/2,51,w-30)
})})
// Each car owns one articulated model. Mounts stay fixed while the links flex.
function pantograph(parent,h,dir){
 const part=group(parent),frame=group(),lower=group(),upper=group(),shoe=group()
 const ink=lit(black),metal=lit(0x657787),red=lit(0xd93c24)
 part.rotation.y=dir>0?0:pi
 const B=(m,...v)=>box(frame,m,...v)
 for(const z of [-.55,.55]){
  for(const x of [-1,1]){
   B(ink,x,h+.24,z,.18,.36,.18)
   for(const y of [.21,.32])B(red,x,h+y,z,.28,.056,.28)
  }
  B(metal,0,h+.47,z,2.68,.13,.135)
 }
 B(ink,-.97,h+.58,0,.21,.18,1.35)
 const rise=6.08-h-.6
 for(const s of [-1,1]){
  rod(lower,red,[0,0,s*.44],[2.15,rise,s*.28],.083)
  rod(lower,metal,[.12,-.05,s*.52],[1.94,rise-.07,s*.25],.042)
  rod(upper,ink,[0,0,s*.28],[-1.86,1.2,s*.35],.067)
  rod(shoe,metal,[-.13,.06,.83*s],[-.13,-.14,1.13*s],.039)
  box(shoe,ink,s*.137,.105,0,.094,.093,1.77)
 }
 rod(lower,ink,[2.15,rise,-.4],[2.15,rise,.4],.128)
 box(shoe,metal,0,0,0,.44,.12,1.37)
 bake(lower);bake(upper);bake(shoe)
 const pivot=group(part,-.97,h+.6,0)
 part.add(bake(frame));pivot.add(lower);lower.add(upper);upper.add(shoe)
 upper.position.set(2.15,rise,0);shoe.position.set(-1.86,1.24,0)
 parent.userData.panto={shoe,joint:upper,set(q){
  pivot.rotation.z=q.roll
  const bend=.38*abs(q.angle)+.044*q.power+.11*abs(q.roll)
  lower.rotation.set(q.angle,0,-bend)
  upper.rotation.z=1.46*bend
  shoe.rotation.z=-.46*bend
  shoe.rotation.x=-q.angle
 }}
}
function falcon(scene,index){
 const root=group(scene),a=group(),nose=index===0||index===4
 const B=(color,...v)=>box(a,lit(color),...v)
 const ice=0xf3f6f2,red=0xde212e,blue=0x225ea2,glass=0x142d43
 // Cross-sections from the coupling through the cab to the rounded tip.
 const sections=nose?[[-7.95,1.66,4.22],[2.1,1.66,4.22],[3.36,1.61,4.09],[4.76,1.52,3.47],[5.74,1.36,2.73],[7.21,.97,2.22],[7.88,.66,1.98],[8,.35,1.71]]:[[-7.95,1.66,4.22],[7.95,1.66,4.22]]
 function profile([x,w,h]){
  const p=(y,z)=>[x,.68+y*(h-.68),w*z]
  return [p(0,-.8),p(.12,-1),p(.252,-1),p(.32,-1),p(.47,-1),p(.827,-1),p(.935,-.92),p(1,-.68),p(1,.68),p(.935,.92),p(.827,1),p(.47,1),p(.32,1),p(.252,1),p(.12,1),p(0,.8)]
 }
 const surfaces=new Map()
 function tri(c,...pts){if(!surfaces.has(c))surfaces.set(c,[]);surfaces.get(c).push(...pts.flat())}
 const rings=sections.map(profile)
 for(let j=1;j<rings.length;j++){
  const l=rings[j-1],r=rings[j]
  for(let i=0;i<16;i++){
   const k=(i+1)%16,n=Math.min(i,14-i)
   let c=n<=0?navy:n===2?blue:n===4&&j<=4?glass:n===6?red:ice
   if(j===3||j===4){if(n>=5)c=glass}
   if(j>=5&&n>=5)c=red
   tri(c,l[i],r[i],l[k]);tri(c,l[k],r[i],r[k])
  }
 }
 for(const ring of [rings[0],rings.at(-1)])for(let i=1;i<15;i++)tri(ice,ring[0],ring[i],ring[i+1])
 for(const [c,pts] of surfaces){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.computeVertexNormals()
  mesh(a,geo,lit(c))
 }
 B(black,-.8,.67,0,13.5,.49,2.44)
 B(navy,-7.92,2.41,0,.46,3.18,2.96)
 B(0x64768a,-1.5,4.24,0,6.83,.08,1.85)
 for(const s of [-1,1]){
  B(red,-2.84,2.18,s*1.664,9.45,.105,.027)
  for(let x=-7;x<(nose?2:8);x+=1.64)B(ice,x,2.97,1.66*s,.176,1.36,.048)
  for(const x of nose?[-6]:[-6,6]){
   B(navy,x,2.4,s*1.671,1.27,2.88,.055)
   B(ice,x,2.4,s*1.704,1.14,2.77,.05)
   B(glass,x,2.99,s*1.735,.84,1.04,.04)
   B(red,x,1.32,s*1.74,1.09,.16,.034)
  }
  face(root,label('С А П С А Н','#f1f3f2','#214a81'),index===0?2:-2,1.999,1.686*s,3.53,.36,s===1?0:pi)
  if(nose){
   B(glass,5.91,1.9,s*1.255,1.18,.32,.129).rotation.y=s*.25
   box(a,flat(index===0?0xfff2a4:0xf62f28),5.96,1.92,s*1.332,.86,.132,.075).rotation.y=s*.25
  }
  for(const x of [-5.54,nose?3.61:5.54])for(const k of [-.73,.73])
   rod(a,lit(black),[x+k,.64,1.07*s],[x+k,.64,1.4*s],.51)
 }
 const body=bake(a)
 for(const o of body.children)o.material.side=T.DoubleSide
 if(index===0)body.rotation.y=pi
 root.add(body)
 pantograph(root,4.22,index%2?1:-1)
 return root
}
export function vehicle(scene,type,index){
 if(type==='sapsan')return falcon(scene,index)
 const root=group(scene),a=group(),bus=type==='bus',express=type==='express',nose=bus||index===0||index===(express?3:2),dir=index===0&&!bus?-1:1
 const w=bus?11:16,d=bus?2.86:3.32,h=bus?3.5:express?4.28:4.4,paint=bus?0xd7ea36:express?0x008baf:orange
 const B=(col,...args)=>box(a,lit(col),...args),L=(col,...args)=>box(a,flat(col),...args)
 const cab=nose?w/2-.88:0,reach=w/2-.05
 B(black,0,.8,0,w-.24,.8,d-.32)
 B(paint,0,1.46,0,w-.1,.99,d)
 B(0xdee3df,0,h-.28,0,w-.2,.5,d-.08)
 B(0x374454,0,h-.022,0,w-.7,.042,d-.5)
 B(0x5b707d,0,h+.06,0,3.45,.13,1.9)
 B(0x879aa2,0,1.93,0,w-.15,.14,d)
 B(0x6d8890,0,h*.56,0,w-.3,.1,d-.3)
 B(0x343b44,0,1.94,0,w-.3,.1,d-.35)
 if(nose){
  B(paint,dir*cab,h*.599,0,1.54,h*.76,d+.03)
  B(black,dir*(reach+.015),h-.28,0,.09,.48,d-.14)
  B(0x123346,dir*reach,h-1.35,0,.128,1.62,d-.34)
  B(navy,dir*(reach+.135),h-1.97,0,.09,.072,d-.65)
  B(0xe6e4dc,dir*reach,1.4,0,.095,.7,d-.12)
  B(black,dir*reach,.75,0,.23,.32,d-.35)
  B(black,dir*(reach+.24),.86,0,.6,.31,.58)
  B(black,dir*(reach+.06),h-1.37,0,.048,1.51,.068)
  for(const j of [-1,1]){
   B(navy,dir*(reach+.05),1.43,j*.99,.14,.49,.63)
   L(dir===1?0xffffbc:0xf5372a,dir*(reach+.14),1.43,j*.99,.04,.22,.47)
   B(white,dir*(reach+.071),h-.9,j*.68,.018,.06,.96)
   B(0x11191f,dir*(reach+.124),h-1.43,j*.76,.022,.053,1.04).rotation.x=.68
  }
  face(root,label(bus?'07   МАЯК':express?'ЭКСПРЕСС':'М2   БЕРЕГ','#122236','#ffb739'),dir*(reach+.089),h-.29,0,2.02,.35,dir*pi/2)
 }
 for(let j of [-1,1]){
  const side=d*.5*j
  B(white,0,1.99,side,w-.2,.31,.04)
  B(paint,0,h-.23,side,w-.23,.38,.055)
  B(white,0,h-.5,side,w-.3,.19,.044)
  B(0x274555,0,(h+1.53)/2,side-.038*j,w-.18,h-2.63,.067)
  B(black,0,h-1.77,side,w-.24,.085,.082)
  B(black,0,h-.66,side,w-.24,.105,.082)
  for(let i=-3;i<=3;i++){
   const x=i*(w-1.45)/7
   B(white,x,h-1.2,side,.18,1.43,.13)
   if(i%2===0)B(0x588092,x+.7,h-1.16,side,.97,.048,.079)
  }
  for(const k of [-1,1]){
   const x=k*(bus?3:4.79)
   B(black,x,1.97,side,1.54,h-.81,.095)
   for(let q of [-1,1]){
    B(paint,x+.35*q,2.23,side+j*.06,.668,h-1.36,.052)
    B(0x19303e,x+.35*q,h-1.21,side+j*.104,.48,1.06,.048)
    B(yellow,x+.35*q,1.05,side+j*.112,.67,.105,.04)
   }
   const wx=k*(w/2-1.91)
   B(black,wx,.66,side*.81,2.83,.74,.4)
   for(const t of (bus?[0]:[-.8,.8])){
    rod(a,lit(black),[wx+t,.61,side*.75],[wx+t,.61,side*.93],.525,.525,14)
    rod(a,lit(0x677683),[wx+t,.61,side*.93],[wx+t,.61,side*.96],.285,.285,12)
   }
  }
  if(!nose||j!==dir)B(black,j*(w/2-.15),2.4,0,.22,h-.91,d-.19)
  L(0xffebb1,0,h-.42,j*1.18,w-.4,.052,.083)
 }
 if(!bus)pantograph(root,h,index%2?1:-1)
 root.add(bake(a));return root
}
export function landscape(scene){
 const random=rand(195),src=group(),base=lit(0xffffff),light=flat(0xffffff)
 const B=(col,...args)=>{const q=box(src,base,...args);q.tint=col;return q}
 const L=(col,...args)=>{const q=box(src,light,...args);q.tint=col;return q}
 const plane=(c,x,z,w,d,y=0)=>B(c,x,y-.07,z,w,.14,d)
 const sign=(s,x,y,z,w,h,a=0,col,fg)=>face(scene,label(s,col,fg),x,y,z,w,h,a)
 const shadow=(x,z,w,d,y)=>plane(0x66786b,x+.22,z+.11,w+.76,d+.61,y+.007)
 const edge=limit+90,span=edge*2
 B(0x37a0b4,0,-2.9,0,span+520,.4,1900)
 B(0x82ad66,(84-edge)/2,-2.56,0,edge+84,5.12,272)
 B(0x91b565,(122+edge)/2,-2.56,0,edge-122,5.12,272)
 const peak=new T.ConeGeometry(1,1,6)
 for(const s of [-1,1])for(let x=-edge;x<edge;x+=25){
  const z=s*(175+random()*87),h=19+random()*63
  const mountain=mesh(src,peak,base,x,h*.43-5,z,51,h,41);mountain.tint=0x608479
 }
 for(const z of [23,-75,75]){
  plane(0x58646d,0,z,span,12,.016)
  for(let x=-edge;x<edge;x+=7)plane(0xedefdc,x,z,3,.12,.038)
  for(const s of [-1,1])plane(0xb9b6aa,0,z+s*5.58,span,1.02,.057)
 }
 for(const x of [-245,-139,-86,80,136,185,255,...stops.filter(x=>abs(x)>300).map(x=>x+58)]){
  plane(0x596472,x,-36,8,125,.011);plane(0x596472,x,64,8,104,.011)
 }
 plane(0x686358,0,-3,span,14,.058)
 plane(0x686358,0,bypass,span,7,.058)
 for(const z of [0,-6,bypass]){
  for(let x=-edge;x<edge;x+=1.12)B(0x574e48,x,.117,z,.235,.122,2.68)
  for(const j of [-1,1]){
   B(0x313949,0,.198,z+j*.86,span,.185,.155)
   B(0xb4b5aa,0,.31,z+j*.86,span,.049,.18)
  }
  B(0x354453,0,7.49,z,span,.044,.044)
 }
 for(let x=-edge;x<edge;x+=31){
  if(!stops.some(s=>abs(x-s)<31)){
   B(0x41566a,x,4.34,-8.6,.21,8.68,.23);B(0x27384c,x,8.41,-4,.18,.2,10)
   B(0x3a4958,x,7.94,-.3,.14,.95,.14)
  }
  B(navy,x,4.1,-25,.19,8.2,.19);B(navy,x,8.15,-23.4,.2,.2,3.5)
 }
 for(const x of [84,122])B(0xa8a196,x,-1.44,0,1.6,2.82,266)
 for(const x of [88,100,112,119]){
  for(const z of [23,-3,bypass])B(0x586778,x,-1.6,z,2,3,10)
 }
 plane(0x9e9e8d,103,-14,38,16,.012)
 const rotors=[],orchard=new T.IcosahedronGeometry(1,0)
 for(const [i,x] of stops.entries()){
  const accent=stationColors[i],bg='#'+accent.toString(16).padStart(6,'0')
  if(i===3){
   plane(0x339965,x,-50,93,36,.04)
   for(let k=-4;k<=4;k++)plane(0x419e68,x+k*10,-50,5,35,.05)
   for(const k of [-1,1]){
    plane(white,x,-50+k*16,88,.18,.08)
    plane(white,x+k*44,-50,.18,32,.08)
    for(const z of [-54,-46])B(white,x+k*44,1.6,z,.2,3.2,.2)
    B(white,x+k*44,3.2,-50,.2,.2,8)
   }
   plane(white,x,-50,.2,32,.08)
  }
  if(i===8){
   plane(0xe9cf83,x,-52,94,38,.04);plane(0x37afc6,x,-52,90,34,.065)
   for(let j=0;j<28;j++)plane(0x87deef,x+random()*84-42,-66+random()*28,random()*5,.15,.09)
  }
  if(i===2||i===9){
   for(let j=-5;j<=5;j++)for(let k=0;k<4;k++){
    const u=x+j*9,z=-36-9*k,h=i===2?6+random()*6:4
    B(0x825339,u,1.9,z,.52,3.8,.52)
    const tree=mesh(src,i===2?peak:orchard,base,u,h*.6,z,3.3,i===2?h:2.7,3.3)
    tree.tint=i===2?0x176853:k%2?0xffacac:0xb5cb4b
   }
  }
  for(const j of [-1,1]){
   const z=j>0?8.64:-14.6
   const service=j>0?'1   ЭЛЕКТРИЧКА':fastStops.includes(i)?'2   САПСАН':'2   БЕЗ ОСТАНОВКИ'
   for(const d of [-1,1])sign(service,x+11,2.48,z+d*.13,4.1,.74,d<0?pi:0,'#122338','#ffcc47')
   for(const k of [-1,1]){
    const u=x+k*9;B(navy,u,2.7,z,.16,3,.16);B(navy,u+4,2.7,z,.16,3,.16)
    B(accent,u+2,3.65,z,6.26,1.45,.19)
    for(const s of [-1,1])sign(names[i].toUpperCase(),u+2,3.68,z+s*.102,6.21,1.1,s<0?pi:0,bg)
    B(0xe9a535,u+2,3.01,z,6.31,.12,.22)
   }
   for(const k of [-29,-6,15,28]){
    B(navy,x+k,4.1,z,.13,5.85,.14);B(white,x+k,1.97,z,.23,1.56,.23)
    B(navy,x+k,7.09,z-j*.83,.14,.14,1.93);L(0xffefbd,x+k,6.91,z-j*1.58,.45,.14,1.09)
   }
  }
  for(const k of [-26,-19,-11,24]){
   B(0xae6742,x+k,1.79,7.7,3.72,.18,.8);B(0xbe7644,x+k,2.28,8,3.72,.49,.13)
   for(const u of [-1,1])B(navy,x+k+u*1.38,1.57,7.81,.13,.67,.59)
  }
  for(let j=-3;j<=3;j++)plane(0xf4eedf,x+j,23,.57,10,.04)
  B(navy,x+9,1.68,17,.18,3.4,.18);B(0xfab425,x+9,3.4,17,1.2,1,.1)
  sign('07',x+9,3.41,17.06,1.1,.5)
 }
 for(const b of solids){
  const {type,x,z,w,d,top:h,base:y,color}=b,H=h-y
  const wall=['flat','villa','shed','kiosk','tower','beacon'].includes(type)
  if(wall||type==='cargo'){
   plane(0xbab9ad,x,z,w+3,d+3,.027);shadow(x,z,w,d,.033)
  }
  B(color||(type==='platform'?0xabaca5:type==='shelter'?navy:type==='pad'?0x172d40:0x8899a0),x,y+H/2,z,w,H,d)
  if(wall){
   const isK=type==='kiosk',isT=type==='tower',isB=type==='beacon'
   B(navy,x,h-.37,z,w+.4,.44,d+.39);plane(isB?0xe45732:0xe9dfcd,x,z,w+.32,d+.32,h+.018)
   if(isT||isB){
    for(let i=2;i<h-1;i+=isT?6:8)B(isT?orange:0xd74323,x,i,z,w+.12,isB?3:.58,d+.12)
   }
   for(let s of [-1,1]){
    const v=z+s*(d/2+.055)
    B(0x43596a,x,1.2,v,w,2.41,.16)
    for(let u=-w/2+2;u<w/2-1;u+=3.25){
     B(0x274855,x+u,1.4,v+.12*s,2.83,1.99,.09)
     B(yellow,x+u,2.49,v+.21*s,3.23,.31,.61)
     for(let n=4;n<h-1;n+=3.26){
      B(0x365364,x+u,n,v,1.89,1.65,.22)
      B(random()<.13?0xffdaa2:0x7eacb9,x+u-.17,n+.15,v+.13*s,1.29,1.05,.034)
      B(white,x+u,n-.87,v+.12*s,2.2,.12,.36)
     }
    }
    for(let n=3.7;n<h-1;n+=3.26){
     B(0x435a65,x+s*w/2,n,z,.11,1.53,d*.77)
     for(let u=-d*.35;u<d*.38;u+=3.2)B(color||0xede6db,x+s*(w/2+.12),n,z+u,.27,1.7,.66)
    }
   }
   if(isK)sign('КАССЫ',x,3.91,z-d/2-.36,6.6,1.17,pi,'#c94421')
   if(isB||isT)sign(isT?'РАДИО':'МАЯК',x,h-3,z+d/2+.34,w*.87,1.57,0,'#213248')
  }else if(type==='windmill'){
   const rotor=group()
   for(let j=0;j<3;j++){
    const arm=group(rotor);arm.rotation.z=j*pi*2/3
    box(arm,lit(white),0,5,0,.82,10,.34)
    box(arm,lit(orange),0,10,0,.82,1.5,.34)
   }
   box(rotor,lit(navy),0,0,0,1.8,1.8,1.2)
   bake(rotor);rotor.position.set(x,h,z+1.58);scene.add(rotor);rotors.push(rotor)
  }else if(type==='chimney'){
   for(let j=3;j<h;j+=6)B(0xe34c39,x,j,z,w+.15,2.65,d+.15)
   B(black,x,h,z,w+.2,.43,d+.2)
  }else if(type==='platform'){
   const v=z>0?-1:1
   plane(0xdad3bd,x,z,w,d,h+.014)
   plane(0xffbd28,x,z+v*3.39,w,.44,h+.026)
   for(let i=-31;i<32;i+=2)plane(0x515868,x+i,z+v*3.88,.86,.18,h+.029)
   for(let i=-31;i<32;i+=4)plane(0xaca99b,x+i,z,.032,7,h+.024)
  }else if(type==='shelter'){
   for(let i=-7;i<=7;i+=7)B(navy,x+i,3,z,.22,3.53,.22)
   B(stationColors[stops.indexOf(x+18)],x,h,z,w+.11,.14,d+.13)
  }else if(type==='beam'||type==='footbridge'){
   for(const k of [-1,1])B(yellow,x+k*(w/2-.03),h-.12,z,.16,.25,d+.1)
  }else if(type==='pad'){
   for(const k of [-2,-1,0,1,2])plane(0x2dffc0,x+k,z,.45,4,h+.02)
  }else if(type==='cargo'){
   for(let k=-3;k<=3;k++)B(navy,x+k,h/2,z,.088,h,d+.13)
  }else if(type==='crane'||type==='pylon'){
   for(let j=1;j<h;j+=4)B(orange,x,j,z,w+.13,.72,d+.12)
  }
 }
 const crown=new T.IcosahedronGeometry(1,0)
 for(let i=0;i<800;i++){
  const x=random()*limit*2-limit,z=[-34,-89,83,118,30,-119][i%6]+random()*5
  if(river(x)||z<0&&[2,3,8,9].some(i=>abs(x-stops[i])<51)||solids.some(b=>x>b.l-2&&x<b.r+2&&z>b.n-2&&z<b.s+2))continue
  const s=1.3+random()*1.6
  B(0x725447,x,1.57,z,.39,3.14,.39)
  const o=mesh(src,crown,base,x,3.72,z,s,s*1.37,s);o.tint=[0x348260,0x4e9143,0x94b743,0x42865d][i%4]
 }
 batch(scene,src,85)
 return t=>{for(const r of rotors)r.rotation.z=t*.68+r.position.x}
}
