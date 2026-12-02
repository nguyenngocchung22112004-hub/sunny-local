import {randomInt} from 'node:crypto';
import type {FullGame} from './game.ts';
import {gameCycle} from './config.ts';
import {integer,requireValue} from './errors.ts';
import {grantRewards,incrementTask} from './rewards.ts';

export const priceCurrencies:Record<number,string>={1:'gold',2:'stone',10:'arena_point',11:'ninja_point',12:'group_point',13:'dark_arena_point',14:'cs_dark_arena_point'};
export function weighted(rows:any[]){const total=rows.reduce((n,r)=>n+integer(r.weight),0);requireValue(total>0&&total<2**48,'No available loot');let value=randomInt(total);for(const row of rows){value-=row.weight;if(value<0)return row;}throw Error('Invalid loot table');}
export async function pay(game:FullGame,id:number,source:string,type:number,amount:number){integer(amount);if(!amount)return;const currency=priceCurrencies[type];requireValue(currency,'Unsupported price type');await game.store.change(id,source,{wallet:{[currency]:-amount}});}
export async function rollBox(game:FullGame,id:number,box:number,count=1){const s=game.store,c=game.config;c.find('box',box);integer(count,1,100);const key='loot:'+gameCycle(s.clock()),daily=await s.system(id,key,{}),total=await s.system(id,'loot-total',{}),result:any[]=[];
 for(let i=0;i<count;i++){let row=weighted(c.rows('box_drop').filter(r=>r.box_id===box&&r.weight>0));const seen=new Set();
  while(row&&(row.day_limit>0&&(daily[row.id]||0)>=row.day_limit||row.drop_limit>0&&(total[row.id]||0)>=row.drop_limit)){requireValue(!seen.has(row.id),'Circular loot fallback');seen.add(row.id);row=c.optional('box_drop',row.next_id);}
  requireValue(row,'Loot limit exhausted');daily[row.id]=(daily[row.id]||0)+1;total[row.id]=(total[row.id]||0)+1;result.push({type:row.type,item_id:row.item_id,amount:row.amount});
 }await s.setSystem(id,key,daily);await s.setSystem(id,'loot-total',total);return result;
}
export async function grantDrops(game:FullGame,id:number,source:string,drops:any[]){const s=game.store,c=game.config;const map:Record<number,number>={1:1,2:2,4:4,5:5,6:6,7:7,8:12,9:11,10:8,11:13};const converted:any[]=[];
 for(const drop of drops){integer(drop.amount,1,100000);if(drop.type===3){const hero=c.find('hero',drop.item_id);requireValue(drop.amount<=10,'Too many hero rewards');for(let i=0;i<drop.amount;i++){if((await s.heroes(id)).some(h=>h.id===hero.id)){const soul=c.rows('item').find(x=>x.item_type===2&&x.merge_id===hero.id);requireValue(soul,'Missing Vivre Card');await grantRewards(game,id,source,[{item_type:6,item_id:soul.id,amount:c.variable('HERO2SOUL',10)}]);converted.push(hero.id);}else await s.db.run('INSERT INTO heroes VALUES(?,?,?,?,?,?)',id,hero.id,1,0,1,JSON.stringify({skills:[1,0,0,0,0,0,0,0,0,0],awake:0,equipment:{},secrets:{},status:0}));}}
  else {requireValue(map[drop.type],'Unknown loot type');await grantRewards(game,id,source,[{item_type:map[drop.type],item_id:drop.item_id,amount:drop.amount}]);}
 }return converted;
}
export async function refreshShop(game:FullGame,id:number,type:number){const s=game.store,c=game.config,slots=c.rows('shop').filter(r=>r.shop_type===type),info:any={};requireValue(slots.length>0,'Shop unavailable');for(const slot of slots){const row=weighted(c.rows('box_drop').filter(r=>r.box_id===slot.box_id&&r.weight>0));info[slot.id+'_'+row.id]=true;}const shop={cycle:gameCycle(s.clock()),info};await s.setSystem(id,'shop:'+type,shop);return shop;}

export function registerEconomy(game:FullGame){const s=game.store,c=game.config;
 game.register('ShopInfo',async(id,p)=>s.mutate(id,async()=>{const type=integer(p[0],1,9);let shop=await s.system(id,'shop:'+type);if(shop.cycle!==gameCycle(s.clock()))shop=await refreshShop(game,id,type);return {playerShop:{info:JSON.stringify(shop.info),discount_info:'{}'}};}));
 game.register('BuyShopGoods',async(id,p)=>s.mutate(id,async()=>{const slot=c.find('shop',integer(p[0],1)),type=integer(p[1],1,9),drop=c.find('box_drop',integer(p[2],1));requireValue(slot.shop_type===type&&slot.box_id===drop.box_id,'Wrong shop item');let shop=await s.system(id,'shop:'+type);if(shop.cycle!==gameCycle(s.clock()))shop=await refreshShop(game,id,type);const key=slot.id+'_'+drop.id;requireValue(shop.info[key]===true,'Item sold out');await pay(game,id,'shop:'+key,slot.price_type,slot.price);await grantDrops(game,id,'shop:'+key,[{type:drop.type,item_id:drop.item_id,amount:drop.amount}]);shop.info[key]=false;await s.setSystem(id,'shop:'+type,shop);await incrementTask(game,id,23);return {};}));
 game.register('BuyGoods2',async(id,p)=>s.mutate(id,async()=>{const goods=integer(p[0],1),key='daily:'+gameCycle(s.clock()),daily=await s.system(id,key,{}),counter='PLAYER_GOODS2_COUNT_ID_'+goods,count=daily[counter]||0,row=c.rows('goods2').find(r=>r.id===goods&&r.buy_count===count+1);requireValue(row,'Daily purchase limit reached');requireValue((await s.player(id)).properties.vip>=row.need_vip_lv,'VIP progression required');await pay(game,id,'goods2:'+goods,row.price_type,row.price);
  const refreshTypes:Record<number,number>={4001:1,5001:2,6001:3,7001:4,8001:5,9001:6,13001:7,16001:9};
  if(refreshTypes[goods])await refreshShop(game,id,refreshTypes[goods]);
  else if(goods===1001){await grantRewards(game,id,'goods2:sp',[{item_type:8,item_id:0,amount:row.value}]);await incrementTask(game,id,30);}
  else if(goods===2001){await grantRewards(game,id,'goods2:gold',[{item_type:4,item_id:0,amount:row.value}]);await incrementTask(game,id,14);}
  else if(goods===9101){const player=await game.regenerate(id);player.properties.skills+=row.value;await s.updatePlayer(id,player.properties);}
  else {const purchases=await s.system(id,'purchased-attempts:'+gameCycle(s.clock()),{});purchases[goods]=(purchases[goods]||0)+row.value;await s.setSystem(id,'purchased-attempts:'+gameCycle(s.clock()),purchases);}
  const updated=await s.system(id,key,{});updated[counter]=count+1;await s.setSystem(id,key,updated);return {count:count+1,value:row.value};
 }));
 game.register('BuyBox',async(id,p)=>s.mutate(id,async()=>{const type=integer(p[0],1,3),count=integer(p[1],1,10);requireValue(count===1||count===10,'Choose one or ten summons');const now=Math.floor(s.clock()/1000),key='daily:'+gameCycle(s.clock()),daily=await s.system(id,key,{}),info=await s.system(id,'server-info',{});let box=0,price=0,currency=2,free=false;
  if(type===1){const last=daily.BRONZE_BOX_LAST_BUT_TIME||0,freeCount=daily.BRONZE_BOX_TODAY_BUT_COUNT||0;free=count===1&&freeCount<c.variable('BRONZE_FREE_COUNT',5)&&now-last>=c.variable('BRONE_FREE_TIME',600);box=c.variable(free&&!(info.BRONZE_BOX_COUNT>0)?'FIRST_BRONZE_BOX_ID':'NORMAL_BRONZE_ID',50011);currency=1;if(free){daily.BRONZE_BOX_TODAY_BUT_COUNT=freeCount+1;daily.BRONZE_BOX_LAST_BUT_TIME=now;}else price=Math.floor(c.find('box',box).open_price*count*(count===10?c.variable('BRONZE_TEN_DISCOUNT',0.9):1));info.BRONZE_BOX_COUNT=(info.BRONZE_BOX_COUNT||0)+count;}
  else if(type===2){free=count===1&&now-(info.GOLD_BOX_LAST_BUY_TIME||0)>=c.variable('GOLD_FREE_TIME',172800);box=c.variable(free&&!(info.GOLD_BOX_COUNT>0)?'FIRST_GOLD_BOX_ID':'NORMAL_GOLD_ID',50021);if(free)info.GOLD_BOX_LAST_BUY_TIME=now;else price=Math.floor(c.find('box',box).open_price*count*(count===10?c.variable('GOLD_TEN_DISCOUNT',0.9):1));info.GOLD_BOX_COUNT=(info.GOLD_BOX_COUNT||0)+count;}
  else {const weekday=new Date(s.clock()+7*3600000).getUTCDay(),ids=String(c.rows('global_var').find(x=>x.k==='MYSTER_BOX_IDS')?.v_string||'50031').split(',').map(Number);box=ids[weekday]||ids[0];price=c.find('box',box).open_price*count;}
  await pay(game,id,'tavern:'+type,currency,price);const drops=await rollBox(game,id,box,count),converted=await grantDrops(game,id,'tavern:'+type,drops);await s.setSystem(id,'server-info',info);const updated=await s.system(id,key,{});Object.assign(updated,daily);await s.setSystem(id,key,updated);await incrementTask(game,id,2,count);return {items:drops,converted,free};
 }));
 game.register('ChangeIcon',async(id,p)=>s.mutate(id,async()=>{const icon=integer(p[0],1);requireValue((await s.heroes(id)).some(h=>h.id===icon),'Own this hero to use its portrait');const player=await s.player(id);player.properties.icon=icon;await s.updatePlayer(id,player.properties);return {};}));
 game.register('ChangeFrame',async(id,p)=>s.mutate(id,async()=>{const frame=integer(p[0]);if(frame){requireValue(c.find('item',frame).item_type===10,'Invalid frame');requireValue((await s.items(id)).some(i=>i.id===frame),'Frame not unlocked');}const player=await s.player(id);player.properties.frame=frame;await s.updatePlayer(id,player.properties);return {};}));
 game.register('GetLvRewardInfo',async()=>[]); // APK lv_reward table is empty.
 game.register('LanternInfo',async()=>({lanterns:[]}));
 game.register('ChatMessage',async(id,p)=>({chats:await s.system(id,'chat:'+integer(p[0]??0,-3),[])}));
}
