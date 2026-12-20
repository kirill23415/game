import {T,texture,V} from './shape.js';
import {rng} from './world.js';

// Stable, tileable noise sampled in metres. R and G are the two slopes of
// the wet surface. B breaks the reflections into puddles and worn patches.
function ripples(){
 const rand=rng(191);
 const map=texture(256,256,(c,w,h)=>{
  const d=c.createImageData(w,h),a=d.data;
  for(let i=0;i<a.length;i+=4){
   a[i]=rand()*255;a[i+1]=rand()*255;a[i+2]=rand()*255;a[i+3]=255
  }
  c.putImageData(d,0,0)
 },true);
 map.colorSpace=T.NoColorSpace;
 return map
}
const vs='varying vec2 coord; void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}';
function pass(body,uniforms){
 return new T.ShaderMaterial({vertexShader:vs,fragmentShader:'varying vec2 coord;\n'+body,uniforms,depthTest:false,depthWrite:false})
}
const down=`uniform sampler2D src;
uniform vec2 stepSize;
uniform float threshold;
void main(){
 vec2 v=stepSize*.68;
 vec3 c=texture2D(src,coord+v).rgb+texture2D(src,coord-v).rgb+
        texture2D(src,coord+vec2(v.x,-v.y)).rgb+texture2D(src,coord+vec2(-v.x,v.y)).rgb;
 c=.25*c;
 float luminance=max(c.r,max(c.g,c.b));
 gl_FragColor=vec4(c*smoothstep(threshold*.5,threshold+.01,luminance),1.);
}`;
const finish=`
uniform sampler2D colorTex,lights,blur,halo;
uniform vec2 pixel;
uniform float strong;
vec3 spread(sampler2D s,vec2 d){
 vec2 a=vec2(d.x,-d.y);
 return (texture2D(s,coord).rgb*2.+texture2D(s,coord+d).rgb+
 texture2D(s,coord-d).rgb+texture2D(s,coord+a).rgb+texture2D(s,coord-a).rgb)/6.;
}
void main(){
 vec2 a=coord-.5;float radius=dot(a,a);
 vec3 c=texture2D(colorTex,coord).rgb;
 vec3 light=spread(lights,pixel*1.86);
 vec3 haze=spread(blur,pixel*5.7);
 vec3 glow=spread(halo,pixel*17.5);
 c+=strong*(.31*light+.36*haze+.50*glow);
 // Soft shoulder on the lights with a cool toe in the shadows.
 c=max(vec3(0.),(c-vec3(.005,.004,.003))*1.14);
 c=c*(1.+.13*c)/(1.+c);
 c=mix(vec3(dot(c,vec3(.22,.66,.12))),c,1.11);
 c=max(vec3(0.),c)*vec3(1.025,1.,1.044)+vec3(.0008,.0018,.005);
 c*=1.05-.52*radius;
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;

export function weather(renderer,scene,cam){
 const wide=renderer.extensions.has('EXT_color_buffer_float');
 const target=(depthBuffer=false)=>new T.WebGLRenderTarget(1,1,{depthBuffer,type:wide?T.HalfFloatType:T.UnsignedByteType});
 const world=target(true),mirror=target(true),chain=[target(),target(),target()];
 const size=new T.Vector2(),pixel=new T.Vector2(),clock={value:0},puddles={value:ripples()},dry={value:0},player={value:new T.Vector4()},tail={value:0},cycle={value:0};
 const reflected=new T.PerspectiveCamera(),direction=V(),post=new T.Scene(),orth=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const reduce=pass(down,{src:{value:null},stepSize:{value:new T.Vector2()},threshold:{value:0}});
 const final=pass(finish,{colorTex:{value:world.texture},lights:{value:chain[0].texture},blur:{value:chain[1].texture},halo:{value:chain[2].texture},pixel:{value:pixel},strong:{value:wide?1:.72}});
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),final);
 quad.frustumCulled=false;post.add(quad);
 // The mirror camera sees only structures, lights and traffic above the road.
 function wet(mat,sidewalk=false){
  mat.userData.pavement=true;
  mat.customProgramCacheKey=()=>sidewalk?'wetWalk':'wetStreet';
  mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{film:{value:mirror.texture},resolution:{value:size},rainNoise:puddles,seconds:clock,cheap:dry,axle:player,brakes:tail,bike:cycle});
   shader.vertexShader='varying vec3 ground;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    vec4 wp=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     wp=instanceMatrix*wp;
    #endif
    ground=(modelMatrix*wp).xyz;
   `);
   shader.fragmentShader=`
    varying vec3 ground;
    uniform sampler2D film,rainNoise;uniform float seconds,cheap,brakes,bike;
    uniform vec2 resolution;
    uniform vec4 axle;
   `+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 road=ground.xz;
    vec3 E=normalize(cameraPosition-ground);
    vec2 uv=gl_FragCoord.xy/resolution;uv.y=1.-uv.y;
    vec3 a=texture2D(rainNoise,road*.035).rgb;
    vec3 b=texture2D(rainNoise,road*.19).rgb;
    vec3 f=texture2D(rainNoise,road*.0028).rgb;
    float pool=smoothstep(.33,.69,f.z*.58+b.z*.12+a.z*.30);
    vec2 n=(a.xy-.5)*.40+(b.xy-.5)*1.21+(f.xy-.5)*.08;
    n+=.07*(texture2D(rainNoise,road*.076+seconds*.014).xy-.5);
    uv+=n*vec2(.014,.067)*(1.-pool*.79);
    vec2 blur=vec2(.0013,.006)*(1.-pool*.6);
    vec3 view=texture2D(film,uv).rgb;
    if(cheap<.5)view=.52*view+.24*(texture2D(film,uv+blur).rgb+texture2D(film,uv-blur).rgb);
    float wet=(.15+.43*pool)*(.36+.64*pow(1.-abs(E.y),1.3));
    float grit=clamp(.87+.6*n.y+.42*n.x,.37,1.32);
    float paint=smoothstep(.13,.42,diffuseColor.r);
    outgoingLight=outgoingLight*(.79+.24*grit)+diffuseColor.rgb*vec3(.08,.105,.15);
    outgoingLight+=view*wet*grit*(1.-paint*.55)*${sidewalk?'.42':'1.12'};
    vec2 street=mod(road+vec2(60.,0.)+60.,120.)-60.;
    vec2 lamps=vec2(abs(street.x)-9.3,min(abs(street.y-34.),abs(street.y+42.)));
    float band=exp(-dot(lamps,lamps)*.026);
    outgoingLight+=vec3(.025,.105,.17)*band*grit;
    vec2 delta=road-axle.xy;
    float x=dot(delta,vec2(axle.w,axle.z)),z=dot(delta,vec2(-axle.z,axle.w));
    float rear=exp(-pow(abs(abs(x)-.72*(1.-bike))*2.95,2.)-abs(z-mix(2.66,1.18,bike))*.84);
    float front=exp(-pow(abs(abs(x)-.76*(1.-bike))*.59,2.)-abs(z+6.)*.41);
    outgoingLight+=vec3(.17,.32,.42)*front*grit*step(.01,brakes);
    float under=exp(-x*x*.56-abs(z)*.52);
    outgoingLight+=(brakes*vec3(.92,.009,.046)*rear+vec3(.008,.12,.22)*under*step(.01,brakes))*grit;
    #include <opaque_fragment>
   `)
  };
  return mat
 }
 const cloud=streaks(clock);scene.add(cloud);
 let width=0,height=0,quality=null;
 function resize(high){
  renderer.getDrawingBufferSize(size);
  if(width===size.x&&height===size.y&&quality===high)return;
  quality=high;width=size.x;height=size.y;
  pixel.set(1/width,1/height);
  world.setSize(width,height);
  const s=high?.41:.28;
  mirror.setSize(Math.ceil(width*s),Math.ceil(height*s));
  chain.forEach((out,i)=>out.setSize(Math.ceil(width/(3*3**i)),Math.ceil(height/(3*3**i))))
 }
 function prepare(){
  scene.traverse(o=>{
   if(o.isLight||o.isMesh||o.isSprite){
    const m=o.material;
    if(!m?.userData?.pavement&&!(m?.transparent&&m.opacity<.9&&!o.isSprite)&&!o.userData.omitMirror)o.layers.enable(1)
   }
  });
  reflected.layers.set(1)
 }
 function render(g,p,high){
  resize(high);clock.value=g.time;
  const ride=g.ride;
  player.value.set(p.x,p.z,Math.sin(p.a),Math.cos(p.a));
  cycle.value=ride?.type==="bike"?1:0;
  tail.value=ride&&!p.y?(ride.brake?1.1:.39):0;
  dry.value=high?0:1;
  cloud.visible=high;cloud.position.copy(cam.position);
  // Reflect the view about the street plane. Its projection differs only in Y.
  cam.getWorldDirection(direction);direction.y*=-1;
  reflected.position.copy(cam.position);reflected.position.y=.056-cam.position.y;
  reflected.lookAt(direction.add(reflected.position));
  reflected.projectionMatrix.copy(cam.projectionMatrix);reflected.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
  const shadows=renderer.shadowMap.needsUpdate;
  renderer.shadowMap.needsUpdate=false;
  renderer.setRenderTarget(mirror);renderer.render(scene,reflected);
  renderer.shadowMap.needsUpdate=shadows;
  renderer.setRenderTarget(world);renderer.render(scene,cam);
  quad.material=reduce;
  let prev=world;
  for(let i=0;i<chain.length;i++){
   reduce.uniforms.src.value=prev.texture;
   reduce.uniforms.stepSize.value.set(1/prev.width,1/prev.height);
   reduce.uniforms.threshold.value=i?0:wide?.72:.46;
   renderer.setRenderTarget(chain[i]);renderer.render(post,orth);prev=chain[i];
  }
  renderer.setRenderTarget(null);quad.material=final;renderer.render(post,orth)
 }
 return {wet,prepare,render}
}

function streaks(clock){
 const rand=rng(8890),positions=[],vars=[];
 for(let i=0;i<2700;i++){
  const x=rand()*50,y=rand()*19,z=rand()*50,s=rand();
  for(let j of [0,1]){positions.push(x,y,z);vars.push(s,j)}
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('kind',new T.Float32BufferAttribute(vars,2));
 const mat=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{time:clock},
 vertexShader:`attribute vec2 kind;uniform float time;varying float intensity;
 void main(){
  vec3 p=position+vec3(1.85,-13.-kind.x*5.,.55)*time;
  p=mod(p-cameraPosition+vec3(25.,3.,25.),vec3(50.,19.,50.))-vec3(25.,3.,25.);
  p+=vec3(-.032,.29,.012)*kind.y;
  intensity=smoothstep(1.,6.,length(p))*(1.-smoothstep(16.,25.,length(p)))*(.055+.075*kind.x)*(.25+kind.y);
  gl_Position=projectionMatrix*viewMatrix*vec4(p+cameraPosition,1.);
 }`,fragmentShader:`varying float intensity;void main(){gl_FragColor=vec4(.42,.74,1.,intensity);}`});
 const rain=new T.LineSegments(geo,mat);rain.frustumCulled=false;return rain
}
