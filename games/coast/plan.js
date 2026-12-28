// North-up floor plan. On a software renderer it also serves as the room view.
export function plan(canvas,g,yaw,full=false){
 const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,z=g.zone,l=z.layout,p=g.foot;
 const scale=Math.min(w/(2*l.w+3),h/(2*l.d+3))*(full?.86/(1+.4*Math.abs(Math.sin(2*yaw))):1);
 const jail=z.kind==='jail',teal='#63ffde';
 c.save();c.fillStyle='#0b1d2b';c.fillRect(0,0,w,h);
 c.translate(w/2,h/2);c.scale(scale,scale);
 if(full)c.rotate(-yaw);
 function rect(x,y,a,b,col){c.fillStyle=col;c.fillRect(x-a/2,y-b/2,a,b)}
 function circle(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
 function line(x,y,a,b,col,k=.08){c.strokeStyle=col;c.lineWidth=k;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()}
 rect(0,0,l.w*2+.6,l.d*2+.6,'#b5c8cb');rect(0,0,l.w*2,l.d*2,jail?'#415466':'#416c73');
 for(let x=-l.w;x<l.w;x+=2)line(x,-l.d,x,l.d,'#ffffff0f');
 for(let y=-l.d;y<l.d;y+=2)line(-l.w,y,l.w,y,'#ffffff0f');
 if(!jail){
  rect(0,0,3.9,16,'#174255');
  if(z.kind==='upper')for(let k=0;k<9;k++)rect(0,-1-k*.5,4,.1,'#ffc16e');
  for(const d of z.stops)rect(d.x,d.z,3,.6,d.op==='open'?'#ff7951':teal)
 }else{
  rect(0,11,8,6,'#22384e');if(!z.unlocked)rect(0,8,3,.32,'#ff8155');
  rect(-10,-13.64,4,.6,z.card?teal:'#d36f4a');
  rect(10,3,1.2,1.1,teal);
  for(const j of [-1,1])line(-12,6*j,12,6*j,'#efa543',.13);
  const guard=z.guard;
  c.fillStyle=z.alert?'#ff3329b0':'#ff3b3666';
  c.beginPath();c.moveTo(guard.x,guard.z);c.lineTo(guard.x-3.77,7.55);c.lineTo(guard.x+3.77,7.55);c.fill();
  circle(guard.x,guard.z,.91,'#fc5749');circle(guard.x,guard.z,.52,'#182436')
 }
 for(const [x,y,a,b] of l.blocks){
  rect(x+.16,y+.28,a,b,'#0005');rect(x,y,a,b,'#98b2bb');
  if(a>1&&b>1)rect(x,y,a-.28,b-.28,jail?'#5f7381':'#215569')
 }
 z.stops.forEach((d,i)=>{
  const col=i?teal:'#ffcf50';
  circle(d.x,d.z,.93+.12*Math.sin(g.time*5),col);circle(d.x,d.z,.56,'#132e42');circle(d.x,d.z,.29,col)
 });
 c.translate(p.x,p.z);c.rotate(yaw);
 circle(0,0,.77,'#09233b');
 c.fillStyle='#fff';c.beginPath();c.moveTo(0,-1.22);c.lineTo(.72,.66);c.lineTo(0,.33);c.lineTo(-.72,.66);c.fill();
 c.restore()
}
