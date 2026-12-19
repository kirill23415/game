import {batch} from './world.js';
import {BOMB,KNIFE} from './match.js?v=2';

// One set of props for the view model, teammates and the item on the ground.
export function equipment(T,view,{group,box,tube,ball,part}){
  const pi=Math.PI,steel=0x9baab6,dark=0x222a2f,glove=0x25292e,trim=0x34373a;
  const knife=new T.Group(),device=new T.Group();
  tube(knife,[0,0,-.082],[0,0,.102],.026,0x27323b,0,.026,10);
  for(let i=0;i<11;i++){
    const z=-.068+.014*i;
    tube(knife,[0,0,z],[0,0,z+.009],.028,i===0||i===10?0xc5823d:dark,1,.028,10);
  }
  box(knife,0,.003,-.087,.038,.104,.017,0x45505c,1,.004);
  box(knife,0,0,.103,.054,.051,.022,0x4e555d,1,.006);
  // Forged blade with a raised spine and polished cutting edge.
  function facet(vertices,col){
    const geo=new T.BufferGeometry();
    const coords=[];
    for(let i=2;i<vertices.length;i++){
      const a=vertices[0],b=vertices[i-1],c=vertices[i];
      coords.push(...a,...b,...c,...c,...b,...a);
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    geo.computeVertexNormals();part(knife,geo,0,0,0,col,2);
  }
  for(const s of [-1,1]){
    const a=[s*.004,.033,-.093],b=[s*.004,.033,-.287],tip=[0,.017,-.414];
    const root=[s*.007,-.008,-.093],mid=[s*.006,-.008,-.282];
    const heel=[0,-.033,-.093],end=[0,-.033,-.286],point=[0,-.024,-.337];
    facet([root,a,b,mid],0x6c7d8c);facet([b,tip,mid],0x9ba9b7);
    facet([heel,root,mid,end],0xd4dfe5);facet([end,mid,tip,point],0xf4fbff);
    box(knife,s*.006,.017,-.195,.002,.006,.143,0x39404b,1,.0006);
    for(let i=0;i<4;i++)box(knife,s*.006,.017,-.105-i*.008,.002,.012,.004,0xdab276,1);
  }
  facet([[-.004,.033,-.093],[.004,.033,-.093],[.004,.033,-.287],[-.004,.033,-.287]],steel);
  facet([[-.004,.033,-.287],[.004,.033,-.287],[0,.017,-.414]],steel);
  batch(T,knife);

  // The hand-held case has a lit screen and raised rubber keys.
  box(device,0,0,0,.35,.223,.089,0x353e39,0,.013);
  box(device,0,0,.042,.348,.224,.019,0x47504b,0,.006);
  for(const s of [-1,1]){
    box(device,s*.138,0,.005,.039,.231,.113,0x876040,0,.006);
    box(device,s*.138,0,.059,.044,.081,.018,0x3f4240,1,.005);
    box(device,s*.138,0,.069,.031,.032,.008,0xd49148,1,.001);
    for(const y of [-.079,.079])for(let i=0;i<5;i++)
      box(device,s*.138,y+.005*(i-2),.062,.035,.0016,.002,0xb08556);
  }
  box(device,0,0,.059,.222,.204,.042,dark,1,.008);
  box(device,0,.059,.082,.183,.057,.012,0x091d22,1,.003);
  for(let row=0;row<3;row++)for(let col=0;col<4;col++){
    const x=(col-1.5)*.043,y=.006-row*.035;
    box(device,x,y,.086,.036,.026,.014,col===3?0xbc6936:0x596263,0,.003);
    box(device,x,y,.093,.013,.003,.001,0xbfc8bd,3);
    if(row===0)box(device,x,y,.093,.003,.014,.001,0xbfc8bd,3);
  }
  for(const s of [-1,1])for(const y of [-.088,.088])
    tube(device,[s*.096,y,.079],[s*.096,y,.083],.004,steel,1);
  batch(T,device);
  const screen=document.createElement('canvas');screen.width=512;screen.height=136;
  const ctx=screen.getContext('2d'),texture=new T.CanvasTexture(screen);
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const lcd=new T.Mesh(new T.PlaneGeometry(.166,.044),new T.MeshBasicMaterial({map:texture}));
  lcd.position.set(0,.059,.0885);device.add(lcd);
  let last='';
  function display(progress,timer=null){
    const value=timer!=null?'00:'+String(Math.max(0,Math.ceil(timer))).padStart(2,'0'):progress>0?'0'+(5*(1-progress)).toFixed(1):'00:40';
    if(value===last)return;
    last=value;texture.needsUpdate=true;
    ctx.fillStyle='#062130';ctx.fillRect(0,0,512,136);
    ctx.fillStyle='#78ffde';ctx.font='bold 88px monospace';ctx.fillText(value,12,94);
    for(let i=0;i<10;i++){
      ctx.fillStyle=i<progress*10?'#ffc55e':'#27505a';
      ctx.fillRect(315+i*18,29,13,65);
    }
  }
  display(0);

  const bladeRig=group(view),leftRig=group(view),caseRig=group(view);
  const grip=group(bladeRig),reach=group(leftRig),support=group(caseRig),press=group(caseRig);
  // Forearms and articulated fingers. The glove meshes use team colour variants.
  function wrist(p,x,y,z){
    tube(p,[x,y,z],[0,-.02,.045],.065,0x635b4b,0,.039,16);
    tube(p,[x*.24,y*.24-.02,z*.24+.032],[0,-.018,.043],.049,0x292e31,0,.044,16);
    ball(p,0,0,.013,.049,.043,.059,glove);
    for(let j=0;j<4;j++)box(p,.038,.016,.046-j*.02,.009,.043,.016,trim,0,.003);
  }
  wrist(grip,.173,-.126,.187);
  for(let i=0;i<4;i++){
    const z=-.046+i*.025;
    tube(grip,[-.032,-.022,z],[.029,-.032,z],.015,0x2d3539);
    ball(grip,-.032,-.013,z,.014,.027,.015,glove);
  }
  tube(grip,[-.019,.022,.03],[-.035,.011,-.051],.019,trim);
  wrist(reach,-.139,-.12,.176);
  for(let j=0;j<4;j++){
    const y=.029-j*.018,len=.102-Math.abs(j-1)*.011;
    tube(reach,[0,y,-.012],[.003,y,-len+.038],.0115,trim);
    tube(reach,[.003,y,-len+.038],[.031,y-.004,-len],.011,glove);
  }
  tube(reach,[.019,.029,.006],[.066,.034,-.044],.017,trim);
  wrist(support,-.138,-.168,.149);
  wrist(press,.14,-.206,.18);
  for(const s of [-1,1]){
    const hand=s<0?support:press;
    for(let i=0;i<4;i++)tube(hand,[s*.013,.038-i*.022,.006],[-s*.048,.038-i*.022,-.018],.013,trim);
    tube(hand,[-s*.014,.012,.033],[-s*.067,.041,.065],.016,glove);
  }
  for(const hand of [grip,reach,support,press])batch(T,hand);
  const blade=knife.clone(),held=device.clone();
  bladeRig.add(blade);caseRig.add(held);
  blade.position.y=.012;grip.position.set(.012,0,.013);
  support.position.set(-.181,-.04,.008);
  bladeRig.visible=leftRig.visible=caseRig.visible=false;
  function animate(p,t,swing,timer){
    const cutting=p.slot===KNIFE,carrying=p.slot===BOMB;
    bladeRig.visible=leftRig.visible=cutting;caseRig.visible=carrying;
    const step=p.moving?Math.sin(t*(cutting?15.88:12.7))*.012:Math.sin(t*2.5)*.002;
    if(cutting){
      const arc=Math.sin(pi*swing);
      bladeRig.position.set(.197-.261*arc,-.184+step+.068*arc,-.375-.17*arc);
      bladeRig.rotation.set(.414-.17*arc,.91-.89*arc,-.14-.44*arc,'YXZ');
      leftRig.position.set(-.191,-.196-step*.68-arc*.045,-.387);
      leftRig.rotation.set(.22,-.49,.12);
    }
    if(!carrying)display(0,timer);
    if(carrying){
      const progress=p.progress,begin=Math.min(progress*12,1),finish=Math.max(0,progress*7-6);
      display(progress);
      caseRig.position.set(.046*(1-begin),-.167+step+.036*begin-.15*finish,-.491-.082*begin-.047*finish);
      caseRig.rotation.set(-.433-.15*finish,-.137*(1-begin),-.068*(1-begin));
      const tap=Math.sin(progress*10*pi)**2;
      press.position.set(.181-begin*(.055+tap*.05),-.058+begin*(.011-.022*Math.cos(progress*7*pi)),.008+begin*(.077-.044*tap));
    }
  }
  return {knife,device,animate,hands:[grip,reach,support,press]};
}
