import * as T from '../drywind/three-r170.min.js';
export {T};
export const pi=Math.PI,V=(...a)=>new T.Vector3(...a),rgb=c=>new T.Color(c);
export function texture(w,h,draw,wrap=false){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d',{willReadFrequently:true}),w,h);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;
 if(wrap)t.wrapS=t.wrapT=T.RepeatWrapping;
 return t
}
export const lit=(color,extra)=>new T.MeshLambertMaterial({color,...extra}),flat=(color,extra)=>new T.MeshBasicMaterial({color,...extra});
export const unit=new T.BoxGeometry(),quad=new T.PlaneGeometry(),ball=new T.SphereGeometry(1,12,9),pole=new T.CylinderGeometry(1,1,1,10),wheel=new T.CylinderGeometry(1,1,1,24);
export const group=(parent,x=0,y=0,z=0)=>{const o=new T.Group();if(parent)parent.add(o);o.position.set(x,y,z);return o};
export function mesh(parent,geo,mat,x=0,y=0,z=0,w=1,h=1,d=1){
 const o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=o.receiveShadow=true;parent.add(o);return o
}
export const box=(p,m,...a)=>mesh(p,unit,m,...a),oval=(p,m,...a)=>mesh(p,ball,m,...a);
export function rod(p,m,a,b,r,rb=r,n=9){
 const start=V(...a),end=V(...b),delta=end.clone().sub(start),mid=start.lerp(end,.5);
 const o=mesh(p,r===rb?pole:new T.CylinderGeometry(rb/r,1,1,n),m,...mid.toArray(),r,delta.length(),r);
 o.quaternion.setFromUnitVectors(V(0,1,0),delta.normalize());return o
}
export function face(p,m,x,y,z,w,h,ry=0,rx=0){
 const o=mesh(p,quad,m,x,y,z,w,h,1);o.rotation.set(rx,ry,0,'YXZ');o.castShadow=false;return o
}
// Batch static shapes by geometry and material. Each instance keeps its own tint.
export function batch(parent,source,cell=1e6){
 const arrays=new Map();source.updateMatrixWorld();
 source.traverse(o=>{if(!o.isMesh)return;const e=o.matrixWorld.elements;
 const key=[o.geometry.id,o.material.id,Math.round(e[12]/cell),Math.round(e[14]/cell),+o.castShadow].join('_');
 if(!arrays.has(key))arrays.set(key,[]);arrays.get(key).push(o)});
 for(const list of arrays.values()){
 const a=list[0],obj=new T.InstancedMesh(a.geometry,a.material,list.length);
 list.forEach((o,i)=>{obj.setMatrixAt(i,o.matrixWorld);if(o.tint!==undefined)obj.setColorAt(i,rgb(o.tint))});
 obj.castShadow=a.castShadow;obj.receiveShadow=a.receiveShadow;parent.add(obj)
 }
}
// Bake a moving subassembly into one mesh per surface, including normals and vertex colours.
export function bake(root){
 root.updateMatrixWorld();const mats=new Map();
 root.traverse(o=>{if(!o.isMesh)return;const m=o.material;const k=m.isMeshBasicMaterial?'unlit':m.isMeshLambertMaterial?'lit':m;
 if(!mats.has(k))mats.set(k,{pos:[],norm:[],color:[],uv:[],index:[]});
 const {pos,norm,color,uv,index}=mats.get(k),g=o.geometry.attributes,off=pos.length/3,v=V(),m4=o.matrixWorld,normal=new T.Matrix3().getNormalMatrix(m4);
 for(let i=0;i<g.position.count;i++){
  pos.push(...v.fromBufferAttribute(g.position,i).applyMatrix4(m4).toArray());norm.push(...v.fromBufferAttribute(g.normal,i).applyMatrix3(normal).normalize().toArray());
  color.push(...m.color.toArray());uv.push(g.uv?.getX(i)||0,g.uv?.getY(i)||0)
 }
 const idx=o.geometry.index;for(let i=0;i<(idx?.count||g.position.count);i++)index.push(off+(idx?idx.getX(i):i));
 });
 root.clear();
 for(const [k,a] of mats){
 const g=new T.BufferGeometry();for(const [key,name] of [['pos','position'],['norm','normal'],['uv','uv'],['color','color']])g.setAttribute(name,new T.Float32BufferAttribute(a[key],key==='uv'?2:3));g.setIndex(a.index);
 const m=k==='unlit'?flat(0xffffff):k==='lit'?lit(0xffffff):k.clone();m.color.set(0xffffff);m.vertexColors=true;mesh(root,g,m)
 }
 return root
}
