import {batch} from './world.js';
export function arsenal(T,scene){
  const pi=Math.PI;
  const metal=0x323941,edge=0x596168,black=0x15191d,bronze=0xb88b57,rubber=0x25282c;
  const noise=document.createElement('canvas');
  noise.width=noise.height=256;
  const ctx=noise.getContext('2d');
  ctx.fillStyle='#eee';ctx.fillRect(0,0,256,256);
  for(let i=0;i<35000;i++){
    ctx.fillStyle='rgba(25,21,17,'+Math.random()*.22+')';
    ctx.fillRect(Math.random()*256,Math.random()*256,1,1);
  }
  for(let i=0;i<60;i++){
    ctx.fillStyle='#ffffff88';ctx.fillRect(Math.random()*256,Math.random()*256,Math.random()*22,.42);
  }
  const grain=new T.CanvasTexture(noise);grain.wrapS=grain.wrapT=T.RepeatWrapping;
  const mats=[
    new T.MeshStandardMaterial({vertexColors:true,roughness:.79,map:grain}),
    new T.MeshStandardMaterial({vertexColors:true,metalness:.42,roughness:.37,map:grain}),
    new T.MeshStandardMaterial({vertexColors:true,metalness:.31,roughness:.21}),
    new T.MeshBasicMaterial({vertexColors:true})
  ];
  function group(p,x=0,y=0,z=0){
    const g=new T.Group();g.position.set(x,y,z);p.add(g);return g;
  }
  function part(p,g,x,y,z,c,m){
    const o=new T.Mesh(g,mats[m]);o.userData.tint=new T.Color(c);
    o.position.set(x,y,z);o.castShadow=true;p.add(o);return o;
  }
  function box(p,x,y,z,w,h,d,c,mat=0,b=0){
    if(!b)return part(p,new T.BoxGeometry(w,h,d),x,y,z,c,mat);
    const a=w/2-b,k=h/2-b;
    const rect=new T.Shape();
    rect.moveTo(-a,-k);rect.lineTo(a,-k);rect.lineTo(a,k);rect.lineTo(-a,k);rect.closePath();
    const g=new T.ExtrudeGeometry(rect,{depth:d-b*2,bevelSegments:2,bevelSize:b,bevelThickness:b});
    g.center();
    const uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*8,uv.getY(i)*8);
    return part(p,g,x,y,z,c,mat);
  }
  function ball(p,x,y,z,w,h,d,c,m=0){
    const o=part(p,new T.SphereGeometry(1,14,10),x,y,z,c,m);o.scale.set(w,h,d);return o;
  }
  function tube(p,a,b,r,c,mat=0,r2=r,sides=12){
    const start=new T.Vector3(...a),d=new T.Vector3(...b).sub(start);
    start.addScaledVector(d,.5);
    const o=part(p,new T.CylinderGeometry(r2,r,d.length(),sides),...start.toArray(),c,mat);
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o;
  }
  function ring(p,x,y,z,r,thick,c,mat=1){
    return part(p,new T.TorusGeometry(r,thick,8,36),x,y,z,c,mat);
  }
  const contact=document.createElement('canvas');
  contact.width=contact.height=64;
  const dc=contact.getContext('2d'),fade=dc.createRadialGradient(32,32,1,32,32,32);
  fade.addColorStop(0,'#1c130d');fade.addColorStop(1,'#1c130d00');dc.fillStyle=fade;dc.fillRect(0,0,64,64);
  const sole=new T.CanvasTexture(contact);
  function operator(i){
    const model=group(scene),body=group(model),gear=group(model);
    const sand=i%2?0x345268:0xb88b57,sleeve=i%2?0x254967:0x735542,band=i%2?0x49ccff:0xff8126;
    const legs=[-1,1].map(s=>{
      const leg=group(model,s*.121,.861,0);
      leg.rotation.z=s*.072;
      tube(leg,[0,-.02,0],[0,-.42,.053],.112,sleeve,0,.088);
      ball(leg,0,-.4,.046,.09,.11,.099,sleeve);
      tube(leg,[0,-.43,.037],[0,-.77,-.008],.085,sleeve,0,.068);
      box(leg,0,-.438,.122,.136,.18,.073,0x343838,0,.027);
      box(leg,s*.082,-.21,.009,.071,.18,.177,sand,0,.018);
      box(leg,s*.085,-.153,.012,.077,.055,.18,0x665a45);
      box(leg,0,-.761,.046,.167,.162,.277,0x302d28,0,.034);
      box(leg,0,-.829,.043,.178,.044,.287,black,0,.012);
      batch(T,leg);
      return leg;
    });
    ball(body,0,.873,0,.235,.141,.15,sleeve);
    tube(body,[0,.9,0],[0,1.399,.045],.209,sleeve,0,.254).scale.z=.64;
    box(body,0,1.169,.048,.436,.449,.335,sand,0,.052);
    box(body,0,1.18,-.147,.337,.385,.134,0x504736,0,.038);
    box(body,0,.943,0,.47,.091,.336,rubber,0,.02);
    for(const s of [-1,1]){
      box(body,s*.13,1.364,.047,.085,.126,.31,0x4c4942,0,.02);
      box(body,s*.239,.962,-.01,.082,.158,.203,0x453e30,0,.016);
    }
    for(let k=-1;k<=1;k++){
      box(body,.114*k,1.095,.228,.101,.17,.073,0x65593f,0,.012);
      box(body,.114*k,1.144,.266,.093,.055,.018,sand);
    }
    // Helmet, balaclava, tinted goggles and earpieces.
    ball(body,0,1.568,.083,.139,.179,.137,0x2d3031);
    tube(body,[0,1.389,.062],[0,1.491,.065],.127,0x363938);
    ball(body,0,1.688,.07,.159,.119,.162,sand);
    box(body,0,1.655,.098,.317,.053,.324,sand,0,.024);
    box(body,0,1.591,.204,.259,.087,.07,black,0,.028);
    for(const s of [-1,1]){
      ball(body,s*.061,1.591,.234,.059,.034,.014,0x93562d,2);
      ball(body,s*.15,1.57,.063,.042,.08,.063,0x343331);
      box(body,s*.149,1.681,.085,.021,.043,.134,0x625338);
    }
    box(body,0,1.681,.244,.056,.076,.022,rubber);
    for(const s of [-1,1]){
      const arm=[s*.223,1.351,.079],elbow=[s*.298,1.133,.239],hand=s>0?[.061,1.292,.34]:[.022,1.343,.565];
      ball(body,...arm,.094,.104,.116,sleeve);
      tube(body,arm,elbow,.094,sleeve,0,.075);
      tube(body,arm,[s*.247,1.279,.13],.101,band,3);
      ball(body,...elbow,.078,.076,.08,sleeve);
      tube(body,elbow,hand,.074,sleeve,0,.05);
      ball(body,...hand,.057,.066,.082,rubber);
    }
    box(gear,.057,1.394,.355,.072,.113,.52,metal);
    box(gear,.057,1.31,.418,.051,.238,.091,rubber).rotation.x=.15;
    box(gear,.057,1.489,.309,.062,.083,.092,black);
    tube(gear,[.057,1.388,.564],[.057,1.388,.822],.022,black);
    box(body,0,1.297,.214,.22,.036,.012,band,3);
    box(body,0,1.253,-.219,.24,.046,.017,band,3);
    batch(T,body);batch(T,gear);
    const muzzle=group(model,.057,1.388,.825);
    const hitParts=[...body.children,...legs[0].children,...legs[1].children];
    const shadow=new T.Mesh(new T.PlaneGeometry(.88,.7),new T.MeshBasicMaterial({map:sole,transparent:true,opacity:.61,depthWrite:false}));
    shadow.position.y=.006;shadow.rotation.x=-pi/2;model.add(shadow);
    const bar=group(model,0,1.987,0);
    const bg=new T.Mesh(new T.BoxGeometry(.61,.052,.014),new T.MeshBasicMaterial({color:0x1d1c19}));
    const health=new T.Mesh(new T.BoxGeometry(.57,.024,.016),new T.MeshBasicMaterial({color:0xf78053}));
    health.position.z=.006;bar.add(bg,health);
    const bot={model,bar,health,left:legs[0],right:legs[1],muzzle,hitParts,phase:i*1.7,hp:100};
    for(const part of hitParts)part.userData.bot=bot;
    return bot;
  }

  // Render the first-person model with its own depth buffer and field of view.
  const view=new T.Scene(),lens=new T.PerspectiveCamera(64,1,.012,4);
  const blaster=group(view),gun=group(blaster);
  const fill=new T.HemisphereLight(0xcfe3ff,0xe3c199,2.1);
  const key=new T.DirectionalLight(0xffefd7,3.8);
  const rim=new T.DirectionalLight(0xd3eaff,2.14);
  key.position.set(-2,3,1);rim.position.set(1,2,-3);
  view.add(key,rim,fill);
  // Machined receiver, barrel shroud and stepped top rail.
  box(gun,0,-.014,.016,.083,.103,.337,metal,1,.009);
  box(gun,0,.018,.019,.079,.07,.337,0x464d54,1,.014);
  box(gun,0,-.018,.231,.072,.084,.144,rubber,0,.012);
  box(gun,0,-.028,.304,.094,.124,.193,0x303638,0,.014);
  box(gun,0,-.115,.078,.052,.156,.078,black,0,.009).rotation.x=-.26;
  box(gun,0,-.054,-.082,.08,.083,.12,0x2b3136,1,.006);
  box(gun,0,.002,-.273,.074,.091,.252,0xb08a5f,1,.013);
  box(gun,0,.046,-.108,.039,.021,.542,black,1,.003);
  for(let i=0;i<38;i++)box(gun,0,.059,.167-i*.0146,.046,.009,.0083,0x4b5155,1,.0015);
  for(const s of [-1,1]){
    for(let k=0;k<8;k++){
      for(const h of [-.018,.023])box(gun,s*.037,h,-.169-k*.029,.003,.012,.02,black,1,.001);
      box(gun,s*.039,.002,-.172-k*.029,.005,.009,.023,0xc2a47a,1,.001);
    }
    box(gun,s*.04,-.008,.03,.008,.021,.236,black,1,.002);
    box(gun,s*.045,-.002,.087,.009,.011,.106,edge,1,.002);
    box(gun,s*.05,.004,.132,.029,.03,.041,metal,1,.005);
    box(gun,s*.043,-.043,.018,.006,.008,.274,0x6e7478,1,.0012);
    for(const z of [-.132,-.089,.061,.154]){
      tube(gun,[s*.041,-.028,z],[s*.046,-.028,z],.007,edge,1,.007,10);
      tube(gun,[s*.046,-.028,z],[s*.047,-.028,z],.003,black,1,.003,6);
    }
    for(let j=0;j<3;j++)box(gun,s*.043,.022,-.093+j*.012,.004,.025,.005,bronze,1).rotation.x=-.29;
  }
  tube(gun,[0,0,-.39],[0,0,-.578],.016,metal,1,.016,24);
  for(const z of [-.413,-.501,-.559])tube(gun,[0,0,z],[0,0,z-.023],.022,rubber,1,.022,24);
  for(let i=0;i<4;i++)ring(gun,0,0,-.519-i*.009,.019,.003,edge);
  box(gun,0,.028,-.398,.035,.086,.036,black,1,.003);
  box(gun,0,.068,-.398,.006,.035,.007,metal,1);
  for(const s of [-1,1])box(gun,s*.015,.066,-.398,.005,.044,.025,metal,1).rotation.z=-s*.12;
  // Open optical sight with a transparent aperture.
  box(gun,0,.07,-.018,.076,.026,.097,metal,1,.004);
  for(const s of [-1,1]){
    box(gun,.032*s,.101,-.016,.01,.062,.045,0x282d33,1,.004);
    box(gun,.025*s,.131,-.016,.012,.026,.045,metal,1,.003).rotation.z=s*.7;
    tube(gun,[s*.034,.1,-.016],[s*.046,.1,-.016],.015,edge,1,.015,24);
    tube(gun,[s*.046,.1,-.016],[s*.047,.1,-.016],.009,black,1,.009,12);
    box(gun,.03*s,.091,.007,.004,.009,.002,0xecad58,3);
  }
  box(gun,0,.139,-.016,.047,.009,.045,metal,1,.003);
  box(gun,0,.079,.005,.039,.011,.01,black,1,.002);
  const lensPane=new T.Mesh(new T.PlaneGeometry(.056,.05),new T.MeshBasicMaterial({color:0x5de4f9,transparent:true,opacity:.105,depthWrite:false}));
  lensPane.position.set(0,.106,-.025);blaster.add(lensPane);
  for(let i=0;i<2;i++){
    const x=i?.019:-.019;
    tube(gun,[x,.07,.029],[x,.07,.035],.005,edge,1,.005,16);
    box(gun,x,.07,.035,.006,.001,.001,black).rotation.z=i?.5:-.5;
  }
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const dz=.165+i*.002;
      box(gun,s*.04,-.021,dz,.008,.055,.001,edge,1);
    }
    box(gun,s*.028,.045,.112,.006,.004,.119,0x252a30,1);
    for(let j=0;j<3;j++)box(gun,s*.028,.048,.075+j*.019,.004,.002,.006,0xa9a799,1);
  }
  batch(T,gun);
  const plate=document.createElement('canvas');plate.width=512;plate.height=128;
  const ink=plate.getContext('2d');ink.fillStyle='#ccc9b8';ink.font='bold 56px monospace';
  ink.fillText('K-17  //  03',4,56);ink.font='36px monospace';ink.fillText('DRY WIND   7146',5,109);
  const label=new T.Mesh(new T.PlaneGeometry(.084,.021),new T.MeshStandardMaterial({map:new T.CanvasTexture(plate),alphaTest:.32}));
  label.rotation.y=-pi/2;label.position.set(-.042,.018,.016);blaster.add(label);
  const mag=group(blaster,0,-.083,-.081);
  box(mag,0,-.092,-.018,.062,.204,.102,0x333b40,1,.007).rotation.x=.17;
  for(let i=0;i<6;i++)box(mag,0,-.045-i*.027,-.008-i*.0046,.065,.008,.106,black,0,.002).rotation.x=.17;
  batch(T,mag);
  const arm=group(blaster);
  const wrist=[-.097,-.086,-.207],elbow=[-.308,-.286,.099];
  tube(arm,elbow,wrist,.092,0x635b4b,0,.055,20);
  for(let j=0;j<10;j++){
    const t=j/12;
    const at=q=>elbow.map((v,k)=>v+(wrist[k]-v)*q);
    tube(arm,at(t),at(t+.086),.094-.036*t,0x645e4b,0,.086-.036*t,16);
  }
  tube(arm,[-.14,-.126,-.15],wrist,.071,0x232728,0,.063,20);
  tube(arm,[-.126,-.114,-.17],[-.116,-.101,-.184],.071,0x444740,0,.069,20);
  tube(arm,[-.112,-.1,-.196],[-.075,-.061,-.225],.061,0x22262a,0,.052);
  for(let j=0;j<9;j++){
    const a=j*.19;
    box(arm,-.113-.058*Math.cos(a),-.104+.057*Math.sin(a),-.181+.021*Math.cos(a),.004,.003,.009,0x8e8165).rotation.y=-.43;
  }
  ball(arm,-.06,-.056,-.243,.056,.053,.09,0x34373a).rotation.y=-.42;
  for(let j=0;j<4;j++){
    const z=-.299+j*.027;
    tube(arm,[-.064,-.048,z],[.033,-.061,z],.016,0x25292e,0,.014);
    ball(arm,.034,-.043,z,.018,.035,.014,0x292e31);
    ball(arm,-.075,-.042,z,.026,.022,.015,0x444a4a);
  }
  tube(arm,[-.073,-.044,-.211],[-.055,.019,-.247],.024,0x303639,0,.018);
  ball(arm,-.055,.018,-.255,.02,.02,.027,0x2c3032);
  for(let i=0;i<4;i++)ball(arm,-.067,.005-i*.005,-.236+i*.005,.013,.006,.016,0x45484b).rotation.x=.74;
  ball(arm,-.071,-.042,-.251,.044,.032,.049,0x252a2d).rotation.y=-.35;
  for(let i=0;i<3;i++)box(arm,-.088,-.021-i*.008,-.226,.009,.004,.044,0x9e845c).rotation.y=-.41;
  ball(arm,.013,-.118,.086,.067,.065,.063,rubber);
  tube(arm,[.016,-.116,.122],[.167,-.237,.21],.063,0x534c3e,0,.081);
  batch(T,arm);
  const flash=new T.Group();flash.position.set(0,0,-.59);blaster.add(flash);
  const flare=new T.MeshBasicMaterial({color:0xffe6a3,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
  for(let i=0;i<9;i++){
    const spark=new T.Mesh(new T.OctahedronGeometry(1),flare);
    spark.rotation.z=i*pi*2/9;
    spark.scale.set(.013,.077+Math.sin(i*12)*.032,.053);
    spark.position.set(-Math.sin(spark.rotation.z)*.04,Math.cos(spark.rotation.z)*.04,0);
    flash.add(spark);
  }
  flash.add(new T.PointLight(0xff9a32,.28,.75));flash.visible=false;
  let aim=0;
  function pose(dt,time,aiming,walking,kick,reload,sunlit,aspect){
    aim+=((aiming&&!reload?1:0)-aim)*(1-Math.exp(-dt*17));
    const wave=walking?Math.sin(time*12.7):0,bob=walking?Math.cos(time*6.35):0;
    const shift=Math.sin(pi*reload);
    const wide=Math.min(1,aspect/1.48),hip=1-aim;
    blaster.position.set(hip*(.187*wide+bob*.007)+shift*.045,
      -.108-hip*(.074+wave*.006+Math.sin(time*2.9)*.002)-shift*.087+kick*.011,
      -.354+kick*.046+shift*.04);
    blaster.rotation.set(.049*hip+kick*.058+shift*.23,.176*wide*hip+shift*.39,-.042*hip-shift*.84+kick*.016);
    arm.position.set(.03*shift,-.088*shift,.159*shift);
    mag.position.y=-.083-.25*Math.pow(shift,4);
    flash.visible=kick>.67;flash.rotation.z=time*45;
    key.intensity+=((sunlit?3.8:.4)-key.intensity)*Math.min(1,dt*15);
    lens.aspect=aspect;lens.fov=64-aim*11;lens.updateProjectionMatrix();
  }

  const colors=[0xcd5333,0x7ea18b,0xf6e8ac,0x60adc8];
  function can(type){
    const g=new T.Group();
    tube(g,[0,-.076,0],[0,.068,0],.044,0x484c48,1,.044,18);
    for(let j=0;j<4;j++)tube(g,[0,-.065+j*.017,0],[0,-.059+j*.017,0],.045,black,1);
    tube(g,[0,.012,0],[0,.047,0],.045,colors[type-1],0,.045,20);
    tube(g,[0,.064,0],[0,.083,0],.033,metal,1);
    box(g,0,.09,0,.076,.012,.021,edge,1);
    box(g,.046,.038,0,.012,.113,.021,edge,1).rotation.z=.22;
    ring(g,-.04,.077,.016,.024,.003,0xb7b6af);
    batch(T,g);return g;
  }
  const cans=colors.map((_,i)=>can(i+1));
  const fist=group(view);
  tube(fist,[.167,-.19,.23],[.037,-.07,.03],.086,0x3e4543,0,.048);
  ball(fist,.036,-.051,.023,.052,.061,.061,0x262b30);
  for(let j=0;j<4;j++)tube(fist,[.048,-.079+j*.024,.037],[-.033,-.079+j*.024,.043],.014,0x2d3539);
  batch(T,fist);
  const held=cans.map(c=>{const o=c.clone();fist.add(o);return o;});
  function equip(type,t,throwing){
    blaster.visible=!type && throwing<.01;fist.visible=!blaster.visible;
    if(type)held.forEach((o,i)=>o.visible=i===type-1);
    else held.forEach(o=>o.visible=false);
    fist.position.set(.163,-.17+Math.sin(t*3)*.004+throwing*.12,-.38-throwing*.18);
    fist.rotation.set(throwing*.85,-.44,-.16);
  }
  return {operator,pose,view,lens,blaster,equip,cans};

}
