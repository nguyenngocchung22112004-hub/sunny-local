import {migrationChecksum} from './migrations.ts';
import {applyBotCache} from './bots.ts';
import {seededEventIds} from './events.ts';
import {acceptWarmJobs} from './jobs.ts';
import {gameCycle} from './config.ts';
import type {FullGame} from './game.ts';
// A normal restart reads one consistent boot manifest. Any missing migration,
// legacy import, seed, due reward or unsettled war uses the full repair/catch-up path.
export async function restoreWarmBoot(game:FullGame){const s=game.store,db=s.db;if(db.kind!=='postgres')return false;
 const exists=await db.get('SELECT to_regclass(?) AS name',db.schema+'.schema_versions');if(!exists?.name)return false;
 const row=await db.get(`SELECT
 (SELECT checksum FROM schema_versions WHERE version=2) AS checksum,
 EXISTS(SELECT 1 FROM saves a LEFT JOIN players p ON p.id=a.account WHERE p.id IS NULL) AS legacy,
 EXISTS(SELECT 1 FROM migration_snapshots m JOIN players p ON p.id=m.player WHERE m.version=2 AND p.properties NOT LIKE '%"legacyGuideMigrated":true%') AS guides,
 (SELECT json_agg(b) FROM bot_profiles b) AS profiles,
 (SELECT json_agg(p) FROM players p JOIN bot_profiles b ON b.player=p.id) AS players,
 (SELECT json_agg(h) FROM heroes h JOIN bot_profiles b ON b.player=h.player) AS heroes,
 (SELECT json_agg(l) FROM lineups l JOIN bot_profiles b ON b.player=l.player) AS lineups,
 (SELECT json_agg(id) FROM game_events) AS events,
 (SELECT json_agg(j) FROM scheduled_jobs j WHERE completed IS NULL) AS pending,
 (SELECT json_agg(j) FROM (SELECT kind,MAX(due) AS due FROM scheduled_jobs WHERE completed IS NOT NULL GROUP BY kind) j) AS completed,
 (SELECT json_agg(w) FROM player_systems w WHERE player=10000001 AND system LIKE 'war:%') AS wars`);
 if(row.checksum!==migrationChecksum||row.legacy||row.guides||!(row.profiles?.length>=30)||row.profiles.some((b:any)=>JSON.parse(b.definition).version!==2)||seededEventIds.some(id=>!row.events?.includes(id)))return false;
 if((row.wars||[]).some((w:any)=>w.system.split(':')[1]<gameCycle(s.clock())&&!JSON.parse(w.json).settled))return false;
 if(!acceptWarmJobs(game,row.pending||[],row.completed||[]))return false;
 applyBotCache(game,row);return true;
}
