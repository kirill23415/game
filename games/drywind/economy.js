// The simulation is the only writer of balances and loadouts.
export const buyTime=10,initialCash=800,killPay=300,winPay=2000,lossPay=1400;
export const guns={
  usp:  {name:'USP',         price:0,   mag:12,damage:32,head:100,interval:.17, reload:1.45,recoil:.56,side:true},
  tec:  {name:'Tec-9',       price:500, mag:18,damage:34,head:100,interval:.12, reload:1.62,recoil:.69,side:true},
  eagle:{name:'Desert Eagle',price:700, mag:7, damage:61,head:100,interval:.29, reload:1.9, recoil:1.34,side:true},
  ump:  {name:'UMP-45',      reward:600,      price:1200,mag:25,damage:25,head:75, interval:.088,reload:1.85,recoil:.68,auto:true},
  k17:  {name:'FAMAS',price:2100,mag:30,damage:25,head:50,arms:40,legs:35,interval:.105,reload:1.65,recoil:.88,auto:true},
  ak:   {name:'АК-47',       price:2700,mag:30,damage:36,head:140,interval:.1,  reload:2.33,recoil:1.1, auto:true},
  ssg:  {name:'SSG-47',      price:1750,mag:10,damage:50,head:100,arms:83,legs:33,interval:.9,  reload:2.5, recoil:1.25,scope:23},
  awp:  {name:'AWP',         price:4750,mag:5, damage:100,head:100,interval:1.43,reload:3.1, recoil:1.75,scope:15}
};
export const ordnance={
  frag:{name:'Осколочная',price:300,slot:1,detail:'Взрыв'},
  smoke:{name:'Дымовая',price:300,slot:2,detail:'Дым · 14 с'},
  flash:{name:'Световая',price:200,slot:3,detail:'Свет · 5 с'},
  decoy:{name:'Ложная',price:50,slot:4,detail:'Стрельба · 9 с'}
};
export const catalog={...guns,...ordnance};
export const items=Object.keys(catalog);
export const money=n=>'$'+n.toLocaleString('ru-RU');
export function kit(last,practice){
  const kept=last?.hp>0;
  const primary=practice?'k17':kept?last.primary:null;
  const sidearm=kept?last.sidearm:'usp';
  const base={primary,sidearm,stock:practice?[0,1,1,1,1]:kept?[...last.stock]:[0,0,0,0,0]};
  return {primary,sidearm,base,stock:[...base.stock],cash:last?.cash??initialCash,gun:primary||sidearm,
    ammo:guns[primary||sidearm].mag,reserve:guns[sidearm].mag};
}
export function quote(p,id,practice=false){
  if(typeof id!=='string'||!Object.hasOwn(catalog,id))return null;
  const item=catalog[id],slot=item.slot,field=item.side?'sidearm':'primary';
  const owned=slot?!!p.stock[slot]:p[field]===id;
  const original=slot?p.base.stock[slot]:p.base[field];
  const undo=!practice&&owned&&(slot?!original:id!==original);
  // Only money spent in this buy phase is refundable.
  const credit=!slot&&p[field]!==original?(guns[p[field]]?.price||0):0;
  let cost=slot?(undo?-item.price:item.price):((undo||id===original)?0:item.price)-credit;
  if(practice)cost=0;
  return {owned,undo,cost,field,allowed:(practice||!owned||undo)&&p.cash>=cost};
}
export function buy(p,id,practice){
  const q=quote(p,id,practice);
  if(!q?.allowed)return false;
  const {slot}=catalog[id];
  p.cash-=q.cost;
  if(slot)p.stock[slot]=q.undo?0:1;
  else{
    p[q.field]=q.undo?p.base[q.field]:id;
    const equipped=practice?id:p.primary||p.sidearm;
    p.gun=equipped;p.ammo=guns[equipped].mag;p.reserve=guns[equipped===p.sidearm&&p.primary?p.primary:p.sidearm].mag;
  }
  p.slot=practice&&slot?slot:0;p.reload=0;p.aim=false;
  return true;
}
export function selectGun(p,id){
  if(p.gun!==id){
    [p.ammo,p.reserve]=[p.reserve,p.ammo];
    p.gun=id;
  }
  p.slot=0;p.reload=0;p.aim=false;
}
