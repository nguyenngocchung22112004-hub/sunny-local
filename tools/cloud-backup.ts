import pg from 'pg';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {postgresOptions} from '../storage.ts';
if(!process.env.DATABASE_URL)throw Error('DATABASE_URL required');
const pool=new pg.Pool(postgresOptions(process.env.DATABASE_URL));
const client=await pool.connect();
try{
 await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
 const schema=process.env.DATABASE_SCHEMA||'sunny';if(!/^sunny(?:_[a-z0-9]+)*$/.test(schema))throw Error('Invalid schema');
 const data:any={version:2,schema,created:new Date().toISOString(),tables:{}};
 for(const table of ['accounts','saves','battles','schema_versions','players','wallets','heroes','inventory','lineups','chapter_progress','player_systems','reward_claims','economy_ledger','migration_snapshots','role_names','game_mail','game_events','guilds','guild_members','bot_profiles','arena_entries','fight_records','scheduled_jobs'])if((await client.query('SELECT to_regclass($1) AS name',[schema+'.'+table])).rows[0].name)data.tables[table]=(await client.query('SELECT * FROM '+schema+'.'+table)).rows;
 await client.query('COMMIT');mkdirSync('backups',{recursive:true});
 const file=join('backups','cloud-'+Date.now()+'.json');writeFileSync(file,JSON.stringify(data),{mode:0o600});console.log('Saved private backup: '+file);
}catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();await pool.end();}
