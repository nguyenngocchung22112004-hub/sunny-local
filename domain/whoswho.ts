import type {FullGame} from './game.ts';
import {gameCycle} from './config.ts';
import {requireValue} from './errors.ts';

export const WHO_WHO=11600,WHO_WHO_SHARD=21600;
const dailyKey=(game:FullGame)=>'whoswho-daily:'+gameCycle(game.store.clock());
// Invoked only after a campaign win is verified, inside the settlement transaction.
// The existing fight receipt prevents repeated AfterFight requests from counting twice.
export async function recordWhoWhoStoryWin(game:FullGame,id:number,chapter:any){
 if(!game.config.raw.__sunnyWhoWho||chapter.difficult!==1)return;
 const s=game.store,key=dailyKey(game),state=await s.system(id,key,{wins:0});
 if(state.wins<5){state.wins++;await s.setSystem(id,key,state);}
}
export function registerWhoWho(game:FullGame){
 if(!game.config.raw.__sunnyWhoWho)return;
 const s=game.store;
 const info=async(id:number)=>{
  const state=await s.system(id,dailyKey(game),{wins:0}),owned=(await s.heroes(id)).find(h=>h.id===WHO_WHO);
  const claimed=!!await s.db.get('SELECT receipt FROM reward_claims WHERE player=? AND source=? AND cycle=?',id,'whoswho-daily',gameCycle(s.clock()));
  return {owned:!!owned,awakened:!!owned?.awake,wins:state.wins,required:5,shards:20,dailyClaimed:claimed,day:gameCycle(s.clock())};
 };
 game.register('WhoWhoInfo',info);
 game.register('ClaimWhoWho',async id=>s.mutate(id,()=>s.claim(id,'whoswho-gift','permanent',async()=>{
  if(!(await s.heroes(id)).some(h=>h.id===WHO_WHO))await s.db.run('INSERT INTO heroes VALUES(?,?,?,?,?,?)',id,WHO_WHO,1,0,1,JSON.stringify({skills:[1,0,0,0,0,0,0,0,0,0],awake:0,equipment:{},secrets:{},status:0}));
  return {hero:WHO_WHO,claimed:true};
 })));
 game.register('ClaimWhoWhoDaily',async id=>s.mutate(id,()=>s.claim(id,'whoswho-daily',gameCycle(s.clock()),async()=>{
  const state=await s.system(id,dailyKey(game),{wins:0});requireValue(state.wins>=5,'Win five story battles before claiming shards');
  await s.change(id,'whoswho-daily',{items:[{kind:'item',id:WHO_WHO_SHARD,amount:20}]});return {item:WHO_WHO_SHARD,amount:20,claimed:true};
 })));
}
