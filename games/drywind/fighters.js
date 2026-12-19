import {KNIFE,BOMB} from './match.js?v=2';
import {batch} from './world.js';
import {guns} from './economy.js';

// All silhouettes, fabrics and head maps are built locally. The six players
// share two sets of buffers; each has its own joints, weapon and stance.
export function makeSquad(T,scene,{group,box,ball,tube,ring,part,mats,rack,cans,sole,gear:props}){
  const PI=Math.PI,TAU=2*PI,sides=[-1,1],white=0xffffff;
  const black=0x202126,iron=0x545353,skin=0xd39b75;
  let seed=762;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  function fabric(w,h,draw,grain=18){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    const g=c.getContext('2d',{willReadFrequently:true});draw(g);
    const pixels=g.getImageData(0,0,w,h),a=pixels.data;
    for(let i=0;i<a.length;i+=4){
      const noise=(rand()-.49)*grain+((i/4+Math.floor(i/4/w))%2-.5)*grain*.44;
      for(let j=0;j<3;j++)a[i+j]+=noise;
    }
    g.putImageData(pixels,0,0);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
    return mats.push(new T.MeshStandardMaterial({map,vertexColors:true,roughness:.89}))-1;
  }
  const plaid=fabric(384,384,g=>{
    g.fillStyle='#c8917b';g.fillRect(0,0,384,384);
    for(let i=0;i<384;i+=32){
      for(const [d,w,c] of [[0,7,'#65383244'],[2,2,'#63352c88'],[11,1,'#552b28aa'],[18,4,'#ffe7c279'],[25,1,'#7c3d38']]){
        g.fillStyle=c;g.fillRect(i+d,0,w,384);g.fillRect(0,i+d,384,w);
      }
    }
  });
  const camo=fabric(384,384,g=>{
    g.fillStyle='#575b3a';g.fillRect(0,0,384,384);
    for(let i=0;i<275;i++){
      const x=Math.floor(rand()*96),y=Math.floor(rand()*96);
      g.fillStyle=['#282f23','#363c26','#797755','#9c9161','#474d37','#686f45'][i%6];
      for(let j=0;j<20;j++){
        const a=x+Math.round((rand()-.5)*12),b=y+Math.round((rand()-.5)*8);
        const size=Math.ceil(rand()*4);
        for(let l=0;l<size;l++)for(let m=0;m<size;m++)g.fillRect((a+l+96)%96*4,(b+m+96)%96*4,4,4);
      }
    }
  },34);
  function faceMap(mask){
    return fabric(1024,512,g=>{
      // Paint in angular coordinates, with the centre line facing local +Z.
      g.translate(512,0);
      function spot(x,y,w,h,col,tilt=0){
        g.save();g.translate(x,y);g.rotate(tilt);g.scale(w,h);
        const paint=g.createRadialGradient(0,0,.03,0,0,1);
        paint.addColorStop(0,col);paint.addColorStop(1,col.slice(0,7)+'00');
        g.fillStyle=paint;g.fillRect(-1,-1,2,2);g.restore();
      }
      function oval(x,y,w,h,col,tilt=0){
        g.fillStyle=col;g.beginPath();g.ellipse(x,y,w,h,tilt,0,TAU);g.fill();
      }
      function line(d,w,col){
        g.strokeStyle=col;g.lineWidth=w;g.stroke(new Path2D(d));
      }
      g.fillStyle='#c88b67';g.fillRect(-512,0,1024,512);
      spot(0,171,210,210,'#ffdeaecc');spot(0,409,187,94,'#794633aa');
      spot(0,347,148,136,'#5e493e6f');spot(0,389,80,54,'#ecba907d');
      spot(0,426,120,31,'#41281b91');
      if(!mask){
        for(const s of sides){
          g.save();g.scale(s,1);
          g.fillStyle='#493021';g.fill(new Path2D('M0 0 H513 V310 L275 292 L200 216 L172 239 L161 190 L130 151 L108 121 L0 105 Z'));
          for(let k=0;k<1100;k++){
            const x=126+rand()*380,y=rand()*200;
            if(x<160&&y>149)continue;
            g.fillStyle=k%2?'#2a211855':'#c4956440';g.fillRect(x,y,1,7);
          }
          g.restore();
        }
      }
      for(const s of sides){
        g.save();g.scale(s,1);
        spot(112,302,56,110,'#793e3299');spot(66,282,62,54,'#e194748c');
        spot(76,258,58,18,'#ffdaa7bb',-.3);spot(58,226,76,45,'#603224dd');
        spot(21,253,16,46,'#77452ea2',.14);spot(52,249,43,12,'#8f533b8a',-.06);
        spot(54,235,41,20,'#5b3324df');spot(71,208,42,12,'#f3bf929d');
        line('M24 233 Q52 209 81 227',3,'#6b3f2a');
        g.fillStyle='#d9bf9f';g.fill(new Path2D('M26 234 Q50 216 75 228 Q53 244 26 234'));
        oval(48,230,9,8,'#393322');oval(48,230,5,6,'#130e0b');oval(51,228,2,1.8,'#f7f1df');
        line('M24 234 Q51 215 78 228',3.6,'#462c1f');
        line('M21 213 Q62 191 96 205',10,'#4b3226');line('M20 216 Q63 194 99 208',4,'#31221a');
        line('M35 241 Q59 244 80 234',1.8,'#8a5748');
        spot(17,294,16,9,'#43231bee');spot(24,286,13,9,'#f8c298ca');
        spot(40,316,10,37,'#7441356a',-.66);g.restore();
      }
      spot(0,265,14,49,'#ffdfb6b0');spot(0,285,14,7,'#fed2a8');
      spot(0,316,8,15,'#7036287c');
      spot(0,344,52,22,'#ac5d52');spot(0,350,34,8,'#e99b86');
      line('M-54 346 Q-34 339 -10 342 Q0 344 10 342 Q34 339 54 346',3,'#593129');
      spot(0,365,38,10,'#603b2c7d');
      for(let i=0;i<2500;i++){
        const x=rand()*300-150,y=rand()*125+297;
        if(Math.abs(x)<60&&y<375)continue;
        oval(x,y,.76,1.4,'#4d302235');
      }
      if(mask){
        const holes=[[-51,230,39,20,.12],[51,230,39,20,-.12],[0,344,56,26,0]];
        g.save();g.beginPath();g.rect(-512,0,1024,512);
        for(const [x,y,w,h,a] of holes){g.moveTo(x+w*Math.cos(a),y+w*Math.sin(a));g.ellipse(x,y,w,h,a,0,TAU);}
        g.clip('evenodd');
        g.fillStyle='#38362d';g.fillRect(-512,0,1024,512);
        for(let i=-512;i<512;i+=4){g.fillStyle='#100e0b52';g.fillRect(i,0,1.4,512);}
        spot(0,146,224,116,'#655e4c99');spot(0,438,225,47,'#110e0bcf');
        for(const s of sides){
          spot(s*73,292,64,15,'#161510c9',-.28*s);
          spot(s*99,334,62,16,'#11100fac',-.3*s);
          line('M'+(s*249)+' 0 v512',6,'#24221c');
        }
        g.restore();
        for(const [x,y,w,h,a] of holes){
          g.save();g.translate(x,y);g.rotate(a);
          for(const [extra,size,col] of [[6,6,'#564e3e'],[2,7,'#24221b'],[0,3,'#100e0b']]){
            g.beginPath();g.ellipse(0,0,w+extra,h+extra,0,0,TAU);g.strokeStyle=col;g.lineWidth=size;g.stroke();
          }
          g.restore();
        }
      }
    },mask?22:9);
  }
  const faces=[faceMap(true),faceMap(false)];

  // Each cross section is [height, half width, depth radius, centre Z,
  // centre X, shading]. Extra rings form cloth folds and rolled hems.
  function loft(root,rows,color,mat=0,steps=16,power=1,warp,face=false){
    const verts=[],uv=[],rgb=[],idx=[];
    const curve=v=>Math.sign(v)*Math.pow(Math.abs(v),power);
    for(let i=0;i<rows.length;i++){
      const [y,rx,rz,z=0,x=0,k=1]=rows[i];
      for(let j=0;j<=steps;j++){
        const a=(j/steps-.5)*TAU,si=Math.sin(a),co=Math.cos(a);
        const point=[x+curve(si)*rx,y,z+curve(co)*rz];
        if(warp)warp(point,a,i);
        verts.push(...point);uv.push(j/steps,face?(y-1.42)/.34:(y-rows[0][0])/(rows.at(-1)[0]-rows[0][0])*.65);
        const shade=k*(face?1:.945+.055*Math.cos(a*4+i*.44));
        rgb.push(shade,shade,shade);
        if(i&&j){
          const l=verts.length/3-1,u=l-steps-1;
          idx.push(u-1,u,l,u-1,l,l-1);
        }
      }
    }
    const geo=new T.BufferGeometry();
    for(const [key,data,size] of [['position',verts,3],['uv',uv,2],['color',rgb,3]])geo.setAttribute(key,new T.Float32BufferAttribute(data,size));
    geo.setIndex(idx);geo.computeVertexNormals();
    const normals=geo.attributes.normal;
    for(let a=0;a<verts.length/3;a+=steps+1){
      const b=a+steps;
      const n=new T.Vector3().fromBufferAttribute(normals,a).add(new T.Vector3().fromBufferAttribute(normals,b)).normalize();
      normals.setXYZ(a,n.x,n.y,n.z);normals.setXYZ(b,n.x,n.y,n.z);
    }
    return part(root,geo,0,0,0,color,mat);
  }
  const fold=(p,a,i)=>{
    const rip=.003*Math.sin(5*a+.28*i)+.002*Math.sin(9*a-.13*i);
    p[0]+=Math.sin(a)*rip;p[2]+=Math.cos(a)*rip;
    p[1]+=.008*Math.sin(2*a+.47*i)+.006*Math.sin(a+.8*i);
  };
  function head(root,ct){
    const profile=[
      [1.435,.012,.014,.078],[1.468,.056,.075,.09],[1.483,.072,.097,.097],
      [1.507,.087,.107,.085],[1.542,.099,.115,.076],[1.579,.108,.122,.069],
      [1.61,.11,.122,.066],[1.648,.111,.13,.063],[1.69,.105,.124,.06],
      [1.723,.087,.099,.053],[1.746,.054,.064,.053],[1.76,.001,.001,.053]];
    const rings=[];
    for(let i=0;i<profile.length-1;i++){
      const row=profile[i],b=profile[i+1],n=Math.ceil((b[0]-row[0])/.005);
      for(let j=0;j<n;j++)rings.push(row.map((v,k)=>v+(b[k]-v)*j/n));
    }
    rings.push(profile.at(-1));
    const relief=(p,a)=>{
      const x=Math.abs(a),y=p[1],bump=(u,v,r,h)=>Math.exp(-(((x-u)/r)**2+((y-v)/h)**2));
      p[2]+=(ct?1:.73)*(
        .03*bump(0,1.574,.145,.014)+.017*bump(0,1.596,.12,.038)
        +.009*bump(.139,1.57,.087,.01)-.01*bump(.32,1.608,.216,.013)
        +.012*bump(.34,1.625,.307,.012)+.011*bump(.46,1.587,.25,.016)
        +.006*bump(0,1.541,.3,.008)+.004*bump(0,1.529,.29,.006)
        -.005*bump(0,1.516,.35,.006)+.009*bump(0,1.497,.25,.013));
      if(!ct){p[0]*=1.044;p[2]+=.004*Math.cos(a);}
    };
    loft(root,rings,white,faces[+ct],88,.95,relief,true);
    if(!ct){
      loft(root,[[1.392,.103,.096,.039],[1.43,.091,.08,.048],[1.464,.093,.091,.055,0,.62],[1.479,.091,.09,.062],[1.52,.092,.079,.053]],0x363328,0,20,1,fold);
      return;
    }
    for(const s of sides){
      ball(root,s*.109,1.584,.049,.018,.036,.021,skin);
      ball(root,s*.119,1.586,.06,.008,.021,.012,0x985e49);
    }
    tube(root,[0,1.409,.04],[0,1.526,.051],.082,0xae714c,0,.075,22);
    // Off-centre wool crown and braided badge.
    const tilt=(p,a)=>{p[1]+=.19*p[0]-.009*Math.cos(a);};
    loft(root,[[1.653,.108,.126,.06],[1.657,.115,.132,.06],[1.674,.117,.13,.06]],0x232423,0,32,1,tilt);
    loft(root,[[1.664,.117,.132,.062],[1.676,.14,.146,.067,-.019,.79],[1.7,.148,.148,.07,-.022],[1.738,.137,.137,.062,-.017],[1.767,.107,.104,.045,-.012],[1.779,.067,.067,.042,-.022],[1.783,.001,.001,.042,-.024]],0x2785c4,0,36,1,(p,a,i)=>{
      const weight=1-(i/6)**2;
      p[1]+=.157*p[0]+weight*(-.009*Math.cos(a)+.008*Math.sin(a-.84)-.024*Math.max(0,-Math.sin(a))**4);
    });
    const badge=group(root,.045,1.703,.199);badge.rotation.set(-.19,.41,.19);
    ball(badge,0,0,0,.026,.031,.006,0x423525,1);
    ring(badge,0,0,.006,.02,.004,0xe6b969,1).scale.y=1.18;
    ball(badge,0,0,.008,.015,.017,.004,0x9e3024);
    for(let i=0;i<5;i++){
      const a=i*TAU/5;
      box(badge,.007*Math.sin(a),.007*Math.cos(a),.013,.006,.018,.003,0xffdb79,1).rotation.z=-a;
    }
  }

  function pocket(root,x,y,z,w,h,d,c,flap,angle=0){
    const pouch=group(root,x,y,z);pouch.rotation.y=angle;
    box(pouch,0,0,0,w,h,d,c,0,.013);
    box(pouch,0,h*.32,d*.25,w+.002,h*.41,d*.69,flap,0,.009);
    box(pouch,0,h*.11,d*.57,w*.29,h*.52,.012,c,0,.004);
    ball(pouch,0,-h*.046,d*.57+.006,.006,.006,.003,iron,1);
  }
  function torso(root,ct){
    const vest=ct?0x87764b:0x85806c,trim=ct?0x66542e:0x52503e,bag=ct?0x6d583a:0x663e26;
    // Clothed waist, curved carrier, webbing and equipment.
    loft(root,[[.824,.158,.104,0],[.861,.192,.127,0],[.895,.187,.134],[.912,.173,.124],[1.028,.168,.126,.012],[1.137,.178,.134,.023],[1.342,.233,.132,.029],[1.398,.19,.107,.041],[1.438,.087,.088,.043]],ct?white:0x434334,ct?camo:0,24,.82,fold);
    loft(root,[[.965,.167,.128,.018,0,.67],[1.001,.188,.155,.018],[1.1,.19,.161,.027],[1.236,.21,.172,.037],[1.315,.216,.164,.042],[1.36,.196,.146,.039],[1.393,.148,.112,.04,0,.86],[1.411,.088,.089,.04,0,.65]],vest,0,28,.76);
    box(root,0,1.191,-.121,.308,.337,.096,trim,0,.034);
    box(root,0,1.188,-.161,.276,.277,.04,vest,0,.015);
    for(let i=0;i<5;i++){
      const y=1.088+.043*i;
      box(root,0,y,-.185,.27,.021,.012,trim,0,.003);
      for(const s of sides)box(root,s*.096,y,-.193,.012,.021,.005,vest);
    }
    for(const s of sides){
      const strap=group(root,s*.143,1.35,.032);strap.rotation.z=-s*.18;
      box(strap,0,.033,.005,.078,.073,.291,trim,0,.021);
      box(strap,0,.059,.009,.06,.034,.258,ct?0x9b8659:0x69634d,0,.012);
      box(strap,0,-.021,.127,.067,.138,.047,trim,0,.012).rotation.x=.34;
      box(strap,0,-.054,.151,.078,.039,.037,ct?0x594630:0x343429,0,.01);
      box(strap,0,-.053,.17,.056,.016,.009,vest);
      box(strap,0,-.038,-.153,.063,.186,.046,trim,0,.009).rotation.x=-.25;
    }
    loft(root,[[.911,.182,.137],[.923,.199,.157],[.987,.2,.16],[.995,.185,.144]],0x302b26,0,26,.76);
    box(root,0,.954,.159,.079,.053,.015,iron,1,.005);
    box(root,0,.954,.168,.056,.031,.009,black);
    for(const s of sides){
      for(const a of [.55,1.1,1.58,2.1,2.56])box(root,s*.201*Math.sin(a),.953,.158*Math.cos(a),.027,.081,.013,trim).rotation.y=s*a;
      for(const a of [.68,1.26,2.34])pocket(root,s*.219*Math.sin(a),.951,.184*Math.cos(a),.103,.123,.068,bag,ct?0x866946:0x805031,s*a);
    }
    if(!ct){
      box(root,0,1.191,.185,.238,.221,.042,0x817c68,0,.017);
      for(const s of sides){
        box(root,.109*s,1.194,.206,.006,.189,.005,0x605e4c);
        box(root,.066*s,1.399,.121,.092,.084,.085,0x956352,0,.01).rotation.z=-s*.55;
        box(root,.066*s,1.386,.156,.069,.077,.016,0xd2977c,0,.005).rotation.z=-s*.58;
      }
      for(const y of [1.029,1.056,1.277])box(root,0,y,y>1.2?.21:.181,.235,.011,.009,0x696352);
      for(const s of sides)box(root,.112*s,1.15,.187,.009,.181,.014,0x6d6856).rotation.z=-s*.18;
      const sheath=group(root,-.213,.845,-.037);sheath.rotation.x=.52;
      box(sheath,0,-.081,0,.035,.215,.062,0x31332b,0,.013);
      tube(sheath,[0,.004,0],[0,.124,0],.024,0x4c3627);
      box(sheath,0,.022,0,.043,.018,.099,iron,1,.005);
      for(let j=0;j<4;j++)tube(sheath,[0,.037+j*.021,0],[0,.045+j*.021,0],.025,0x312c29);
    }else{
      loft(root,[[1.344,.116,.107,.053],[1.365,.143,.138,.05],[1.46,.158,.139,.043],[1.471,.145,.131,.043],[1.456,.117,.111,.043],[1.403,.106,.099,.042]],0x756242,0,24,.84,(p,a)=>p[1]-=.059*Math.max(0,Math.cos(a))**4);
      for(let j=0;j<3;j++)
        box(root,0,1.211+j*.044,.207,.232,.023,.014,0x776038,0,.004);
      for(let i=-1;i<=1;i++)pocket(root,i*.096,1.139,.218-Math.abs(i)*.01,.087,.137,.071,bag,0x967349,i*.21);
      box(root,0,1.037,.196,.144,.082,.039,0x57462f,0,.011);
      for(const s of sides){
        pocket(root,s*.181,1.056,.13,.087,.147,.08,0x595238,0x726444,s*.89);
        for(let i=0;i<6;i++)box(root,.169*s,1.031+i*.033,.149,.046,.017,.024,trim);
      }
      for(let i=0;i<2;i++){
        const tag=group(root,.048+i*.018,1.279-i*.011,.227+i*.005);
        tag.rotation.z=.28-i*.39;
        box(tag,0,0,0,.022,.041,.004,0xa9a48c,1,.001);
        tube(root,[.056,1.4,.16],[.052+.019*i,1.29,.226],.0025,iron,1);
      }
      for(const s of sides){
        const pad=group(root,s*.21,1.356,.03);pad.rotation.z=-s*.34;
        box(pad,0,.036,0,.135,.074,.213,0x6d5837,0,.022);
        box(pad,0,.065,0,.127,.034,.195,0x968055,0,.014);
        for(let k=-1;k<=1;k++)box(pad,k*.034,.083,0,.007,.006,.145,0x685535);
      }
      // Strapped canister and a compact radio on the back of the vest.
      tube(root,[-.157,1.022,-.154],[-.157,1.234,-.154],.044,0x484b35);
      box(root,.11,1.223,-.203,.091,.143,.053,0x303329,0,.009);
      tube(root,[.136,1.278,-.199],[.136,1.453,-.214],.006,black);
      for(let i=0;i<4;i++)box(root,.11,1.231+i*.011,-.23,.064,.005,.006,iron);
    }
  }

  function makeLimb(g,which,s,ct){
    const cloth=ct?camo:0,pants=ct?white:0x4c4a3b,leather=ct?0x242326:0x503626;
    const glove=ct?0x373927:0x27282a;
    if(which==='thigh'){
      loft(g,[[-.433,.061,.068],[-.41,.083,.086],[-.366,.089,.092,0,0,.67],[-.343,.093,.104],[-.296,.096,.095,0,0,.7],[-.268,.091,.111],[-.21,.102,.107],[-.12,.111,.121],[-.045,.106,.114],[.052,.08,.096],[.061,.012,.014]],pants,cloth,16,.91,fold);
      pocket(g,s*.095,-.21,.011,.147,.162,.042,ct?0x4f5436:0x434232,ct?0x696b44:0x555344,s*PI/2);
      if(ct)for(const y of [-.297,-.323])tube(g,[0,y,0],[0,y+.021,0],.099,0x35312b).scale.z=1.1;
    }else if(which==='calf'){
      loft(g,[[-.4,.065,.067],[-.359,.08,.073],[-.329,.085,.081,0,0,.6],[-.303,.079,.087],[-.284,.073,.077,0,0,.73],[-.261,.084,.085],[-.209,.083,.096,-.012],[-.146,.089,.099,-.005],[-.078,.075,.08],[-.054,.086,.084],[0,.087,.095],[.057,.069,.069],[.075,.005,.005]],pants,cloth,16,.9,fold);
      if(ct){
        tube(g,[0,-.078,0],[0,-.109,0],.09,0x332f29);
        box(g,0,-.015,.081,.144,.187,.052,0x303029,0,.021);
        ball(g,0,-.015,.105,.067,.078,.029,0x242527);
        for(const x of sides)for(let k=-1;k<=1;k++)ball(g,x*.054,-.017+k*.04,.12,.005,.005,.005,0x858078,1);
      }
    }else if(which==='foot'){
      loft(g,[[-.105,.078,.135,.045],[-.08,.085,.141,.04],[-.064,.083,.139,.043],[-.039,.084,.132,.045],[.0,.078,.105,.022],[.044,.072,.077,.001],[.106,.07,.07],[.108,.008,.008]],leather,0,18,.74);
      loft(g,[[-.111,.079,.135,.045],[-.099,.084,.144,.045],[-.078,.086,.144,.045],[-.075,.079,.131,.045]],0x1d1b19,0,18,.74);
      for(let j=0;j<7;j++)box(g,0,-.11,.16-j*.038,.151,.009,.023,0x23211f);
      for(let j=0;j<5;j++)box(g,0,.056-j*.016,.081+j*.013,.092,.008,.012,0x211c19).rotation.z=j%2?.13:-.13;
    }else if(which==='sleeve'){
      loft(g,[[-.319,.072,.069],[-.301,.084,.084,0,0,.74],[-.28,.086,.079],[-.251,.088,.084],[-.231,.082,.078,0,0,.62],[-.212,.091,.088],[-.179,.083,.087,0,0,.83],[-.159,.088,.09],[-.113,.092,.097],[-.066,.093,.102],[-.013,.09,.092],[.047,.07,.076],[.074,.042,.041],[.086,.005,.006]],white,ct?camo:plaid,18,.93,fold);
      tube(g,[0,-.266,0],[0,-.313,0],.087,ct?0x777650:0xbc8672,0,.083,18);
      tube(g,[0,-.267,0],[0,-.275,0],.089,ct?0x9d9269:0xdaac8c);
      if(ct){
        box(g,s*.09,-.116,0,.018,.089,.105,0x565231,0,.005);
        box(g,s*.1,-.114,.002,.006,.054,.084,0x9b8654);
        for(let j=0;j<3;j++)box(g,s*.105,-.127+j*.014,.004,.004,.006,.053,0x52432a);
      }
    }else if(which==='forearm'){
      loft(g,[[-.28,.042,.042],[-.214,.044,.045],[-.156,.052,.05],[-.099,.061,.064],[-.051,.066,.065],[0,.063,.062],[.03,.049,.048],[.06,.005,.005]],ct?0xdb9d77:0xc68761,0,16);
      tube(g,[0,-.217,0],[0,-.27,0],.051,glove,0,.049);
      tube(g,[0,-.214,0],[0,-.228,0],.052,ct?0x585436:0x414041);
      if(ct&&s<0)ball(g,-.049,-.224,0,.012,.027,.027,black,1);
    }else{
      ball(g,0,0,0,.053,.056,.061,glove);
      for(let j=0;j<4;j++){
        const y=.035-.022*j;
        ball(g,-s*.014,y,.039,.037,.014,.025,glove);
        ball(g,-s*.039,y,.041,.018,.012,.017,ct?skin:0x35353a);
        ball(g,s*.035,y,.017,.017,.013,.024,ct?0x4e5034:0x414145);
      }
      tube(g,[0,.012,-.041],[-s*.044,.045,.029],.019,glove);
    }
  }
  const templates=new Map();
  function piece(root,ct,id,s=0){
    const key=Number(ct)+id+s;
    if(!templates.has(key)){
      const g=new T.Group();
      if(id==='body')torso(g,ct);
      else if(id==='head')head(g,ct);
      else makeLimb(g,id,s,ct);
      batch(T,g);
      templates.set(key,g);
    }
    const o=templates.get(key).clone();root.add(o);return o;
  }

  const V=(...xyz)=>new T.Vector3(...xyz),down=V(0,-1,0);
  // Two-link inverse kinematics. The pole steers knees forward and elbows out.
  function bend(upper,lower,start,end,pole,a,b){
    const dir=end.clone().sub(start),d=Math.max(.001,dir.length());
    dir.normalize();
    const x=Math.min(d,(a*a-b*b+d*d)/(2*d));
    const joint=start.clone().addScaledVector(dir,x);
    pole.addScaledVector(dir,-pole.dot(dir)).normalize();
    joint.addScaledVector(pole,Math.sqrt(Math.max(0,a*a-x*x)));
    segment(upper,start,joint,a);segment(lower,joint,end,b);
  }
  function segment(obj,a,b,len){
    const axis=b.clone().sub(a);
    obj.position.copy(a);obj.scale.y=axis.length()/len;
    obj.quaternion.setFromUnitVectors(down,axis.normalize());
  }
  return function operator(i){
    const ct=i%2===1;
    const model=group(scene),body=piece(model,ct,'body'),headPivot=group(model),gear=group(model);
    const face=piece(headPivot,ct,'head');face.position.set(0,-1.45,-.04);
    const limbs=sides.map(s=>{
      const limb={s};
      for(const id of ['sleeve','forearm','hand','thigh','calf','foot'])limb[id]=piece(model,ct,id,s);
      return limb;
    });
    const loadout=new Map();
    let shown=null,phase=0,pace=0;
    const shadow=new T.Mesh(new T.PlaneGeometry(.96,.75),new T.MeshBasicMaterial({map:sole,transparent:true,opacity:.63,depthWrite:false}));
    shadow.position.y=.008;shadow.rotation.x=-PI/2;model.add(shadow);
    const bar=group(model,0,2.01,0);
    const bg=new T.Mesh(new T.BoxGeometry(.61,.052,.014),new T.MeshBasicMaterial({color:0x1d1c19}));
    const health=new T.Mesh(new T.BoxGeometry(.57,.024,.016),new T.MeshBasicMaterial({color:0xf78053}));
    health.position.z=.006;bar.add(bg,health);
    const item=group(gear);
    item.rotation.y=PI;
    function wield(id,slot){
      const key=slot||id;
      if(shown===key)return;
      if(!loadout.has(key)){
        const mesh=(slot===KNIFE?props.knife:slot===BOMB?props.device:slot?cans[slot-1]:rack[id]).clone();
        mesh.visible=true;loadout.set(key,mesh);
      }
      item.clear();item.add(loadout.get(key));shown=key;
      item.scale.setScalar(slot?1:.81);
    }
    function animate(q,t,dt,display=false){
      const {gun,slot}=q,side=!!guns[gun].side;
      wield(gun,slot);
      const blade=slot===KNIFE,device=slot===BOMB;
      const swing=Math.sin(actor.swing*PI);actor.swing=Math.max(0,actor.swing-dt*2.8);
      const low=q.low||0,air=Math.min(1,Math.abs(q.vy||0)*.22);
      pace+=((q.moving?1:0)-pace)*Math.min(1,dt*14);
      phase+=dt*(low?7:blade?16.25:13)*pace;
      const bob=Math.sin(t*2.7+i)*.003-.023*pace*Math.sin(phase)**2;
      const lift=bob-.47*low,lean=.047*low;
      const loading=q.reload?Math.sin(PI*q.reload/guns[gun].reload):0;
      const kick=actor.kick;actor.kick*=Math.exp(-dt*17);
      const toss=actor.toss;actor.toss=Math.max(0,toss-dt*3.25);
      body.position.set(0,lift,-lean);
      headPivot.position.set(0,1.45+lift,.04);
      headPivot.rotation.set(-q.pitch*.43+(display?.045:0),display?-.09:0,0);
      bar.position.y=2+lift;
      const pitch=display?(ct?-.57:-.16):Math.max(-1.03,Math.min(1.12,q.pitch))-.36*loading+kick*.074;
      const rest=display&&ct;
      gear.position.set(rest?.155:.051,1.377+lift+(q.aim?.046:0)-(display?(ct?.05:.07):0),(rest?.18:.049)-.023*kick);
      gear.rotation.set(-pitch,display&&ct?-.78:-.035,-loading*.48,'YXZ');
      const grip=blade?.421:slot?.366:side?.459:.322;
      if(device){
        gear.position.set(0,1.24+lift-.12*(q.progress||0),.071);
        gear.rotation.set(.19,0,0);
      }
      if(blade){
        gear.position.set(.193-swing*.31,1.25+lift+swing*.133,.042+swing*.1);
        gear.rotation.set(-.16-pitch*.45,.32-swing*.89,-.31);
      }
      item.rotation.x=device?-.81:0;
      item.position.set(0,slot?-.066:0,grip);
      for(const {s,thigh,calf,foot,sleeve,forearm,hand} of limbs){
        const hip=V(s*.102,.859+lift,-lean);
        const swing=Math.sin(phase)*s,stagger=-s*(display?.149:.114);
        const step=pace*Math.max(0,Math.cos(phase)*s);
        const ankle=V(s*(.154+low*.056),.114+step*.126+air*(s>0?.15:.033),
          stagger*(1-pace)+swing*pace*.292+low*.029-air*.115);
        bend(thigh,calf,hip,ankle,V(s*(.22+low*.38),0,1),.408,.377);
        foot.position.copy(ankle);foot.rotation.set(step*.27+air*.24,s*.16,0);
        const shoulder=V(s*.218,1.342+lift,.048-lean);
        const front=s<0;
        const hold=V(front?-.046:.022,front?-.056:-.094,grip+(front?.17:-.057));
        if(side)hold.set(front?-.038:.025,front?-.096:-.08,grip+(front?.008:-.047));
        if(slot)hold.set(s*.043,-.092,grip-.026*s);
        if(device)hold.set(s*.173,-.103,grip-.018);
        if(blade)hold.set(0,-.074,grip);
        if(front&&loading){hold.y-=loading*.173;hold.z-=loading*.195;}
        hold.applyEuler(gear.rotation).add(gear.position);
        if(blade&&front)hold.set(-.19,1.17+lift+.06*swing,.42-.06*swing);
        if(!front&&toss){hold.y+=toss*.22;hold.z+=toss*.151;}
        hand.position.copy(hold);hand.rotation.copy(gear.rotation);
        hand.rotateX(front&&!side?1.31:.07);
        const wrist=V(s*.017,-.015,-.03).applyEuler(gear.rotation).add(hold);
        bend(sleeve,forearm,shoulder,wrist,V(s*.36,-1,.12),.314,.269);
      }
    }
    const actor={model,bar,health,animate,kick:0,toss:0,swing:0};
    return actor;
  };
}
