import { DatabaseSync } from 'node:sqlite';
import { AsyncLocalStorage } from 'node:async_hooks';
import pg from 'pg';

export const sqliteSchema=`
CREATE TABLE IF NOT EXISTS accounts(id INTEGER PRIMARY KEY, name TEXT UNIQUE NOT NULL, salt TEXT NOT NULL, password TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, account INTEGER NOT NULL REFERENCES accounts(id), expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS saves(account INTEGER PRIMARY KEY REFERENCES accounts(id), json TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS battles(sign TEXT PRIMARY KEY, account INTEGER NOT NULL REFERENCES accounts(id), chapter INTEGER NOT NULL, created INTEGER NOT NULL, status TEXT NOT NULL, response TEXT);`;

export const postgresSchema=`
CREATE SCHEMA IF NOT EXISTS sunny;
CREATE TABLE IF NOT EXISTS sunny.accounts(id BIGSERIAL PRIMARY KEY, name TEXT UNIQUE NOT NULL, salt TEXT NOT NULL, password TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sunny.sessions(token TEXT PRIMARY KEY, account BIGINT NOT NULL REFERENCES sunny.accounts(id), expires BIGINT NOT NULL);
CREATE TABLE IF NOT EXISTS sunny.saves(account BIGINT PRIMARY KEY REFERENCES sunny.accounts(id), json TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sunny.battles(sign TEXT PRIMARY KEY, account BIGINT NOT NULL REFERENCES sunny.accounts(id), chapter INTEGER NOT NULL, created BIGINT NOT NULL, status TEXT NOT NULL, response TEXT);
ALTER TABLE sunny.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE sunny.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE sunny.saves ENABLE ROW LEVEL SECURITY;
ALTER TABLE sunny.battles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON SCHEMA sunny FROM PUBLIC;`;

export function postgresOptions(connectionString:string){
  const url=new URL(connectionString);
  // Repair literal percent signs without double-encoding existing URI escapes.
  url.password=url.password.replace(/%(?![0-9a-fA-F]{2})/g,'%25');
  try{decodeURIComponent(url.password);}catch{
    throw Object.assign(new Error('Percent-encode the password in DATABASE_URL'),{code:'DATABASE_URL_ENCODING'});
  }
  // URI sslmode must not override certificate verification supplied below.
  for(const key of ['sslmode','sslcert','sslkey','sslrootcert','ssl'])url.searchParams.delete(key);
  return {connectionString:url.toString(),max:3,connectionTimeoutMillis:15000,
    ssl:process.env.PG_SSL==='disable'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname)?false:
      {rejectUnauthorized:true,...(process.env.DATABASE_CA_CERT?{ca:process.env.DATABASE_CA_CERT.replace(/\\n/g,'\n')}:{})}};
}

export async function openDatabase(path:string,options:{schema?:string}={}) {
  const schema=options.schema??process.env.DATABASE_SCHEMA??'sunny';
  if(!/^sunny(?:_[a-z0-9]+)*$/.test(schema))throw Error('Invalid database schema');
  const remote=/^postgres(ql)?:/.test(path),context=new AsyncLocalStorage<any>();
  let tail=Promise.resolve();
  const db=remote?null:new DatabaseSync(path);
  const pool=remote?new pg.Pool(postgresOptions(path)):null;
  pool?.on('error',()=>console.error('Database connection interrupted'));
  async function transaction(fn:()=>any):Promise<any> {
    if(context.getStore())return fn();
    let release:()=>void=()=>{};
    const previous=tail;tail=new Promise<void>(r=>release=r);await previous;
    let client:any;
    try {
      client=pool?await pool.connect():db;
      // schema is restricted to lowercase identifiers above. Keep lock acquisition
      // and search_path in the same transaction with one network round trip.
      await (pool?client.query("BEGIN;SELECT pg_advisory_xact_lock(hashtextextended('"+schema+"',878701));SET LOCAL search_path TO "+schema+', public'):db!.exec('BEGIN IMMEDIATE'));
      return await context.run(client,async()=>{
        try{const result=await fn();await(pool?client.query('COMMIT'):db!.exec('COMMIT'));return result;}
        catch(e){await(pool?client.query('ROLLBACK'):db!.exec('ROLLBACK'));throw e;}
      });
    }finally{if(pool&&client)client.release();release();}
  }
  async function query(sql:string,args:any[],mode:'get'|'all'|'run'):Promise<any>{
    if(!context.getStore())return transaction(()=>query(sql,args,mode));
    if(pool){let i=0;const result=await context.getStore().query(sql.replace(/\?/g,()=>'$'+(++i)),args);return mode==='get'?result.rows[0]:mode==='all'?result.rows:{lastInsertRowid:result.rows[0]?.id,changes:result.rowCount};}
    const stmt=db!.prepare(sql);
    if(mode==='get')return stmt.get(...args);
    if(mode==='all')return stmt.all(...args);
    if(/RETURNING id\s*$/i.test(sql)){const row:any=stmt.get(...args);return {lastInsertRowid:row.id,changes:1};}
    return stmt.run(...args);
  }
  return {
    kind:remote?'postgres':'sqlite',schema,transaction,
    get:(sql:string,...args:any[])=>query(sql,args,'get'),
    all:(sql:string,...args:any[])=>query(sql,args,'all'),
    run:(sql:string,...args:any[])=>query(sql,args,'run'),
    async exec(sql:string){return transaction(()=>pool?context.getStore().query(sql):db!.exec(sql));},
    async initialize(){
      if(pool){await transaction(async()=>{await context.getStore().query(postgresSchema.replaceAll('sunny.',schema+'.').replace('SCHEMA IF NOT EXISTS sunny;','SCHEMA IF NOT EXISTS '+schema+';').replace('SCHEMA sunny FROM', 'SCHEMA '+schema+' FROM'));});}
      else{db!.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;'+sqliteSchema);}
      await query('DELETE FROM sessions WHERE expires < ?',[Date.now()],'run');
      // Cloud restarts/redeploys must not cancel an active phone battle.
      if(!pool)await query("UPDATE battles SET status='cancelled' WHERE status='open'",[],'run');
    },
    async close(){await tail;if(pool)await pool.end();else db!.close();}
  };
}
