import pg from 'pg';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {postgresOptions} from '../storage.ts';
if(!process.env.DATABASE_URL)throw Error('DATABASE_URL required');
const pool=new pg.Pool(postgresOptions(process.env.DATABASE_URL));
const client=await pool.connect();
try{
 await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
 const data:any={version:1,created:new Date().toISOString()};
 for(const table of ['accounts','saves','battles'])data[table]=(await client.query('SELECT * FROM sunny.'+table)).rows;
 await client.query('COMMIT');mkdirSync('backups',{recursive:true});
 const file=join('backups','cloud-'+Date.now()+'.json');writeFileSync(file,JSON.stringify(data),{mode:0o600});console.log('Saved private backup: '+file);
}catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();await pool.end();}
