import type {FullGame} from './game.ts';
export async function achievementCounters(game:FullGame,id:number){const s=game.store;let totals:any,heroes:any[],endless:any;if(s.db.kind==='postgres'){const row=await s.db.get("SELECT (SELECT json FROM player_systems WHERE player=? AND system='counters') AS counters,(SELECT json FROM player_systems WHERE player=? AND system='endless') AS endless,(SELECT json_agg(hero) FROM heroes WHERE player=?) AS ids",id,id,id);totals=row.counters?JSON.parse(row.counters):{};endless=row.endless?JSON.parse(row.endless):{layer:0};heroes=(row.ids||[]).map((id:number)=>({id:Number(id)}));}else{totals=await s.system(id,'counters',{});heroes=await s.heroes(id);endless=await s.system(id,'endless',{layer:0});}const map:Record<number,number>={16:6,17:8,18:7,19:11,21:2,23:23,26:18,27:27,28:28,30:30,31:31};const values:Record<number,number>={};for(const [target,source] of Object.entries(map))values[target]=totals[source]||0;values[24]=game.config.rows('friendship').filter(r=>String(r.heros).split('/').every(h=>heroes.some(own=>own.id===Number(h)))).length;values[25]=endless.layer;return values;}
export async function achievementEligible(game:FullGame,id:number,row:any){const s=game.store,c=game.config,heroes=await s.heroes(id),p=await s.player(id),type=row.target_type;
 if([1,2,9,10,14,22,32].includes(type))return Number((await s.db.get('SELECT stars FROM chapter_progress WHERE player=? AND chapter=?',id,row.target_id))?.stars||0)>0;
 if([3,11,12,20].includes(type))return c.levelForExp(p.properties.teamExp)>=row.target_count;
 if([4,33].includes(type))return heroes.length>=row.target_count;
 if(type===5)return heroes.some(h=>h.id===row.target_id);
 if(type===6)return heroes.filter(h=>h.quality>=row.target_id).length>=row.target_count;
 if(type===7)return p.properties.bestRank>0&&p.properties.bestRank<=row.target_count;
 if(type===8){let stars=0;for(const r of await s.db.all('SELECT chapter,stars FROM chapter_progress WHERE player=?',id)){const chapter=c.optional('chapter',Number(r.chapter));if(chapter&&[1,2,3].includes(chapter.difficult)&&Math.floor(Number(r.chapter)%(490+chapter.difficult*10)/10)===row.target_quality)stars+=Number(r.stars);}return stars>=row.target_count;}
 if(type===13)return heroes.filter(h=>h.level>=row.target_count).length>=row.target_id;
 if(type===15)return heroes.filter(h=>h.quality>=row.target_count).length>=row.target_id;
 if(type===29)return (await s.system(id,'secrets',[])).filter((r:any)=>r.lv>=row.target_count).length>=row.target_id;
 return ((await achievementCounters(game,id))[type]||0)>=row.target_count;
}
