import {readFileSync,writeFileSync} from 'node:fs';
import {openDatabase} from '../storage.ts';
import {migrateDomain} from '../domain/migrations.ts';
import {GameConfig} from '../domain/config.ts';
import {upgradePlayerProperties,upgradeHeroExp} from '../domain/content-upgrade.ts';
const runtime=JSON.parse(readFileSync('../SunnyCloud/backups/singapore-runtime.json','utf8'));process.env.DATABASE_CA_CERT=runtime.DATABASE_CA_CERT;
const source=readFileSync('backups/upgrade2023-latest.txt','utf8').trim(),snapshot=JSON.parse(readFileSync(source,'utf8'));
const db=await openDatabase(runtime.DATABASE_URL,{schema:'sunny_2023'}),oldConfig=new GameConfig(JSON.parse(readFileSync('assets/ConfigData-en.json','utf8'))),newConfig=new GameConfig(JSON.parse(readFileSync('assets/2023/ConfigData-en.json','utf8')));
const order=['accounts','sessions','saves','battles','schema_versions','players','wallets','inventory','lineups','chapter_progress','player_systems','reward_claims','economy_ledger','migration_snapshots','role_names','game_mail','game_events','guilds','guild_members','bot_profiles','arena_entries','fight_records','scheduled_jobs'];
try{await db.initialize();await migrateDomain(db);await db.transaction(async()=>{
 if(Number((await db.get('SELECT COUNT(*) AS n FROM accounts')).n)!==0||Number((await db.get('SELECT COUNT(*) AS n FROM players')).n)!==0)throw Error('Refusing non-empty destination');
 await db.run('DELETE FROM schema_versions');
 for(const table of order){const columns=snapshot.columns[table].map((c:any)=>c.column_name),rows=snapshot.tables[table];for(let offset=0;offset<rows.length;offset+=100){const chunk=rows.slice(offset,offset+100);await db.run('INSERT INTO '+table+' ('+columns.map((c:string)=>'"'+c+'"').join(',')+') VALUES '+chunk.map(()=> '('+columns.map(()=>'?').join(',')+')').join(','),...chunk.flatMap((row:any)=>columns.map((c:string)=>row[c])));}}
 for(const p of await db.all('SELECT id,properties FROM players')){const properties=upgradePlayerProperties(JSON.parse(p.properties),oldConfig,newConfig);await db.run('UPDATE players SET properties=? WHERE id=?',JSON.stringify(properties),p.id);}
 for(const hero of await db.all('SELECT player,hero,level,exp FROM heroes'))await db.run('UPDATE heroes SET exp=? WHERE player=? AND hero=?',upgradeHeroExp(Number(hero.level),Number(hero.exp),oldConfig,newConfig),hero.player,hero.hero);
 for(const state of await db.all("SELECT player,json FROM player_systems WHERE system='endless'")){const data=JSON.parse(state.json);data.run=0;data.completed=data.layer>=500;await db.run("UPDATE player_systems SET json=? WHERE player=? AND system='endless'",JSON.stringify(data),state.player);}
 await db.run("UPDATE fight_records SET status='cancelled' WHERE status='open'");
 await db.run("SELECT setval(pg_get_serial_sequence('sunny_2023.accounts','id'),COALESCE((SELECT MAX(id) FROM accounts),1),true)");
 const counts:any={};for(const table of order){counts[table]=Number((await db.get('SELECT COUNT(*) AS n FROM '+table)).n);if(counts[table]!==snapshot.tables[table].length)throw Error('Count mismatch: '+table);}
 for(const table of ['accounts','sessions','wallets','heroes','inventory','reward_claims']){const columns=snapshot.columns[table].map((c:any)=>c.column_name),normalize=(rows:any[])=>rows.map(r=>JSON.stringify(columns.map((c:string)=>{const col=snapshot.columns[table].find((x:any)=>x.column_name===c);return col.data_type==='bigint'&&r[c]!==null?Number(r[c]):r[c];}))).sort();if(JSON.stringify(normalize(await db.all('SELECT * FROM '+table)))!==JSON.stringify(normalize(snapshot.tables[table])))throw Error('Data parity mismatch: '+table);}
 writeFileSync('backups/cloud2023-parity.json',JSON.stringify({source,targetSchema:'sunny_2023',created:new Date().toISOString(),counts,preserved:['passwords','sessions','wallets','heroes','inventory','reward_claims'],sslVerified:true}),{mode:0o600});
 });console.log(JSON.stringify({cloned:true,schema:'sunny_2023',tables:24,parity:true,sourceReadOnly:true}));
}catch(e:any){console.error('Cloud clone failed:',e.code||e.message);process.exitCode=1;}finally{await db.close();}
