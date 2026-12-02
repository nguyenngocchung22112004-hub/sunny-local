import {randomUUID} from 'node:crypto';
import type {FullGame} from './game.ts';
import {integer,requireValue} from './errors.ts';
import {gameCycle} from './config.ts';
import {weighted} from './economy.ts';
import {grantRewards} from './rewards.ts';

export const lotteryEvents=[{id:'901101',types:101,target:1,title:'Voyage Wheel',content:'Personal-server wheel. Spend earned gold, diamonds or a sweep coupon. Daily limits reset at 05:00 Vietnam time.',items:''},{id:'901103',types:103,target:1,title:'Grand Line Wheel',content:'Simulated cross-server wheel with the local bot fleet. Uses earned diamonds; no real-money payments.',items:''}];
const HOST=10000001;
// ActiveItem wire enum; rewards are explicit personal-server rules, not a
// recovered original odds table (the APK did not contain the live definition).
const rewards=[[3,0,1000,20],[3,0,3000,20],[3,0,10000,5],[4,0,10,15],[4,0,25,8],[4,0,100,1],[1,10010,5,15],[1,10020,3,7],[1,60010,3,5],[1,10090,1,1],[6,0,50,2],[8,0,50,1]];
export function registerLottery(game:FullGame){const s=game.store,c=game.config;
 function definition(cross:boolean){return {id:cross?901103:901101,name:'Voyage Wheel;Voyage Wheel',gold_enable:cross?0:1,item_enable:cross?0:1,stone_enable:1,gold_limit:10,stone_limit:20,item_limit:5,gold_cost:10000,stone_cost:50,item_id:40010,item_amount:1};}
 function items(cross:boolean){return [1,2,3].flatMap(type=>rewards.map(([item_type,item_id,item_amount,weight],i)=>({seq:type*100+i+1,lucky_type:type,item_type:cross&&i===11?12:item_type,item_id,item_amount,weight:cross&&i===11?1:weight})));}
 function checked(value:any,cross:boolean){requireValue(integer(value,1)===definition(cross).id,'Unknown wheel');}
 const own=(id:number,cross:boolean)=>s.system(id,'lottery:'+gameCycle(s.clock())+':'+(cross?'cross':'local'),{gold:0,stone:0,item:0,luck_point:0});
 const globalKey=(cross:boolean)=>'lottery-global:'+(cross?'cross':'local')+':'+gameCycle(s.clock(),true);
 for(const cross of [false,true]){
  const names=cross?['CsLuckyInfo','CsPlayerLuckyInfo','CsLuckyLogs','CsLucky']:['LuckyInfo','PlayerLuckyInfo','LuckyLogs','Lucky'];
  game.register(names[0],async()=>{const d=definition(cross),state=await s.system(HOST,globalKey(cross),{pool:1000});return {luckys:{[d.id]:d},items:{[d.id]:items(cross)},big_stone:state.pool};});
  game.register(names[1],async(id,p)=>{checked(p[0],cross);return own(id,cross);});
  game.register(names[2],async(_id,p)=>{checked(p[0],cross);return {logs:(await s.system(HOST,globalKey(cross),{logs:[]})).logs};});
  game.register(names[3],async(id,p)=>s.mutate(id,async()=>{checked(p[0],cross);const type=cross?2:integer(p[1],1,3),d=definition(cross),consume=await own(id,cross),field=type===1?'gold':type===2?'stone':'item';requireValue(consume[field]<d[field+'_limit'],'Daily spin limit reached');requireValue(c.levelForExp((await s.player(id)).properties.teamExp)>=10,'Wheel unlocks at captain level 10');if(type===3)await s.change(id,'lottery-cost',{items:[{kind:'item',id:d.item_id,amount:-d.item_amount}]});else await s.change(id,'lottery-cost',{wallet:{[field]:-d[field+'_cost']}});const row=weighted(items(cross).filter(r=>r.lucky_type===type)),key=globalKey(cross),state=await s.system(HOST,key,{pool:1000,logs:[],ranks:{}});state.logs??=[];state.ranks??={};state.pool??=1000;if(cross)state.pool=Math.min(20000,state.pool+10);const jackpot=cross&&row.item_type===12,amount=jackpot?state.pool:row.item_amount,map:Record<number,number>={1:1,2:2,3:4,4:5,5:8,6:11,7:13,8:12,9:9,10:3,12:5},reward={item_type:map[row.item_type],item_id:row.item_id,amount};await grantRewards(game,id,'lottery:'+randomUUID(),[reward]);if(jackpot)state.pool=1000;const player=await s.player(id),log={id:randomUUID(),seq:row.seq,item_type:row.item_type,item:row.item_type===1||row.item_type===2?row.item_id:amount,item_amount:amount,player_id:id,player_name:player.name,player_lv:c.levelForExp(player.properties.teamExp),icon:player.properties.icon,server_id:1,create_time:Math.floor(s.clock()/1000)};state.logs.unshift(log);state.logs=state.logs.slice(0,100);consume[field]++;consume.luck_point+=10;state.ranks[id]={player_id:id,player_name:player.name,player_lv:log.player_lv,icon:log.icon,server_id:1,luck_point:(state.ranks[id]?.luck_point||0)+10};await s.setSystem(id,'lottery:'+gameCycle(s.clock())+':'+(cross?'cross':'local'),consume);await s.setSystem(HOST,key,state);return {log,big_stone:state.pool,big_reward_stone:jackpot?amount:0};}));
 }
 game.register('CsLuckRank',async(_id,p)=>{checked(p[0],true);return {rank:Object.values((await s.system(HOST,globalKey(true),{ranks:{}})).ranks).sort((a:any,b:any)=>b.luck_point-a.luck_point||a.player_id-b.player_id)};});
 game.register('CsLuckyBigLogs',async(_id,p)=>{checked(p[0],true);return {logs:(await s.system(HOST,globalKey(true),{logs:[]})).logs.filter((r:any)=>r.item_type===12)};});
}
