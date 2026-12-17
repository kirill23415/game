// Texture maps in art/ are WebP conversions of Poly Haven CC0 materials.
// Source pages: https://polyhaven.com/a/ followed by each ID in kinds.
export const sites=[[-18,-3],[17,3]];
export const buildings=[
  [-17,-10,8,6.6,4],[17,-4,8,5.75,4],
  [-8,12,8,6.7,9],[9.2,14,9,5.45,7],
  [-6,-1.5,6.6,6.1,7],[6.3,-1.5,7.2,5.5,7],
  [-8.7,-15,6,6.35,8],[6,-14,8,4.9,7],
  [-21,11,5,4.9,8],[20,15,5,7,6],
  [21,-16,6.5,5.6,7],[-19.5,-20,7,4.8,4]
];
export const crates=[[-13.7,-4.4],[-14,-2.5],[-21.9,-1.4],[13.2,3.8],[20.7,6],[20.7,4.15],
[-1.9,8.5],[3.6,12.4],[-1.3,-10.9],[-14.4,8],[12.5,-12],[4.3,5],[-7,21],[14,-19.8],[-1.9,-19.7],[.52,-8.25],[0,6.14]];
export function lighting(T,scene,renderer){
  scene.background=new T.Color(0xc4deed);
  scene.fog=new T.FogExp2(0xffedda,.011);
  scene.add(new T.HemisphereLight(0xc0e2ff,0xeeb687,2.03));
  const sun=new T.DirectionalLight(0xffe6c6,3.22);
  sun.position.set(-32,40,22);
  sun.castShadow=true;
  const res=Math.min(renderer.capabilities.maxTextureSize,window.innerWidth>950?3072:2048);
  sun.shadow.mapSize.set(res,res);
  Object.assign(sun.shadow.camera,{left:-36,right:36,top:36,bottom:-36,near:3,far:100});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.021;sun.shadow.bias=-.00013;
  scene.add(sun);
  const sky=new T.Mesh(new T.SphereGeometry(102,40,24),new T.ShaderMaterial({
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
  const loader=new T.TextureLoader(),surfaces={},level=new T.Group();
  scene.add(level);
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
    const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
    const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
  }
  function sticker(name,draw,w=512,h=512){
    surfaces[name]=new T.MeshStandardMaterial({map:canvasMap(w,h,draw),vertexColors:true,alphaTest:.44,roughness:.9});
  }
  for(const letter of ['A','B']){
    sticker(letter,ctx=>{
      ctx.fillStyle=letter==='A'?'#ad3515':'#146889';
      ctx.font='900 414px Arial';ctx.textAlign='center';ctx.fillText(letter,256,355);
      ctx.beginPath();
      for(const [x,y] of [[85,402],[362,402],[362,370],[442,420],[362,478],[362,444],[85,444]])ctx.lineTo(letter==='B'?x:512-x,y);
      ctx.fill();
      for(let i=0;i<17500;i++)ctx.clearRect(rand()*512,rand()*512,rand()*4,rand()*5);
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
    const color=(urban?[0xffc191,0xb4d5dc,0xf6e3bc,0xe6997d,0xf0cd88,0xebd2be,0x9ec4d2]:[0xffe8cd,0xffe7b6,0xe78a6d,0x9dcbd3,0xffb785,0x75bbc1,0xffe9cf])[i%7];
    const stone=!urban && (i===0||i===1);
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
    if(i%3===0)aerial(p,-.3,h+(urban?1:1.16),.16);
    faces(p,w,d,(face,len,s)=>{
      if(remote){
        if(len>=3.5)for(let k=-1;k<=1;k++){
          for(let a=h-1.6;a>2.8;a-=2.75){
            box(face,k*len*.29,a,.016,.78,1.2,.056,0x374245);
            box(face,k*len*.29,a-.61,.06,.98,.12,.19,ivory);
          }
        }
        return;
      }
      const count=Math.floor(len/2.5);
      if(h>=4.75)for(let k=0;k<count;k++){
        const dx=(k-(count-1)*.5)*len/count;
        if(stone){
          box(face,dx,h-1.37,.032,.57,1.01,.108,trim,'stone');
          box(face,dx,h-1.37,.091,.331,.836,.02,0x282728);
          box(face,dx,h-1.92,.109,.7,.111,.264,ivory,'stone');
        }else windowAt(face,dx,h-1.52,k===0&&len>3.5&&s%2===0&&i!==4);
      }
      if(len>2.35){
        if((s===0&&i<2)||(i===2&&s===0)||(i===3&&s===0)){
          plane(face,0,1.965,.059,1.94,1.94,(i%2)?'B':'A').rotation.z=(rand()-.5)*.12;
        }else if((s+i)%3!==2||(!urban&&i===3&&s===3)){
          door(face,0);
          if(len>3&&h>4.5&&(i+s)%2===0&&(!stone||s%2===0))shade(face,0,2.96,Math.min(3.35,len-.2));
        }else if(!stone&&len>3.1)windowAt(face,0,1.82);
      }
      if(s===0&&len>4.5&&i%2===0){
        for(let bush=0;bush<44;bush++){
          const dx=len*.38-.8+rand()*1.41,dy=rand()**2*.95;
          const cl=rand()<.52?0x587531:rand()<.5?0xc92860:0xf05079;
          const bloom=mesh(face,new T.IcosahedronGeometry(.13+rand()*.16,0),dx,h-.05-dy,.14+rand()*.22,cl);
          bloom.scale.y=.8;
        }
      }
      if(len>4.5&&!stone){
        const off=len*.5-.79;
        box(face,off,1.41,.054,.394,.508,.11,0x605e55,'iron');
        box(face,off,1.41,.122,.346,.464,.036,0xbdb9a7,'plaster',1.4,1.5);
        for(let v=0;v<4;v++)box(face,off,1.46+v*.035,.145,.198,.013,.012,0x464944);
        for(const u of [-.08,.08])rod(face,[off+u,.06,.076],[off+u,1.23,.076],.018,iron);
      }
      if(len>4.7&& !stone && (s+i)%2===1)services(face,-len*.5+.81,2.52);
      if(!urban&&len>2.4)plane(face,0,h-.55,.011,len,.193,'ornament');
      if(len>3&&!stone){
        const dx=len/2-.24;
        rod(face,[dx,.14,.092],[dx,h-.2,.092],.054,0x81796a);
        for(let height=.38;height<h-.4;height+=1.36)rod(face,[dx,height,.092],[dx,height+.066,.092],.068,iron);
      }
    });
  }
  function gateway(p,width,base,top,depth,collide){
    const r=width/2;
    // Curved underside built from narrow solid sections with matching ray bounds.
    for(let i=0;i<42;i++){
      const dx=width/42,x=-r+(i+.5)*dx,y=base+Math.sqrt(r*r-x*x)*.76;
      const stone=box(p,x,(y+top)/2,0,dx+.001,top-y,depth,0xffe6c6,'stone',3.3,1.1);
      const uv=stone.geometry.attributes.uv;
      const pos=stone.geometry.attributes.position;
      for(let j=16;j<24;j++)uv.setXY(j,(pos.getX(j)+x)/3.3,(pos.getY(j)+(y+top)/2)/3.3);
      if(collide)solid(x+p.position.x,p.position.z,dx,top,depth,y);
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
    mesh(p,new T.SphereGeometry(1.25,28,12,0,tau,0,pi/2),0,h+1.54,0,0x258789,'iron');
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
    for(let i=0;i<22;i++){
      const ang=i*2.4+.22*rand(),len=radius*(.72+rand()*.32),lift=.5+rand()*.95,drop=lift+.74-i*.065;
      const v=(t,w=0,dy=0)=>[Math.cos(ang)*t*len-w*Math.sin(ang),len*(lift*t-drop*t*t)+dy,Math.sin(ang)*t*len+w*Math.cos(ang)];
      const color=new T.Color([0x47632d,0x74913a,0x5e8030,0x8e9f4d][i%4]);
      for(let j=0;j<24;j++){
        const t=j/24,u=t+1/24;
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
    const h=1.32+(i%3)*.2,w=1.76;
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
    const size=54;
    const ao=canvasMap(1024,1024,(ctx,w,h)=>{
      ctx.fillStyle='white';ctx.fillRect(0,0,w,h);
      const sc=w/size;
      for(const [blur,opacity] of [[25,.52],[7,.66],[2,.45]]){
        ctx.filter='blur('+blur+'px)';
        ctx.fillStyle='rgba(0,0,0,'+opacity+')';
        for(const b of obstacles)ctx.fillRect((b.x-b.w/2)*sc+w/2,(b.z-b.d/2)*sc+h/2,b.w*sc,b.d*sc);
      }
      ctx.filter='none';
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
    for(let i=0;i<uv.count;i++){const m=urban?12:10;uv.setXY(i,uv.getX(i)*m,uv.getY(i)*m);}
    const mat=(urban?surfaces.pave:surfaces.road).clone();
    mat.vertexColors=true;mat.aoMap=ao;mat.aoMapIntensity=1.35;
    mat.color.set(urban?0xf0eff1:0xffe8cf).multiplyScalar(urban?2.45:2.02);
    ground=new T.Mesh(g,mat);ground.rotation.x=-pi/2;ground.receiveShadow=true;scene.add(ground);
  }

  seed=9523;
  buildings.forEach((b,i)=>house(b,i));
  crates.forEach(([x,z],i)=>cargo(x,z,i));
  gateway(group(level,0,0,-1.5),5.4,3.2,6.15,5,true);
  tower(-3.9,-27.9,13.2);tower(27.9,10,9.3);
  // Overlook and broad steps on the western route.
  box(level,-14,1.1,13,4,2.2,6,0xffe3c3,'stone',3,1.32,true);
  solid(-14,13,4,2.2,6);
  for(let k=0;k<11;k++){
    const z=21.25-k*.5,h=(k+1)*.2;
    box(level,-14,h/2,z,4,h,.5,0xffeadd,'stone',2.2,1.26,true);
    solid(-14,z,4,h,.5);
  }
  for(const [x,z,width,d,h] of [[-15.81,13,.38,6,2.94],[-13,10.16,2,.32,2.98],[15.18,-15,1,7,1.2],[-3.9,-17,.5,3,1.36],[12.7,7,5,.54,1.34]]){
    box(level,x,h/2,z,width,h,d,ivory,'brick',2.6,1.61,true);
    box(level,x,h-.056,z,width+.04,.112,d+.04,ivory,'stone',2,1.35);
    solid(x,z,width,h,d);
  }
  for(let s=0;s<4;s++){
    const p=group(level,[0,26.6,0,-26.6][s],0,[26.6,0,-26.6,0][s],s*pi/2);
    solid(p.position.x,p.position.z,s%2?1.2:54,3.8,s%2?52:1.2);
    box(p,0,1.9,0,53,3.8,1.2,0xffdac0,'brick',3.9,1.7,true);
    box(p,0,3.77,0,53,.17,1.34,ivory,'stone',3,1.37);
    for(let k=-4;k<=4;k++){
      box(p,k*6.4,1.96,0,.68,3.92,1.54,ivory,'stone',2.8,1.12,true);
      box(p,k*6.4,3.97,0,.84,.16,1.65,ivory,'stone',2.7,1.15);
    }
    for(const dx of [-16,9.6])door(group(p,dx,0,-.606,pi),0);
    for(let j=-3;j<=3;j++){
      const a=s*pi/2,r=31.4+rand()*4,t=j*8.6+rand()*1.2;
      house([Math.cos(a)*t+Math.sin(a)*r,Math.cos(a)*r-Math.sin(a)*t,8.3,5+rand()*5.6,7.6],j+3+s,true);
    }
  }
  for(const [x,z,h,r] of [[-6,9,8.5,4.7],[10,14,7.8,4.7],[-9,-12,8.9,4.6],[7,-14,8.3,4.3],[-24,-27,11,4.4],[-19,27,9,4.4],[27,16,10,4.6],[18,-4,8,4],[-18,-10,9.1,4.5],[-21,12,7,4.2]])palm(x,z,h,r);
  for(const [a,b] of [[[-5,6.7,15],[6.2,5.5,14]],[[-7,6.1,1],[9,5.7,10.6]],[[-19,6.6,-8],[-19,5.1,9]],[[7,4.9,-12],[17,5.7,-5]],[[-7,6,-13],[5,4.9,-16]]]){
    const f=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-3.9*t*(1-t),a[2]+(b[2]-a[2])*t];
    wire([a,f(.25),f(.5),f(.75),b]);
    for(let i=1;i<23;i++){
      const q=group(level,...f(i/23),Math.atan2(a[2]-b[2],b[0]-a[0]));
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute([-.17,0,0,.17,0,0,.04,-.35-rand()*.19,.052],3));g.computeVertexNormals();
      mesh(q,g,0,0,0,[0xc84828,0xffe3a5,0x168895,0xefad3f][i%4],'leaf');
    }
  }
  for(let i=0;i<2;i++){
    const [x,z]=sites[i];
    const c=i?0x196293:0xbe421f;
    const ring=mesh(level,new T.RingGeometry(2.84,3,72),x,.015,z,c);
    ring.rotation.x=-pi/2;
    for(let j=0;j<12;j++){
      const a=j*pi/6;
      box(level,x+Math.sin(a)*2.65,.014,z+Math.cos(a)*2.65,.37,.017,.106,c).rotation.y=a;
    }
    plane(level,x,.022,z,2.62,2.62,i?'B':'A').rotation.x=-pi/2;
  }
    for(const o of obstacles){
      if(o.w>42||o.d>42||o.h<2)continue;
      for(let i=0;i<26;i++){
        const s=rand()<.5?1:-1,dx=rand()-.5;
        const m=mesh(level,new T.IcosahedronGeometry(.026+rand()*.047,0),o.x+dx*o.w,.004,o.z+s*(o.d*.5+.07+rand()*.48),rand()<.5?0x96826a:0xbfad95);
        m.scale.set(1,.32,.72);m.rotation.y=rand()*pi;
      }
    }
    floor();batch(T,level);scene.updateMatrixWorld(true);
}
