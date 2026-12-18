// Texture maps in art/ are WebP conversions of Poly Haven CC0 materials.
// Source pages: https://polyhaven.com/a/ followed by each ID in kinds.
import {sitesRadius} from './maps.js';
export function lighting(T,scene,renderer){
  scene.background=new T.Color(0xc4deed);
  scene.fog=new T.FogExp2(0xffedda,.0082);
  scene.add(new T.HemisphereLight(0xc0e2ff,0xeeb687,2.03));
  const sun=new T.DirectionalLight(0xffe6c6,3.22);
  sun.position.set(-75,97,51);
  sun.castShadow=true;
  const res=Math.min(renderer.capabilities.maxTextureSize,window.innerWidth>950?3072:2048);
  sun.shadow.mapSize.set(res,res);
  Object.assign(sun.shadow.camera,{left:-76,right:76,top:76,bottom:-76,near:8,far:238});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.021;sun.shadow.bias=-.00013;
  scene.add(sun);
  const sky=new T.Mesh(new T.SphereGeometry(139,40,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 v;
    float hash(vec2 p){return fract(sin(dot(mod(p,256.),vec2(12.9898,78.233)))*43758.55);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
    void main(){
      vec3 d=normalize(v);
      float y=max(.01,d.y);
      vec3 col=mix(vec3(.94,.94,.87),vec3(.08,.51,.73),pow(smoothstep(-.06,.98,y),.38));
      vec2 p=d.xz/(y+.04)*vec2(2.2,4.6);
      float n=0.,a=.5;
      for(int i=0;i<6;i++){n+=a*noise(p);p=p*2.08+3.1;a*=.52;}
      float s=max(0.,dot(d,normalize(vec3(-32.,40.,22.))));
      col=mix(col,vec3(1.,.992,.98),smoothstep(.53,.85,n)*.86*smoothstep(.04,.31,y));
      gl_FragColor=vec4(col+vec3(1.,.83,.56)*(.22*pow(s,6.)+.9*pow(s,240.)),1.);
    }`
  }));
  sky.renderOrder=-10;scene.add(sky);return {sun,sky};
}

// Batch static surfaces by material, preserving tint, normals and UVs.
export function batch(T,root){
  root.updateWorldMatrix(true,true);
  const inverse=root.matrixWorld.clone().invert();
  const buckets=new Map(), trash=new Set();
  root.traverse(m=>{
    if(!m.isMesh)return;
    const g=m.geometry,mat=m.material;
    if(!buckets.has(mat))buckets.set(mat,{pieces:[],count:0,indices:0});
    const b=buckets.get(mat);
    b.pieces.push(m);
    b.count+=g.attributes.position.count;
    b.indices+=g.index?g.index.count:g.attributes.position.count;
    trash.add(g);
  });
  root.clear();
  for(const [mat,b] of buckets){
    const p=new Float32Array(b.count*3),n=new Float32Array(p.length),uv=new Float32Array(b.count*2),c=new Float32Array(p.length);
    const indices=new (b.count>65535?Uint32Array:Uint16Array)(b.indices);
    let at=0,k=0;
    const v=new T.Vector3(),matrix=new T.Matrix4(),normal=new T.Matrix3();
    for(const m of b.pieces){
      matrix.multiplyMatrices(inverse,m.matrixWorld);
      normal.getNormalMatrix(matrix);
      const g=m.geometry,a=g.attributes,tint=m.userData.tint||new T.Color(1,1,1);
      const len=a.position.count;
      if(g.index){for(const i of g.index.array)indices[k++]=at+i;}
      else for(let i=0;i<len;i++)indices[k++]=at+i;
      if(a.uv)uv.set(a.uv.array,at*2);
      for(let i=0;i<len;i++){
        v.fromBufferAttribute(a.position,i).applyMatrix4(matrix).toArray(p,at*3);
        const shade=m.userData.shaded?Math.min(1,.39+Math.max(0,v.y)*.65):1;
        v.fromBufferAttribute(a.normal,i).applyNormalMatrix(normal).toArray(n,at*3);
        c[at*3]=tint.r*shade*(a.color?a.color.getX(i):1);
        c[at*3+1]=tint.g*shade*(a.color?a.color.getY(i):1);
        c[at*3+2]=tint.b*shade*(a.color?a.color.getZ(i):1);
        at++;
      }
    }
    const g=new T.BufferGeometry();
    for(const [key,data] of Object.entries({position:p,normal:n,uv,color:c}))g.setAttribute(key,new T.BufferAttribute(data,key==='uv'?2:3));
    g.setIndex(new T.BufferAttribute(indices,1));
    const mesh=new T.Mesh(g,mat);
    mesh.castShadow=b.pieces[0].castShadow;mesh.receiveShadow=true;root.add(mesh);
  }
  for(const g of trash)g.dispose();
}
export async function makeWorld(T,renderer,scene,obstacles,coverBounds) {
  const loader=new T.TextureLoader(),surfaces={};
  let level,plan,desert;
  const kinds={plaster:'plastered_wall',stone:'sandstone_blocks_04',brick:'white_sandstone_bricks',wood:'wood_planks',road:'concrete_pavement',pave:'stone_floor'};
  await Promise.all(Object.entries(kinds).map(async ([key,name])=>{
    const [map,normalMap]=await Promise.all(['','_n'].map(async suffix=>{
      const tex=await loader.loadAsync(new URL('./art/'+name+suffix+'.webp',import.meta.url).href);
      if(!suffix)tex.colorSpace=T.SRGBColorSpace;
      tex.wrapS=tex.wrapT=T.RepeatWrapping;
      tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
      return tex;
    }));
    const scale=key==='plaster'?.44:key==='pave'?.52:.81;
    surfaces[key]=new T.MeshStandardMaterial({map,normalMap,normalScale:new T.Vector2(scale,scale),roughness:.89,vertexColors:true});
  }));
  surfaces.paint=new T.MeshStandardMaterial({vertexColors:true,roughness:.77});
  surfaces.iron=new T.MeshStandardMaterial({vertexColors:true,roughness:.51,metalness:.34});
  surfaces.leaf=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const pi=Math.PI,tau=2*pi;
  let seed=10;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  function canvasMap(w,h,draw){
    const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d',{willReadFrequently:true}),w,h);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
  }
  function sticker(name,draw,w=512,h=512){
    surfaces[name]=new T.MeshStandardMaterial({map:canvasMap(w,h,draw),vertexColors:true,alphaTest:.44,roughness:.9});
  }
  for(const letter of ['A','B'])for(const reverse of [false,true]){
    sticker((reverse?'back':'')+letter,ctx=>{
      ctx.fillStyle=letter==='A'?'#ad3515':'#146889';
      ctx.font='900 414px Arial';ctx.textAlign='center';ctx.fillText(letter,256,355);
      ctx.beginPath();
      for(const [x,y] of [[85,402],[362,402],[362,370],[442,420],[362,478],[362,444],[85,444]])ctx.lineTo((letter==='A')!==reverse?x:512-x,y);
      ctx.fill();
      for(let i=0;i<17500;i++)ctx.clearRect(rand()*512,rand()*512,rand()*4,rand()*5);
    });
  }
  for(const [letter,hue] of [['A','#bc381d'],['B','#136f9b']]){
    sticker('site'+letter,ctx=>{
      ctx.fillStyle=hue;ctx.font='900 446px Arial';ctx.textAlign='center';ctx.fillText(letter,256,413);
      for(let i=0;i<18000;i++)ctx.clearRect(rand()*512,rand()*512,rand()*4,rand()*5);
    });
  }
  sticker('stamp',ctx=>{
    ctx.fillStyle='#f6edd4';ctx.fillRect(0,0,512,256);ctx.fillStyle='#252922';ctx.font='bold 64px monospace';ctx.fillText('▲▲  K-17',21,79);
    for(let i=30;i<480;i+=9)ctx.fillRect(i,105,1+rand()*7,92);
    ctx.font='bold 23px monospace';ctx.fillText('TRANSIT    504-2 / 081',28,235);
  },512,256);
  sticker('ornament',(ctx,w,h)=>{
    ctx.fillStyle='#176574';ctx.fillRect(0,0,w,h);
    for(let i=0;i<=16;i++){
      ctx.save();ctx.translate(i*64,32);ctx.rotate(pi/4);
      ctx.fillStyle='#fff4cc';ctx.fillRect(-21,-21,42,42);ctx.fillStyle='#226470';ctx.fillRect(-15,-15,30,30);
      ctx.fillStyle='#deac53';ctx.fillRect(-7,-7,14,14);ctx.restore();
    }
  },1024,64);
  sticker('rug',ctx=>{
    ctx.fillStyle='#9c3025';ctx.fillRect(0,0,512,512);
    for(const [color,inset,width] of [['#f6c872',11,5],['#452a30',28,18],['#f5cb91',46,4],['#e78d4b',59,3]]){
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.strokeRect(inset,inset,512-2*inset,512-2*inset);
    }
    for(let i=0;i<5;i++)for(let j=0;j<5;j++){
      ctx.save();ctx.translate(98+i*79,98+j*79);ctx.rotate(pi/4);
      ctx.fillStyle=(i+j)%2?'#e4ad68':'#381b28';ctx.fillRect(-24,-24,48,48);
      ctx.fillStyle=(i+j)%2?'#963720':'#ffd78d';ctx.fillRect(-13,-13,26,26);ctx.restore();
    }
    ctx.fillStyle='#321c2140';for(let i=0;i<512;i+=3)ctx.fillRect(0,i,512,1);
  });
  sticker('fan',ctx=>{
    ctx.fillStyle='#292e31';ctx.beginPath();ctx.arc(256,256,250,0,tau);ctx.fill();ctx.strokeStyle='#a1a39e';ctx.lineWidth=7;
    for(let i=20;i<250;i+=19){ctx.beginPath();ctx.arc(256,256,i,0,tau);ctx.stroke();}
    for(let i=0;i<8;i++){ctx.beginPath();ctx.moveTo(256,256);ctx.lineTo(256+Math.cos(i*pi/4)*250,256+Math.sin(i*pi/4)*250);ctx.stroke();}
  });
  function group(parent,x,y,z,angle=0){
    const obj=new T.Group();obj.position.set(x,y,z);obj.rotation.y=angle;parent.add(obj);return obj;
  }
  function mesh(parent,g,x,y,z,color,kind='paint',gain=1){
    const m=new T.Mesh(g,surfaces[kind]);m.userData.tint=new T.Color(color).multiplyScalar(gain);
    m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;
  }
  function box(parent,x,y,z,w,h,d,color,kind='paint',scale=2.8,gain=1,shade=false){
    const g=new T.BoxGeometry(w,h,d,1,shade?Math.ceil(h*1.6):1,1);
    if(surfaces[kind].map){
      const a=g.attributes, ox=rand(),oy=rand();
      for(let i=0;i<a.uv.count;i++){
        const side=Math.abs(a.normal.getX(i))>.5,top=Math.abs(a.normal.getY(i))>.5;
        a.uv.setXY(i,ox+a.uv.getX(i)*(side?d:w)/scale,oy+a.uv.getY(i)*(top?d:h)/scale);
      }
    }
    const m=mesh(parent,g,x,y,z,color,kind,gain);m.userData.shaded=shade;return m;
  }
  function plane(parent,x,y,z,w,h,kind){
    const m=mesh(parent,new T.PlaneGeometry(w,h),x,y,z,0xffffff,kind);m.castShadow=false;return m;
  }
  function rod(parent,a,b,r,color,r2=r,kind='iron',segments=8){
    const v=new T.Vector3(...a),d=new T.Vector3(...b).sub(v),l=d.length();v.addScaledVector(d,.5);
    const m=mesh(parent,new T.CylinderGeometry(r2,r,l,segments),v.x,v.y,v.z,color,kind);
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m;
  }
  function wire(points,r=.016){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    mesh(level,new T.TubeGeometry(curve,24,r,5,false),0,0,0,0x292a29,'iron');
  }
  function solid(x,z,w,h,d,y=0){
    if(y===0)obstacles.push({x,z,w,h,d});
    coverBounds.push(new T.Box3(new T.Vector3(x-w/2,y,z-d/2),new T.Vector3(x+w/2,h,z+d/2)));
  }
  const ivory=0xfff1d8,iron=0x343b3e;
  let urban=false,shutters=0x1d626b,trim=0xffe6c3;
  function faces(p,w,d,fn){
    for(let s=0;s<4;s++)fn(group(p,[0,w/2,0,-w/2][s],0,[d/2,0,-d/2,0][s],s*pi/2),s%2?d:w,s);
  }
  function windowAt(p,x,y,balcony=false){
    const a=group(p,x,y,0);
    box(a,0,0,.03,1.19,1.61,.12,trim,'plaster',2,1.55);
    box(a,0,0,.098,1,1.42,.033,0x202c33);
    box(a,0,0,.125,.043,1.41,.054,shutters);box(a,0,.21,.122,1,.045,.045,shutters);
    for(const s of [-1,1]){
      const b=group(a,s*.52,0,.154,-s*.18);
      box(b,s*.242,0,0,.48,1.42,.075,shutters);
      for(let k=0;k<11;k++)box(b,s*.242,-.55+k*.11,.044,.39,.083,.045,shutters).rotation.x=.39;
      if(!urban)box(a,.245*s,0,.128,.032,1.38,.03,iron);
    }
    box(a,0,-.806,.11,1.38,.125,.34,ivory,'stone',2,1.3);
    box(a,0,.835,.076,1.35,.105,.23,ivory,'plaster',2,1.55);
    if(!balcony)return;
    box(a,0,-.96,.4,2.52,.17,.96,ivory,'plaster',2,1.5);
    for(const h of [-.78,-.13])box(a,0,h,.835,2.39,.047,.046,iron);
    for(let i=-8;i<=8;i++)box(a,i*.146,-.52,.83,.021,.78,.021,iron);
    for(const s of [-1,1]){
      box(a,s*1.17,-.13,.42,.045,.048,.83,iron);
      for(let i=1;i<5;i++)box(a,s*1.17,-.52,i*.157,.021,.78,.021,iron);
    }
    box(a,-.42,-.72,.6,1.04,.26,.33,0xba6744);
    for(let i=0;i<18;i++){
      const x=-.89+rand()*.95,h=-.57+rand()*.15;
      mesh(a,new T.IcosahedronGeometry(.125,0),x,h,.65+rand()*.19,0x527034);
      mesh(a,new T.IcosahedronGeometry(.068,0),x,h+.07,.75+rand()*.13,i%3?0xd8363e:0xf5999d);
    }
  }
  function door(p,x,y=0){
    const a=group(p,x,y,0);
    box(a,0,1.22,.042,1.91,2.44,.125,trim,'stone',2.2,1.31);
    box(a,0,1.15,.124,1.62,2.3,.055,0x282620);
    for(const s of [-1,1]){
      const leaf=group(a,.386*s,1.12,.148);
      box(leaf,0,0,0,.752,2.22,.038,shutters,'wood',1.8,4);
      for(const dx of [-.321,.321])box(leaf,dx,0,.032,.081,2.18,.05,shutters);
      for(const h of [-1,-.38,.25,1]){
        box(leaf,0,h,.037,.747,.09,.049,shutters);
        for(const dx of [-.27,.27])box(leaf,dx,h,.07,.032,.032,.016,0xbca069,'iron');
      }
      box(leaf,-s*.259,-.085,.08,.063,.17,.08,0xb69460,'iron');
    }
    box(a,0,2.48,.126,2.09,.18,.38,ivory,'plaster',2,1.6);
    box(a,0,.042,.127,2.05,.08,.49,0xaaa18e,'plaster');
  }
  function shade(p,x,y,w){
    const a=group(p,x,y,.01),hue=urban?0xb24b30:0x287a7b;
    for(let i=0;i<11;i++){
      const dx=(i-5)*w/11,col=i%2?0xf9e3bc:hue;
      box(a,dx,-.19,.54,w/11+.002,.034,1.16,col).rotation.x=.35;
      box(a,dx,-.48,1.077,w/11+.002,.195,.024,col);
    }
    for(const s of [-1,1])rod(a,[s*w*.46,-.91,0],[s*w*.46,-.38,1.07],.024,iron);
  }
  function services(p,x,y){
    box(p,x,y,.19,1.03,.64,.41,0xe5e1cd,'plaster',1.5,1.48);plane(p,x-.143,y,.4,.54,.54,'fan');
    for(let k=0;k<7;k++)box(p,x+.326,y-.18+k*.06,.402,.26,.022,.018,0x66655f);
    for(const s of [-1,1])box(p,x+s*.38,y-.36,.19,.05,.08,.51,iron);
    rod(p,[x+.41,y-.34,.088],[x+.41,.22,.088],.029,0x696b64);
  }
  function aerial(p,x,h,z){
    rod(p,[x,h,z],[x,h+2.48,z],.024,iron);rod(p,[x-.75,h+2.39,z],[x+.75,h+2.39,z],.017,iron);
    for(let i=-2;i<=2;i++)rod(p,[x+i*.31,h+2.4,z-.29],[x+i*.31,h+2.4,z+.29],.014,iron);
    const dish=mesh(p,new T.SphereGeometry(.48,16,10,0,tau,0,1.15),x,h+.74,z+.2,0xe0ded2);
    dish.scale.y=.25;dish.rotation.x=-1.15;dish.material=surfaces.iron;
    rod(p,[x,h+.59,z+.16],[x,h+1,z+.61],.035,iron);
  }
  function house([x,z,w,h,d],i,remote=false){
    const p=group(level,x,0,z);
    if(!remote)solid(x,z,w,h,d);
    shutters=[0x235369,0x29716c,0x31535a,0x215881][i%4];
    const color=desert?[0xfcdeb8,0xe6b48b,0xffe6c6,0xffcf96,0xf3dbb7,0xf2ba8b,0xecdbc8][i%7]:(urban?[0xffc191,0xb4d5dc,0xf6e3bc,0xe6997d,0xf0cd88,0xebd2be,0x9ec4d2]:[0xffe8cd,0xffe7b6,0xe78a6d,0x9dcbd3,0xffb785,0x75bbc1,0xffe9cf])[i%7];
    const stone=desert?i%3!==2:(i<2||i===11);
    box(p,0,h/2,0,w,h,d,color,stone?'stone':'plaster',stone?3.9:4,stone?1.13:1.75,true);
    if(!remote){
      box(p,0,.395,0,w+.07,.79,d+.07,urban?0xc1b8aa:0xe6caab,'brick',3,1.4,true);
      box(p,0,.818,0,w+.1,.085,d+.1,trim,'stone',3,1.1);
    }
    const ledge=urban?0xb75a38:ivory;
    box(p,0,h-.3,0,w+.18,.155,d+.18,trim,'stone',3,1.2);
    box(p,0,h-.05,0,w+.24,.127,d+.24,ledge,'plaster',3,1.6);
    if(!urban&&stone){
      for(const s of [-1,1]){
        for(let j=0;j<5;j++)box(p,(j-2)*(w-.57)/4,h+.265,s*(d/2-.23),.56,.54,.49,color,'stone',2,1.15);
        for(let j=-1;j<=1;j++)box(p,s*(w/2-.245),h+.265,j*.87,.49,.54,.49,color,'stone',2,1.15);
      }
    }else if(!urban){
      box(p,w*.13,h+.55,0,w*.61,1.12,d*.65,color,'plaster',3,1.48);
      box(p,w*.13,h+1.12,0,w*.61+.18,.126,d*.65+.16,ivory,'plaster',3,1.8);
    }else{
      const roof=mesh(p,new T.CylinderGeometry(.56,.82,1.12,4,1,false,pi/4),0,h+.5,0,0xcc7455,'wood',2.2);
      roof.scale.set(w*.91,1,d*.91);
      box(p,-w*.22,h+1.13,.14,.53,1.47,.66,ivory,'plaster',2,1.44);
      box(p,-w*.22,h+1.9,.14,.68,.13,.8,0x974933);
    }
    if(!remote&&i%4===0)aerial(p,-.3,h+(urban?1:1.16),.16);
    faces(p,w,d,(face,len,s)=>{
      if(remote||len>26){
        if(len>=3.5)for(let k=-1;k<=1;k++){
          for(let a=h-1.6;a>h-3;a-=2.75){
            box(face,k*len*.29,a,.016,.78,1.2,.056,0x374245);
            box(face,k*len*.29,a-.61,.06,.98,.12,.19,ivory);
          }
        }
        return;
      }
      const count=Math.min(4,Math.floor(len/3.6));
      if(h>=4.75)for(let k=0;k<count;k++){
        const dx=(k-(count-1)*.5)*len/count;
        if(stone){
          box(face,dx,h-1.37,.032,.57,1.01,.108,trim,'stone');
          box(face,dx,h-1.37,.091,.331,.836,.02,0x282728);
          box(face,dx,h-1.92,.109,.7,.111,.264,ivory,'stone');
        }else if(k===0&&s%2===0&&len>4)windowAt(face,dx,h-1.52,i%3===0);
        else{
          box(face,dx,h-1.57,.026,1.29,1.72,.083,trim,'plaster',2.4,1.5);
          box(face,dx,h-1.57,.087,1.05,1.57,.072,0x293939);
          for(const d of [-1,1])box(face,dx+d*.54,h-1.57,.148,.41,1.54,.075,shutters).rotation.y=d*.45;
          box(face,dx,h-2.37,.11,1.47,.138,.26,ivory,'stone');
        }
      }
      if(len>2.35&&!plan.signs.some(([tx,tz])=>Math.abs(tx-face.position.x-x)<1.9&&Math.abs(tz-face.position.z-z)<1.9)){
        if((s+i)%3!==2){
          door(face,0);
          if(len>4&&h>4.5&&(i+s)%2===0&&!stone)shade(face,0,3.35,3.65);
        }else if(!stone&&len>4.1)windowAt(face,0,1.82);
      }
      if(!desert&&s===0&&len>4.5&&i%3===0){
        for(let bush=0;bush<44;bush++){
          const dx=len*.38-.8+rand()*1.41,dy=rand()**2*.95;
          const cl=rand()<.52?0x587531:rand()<.5?0xc92860:0xf05079;
          const bloom=mesh(face,new T.IcosahedronGeometry(.13+rand()*.16,0),dx,h-.05-dy,.14+rand()*.22,cl);
          bloom.scale.y=.8;
        }
      }
      if(i%5===1&&len>4.5&&!stone){
        const off=len*.5-.79;
        box(face,off,1.41,.054,.394,.508,.11,0x605e55,'iron');
        box(face,off,1.41,.122,.346,.464,.036,0xbdb9a7,'plaster',1.4,1.5);
        for(let v=0;v<4;v++)box(face,off,1.46+v*.035,.145,.198,.013,.012,0x464944);
        for(const u of [-.08,.08])rod(face,[off+u,.06,.076],[off+u,1.23,.076],.018,iron);
      }
      if(len>4.7&&!stone&&s===1&&i%2)services(face,-len*.5+.81,2.52);
      if(!stone&&len>2.4)plane(face,0,h-.55,.011,len,.193,'ornament');
      if(len>3&&!stone&&s%2===0){
        const dx=len/2-.24;
        rod(face,[dx,.14,.092],[dx,h-.2,.092],.054,0x81796a);
        for(let height=.38;height<h-.4;height+=1.36)rod(face,[dx,height,.092],[dx,height+.066,.092],.068,iron);
      }
    });
  }
  function gateway(p,width,base,top,depth,collide){
    const r=width/2;
    // Curved underside built from narrow solid sections with matching ray bounds.
    for(let i=0;i<18;i++){
      const dx=width/18,x=-r+(i+.5)*dx,y=base+Math.sqrt(r*r-x*x)*.76;
      const stone=box(p,x,(y+top)/2,0,dx+.001,top-y,depth,0xffe6c6,'stone',3.3,1.1);
      const uv=stone.geometry.attributes.uv;
      const pos=stone.geometry.attributes.position;
      for(let j=16;j<24;j++)uv.setXY(j,(pos.getX(j)+x)/3.3,(pos.getY(j)+(y+top)/2)/3.3);
      if(collide){
        const turned=p.rotation.y!==0;
        if(turned)solid(p.position.x,p.position.z-x,depth,top,dx,y);
        else solid(x+p.position.x,p.position.z,dx,top,depth,y);
      }
    }
    for(const s of [-1,1]){
      const f=group(p,0,0,s*depth/2,s===1?0:pi);
      for(let i=0;i<23;i++){
        const t=i*pi/23,u=(i+.985)*pi/23;
        const shape=new T.Shape();shape.moveTo(Math.cos(t)*(r-.02),base+Math.sin(t)*(r-.02)*.76);
        for(const [a,rad] of [[t,r-.02],[t,r+.4],[u,r+.4],[u,r-.02]])shape.lineTo(Math.cos(a)*rad,base+Math.sin(a)*rad*.76);
        shape.closePath();
        mesh(f,new T.ExtrudeGeometry(shape,{depth:.155,bevelEnabled:false}),0,0,.002,i%2?0xffe8c4:0xf9d3a6,'stone',1.33);
      }
      for(const side of [-1,1]){
        box(f,side*(r+.18),base/2,.095,.395,base,.197,ivory,'stone',2,1.28,true);
        box(f,side*(r+.18),base,.116,.59,.19,.3,ivory,'stone',2,1.38);
      }
      plane(f,0,top-.38,.025,width,.21,'ornament');
    }
    box(p,0,top-.09,0,width+.1,.19,depth+.34,ivory,'stone',3.1,1.33);
  }
  function tower(x,z,h){
    const p=group(level,x,0,z);
    box(p,0,h/2,0,3.8,h,3.8,0xffdda6,'plaster',3.7,1.8);
    for(const a of [h-3.1,h-.56,h])box(p,0,a,0,4.27,.23,4.27,ivory,'stone',2.5,1.4);
    faces(p,3.8,3.8,f=>{
      plane(f,0,h-.29,.02,3.83,.24,'ornament');
      for(const dx of [-1,0,1]){
        box(f,dx,h-1.86,.03,.68,1.6,.11,ivory);
        box(f,dx,h-1.86,.095,.48,1.36,.06,0x323838);
        box(f,dx,h-1.86,.143,.092,1.45,.07,0x896045);
      }
    });
    box(p,0,h+.72,0,2.46,1.5,2.46,0xfff1cf,'stone',2,1.28);
    box(p,0,h+1.44,0,2.8,.204,2.8,0xdbc69e);
    mesh(p,new T.SphereGeometry(1.25,28,12,0,tau,0,pi/2),0,h+1.54,0,desert?0xc57442:0x258789,'iron');
    rod(p,[0,h+2.62,0],[0,h+3.99,0],.065,0xeec279,.017);
    mesh(p,new T.SphereGeometry(.18,10,8),0,h+3.08,0,0xd9a73d,'iron');
  }
  function palm(x,z,h,radius){
    const bend=(rand()-.5)*1.6;
    const pos=t=>[x+bend*t*t,h*t,z+.31*t];
    for(let k=0;k<19;k++){
      const r=.154+(19-k)*.0042;
      rod(level,pos(k/19),pos((k+1)/19),r,0x76513a,r+.042,'wood');
    }
    const crown=group(level,...pos(1));
    // Tapered, folded leaflets along gracefully drooping fronds.
    const verts=[],colors=[];
    for(let i=0;i<16;i++){
      const ang=i*2.4+.22*rand(),len=radius*(.72+rand()*.32),lift=.5+rand()*.95,drop=lift+.74-i*.065;
      const v=(t,w=0,dy=0)=>[Math.cos(ang)*t*len-w*Math.sin(ang),len*(lift*t-drop*t*t)+dy,Math.sin(ang)*t*len+w*Math.cos(ang)];
      const color=new T.Color([0x47632d,0x74913a,0x5e8030,0x8e9f4d][i%4]);
      for(let j=0;j<16;j++){
        const t=j/16,u=t+1/16;
        for(const s of [-1,1]){
          const w=len*s*(.029+.13*Math.sin(t*pi))*(.66+rand()*.42);
          const tip=v(t+.058+rand()*.055,w,-Math.abs(w)*(.42+rand()*.69));
          const end=v(u+.053,w*.94,tip[1]-v(u+.053)[1]-.02);
          verts.push(...v(t),...tip,...v(u),...tip,...end,...v(u));
          const c=color.clone().multiplyScalar(.68+rand()*.62);
          for(let q=0;q<6;q++)colors.push(c.r,c.g,c.b);
        }
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
    mesh(crown,g,0,0,0,0xffffff,'leaf');
  }
  function cargo(x,z,i){
    const h=[1.05,1.43,2.13][i%3],w=1.76;
    solid(x,z,1.8,h,1.8);
    const p=group(level,x,0,z);
    box(p,0,h/2,0,w-.1,h-.04,w-.1,0xfff9ef,'wood',1.88,1.72,true);
    faces(p,w,w,f=>{
      for(const s of [-1,1]){
        box(f,s*.806,h/2,0,.13,h,.086,0xfff6e2,'wood',1.9,2.16);
        box(f,0,h/2+s*(h/2-.082),.012,1.48,.154,.083,ivory,'wood',1.8,2.02);
        box(f,s*.635,h/2,.062,.062,h,.02,0x555653,'iron');
        for(const y of [.09,h-.09])box(f,s*.8,y,.056,.055,.048,.024,0x4c4940,'iron');
      }
      for(const s of [-1,1]){
        for(const y of [.09,h-.09]){
          box(f,s*.633,y,.075,.105,.091,.012,0x646565,'iron');
          box(f,s*.633,y,.084,.032,.032,.01,0x303337,'iron');
        }
      }
      const span=h-.309;
      box(f,0,h/2,.005,Math.hypot(1.38,span),.126,.075,0xffe8c9,'wood',2,2.13).rotation.z=Math.atan2(span,1.38);
      plane(f,-.347,h-.387,-.044,.378,.19,'stamp');
    });
    for(const s of [-1,1])box(p,0,h-.012,s*.64,w,.025,.065,0x434844,'iron');
  }
  let ground;
  function floor(){
    if(ground){scene.remove(ground);ground.geometry.dispose();ground.material.aoMap.dispose();ground.material.dispose();}
    const size=plan.limit*2+2;
    const ao=canvasMap(1024,1024,(ctx,w,h)=>{
      ctx.fillStyle='white';ctx.fillRect(0,0,w,h);
      const sc=w/size;
      const mask=document.createElement('canvas');
      mask.width=w;mask.height=h;
      const fill=mask.getContext('2d');
      for(const b of obstacles)fill.fillRect((b.x-b.w/2)*sc+w/2,(b.z-b.d/2)*sc+h/2,b.w*sc,b.d*sc);
      for(const [blur,opacity] of [[20,.46],[6,.6],[2,.47]]){
        ctx.filter='blur('+blur+'px)';ctx.globalAlpha=opacity;ctx.drawImage(mask,0,0);
      }
      ctx.filter='none';ctx.globalAlpha=1;
      for(let i=0;i<88;i++){
        const x=rand()*w,y=rand()*h;
        const grad=ctx.createRadialGradient(x,y,0,x,y,10+rand()*74);
        grad.addColorStop(0,'rgba(24,16,6,.1)');grad.addColorStop(1,'rgba(24,16,6,0)');
        ctx.fillStyle=grad;ctx.fillRect(x-88,y-88,176,176);
      }
    });
    ao.channel=1;
    const g=new T.PlaneGeometry(size,size,144,144);
    const colors=[];
    for(let i=0;i<g.attributes.position.count;i++){
      const x=g.attributes.position.getX(i),z=-g.attributes.position.getY(i);
      let dist=10;
      for(const b of obstacles)dist=Math.min(dist,Math.hypot(Math.max(0,Math.abs(b.x-x)-b.w/2),Math.max(0,Math.abs(b.z-z)-b.d/2)));
      const v=1-.56*Math.exp(-dist*4)-.21*Math.exp(-dist*.83);
      colors.push(v,v,v);
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setAttribute('uv1',g.attributes.uv.clone());
    const uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++){const m=size/(desert?5.8:4.7);uv.setXY(i,uv.getX(i)*m,uv.getY(i)*m);}
    const mat=(desert?surfaces.road:surfaces.pave).clone();
    mat.vertexColors=true;mat.aoMap=ao;mat.aoMapIntensity=1.35;
    mat.color.set(desert?0xffe3ba:0xfff0de).multiplyScalar(desert?2.13:2.44);
    ground=new T.Mesh(g,mat);ground.rotation.x=-pi/2;ground.receiveShadow=true;scene.add(ground);
  }


  function masonry(x,z,w,h,d){
    const high=h>=2.6,low=h<.85;
    box(level,x,h*.5,z,w,h,d,high?0xffdbac:0xf8ddbf,high?'stone':'brick',3.3,high?1.14:1.55,true);
    if(!low)box(level,x,h-.056,z,w+.035,.112,d+.035,ivory,'stone',2.45,1.3);
    solid(x,z,w,h,d);
  }
  function passage(x1,z1,x2,z2,y){
    const x=(x1+x2)/2,z=(z1+z2)/2,w=x2-x1,d=z2-z1;
    const h=y+1.6,p=group(level,x,0,z);
    box(p,0,y+.8,0,w,1.6,d,desert?0xedbb8c:0xedc695,'stone',3.7,1.4);
    box(p,0,h-.12,0,w+.18,.24,d+.18,ivory,'brick',2.8,1.5);
    solid(x,z,w,h,d,y);
    const cross=w>d,span=cross?d:w,len=cross?w:d;
    const beam=group(p,0,0,0,cross?pi/2:0);
    for(let i=0,n=Math.ceil(len/3.3);i<n;i++){
      const dz=(i+.5-n/2)*len/n;
      box(beam,0,y-.09,dz,span,.19,.24,0x92755f,'wood',2.1,1.6);
      if(i%2===0){
        box(beam,0,y-.23,dz,1.7,.16,.28,iron);
        box(beam,0,y-.32,dz,1.58,.075,.22,0xffe6aa,'paint',2,5);
      }
    }
  }
  function ramp(x,z,dx,dz,w,steps){
    for(let i=0;i<steps;i++){
      const l=(i+.5)*.5,h=(i+1)*.2,cx=x+dx*l,cz=z+dz*l;
      const a=dx?.5:w,b=dx?w:.5;
      box(level,cx,h/2,cz,a,h,b,0xd1ad89,'brick',2.5,1.28,true);
      box(level,cx,h-.045,cz,a+.016,.09,b+.016,ivory,'stone',2.9,1.36);
      solid(cx,cz,a,h,b);
    }
  }
  function boundary(){
    const n=plan.limit;
    for(let s=0;s<4;s++){
      const a=s*pi/2,r=n+.6;
      const p=group(level,Math.sin(a)*r,0,Math.cos(a)*r,a);
      solid(p.position.x,p.position.z,s%2?1.2:n*2+2,5.1,s%2?n*2:1.2);
      box(p,0,2.55,0,n*2+2,5.1,1.2,0xffdcaf,'brick',4.5,1.54,true);
      box(p,0,5.07,0,n*2+2,.2,1.36,ivory,'stone',3,1.37);
      for(let k=-6;k<=6;k++){
        box(p,k*8,2.56,0,.62,5.12,1.47,ivory,'stone',2.8,1.13,true);
        box(p,k*8,5.2,0,.81,.19,1.6,ivory,'stone',2.7,1.23);
      }
      for(let j=-4;j<=4;j++){
        const d=n+6.6+rand()*2,t=j*12+rand()*2;
        house([Math.cos(a)*t+Math.sin(a)*d,Math.cos(a)*d-Math.sin(a)*t,11.8,6+rand()*6.5,10],j+4+s,true);
      }
    }
  }
  function banner(a,b){
    const f=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-4.9*t*(1-t),a[2]+(b[2]-a[2])*t];
    wire([a,f(.25),f(.5),f(.75),b]);
    for(let i=1;i<28;i++){
      const q=group(level,...f(i/28),Math.atan2(a[2]-b[2],b[0]-a[0]));
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute([-.23,0,0,.23,0,0,.04,-.48-rand()*.23,.088],3));g.computeVertexNormals();
      mesh(q,g,0,0,0,[0xca4b2d,0xffeba5,0x168895,0xefad3f][i%4],'leaf');
    }
  }
  function target(x,z,i){
    const c=i?0x196293:0xbe421f,R=sitesRadius;
    const ring=mesh(level,new T.RingGeometry(R-.16,R,80),x,.015,z,c);
    ring.rotation.x=-pi/2;
    for(let j=0;j<20;j++){
      const a=j*pi/10;
      box(level,x+Math.sin(a)*(R-.4),.014,z+Math.cos(a)*(R-.4),.42,.017,.106,c).rotation.y=a;
    }
    plane(level,x,.021,z,3.8,3.8,i?'siteB':'siteA').rotation.x=-pi/2;
  }
  function sign(x,z,dir,letter){
    const p=group(level,x,0,z,dir*pi/2);
    const here=dir===0&&z< -24;
    const size=here?3.9:2.55;
    const y=here?2.52:z>25?3.24:2.21;
    box(p,0,y,.09,size+.32,size+.32,.23,0xffebc6,'plaster',2.7,1.85);
    const icon=here?'site':dir===2||(dir===-1&&letter==='A')||(dir===1&&letter==='B')?'back':'';
    plane(p,0,y,.219,size,size,icon+letter);
  }
  function canopy(x,z,w,d,y){
    const p=group(level,x,0,z);
    for(const s of [-1,1]){
      rod(p,[s*w/2,y,-d/2],[s*w/2,y,d/2],.067,iron);
      for(const t of [-1,1]){
        rod(p,[s*w/2,0,t*d/2],[s*w/2,y+.09,t*d/2],.098,iron);
        solid(x+s*w/2,z+t*d/2,.22,y,.22);
      }
    }
    for(let j=0;j<12;j++){
      const dx=w/12*(j-5.5),color=j%3===0?0xf9d19a:0xb74024;
      box(p,dx,y,0,w/12+.003,.063,d,color);
      box(p,dx,y-.17,d/2,w/12+.003,.34,.06,color);
    }
    solid(x,z,w,y+.032,d,y-.032);
  }
  return function build(map){
    plan=map;desert=map.id==='sirocco';
    if(level){
      scene.remove(level);
      level.traverse(o=>o.geometry?.dispose());
    }
    level=new T.Group();scene.add(level);
    obstacles.length=0;coverBounds.length=0;seed=desert?1589:9523;
    map.blocks.forEach(([a,b,c,d,h],i)=>house([(a+c)*.5,(b+d)*.5,c-a,h,d-b],i));
    for(const [x,z,i] of map.crates)cargo(x,z,i);
    for(const [x,z,w,base,top,depth,turn] of map.arches)gateway(group(level,x,0,z,turn?pi/2:0),w,base,top,depth,true);
    for(const [a,b,c,d,h] of map.walls)masonry((a+c)/2,(b+d)/2,c-a,h,d-b);
    for(const item of map.roofs)passage(...item);
    for(const item of map.stairs)ramp(...item);
    for(const item of map.towers)tower(...item);
    for(const item of map.palms)palm(...item);
    for(const item of map.flags)banner(...item);
    for(const item of map.signs)sign(...item);
    const x=desert?-1:1,z=desert?-38:-34;
    sign(x+1.86,z,2,'A');sign(x-1.86,z,2,'B');
    if(desert){
      // Narrow passages between the iron-bound wooden gate leaves.
      for(const [x,z,w,turn] of [[-8,-10.575,2.45,1],[-3.81,-9.43,2.45,1],[31.2,24.1,3.6,1],[35.8,21.95,3.5,1]]){
        const p=group(level,x,0,z,turn*pi/2);
        box(p,0,2.18,0,w,4.36,.45,0xa56638,'wood',2.3,2.5);
        for(const y of [.27,1.66,3.27,4.15]){
          box(p,0,y,0,w+.05,.15,.49,0x433d37,'iron');
          for(let j=-2;j<=2;j++)box(p,j*w/5,y,0,.064,.067,.54,0xc3aa7a,'iron');
        }
      }
      // Copper domes above the reservoir, outside the playable footprint.
      for(const [x,z,r,h] of [[-37,-45,3.65,10],[22,-48,5,10],[35,33,2.62,8]]){
        mesh(level,new T.SphereGeometry(r,36,14,0,tau,0,pi/2),x,h,z,0x409692,'iron');
        mesh(level,new T.CylinderGeometry(r,r,1.5,36),x,h-.75,z,0xecc28c,'stone',1.45);
        rod(level,[x,h+r,z],[x,h+r+1.4,z],.085,0xdcae52,.027);
      }
    }else{
      // Textile arcade and the palace's tiled parapet are navigation landmarks.
      for(const z of [-2,1.3,4.6,7.9]){
        plane(level,-29.66,2.1,z,2.67,3.54,'rug').rotation.y=pi/2;
        rod(level,[-29.66,3.92,z-1.42],[-29.66,3.92,z+1.42],.064,iron);
      }
      plane(level,42,2.44,-8.04,5.93,.36,'ornament').rotation.y=pi;
      plane(level,-.97,3.03,-9.96,5.28,.29,'ornament');
      canopy(-34,-22,14,6,5.35);
      canopy(-21,23,9,5,5.1);
      // Lintel above the elevated view over the central court.
      box(level,-.95,6,-10.4,5.3,2.5,.8,0xffe4c4,'stone',3.3,1.22);
      solid(-.95,-10.4,5.3,7.25,.8,4.75);
    }
    boundary();
    map.sites.forEach(([x,z],i)=>target(x,z,i));
    floor();batch(T,level);scene.updateMatrixWorld(true);
  };
}
