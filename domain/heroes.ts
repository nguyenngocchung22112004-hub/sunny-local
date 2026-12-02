import type {FullGame} from './game.ts';
import {integer,requireValue} from './errors.ts';
import {incrementTask} from './rewards.ts';
import {rollBox,grantDrops,summonDrops} from './economy.ts';

export function registerHeroes(game:FullGame){
 const s=game.store,c=game.config;
 const quality=(h:any)=>{const q=c.rows('hero_quality').find(q=>q.hero_id===h.id&&q.quality===h.quality);requireValue(q,'Missing hero quality');return q;};
 const ownCount=async(id:number,kind:string,item:number)=>Number((await s.db.get('SELECT amount FROM inventory WHERE player=? AND kind=? AND item=?',id,kind,item))?.amount||0);
 game.register('GetItems',async(id,p)=>{const ids=String(p[0]??'').split(',').filter(Boolean).map(Number);requireValue(ids.length<=200,'Too many items');return {items:Object.fromEntries(await Promise.all(ids.map(async item=>{c.find('item',integer(item,1));return [item,{item_id:item,amount:await ownCount(id,'item',item)}];})))};});
 for(const [command,kind] of [['SellItem','item'],['SellEquip','equip']])game.register(command,async(id,p)=>s.mutate(id,async()=>{
  const item=integer(p[0],1),amount=integer(p[1],1,100000),cfg=c.find(kind==='item'?'item':'equip',item);
  const price=cfg.sell_price??0;requireValue(Number.isSafeInteger(price)&&price>=0,'Invalid sale price');
  await s.change(id,command,{items:[{kind,id:item,amount:-amount}],wallet:{gold:price*amount}});return {gold:price*amount};
 }));
 game.register('SellManyItems',async(id,p)=>s.mutate(id,async()=>{const ids=String(p[0]).split(',').filter(Boolean).map(Number);requireValue(ids.length>0&&ids.length<=200&&new Set(ids).size===ids.length,'Select different items');const items:any[]=[];let gold=0;for(const item of ids){const cfg=c.find('item',integer(item,1)),amount=await ownCount(id,'item',item);requireValue(amount>0&&cfg.sell_price>0,'Item cannot be sold');gold+=cfg.sell_price*amount;items.push({kind:'item',id:item,amount:-amount});}await s.change(id,'SellManyItems',{items,wallet:{gold:integer(gold)}});return {gold};}));
 game.register('UpgradeSkill',async(id,p)=>s.mutate(id,async()=>{
  const h=await s.hero(id,integer(p[0],1)),cfg=c.find('hero',h.id),skill=integer(p[1],1),slot=Array.from({length:10},(_,i)=>i+1).find(i=>cfg['skill_id_'+i]===skill);
  requireValue(slot&&h.skills[slot-1]>0,'Skill is not unlocked');const sc=c.find('skill',skill),level=h.skills[slot-1],offset=sc.quality===3?20:sc.quality===4?40:0;
  requireValue(level<sc.max_level&&level+offset<h.level,'Skill level cap reached');
  const cost=c.rows('skill_level').find(x=>x.level===level&&x.quality===sc.quality);requireValue(cost,'Missing skill upgrade price');
  const player=await game.regenerate(id);requireValue(player.properties.skills>0,'No skill points');
  await s.change(id,'UpgradeSkill',{wallet:{gold:-integer(cost.price)}});h.skills[slot-1]++;player.properties.skills--;await s.saveHero(id,h);await s.updatePlayer(id,player.properties);
  await incrementTask(game,id,7);return {skillLv:h.skills[slot-1],leftCount:player.properties.skills};
 }));
 game.register('LearnEquip',async(id,p)=>s.mutate(id,async()=>{
  const equip=integer(p[0],1),h=await s.hero(id,integer(p[1],1)),slot=integer(p[2],1,6),cfg=c.find('equip',equip);
  requireValue(quality(h)['equip_'+slot]===equip,'Equipment does not match slot');requireValue(!h.equipment[slot],'Slot already equipped');requireValue(h.level>=cfg.level&&h.quality>=cfg.quality,'Hero level or quality too low');
  await s.change(id,'LearnEquip',{items:[{kind:'equip',id:equip,amount:-1}]});h.equipment[slot]=equip;await s.saveHero(id,h);return {};
 }));
 game.register('UpgradeQuality',async(id,p)=>s.mutate(id,async()=>{
  const h=await s.hero(id,integer(p[0],1)),next=c.rows('hero_quality').find(q=>q.hero_id===h.id&&q.quality===h.quality+1),rule=c.rows('hero_quality_up').find(q=>q.quality===h.quality);
  requireValue(next&&rule?.is_open,'Maximum available quality');
  if(rule.type===1){const cfg=c.find('hero',h.id),tasks=await s.system(id,'awake-tasks',{}),required=String(cfg.awake_task_ids).split('/').map(Number).filter(Boolean);requireValue(cfg.can_awake&&required.length>0&&required.every(task=>tasks[task]),'Complete the awakening quests first');h.awake=1;}
  if(rule.type===2)requireValue(h.awake,'Awaken this hero first');
  requireValue(Array.from({length:6},(_,i)=>i+1).every(i=>(h.equipment[i]||0)===(quality(h)['equip_'+i]||0)),'Equip all six slots before promotion');
  if(rule.need_fruit){const beasts=await s.system(id,'beasts',{}),list=Object.values(beasts[h.id]||{}) as any[];requireValue(list.length>=rule.need_fruit&&list.filter(b=>(b.lv??b.level)>=rule.fruit_level).length>=rule.need_fruit,'Devil fruit requirements not met');}
  const items:any[]=[];
  if(rule.need_soul){const soul=c.rows('item').find(x=>x.item_type===2&&x.merge_id===h.id);requireValue(soul,'Missing soul configuration');items.push({kind:'item',id:soul.id,amount:-rule.need_soul});}
  const heroConfig=c.find('hero',h.id),requiredEquipment=rule.type===1?String(heroConfig.awake_equip_id):rule.type===2?heroConfig.awake2_equip_ids:String(rule.need_item);for(const equip of String(requiredEquipment).split(',').map(Number).filter(Boolean))items.push({kind:'equip',id:equip,amount:-1});
  if(items.length)await s.change(id,'UpgradeQuality',{items});h.quality++;h.equipment={};if(rule.new_skill)h.skills[rule.new_skill-1]=1;if(rule.del_skill)h.skills[rule.del_skill-1]=0;await s.saveHero(id,h);return {};
 }));
 game.register('UseItem',async(id,p)=>s.mutate(id,async()=>{
  const item=integer(p[0],1),cfg=c.find('item',item),target=integer(p[1]??0),requested=integer(p[2]??1,0,10000);
  if(cfg.item_type===1){
   const amount=integer(requested,1,10000),h=await s.hero(id,target),cap=Math.min(c.rows('hero_level').length,c.levelForExp((await s.player(id)).properties.teamExp));requireValue(h.level<cap,'Hero has reached the team level cap');
   await s.change(id,'UseItem:exp',{items:[{kind:'item',id:item,amount:-amount}]});h.exp+=integer(cfg.add_exp,1)*amount;
   while(h.level<cap){const need=c.find('hero_level',h.level).upg_exp;if(h.exp<need)break;h.exp-=need;h.level++;}if(h.level===cap)h.exp=Math.min(h.exp,Math.max(0,c.find('hero_level',h.level).upg_exp-1));await s.saveHero(id,h);return {};
  }
  if(cfg.item_type===2){
   const hero=c.find('hero',cfg.merge_id);requireValue(target===hero.id,'Soul does not match hero');requireValue(!(await s.heroes(id)).some(h=>h.id===hero.id),'Hero already owned');
   // Some APK rows have sum_soul=0 while the Vivre Card text specifies ten.
   const needed=hero.sum_soul>0?hero.sum_soul:10;requireValue(requested===needed,'Incorrect summon amount');await s.change(id,'UseItem:summon',{items:[{kind:'item',id:item,amount:-needed}]});
   await s.db.run('INSERT INTO heroes VALUES(?,?,?,?,?,?)',id,hero.id,1,0,1,JSON.stringify({skills:[1,0,0,0,0,0,0,0,0,0],awake:0,equipment:{},secrets:{},status:0}));return {};
  }
  if(cfg.item_type===3){const equip=c.find('equip',cfg.merge_id);requireValue(equip.forge_id===item&&equip.forge_amount>0,'Invalid crafting recipe');requireValue(target===0&&requested===0,'Invalid crafting parameters');await s.change(id,'UseItem:craft',{wallet:{gold:-integer(cfg.item_com_coin)},items:[{kind:'item',id:item,amount:-equip.forge_amount},{kind:'equip',id:equip.id,amount:1}]});return {};}
  if(cfg.item_type===12){const amount=integer(requested,1,10000);requireValue(target===0,'Pearls are used for Dial essence');await s.change(id,'UseItem:pearl',{items:[{kind:'item',id:item,amount:-amount}],wallet:{secret_point:integer(cfg.add_exp,1)*amount}});return {};}
  if(cfg.item_type===9){requireValue(target===0&&requested===1,'Use one summon ticket');const tickets:Record<number,[number,number]>={10090:[c.variable('NORMAL_BRONZE_ID',50011),10],10250:[c.variable('NORMAL_GOLD_ID',50021),1],10260:[c.variable('NORMAL_GOLD_ID',50021),10]};let box:number,count:number;if(item===10100){const ids=String(c.rows('global_var').find(r=>r.k==='MYSTER_BOX_IDS')?.v_string||'50031').split(',').map(Number);box=ids[new Date(s.clock()+7*3600000).getUTCDay()]||ids[0];count=1;}else {requireValue(tickets[item],'Unknown summon ticket');[box,count]=tickets[item];}await s.change(id,'UseItem:ticket',{items:[{kind:'item',id:item,amount:-1}]});const drops=await summonDrops(game,id,item===10090?1:item===10100?3:2,box,count),converted=await grantDrops(game,id,'UseItem:ticket',drops);await incrementTask(game,id,2,count);return {items:drops,converted};}
  requireValue(false,'This item requires its matching gameplay system');
 }));
}
