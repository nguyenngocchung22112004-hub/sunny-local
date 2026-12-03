import type {FullGame} from './game.ts';
import {integer,requireValue} from './errors.ts';

export function endlessMonth(now:number){return new Date(now+7*3600000).toISOString().slice(0,7);}
export async function endlessResetInfo(game:FullGame,id:number){
 const state=await game.store.system(id,'endless-reset',{});
 const count=state.month===endlessMonth(game.store.clock())?state.count:0;
 return {PLAYER_GOODS2_COUNT_ID_17001:count,PLAYER_GOODS2_COUNT_ID_TIME_17001:Math.floor(game.store.clock()/1000)};
}
export async function resetEndless(game:FullGame,id:number,expectedRun:any){
 const s=game.store,c=game.config,run=integer(expectedRun,0);
 requireValue(c.raw.__sunnyContent==='2023','Sabaody reset requires the 2023 client');
 return s.claim(id,'endless-reset:'+run,'once',async()=>{
  const data=await s.system(id,'endless',{layer:0,status:0,completed:false});
  requireValue((data.run||0)===run,'Refresh Sabaody before resetting');
  requireValue(data.layer>0&&!data.status,'Collect the current reward before resetting');
  const player=await s.player(id);
  requireValue(c.levelForExp(player.properties.teamExp)>=c.variable('TOWER_OPEN_LV',45),'Sabaody Adventure level not unlocked');
  const month=endlessMonth(s.clock()),counter=await s.system(id,'endless-reset',{}),count=counter.month===month?counter.count:0;
  const row=c.rows('goods2').find(r=>r.id===17001&&r.buy_count===count+1);
  requireValue(row,'Monthly reset limit reached');
  requireValue(player.properties.vip>=row.need_vip_lv,'VIP progression required');
  const currency=row.price_type===1?'gold':row.price_type===2?'stone':null;
  requireValue(currency&&Number.isSafeInteger(row.price)&&row.price>=0,'Invalid reset price');
  await s.change(id,'endless-reset:'+run,{wallet:{[currency]:-row.price}});
  await s.db.run("UPDATE fight_records SET status='cancelled' WHERE player=? AND mode='endless' AND status='open'",id);
  const next={layer:0,status:0,completed:false,run:run+1};
  await s.setSystem(id,'endless',next);await s.setSystem(id,'endless-reset',{month,count:count+1});
  return {count:count+1,value:0,endless:next};
 });
}
