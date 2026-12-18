import {dist,eye,inSmoke} from './match.js?v=2';
import {sitesRadius} from './maps.js';

// North-up overview. Keep both sites in sight even from the far ends of long.
export function makeRadar(canvas,plan,obstacles,geo){
  const c=canvas.getContext('2d'),n=plan.limit;
  const terrain=document.createElement('canvas'),ctx=terrain.getContext('2d');
  terrain.width=terrain.height=960;
  const scale=440/n;
  ctx.fillStyle='#061521ee';ctx.fillRect(0,0,960,960);
  ctx.translate(480,480);ctx.scale(scale,scale);
  ctx.fillStyle='#798b95';ctx.fillRect(-n,-n,n*2,n*2);
  ctx.fillStyle='#596c78';
  for(const [x,z,r,b] of plan.roofs)ctx.fillRect(x,z,r-x,b-z);
  for(const [x,z,w,,,d,turn] of plan.arches)ctx.fillRect(x-(turn?d:w)/2,z-(turn?w:d)/2,turn?d:w,turn?w:d);
  for(const o of obstacles){
    const dark=o.h>=3;
    ctx.fillStyle=dark?'#122636':'#a48b6a';ctx.strokeStyle=dark?'#bdcfd792':'#fbe1bcc4';ctx.lineWidth=.14;
    ctx.fillRect(o.x-o.w/2,o.z-o.d/2,o.w,o.d);
    ctx.strokeRect(o.x-o.w/2,o.z-o.d/2,o.w,o.d);
  }
  ctx.strokeStyle='#cddde824';ctx.lineWidth=.12;
  for(let i=-4;i<=4;i++){
    ctx.beginPath();ctx.moveTo(i*n/5,-n);ctx.lineTo(i*n/5,n);ctx.moveTo(-n,i*n/5);ctx.lineTo(n,i*n/5);ctx.stroke();
  }
  function dot(x,z,r,col,stroke){
    c.beginPath();c.arc(x,z,r,0,Math.PI*2);c.fillStyle=col;c.fill();
    if(stroke){c.lineWidth=.32;c.strokeStyle=stroke;c.stroke();}
  }
  function draw(s,p,large){
    const zoom=large?1:1.55;
    const px=canvas.width;
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,px,px);c.drawImage(terrain,0,0,px,px);
    c.setTransform(px/960*scale,0,0,px/960*scale,px*.5,px*.5);
    c.textAlign='center';c.textBaseline='middle';
    if(large){
      c.font='bold 2.45px Arial';c.lineJoin='round';
      for(const [x,anchor,name] of plan.labels){
        const z=name.startsWith('База')?anchor+Math.sign(anchor)*4:anchor;
        c.lineWidth=.7;c.strokeStyle='#05121ee6';c.strokeText(name,x,z);
        c.fillStyle='#f9fbff';c.fillText(name,x,z);
      }
    }
    for(const g of s.smokes)dot(g.x,g.z,g.radius,'#e1e2dce0');
    plan.sites.forEach(([x,z],i)=>{
      const active=s.site===i;
      dot(x,z,large?sitesRadius:6.25,active?'#e83b24':'#9d5614e6',active?'#ff8b6a':'#ffc069');
      c.font='bold '+(large?5.3:9.5)+'px Arial';c.fillStyle='#fff';c.fillText('AB'[i],x,z+.32);
    });
    const friends=p.team?'#68d2ff':'#ffb749';
    for(const q of s.players){
      if(!q.hp||q.id===p.id)continue;
      if(q.team===p.team)dot(q.x,q.z,1.35*zoom,friends,'#07212a');
      else if(dist(p,q)<30&&geo.visible(eye(p),eye(q))&&!inSmoke(s.smokes,eye(p),eye(q)))dot(q.x,q.z,1.4*zoom,'#ff5531','#fff');
    }
    c.save();c.translate(p.x,p.z);c.rotate(-p.yaw);c.scale(zoom,zoom);
    c.beginPath();c.moveTo(0,0);c.arc(0,0,10,-2.36,-.78);c.fillStyle='#f9fff646';c.fill();
    c.beginPath();c.moveTo(0,-2.95);c.lineTo(2.1,2.1);c.lineTo(0,1.25);c.lineTo(-2.1,2.1);c.closePath();
    c.lineWidth=.45;c.strokeStyle='#142431';c.stroke();c.fillStyle='#fff';c.fill();c.restore();
    const bomb=s.bomb||s.players[s.carrier];
    if(bomb&&(!p.team||s.site>=0)&&(s.carrier!==p.id||large)){
      c.save();c.translate(bomb.x,bomb.z);c.scale(zoom,zoom);
      if(s.carrier>=0)c.translate(2.7,-2.3);
      c.rotate(Math.PI/4);c.fillStyle=s.site>=0?'#ff4924':'#ffdd60';c.strokeStyle='#05131f';c.lineWidth=.5;
      c.fillRect(-1.6,-1.6,3.2,3.2);c.strokeRect(-1.6,-1.6,3.2,3.2);c.restore();
    }
  }
  return (s,p)=>{
    const large=canvas.classList.contains('large'),size=large?960:420;
    if(canvas.width!==size)canvas.width=canvas.height=size;
    draw(s,p,large);
  };
}
