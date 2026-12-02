import type {FullGame} from './game.ts';
import {gameCycle} from './config.ts';
import {integer,requireValue} from './errors.ts';

export type TaskReward={item_type:number,item_id:number,amount:number};
// These are TaskReward enums, not ConfigBoxDrop enums (their type 3 differs).
export async function grantRewards(game:FullGame,id:number,source:string,rewards:TaskReward[]){return game.store.db.transaction(async()=>{
 const s=game.store,c=game.config,p=await s.player(id),items:any[]=[],wallet:Record<string,number>={};
 const currencies:Record<number,string>={4:'gold',5:'stone',9:'group_point',11:'arena_point',12:'ninja_point',13:'dark_arena_point',14:'secret_point'};
 for(const r of rewards){const amount=integer(r.amount);if(!amount)continue;
  if([1,2,6,7].includes(r.item_type)){let item=r.item_id,kind=r.item_type===2?'equip':'item';if(r.item_type===7&&!c.optional('item',item))item=c.find('equip',item).forge_id;items.push({kind,id:integer(item,1),amount});}
  else if(currencies[r.item_type]){const key=currencies[r.item_type];wallet[key]=(wallet[key]||0)+amount;}
  else if(r.item_type===3)p.properties.teamExp=integer(p.properties.teamExp+amount);
  else if(r.item_type===8)p.properties.sp=integer(p.properties.sp+amount);
  else if(r.item_type===10)p.properties.vipExp=integer(p.properties.vipExp+amount);
  else requireValue(false,'Unsupported reward type '+r.item_type);
 }
 let exp=p.properties.vipExp,vip=0;for(const row of c.rows('vip_level').slice().sort((a,b)=>a.vip-b.vip)){if(row.vip!==vip||row.upg_vip_exp<=0||exp<row.upg_vip_exp)break;exp-=row.upg_vip_exp;vip++;}p.properties.vip=Math.min(vip,Math.max(...c.rows('vip_level').map(x=>x.vip)));
 await s.change(id,source,{wallet,items});await s.updatePlayer(id,p.properties);return rewards;
});}

export async function incrementTask(game:FullGame,id:number,type:number,amount=1){const s=game.store;const key='daily:'+gameCycle(s.clock()),daily=await s.system(id,key,{}),total=await s.system(id,'counters',{});const name='PLAYER_DIALY_TASK_'+type;daily[name]=(daily[name]||0)+amount;total[type]=(total[type]||0)+amount;await s.setSystem(id,key,daily);await s.setSystem(id,'counters',total);}

export function registerRewards(game:FullGame){
 const s=game.store,c=game.config;
 game.register('SignInInfo',async id=>{const month=gameCycle(s.clock()).slice(0,7),days=await s.system(id,'signin:'+month,[]);return {days:days.map((date:string)=>({day:Number(date.slice(-2))})),charge_fetch_count:[],charge_day_count:0};});
 game.register('SignIn',async id=>{const cycle=gameCycle(s.clock());return s.claim(id,'SignIn',cycle,async()=>{const key='signin:'+cycle.slice(0,7),days=await s.system(id,key,[]),month=Number(cycle.slice(5,7)),day=days.length+1,row=c.rows('sign_in').find(r=>r.month===month&&r.day===day);requireValue(row,'No sign-in reward configured');const vip=(await s.player(id)).properties.vip,reward={item_type:row.item_type,item_id:row.item_id,amount:row.amount*(row.twice_drop_vip_lv>0&&vip>=row.twice_drop_vip_lv?2:1)};await grantRewards(game,id,'SignIn:'+cycle,[reward]);days.push(cycle);await s.setSystem(id,key,days);return {items:[reward]};});});
 game.register('ReceiveAchievement',async(id,p)=>{const achievement=integer(p[0],1),row=c.find('achievement',achievement);return s.claim(id,'achievement:'+achievement,'once',async()=>{
  if(row.pre_id)requireValue(await s.db.get('SELECT source FROM reward_claims WHERE player=? AND source=?',id,'achievement:'+row.pre_id),'Previous achievement must be claimed');
  const heroes=await s.heroes(id),player=await s.player(id),cleared=async()=>Number((await s.db.get('SELECT stars FROM chapter_progress WHERE player=? AND chapter=?',id,row.target_id))?.stars||0)>0;let eligible=false;
  if([1,2,9,10,14,22,32].includes(row.target_type))eligible=await cleared();
  else if([3,11,12,20].includes(row.target_type))eligible=c.levelForExp(player.properties.teamExp)>=row.target_count;
  else if([4,33].includes(row.target_type))eligible=heroes.length>=row.target_count;
  else if(row.target_type===5)eligible=heroes.some(h=>h.id===row.target_id);
  else if(row.target_type===6)eligible=heroes.filter(h=>h.quality>=row.target_id).length>=row.target_count;
  else if(row.target_type===13)eligible=heroes.filter(h=>h.level>=row.target_count).length>=row.target_id;
  else if(row.target_type===15)eligible=heroes.filter(h=>h.quality>=row.target_count).length>=row.target_id;
  else if(row.target_type===18)eligible=((await s.system(id,'counters',{}))[7]||0)>=row.target_count;
  requireValue(eligible,'Achievement requirements not met');
  const rewards=[1,2,3].filter(i=>row['item'+i+'_type']>0).map(i=>({item_type:row['item'+i+'_type'],item_id:row['item'+i+'_id'],amount:row[i===3?'item_3_count':'item'+i+'_count']}));await grantRewards(game,id,'achievement:'+achievement,rewards);return {items:rewards};
 });});
 game.register('DailyTaskAward',async(id,p)=>{const type=integer(p[0],0,100),row=c.rows('daily_task').find(r=>r.task_type===type);requireValue(row,'Unknown daily task');const cycle=gameCycle(s.clock());return s.claim(id,'daily-task:'+type,cycle,async()=>{
  const key='daily:'+cycle,daily=await s.system(id,key,{});requireValue(row.amount>0&&(daily['PLAYER_DIALY_TASK_'+type]||0)>=row.amount,'Daily task requirements not met');
  const rewards=[1,2,3].filter(i=>row['award_type_'+i]>0).map(i=>({item_type:row['award_type_'+i],item_id:row['award_id_'+i],amount:row['award_amount_'+i]}));await grantRewards(game,id,'daily-task:'+type,rewards);daily['PLAYER_COMPLETE_DAILT_TASK_'+type]=1;await s.setSystem(id,key,daily);return {items:rewards};
 });});
 const activeTypes:Record<number,number>={1:1,2:2,3:10,4:3,5:4,6:1,7:1,8:5,9:9,11:6,12:8,13:7};
 game.register('MessageInfo',async id=>({messages:(await s.db.all('SELECT * FROM game_mail WHERE player=? ORDER BY created DESC',id)).map((m:any)=>({id:m.id,box_id:0,has_read:m.read_at?1:0,message_type:3,params:JSON.stringify({intro:m.body,items:JSON.parse(m.reward).filter((r:TaskReward)=>activeTypes[r.item_type]).map((r:TaskReward)=>({type:activeTypes[r.item_type],item_id:r.item_id,amount:r.amount}))}),send_name:m.title,create_time:Number(m.created)/1000}))}));
 game.register('ReadMessage',async(id,p)=>{const mail=String(p[0]);requireValue(mail.length<=100,'Invalid mail ID');return s.claim(id,'mail:'+mail,'once',async()=>{const m=await s.db.get('SELECT * FROM game_mail WHERE player=? AND id=?',id,mail);requireValue(m,'Mail not found');requireValue(!m.claimed_at,'Mail already claimed');const rewards=JSON.parse(m.reward);await grantRewards(game,id,'mail:'+mail,rewards);await s.db.run('UPDATE game_mail SET read_at=?,claimed_at=? WHERE player=? AND id=?',s.clock(),s.clock(),id,mail);return {};});});
}
