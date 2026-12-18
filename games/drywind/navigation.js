// 50 cm grid. A drop can be traversed only downhill. Seed the field at the
// destination so all bots sharing an objective can use one search.
export function navigation(limit,floor,ceiling){
  const half=limit*2,side=half*2+1,size=side*side;
  const heights=new Float32Array(size).fill(-1);
  const xOf=i=>(i%side-half)*.5,zOf=i=>(Math.floor(i/side)-half)*.5;
  const index=(x,z)=>Math.round(z*2+half)*side+Math.round(x*2+half);
  const cell=i=>({x:xOf(i),z:zOf(i),y:heights[i]});
  const fields=new Map(),queue=new Int32Array(size);
  const steps=[1,-1,side,-side];
  for(let i=0;i<size;i++){
    const x=xOf(i),z=zOf(i),h=floor(x,z,.38);
    // Stair treads and decks use multiples of 20 cm. Exclude crate tops and parapets.
    if(h<3&&Math.abs(Math.round(h*5)-h*5)<.001&&ceiling(x,z,.38)-h>1.82)heights[i]=h;
  }
  function nearest({x,z}){
    const base=index(x,z);
    if(heights[base]>=0)return base;
    let best=Infinity,at=-1;
    for(let n=1;n<22;n++){
      for(let j=-n;j<=n;j++)for(const i of [base+n*side+j,base-n*side+j,base+n+j*side,base-n+j*side]){
        if(!(heights[i]>=0))continue;
        const d=(xOf(i)-x)**2+(zOf(i)-z)**2;
        if(d<best){best=d;at=i;}
      }
      if(best<n*n*.25)break;
    }
    return at;
  }
  function field(dest){
    if(fields.has(dest))return fields.get(dest);
    const f=new Int32Array(size).fill(-1);
    let len=1;queue[0]=dest;f[dest]=dest;
    for(let i=0;i<len;i++){
      const at=queue[i];
      for(const step of steps){
        const prev=at+step;
        if(f[prev]!==-1||heights[prev]<0||heights[prev]+.22<heights[at])continue;
        f[prev]=at;queue[len++]=prev;
      }
    }
    if(fields.size>=36)fields.delete(fields.keys().next().value);
    fields.set(dest,f);return f;
  }
  function clear(p,x,z){
    const dx=x-p.x,dz=z-p.z;
    const steps=Math.ceil(Math.hypot(dx,dz)*6);
    let h=floor(p.x,p.z);
    for(let k=1;k<=steps;k++){
      const a=p.x+dx*k/steps,b=p.z+dz*k/steps,next=floor(a,b,.334);
      if(next>h+.22||ceiling(a,b,.334)-next<1.82)return false;
      h=next;
    }
    return true;
  }
  function waypoint(p,target){
    let at=nearest(p);
    const dest=nearest(target);
    if(at<0||dest<0)return {x:p.x,z:p.z};
    const f=field(dest);
    if(f[at]<0){
      // A player can land on a crate that cannot be scaled from the street.
      // Route rescuers to the nearest accessible edge.
      for(let n=1;n<=8;n++){
        const edge=[at+n,at-n,at+n*side,at-n*side].find(i=>f[i]>=0);
        if(edge!==undefined)return cell(edge);
      }
      return cell(at);
    }
    let goal=at;
    for(let i=0;i<10&&at!==dest;i++){
      at=f[at];
      if(!clear(p,xOf(at),zOf(at)))break;
      goal=at;
    }
    return cell(goal);
  }
  return {waypoint,reachable:(from,to)=>field(nearest(to))[nearest(from)]>=0,
    nearestGround:p=>cell(nearest(p))};
}
