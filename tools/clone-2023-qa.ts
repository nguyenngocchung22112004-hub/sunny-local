import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {LocalGame} from '../game.ts';
import {GameConfig} from '../domain/config.ts';
import {upgradePlayerProperties,upgradeHeroExp} from '../domain/content-upgrade.ts';
const source=readFileSync('backups/upgrade2023-latest.txt','utf8').trim(),snapshot=JSON.parse(readFileSync(source,'utf8'));
mkdirSync('backups',{recursive:true});const target='backups/qa2023-'+Date.now()+'.sqlite';if(existsSync(target))throw Error('Refusing existing target');
const game=new LocalGame(target,'assets/ConfigData-en.json',{fullGame:true});await game.ready;
const oldConfig=game.full!.config,newConfig=new GameConfig(JSON.parse(readFileSync('assets/2023/ConfigData-en.json','utf8')));let changed=0;
try{await game.db.transaction(async()=>{
 await game.db.run('PRAGMA defer_foreign_keys=ON');
 for(const table of Object.keys(snapshot.tables)){if(!/^[a-z_]+$/.test(table))throw Error('Invalid table');await game.db.run('DELETE FROM '+table);}
 for(const [table,rows]of Object.entries(snapshot.tables) as [string,any[]][]){const columns=snapshot.columns[table].map((c:any)=>c.column_name);for(const row of rows)await game.db.run('INSERT INTO '+table+' ('+columns.map((c:string)=>'"'+c+'"').join(',')+') VALUES ('+columns.map(()=>'?').join(',')+')',...columns.map((c:string)=>row[c]));}
 for(const player of await game.db.all('SELECT id,properties FROM players')){const prior=JSON.parse(player.properties),next=upgradePlayerProperties(prior,oldConfig,newConfig);if(JSON.stringify(prior)!==JSON.stringify(next)){changed++;await game.db.run('UPDATE players SET properties=? WHERE id=?',JSON.stringify(next),player.id);}}
 for(const hero of await game.db.all('SELECT player,hero,level,exp FROM heroes'))await game.db.run('UPDATE heroes SET exp=? WHERE player=? AND hero=?',upgradeHeroExp(Number(hero.level),Number(hero.exp),oldConfig,newConfig),hero.player,hero.hero);
 for(const state of await game.db.all("SELECT player,json FROM player_systems WHERE system='endless'")){const data=JSON.parse(state.json);data.run=0;data.completed=data.layer>=500;await game.db.run("UPDATE player_systems SET json=? WHERE player=? AND system='endless'",JSON.stringify(data),state.player);}
 await game.db.run("UPDATE fight_records SET status='cancelled' WHERE status='open'");
 for(const table of Object.keys(snapshot.tables)){const count=(await game.db.get('SELECT COUNT(*) AS n FROM '+table)).n;if(Number(count)!==snapshot.tables[table].length)throw Error('Row count mismatch: '+table);}
 for(const table of ['accounts','sessions','wallets','inventory','reward_claims']){const columns=snapshot.columns[table].map((c:any)=>c.column_name);const sorted=(rows:any[])=>rows.map(r=>JSON.stringify(columns.map((c:string)=>r[c]))).sort();if(JSON.stringify(sorted(await game.db.all('SELECT * FROM '+table)))!==JSON.stringify(sorted(snapshot.tables[table])))throw Error('Parity mismatch: '+table);}
 });writeFileSync('backups/qa2023-latest.txt',target,{mode:0o600});writeFileSync('backups/qa2023-parity.json',JSON.stringify({source,target,tables:Object.keys(snapshot.tables).length,accounts:snapshot.tables.accounts.length,levelConvertedPlayers:changed,preserved:['passwords','sessions','wallets','heroes','inventory','reward_claims'],sourceUntouched:true}),{mode:0o600});console.log(JSON.stringify({target,tables:Object.keys(snapshot.tables).length,levelConvertedPlayers:changed,parity:true}));
}finally{await game.close();}
