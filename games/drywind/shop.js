import {catalog,items,quote,money,buyTime} from './economy.js';
const $=q=>document.querySelector(q);
const keys='12345678ZXCV';
export function makeShop(select,close){
  const grid=$('#shopGrid'),root=$('#shop');
  const buttons=items.map((id,i)=>{
    const item=catalog[id],btn=document.createElement('button');
    btn.dataset.id=id;btn.type='button';
    const name=document.createElement('b'),cost=document.createElement('strong');
    const key=document.createElement('kbd'),detail=document.createElement('small'),art=document.createElement('i');
    key.textContent=keys[i];name.textContent=item.name;
    detail.textContent=item.detail||(item.reward?'Убийство +$'+item.reward:item.side?'Пистолет':item.scope?'Снайперская':id==='ump'?'ПП':'Автомат')+'  ·  '+item.mag+' патр.';
    art.style.backgroundPosition=(i%4*100/3)+'% '+Math.floor(i/4)*50+'%';
    btn.append(name,cost,art,key,detail);
    btn.onclick=()=>select(id);
    grid.append(btn);
    return {btn,cost,id,detail};
  });
  $('#ready').onclick=close;
  let cache='',seconds=0;
  function paint(s,me){
    const p=s.players[me];
    const t=s.practice?Infinity:Math.max(0,Math.ceil(s.time));
    if(t!==seconds){
      seconds=t;
      $('#count').textContent=s.practice?'∞':t+' с';
      root.classList.toggle('urgent',t<=3);
    }
    $('#timebar').style.transform='scaleX('+(s.practice?1:Math.max(0,s.time/buyTime))+')';
    const key=[p.cash,p.primary,p.sidearm,p.gun,p.slot,...p.stock,s.round,s.practice,me].join('|');
    if(key===cache)return;
    cache=key;
    $('#buyTitle').textContent=s.practice?'Арсенал':'Закупка';
    $('#buyRound').textContent=s.practice?'Тренировка':'Раунд '+s.round+'  /  '+(p.team?'Защита':'Атака');
    $('#wallet').textContent=s.practice?'Бесплатно':money(p.cash);
    $('#shopRules').textContent=s.practice?'Стрельба и броски без ограничений':'Один пистолет, одно основное оружие и гранаты';
    $('#shopTip').textContent=s.practice?'Нажми на оружие или гранату, затем «Готово».':'Повторный клик — возврат. Убийство +$300, с UMP-45 +$600.';
    for(const {btn,cost,id} of buttons){
      const q=quote(p,id,s.practice),item=catalog[id];
      btn.disabled=!q.allowed;
      btn.classList.toggle('owned',s.practice?(item.slot?item.slot===p.slot:!p.slot&&p.gun===id):q.owned);
      btn.setAttribute('aria-pressed',String(q.owned));
      const original=!item.slot&&p.base[q.field]===id;
      cost.textContent=btn.classList.contains('owned')?'✓ Взято':(s.practice||!item.price||original)?'Бесплатно':money(item.price);
      btn.title=item.name+' · '+(item.detail||('Урон в корпус '+item.damage+' · Перезарядка '+item.reload+' с'))+
        (q.undo?' · Нажми, чтобы вернуть':q.allowed?'':q.owned?' · Уже в комплекте':' · Не хватает '+money(q.cost-p.cash));
    }
  }
  function press(code){
    if(['KeyB','Enter','Space'].includes(code))return close();
    const i=keys.indexOf(code.replace(/^(Digit|Key)/,''));
    if(i>=0&&i<items.length&&buttons[i].btn.disabled===false)select(items[i]);
  }
  return {paint,press,show(s,me){cache='';seconds=0;paint(s,me);root.hidden=false;},hide(){root.hidden=true;}};
}
