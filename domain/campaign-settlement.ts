import {gameCycle} from './config.ts';
import {requireValue} from './errors.ts';
import type {FullGame} from './game.ts';
// Called only after combat verification and reward application, inside the locked transaction.
export async function finishCampaign(game:FullGame,id:number,sign:string,snapshot:any,chapter:any,prior:any,reward:any,result:any,task:number){
 const s=game.store,key='daily:'+gameCycle(s.clock());
 const row=await s.db.get("SELECT (SELECT properties FROM players WHERE id=?) AS player,(SELECT json_agg(h ORDER BY hero) FROM heroes h WHERE player=?) AS heroes,(SELECT json_agg(p) FROM player_systems p WHERE player=? AND system IN (?,'counters')) AS systems",id,id,id,key);
 const cap=game.config.levelForExp(JSON.parse(row.player).teamExp),roster=(row.heroes||[]).map((h:any)=>({hero:Number(h.hero),level:Number(h.level),exp:Number(h.exp),quality:Number(h.quality),properties:h.properties})),updated=[];
 for(const actor of snapshot.attack){if(actor.hireOwner)continue;const h=roster.find((h:any)=>h.hero===actor.id);requireValue(h,'Hero not owned');h.exp+=chapter.hero_exp;while(h.level<cap){const need=game.config.find('hero_level',h.level).upg_exp;if(h.exp<need)break;h.exp-=need;h.level++;}if(h.level>=cap)h.exp=Math.min(h.exp,Math.max(0,game.config.find('hero_level',h.level).upg_exp-1));updated.push(h);}
 const systems:Record<string,any>={'last-battle-result':{sign,result}};
 if(task){const stored=Object.fromEntries((row.systems||[]).map((p:any)=>[p.system,JSON.parse(p.json)])),daily=stored[key]||{},total=stored.counters||{},name='PLAYER_DIALY_TASK_'+task;daily[name]=(daily[name]||0)+1;total[task]=(total[task]||0)+1;systems[key]=daily;systems.counters=total;}
 const entries=Object.entries(systems),writes=[];
 if(updated.length)writes.push({sql:'UPDATE heroes AS h SET level=v.level,exp=v.exp,quality=v.quality,properties=v.properties FROM json_to_recordset(?::json) AS v(hero bigint,level integer,exp bigint,quality integer,properties text) WHERE h.player=? AND h.hero=v.hero',args:[JSON.stringify(updated),id]});
 writes.push({sql:'INSERT INTO chapter_progress VALUES(?,?,?,?) ON CONFLICT(player,chapter) DO UPDATE SET stars=excluded.stars,clears=excluded.clears',args:[id,chapter.id,Math.max(Number(prior?.stars||0),reward.stars),Number(prior?.clears||0)+1]},{sql:'INSERT INTO player_systems VALUES '+entries.map(()=>'(?,?,?)').join(',')+' ON CONFLICT(player,system) DO UPDATE SET json=excluded.json',args:entries.flatMap(([k,v])=>[id,k,JSON.stringify(v)])},{sql:"UPDATE fight_records SET status='done',result=? WHERE sign=? AND player=?",args:[JSON.stringify(reward),sign,id]});
 await s.db.batchWrites(writes);
}
