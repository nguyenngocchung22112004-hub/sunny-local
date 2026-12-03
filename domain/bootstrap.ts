import {DatabaseSync} from 'node:sqlite';
import {domainSchema} from './migrations.ts';
import {sqliteSchema} from '../storage.ts';
import type {FullGame} from './game.ts';
export const bootstrapRequests:[string,any[]][]=[['GetLastGuide',[]],['PlayerInfo',[]],['Time',[]],['BagInfo',[]],['GetSecrets',[]],['ChapterInfo',[]],['GetHeros',[]],['BeastInfo',[]],['Get',['releaseSkill']],['SignInInfo',[]],['GetLvRewardInfo',[]],['MessageInfo',[]],['DailyGet',['PLAYER_GOODS2_COUNT_ID_1001']],['LanternInfo',[]],['BlackList',[]],['PlayerGroupInfo',[]],['GetAllEvents',[]],['GetAllEventsProcess',[]]];
// One SQL statement captures the related rows. Existing handlers format the wire
// response against an isolated, read-only in-memory view of that same snapshot.
// No formatter is duplicated and no projection is retained after the response.
export function registerBootstrap(game:FullGame){game.register('Bootstrap',async id=>{const s=game.store; const collect=async()=>{const packets=[];for(const [func_name,params] of bootstrapRequests){const data=func_name==='Time'?{time:s.clock()/1000,offset:25200}:await game.command(id,func_name,params);packets.push({func_name,params,data});}return {packets};};
return withPlayerProjection(game,id,collect);});}
export async function withPlayerProjection(game:FullGame,id:number,collect:()=>Promise<any>,tables?:string[]){const s=game.store,db=s.db;
 if(db.kind!=='postgres')return collect();
 const own='SELECT id FROM players WHERE id=? OR id IN (SELECT value::bigint FROM player_systems, jsonb_array_elements_text(json::jsonb) WHERE player=? AND system=\'blacklist\')';
 let selects:[string,string,any[]][]=[
  ['players',own,[id,id]],
  ...['wallets','heroes','inventory','chapter_progress','player_systems','reward_claims','game_mail'].map(table=>[table,'SELECT * FROM '+table+' WHERE player=?',[id]] as [string,string,any[]]),
  ['game_events','SELECT * FROM game_events WHERE starts<=? AND ends>?',[s.clock(),s.clock()]],
  ['guild_members','SELECT * FROM guild_members WHERE player IN ('+own+') OR guild IN (SELECT guild FROM guild_members WHERE player=?)',[id,id,id]],
  ['guilds','SELECT * FROM guilds WHERE id IN (SELECT guild FROM guild_members WHERE player IN ('+own+'))',[id,id]]
 ];
 // Include complete player rows rather than only IDs for profile formatters.
 selects[0]=['players','SELECT * FROM players WHERE id IN ('+own+')',[id,id]];
 if(tables)selects=selects.filter(([table])=>tables.includes(table));
 const row=await db.get('SELECT '+selects.map(([table,sql])=>'(SELECT json_agg(r) FROM ('+sql+') r) AS '+table).join(','),...selects.flatMap(([, ,args])=>args));
 const view=new DatabaseSync(':memory:');try{view.exec('PRAGMA foreign_keys=OFF;'+sqliteSchema+domainSchema);for(const [table] of selects){const rows=row[table]||[];if(!rows.length)continue;const columns=Object.keys(rows[0]),stmt=view.prepare('INSERT INTO '+table+' ('+columns.join(',')+') VALUES ('+columns.map(()=>'?').join(',')+')');for(const record of rows)stmt.run(...columns.map(key=>record[key]));}return await db.withReadAdapter(view,collect);}finally{view.close();}
 }