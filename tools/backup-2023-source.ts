import pg from 'pg';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {postgresOptions} from '../storage.ts';
const schema=process.argv[2]||'sunny';if(!['sunny','sunny_2023'].includes(schema))throw Error('Unsupported backup schema');
const runtime=JSON.parse(readFileSync('../SunnyCloud/backups/singapore-runtime.json','utf8'));
process.env.DATABASE_CA_CERT=runtime.DATABASE_CA_CERT;
const pool=new pg.Pool(postgresOptions(runtime.DATABASE_URL)),client=await pool.connect();
try{
 await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
 const tables=(await client.query("select table_name from information_schema.tables where table_schema='"+schema+"' and table_type='BASE TABLE' order by table_name")).rows.map(x=>x.table_name);
 const snapshot:any={created:new Date().toISOString(),schema,columns:{},tables:{}};
 for(const table of tables){if(!/^[a-z_]+$/.test(table))throw Error('Unexpected table name');const columns=(await client.query("select column_name,data_type from information_schema.columns where table_schema='"+schema+"' and table_name=$1 order by ordinal_position",[table])).rows;snapshot.columns[table]=columns;const rows=(await client.query('SELECT * FROM '+schema+'."'+table+'"')).rows;for(const row of rows)for(const col of columns)if(col.data_type==='bigint'&&row[col.column_name]!==null){const n=Number(row[col.column_name]);if(!Number.isSafeInteger(n))throw Error('Integer out of range');row[col.column_name]=n;}snapshot.tables[table]=rows;}
 await client.query('COMMIT');mkdirSync('backups',{recursive:true});const file='backups/'+schema+'-snapshot-'+Date.now()+'.json';writeFileSync(file,JSON.stringify(snapshot),{mode:0o600});writeFileSync('backups/upgrade2023-latest.txt',file,{mode:0o600});console.log(JSON.stringify({file,tables:tables.length,rows:Object.values(snapshot.tables).reduce((n:number,rows:any)=>n+rows.length,0),sslVerified:true,sourceReadOnly:true}));
}catch(e:any){await client.query('ROLLBACK');console.error('Snapshot failed:',e.code||e.name);process.exitCode=1;}finally{client.release();await pool.end();}
