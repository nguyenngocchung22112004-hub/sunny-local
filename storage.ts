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
  return {connectionString:url.toString(),max:3,connectionTimeoutMillis:15000,idleTimeoutMillis:300000,keepAlive:true,keepAliveInitialDelayMillis:15000,allowExitOnIdle:true,
    ssl:process.env.PG_SSL==='disable'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname)?false:
      {rejectUnauthorized:true,...(process.env.DATABASE_CA_CERT?{ca:process.env.DATABASE_CA_CERT.replace(/\\n/g,'\n')}:{})}};
}

export async function openDatabase(path:string,options:{schema?:string}={}) {
  const schema=options.schema??process.env.DATABASE_SCHEMA??'sunny';
  if(!/^sunny(?:_[a-z0-9]+)*$/.test(schema))throw Error('Invalid database schema');
  const remote=/^postgres(ql)?:/.test(path),context=new AsyncLocalStorage<any>(),measurement=new AsyncLocalStorage<any>();
  const sessionMode=remote&&new URL(path).port!=='6543',configuredClients=new WeakSet<any>();
  async function configure(client:any){if(!configuredClients.has(client)){await driver(client,'SET search_path TO '+schema+', public');configuredClients.add(client);}}
  let tail=Promise.resolve();const readers=new Set<Promise<any>>();
  const db=remote?null:new DatabaseSync(path),pool=remote?new pg.Pool(postgresOptions(path)):null;
  pool?.on('error',()=>console.error('Database connection interrupted'));
  async function driver(client:any,sql:string,args:any[]=[]){const began=performance.now();try{return await client.query(sql,args);}finally{const m=measurement.getStore();if(m){m.queries++;m.dbMs+=performance.now()-began;}}}
  async function execute(fn:()=>any,readOnly=false,single=false):Promise<any>{
    const current=context.getStore();if(current){if(current.readOnly&&!readOnly)throw Error('Write transaction inside read-only request');return fn();}
    let release:()=>void=()=>{};const began=performance.now();
    if(!readOnly||!pool){const previous=tail;tail=new Promise<void>(r=>release=r);await previous;}
    const m=measurement.getStore();if(m)m.queueMs+=performance.now()-began;
    let client:any;try{client=pool?await pool.connect():db;
      if(pool&&single&&sessionMode){await configure(client);return await context.run({client,readOnly:true,cache:new Map(),revision:0,afterCommit:[],single:true,statements:0},fn);}
      const begin=readOnly&&pool?'BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;SET LOCAL search_path TO '+schema+', public':"BEGIN;SELECT pg_advisory_xact_lock(hashtextextended('"+schema+"',878701));SET LOCAL search_path TO "+schema+', public';
      if(pool)await driver(client,begin);else db!.exec('BEGIN IMMEDIATE');
      return await context.run({client,readOnly,cache:new Map(),revision:0,afterCommit:[]},async()=>{const ctx=context.getStore();try{const result=await fn();if(pool)await driver(client,'COMMIT');else db!.exec('COMMIT');for(const commit of ctx.afterCommit)commit();return result;}catch(error){if(pool)await driver(client,'ROLLBACK');else db!.exec('ROLLBACK');throw error;}});
    }finally{if(pool&&client)client.release();release();}
  }
  const transaction=(fn:()=>any)=>execute(fn,false);
  async function read(fn:()=>any):Promise<any>{if(context.getStore())return fn();const pending=execute(fn,true);readers.add(pending);try{return await pending;}finally{readers.delete(pending);}}
  function invalidate(sql:string){const ctx=context.getStore();ctx.revision++;const match=sql.match(/^\s*(?:INSERT\s+INTO|UPDATE|DELETE\s+FROM)\s+(?:[a-z_]+\.)?([a-z_]+)/i);if(!match){ctx.cache.clear();return;}const table=match[1].toLowerCase();for(const [key,item] of ctx.cache)if(item.tables.has(table))ctx.cache.delete(key);}
  async function query(sql:string,args:any[],mode:'get'|'all'|'run'):Promise<any>{
    if(!context.getStore()){
      if(pool&&sessionMode&&mode!=='run'&&sql.trimStart().toUpperCase().startsWith('SELECT ')){const task=(async()=>{const client=await pool.connect();try{await configure(client);let i=0;const result=await driver(client,sql.replace(/\?/g,()=>'$'+(++i)),args);return mode==='get'?result.rows[0]:result.rows;}finally{client.release();}})();readers.add(task);try{return await task;}finally{readers.delete(task);}}
      return mode==='run'?transaction(()=>query(sql,args,mode)):read(()=>query(sql,args,mode));
    }
    const ctx=context.getStore(),select=/^\s*SELECT\b/i.test(sql),cacheable=select&&!/FOR\s+UPDATE|random\(|now\(|clock_timestamp/i.test(sql),key=JSON.stringify([mode,sql,args]),revision=ctx.revision;
    if(ctx.readOnly&&!select)throw Error('Non-SELECT query in read-only request');if(ctx.adapter){const stmt=ctx.adapter.prepare(sql);return mode==='get'?stmt.get(...args):stmt.all(...args);}
    if(cacheable&&ctx.cache.has(key)){const m=measurement.getStore();if(m)m.cacheHits++;return structuredClone(ctx.cache.get(key).value);}
    if(ctx.single&&++ctx.statements>1)throw Error('Single-read command executed multiple queries');if(!select)invalidate(sql);let value:any;
    if(pool){let i=0;const result=await driver(ctx.client,sql.replace(/\?/g,()=>'$'+(++i)),args);value=mode==='get'?result.rows[0]:mode==='all'?result.rows:{lastInsertRowid:result.rows[0]?.id,changes:result.rowCount};}
    else{const began=performance.now();try{const stmt=db!.prepare(sql);value=mode==='get'?stmt.get(...args):mode==='all'?stmt.all(...args):/RETURNING id\s*$/i.test(sql)?(()=>{const row:any=stmt.get(...args);return {lastInsertRowid:row.id,changes:1};})():stmt.run(...args);}finally{const m=measurement.getStore();if(m){m.queries++;m.dbMs+=performance.now()-began;}}}
    if(cacheable&&revision===ctx.revision)ctx.cache.set(key,{value:structuredClone(value),tables:new Set([...sql.matchAll(/\b(?:FROM|JOIN)\s+(?:[a-z_]+\.)?([a-z_]+)/gi)].map(m=>m[1].toLowerCase()))});return value;
  }
  return {get kind(){return context.getStore()?.adapter?'sqlite':remote?'postgres':'sqlite';},schema,transaction,read,
    async withReadAdapter(adapter:any,fn:()=>any){const ctx=context.getStore();if(!ctx?.readOnly)throw Error('Read-only context required');return context.run({...ctx,adapter,single:false,cache:new Map()},fn);},async readSingle(fn:()=>any){if(context.getStore())return fn();const pending=execute(fn,true,true);readers.add(pending);try{return await pending;}finally{readers.delete(pending);}},
    async autocommit(sql:string,...args:any[]){if(context.getStore())return query(sql,args,'run');if(!sql.startsWith('INSERT INTO sessions'))throw Error('Unsupported autocommit write');if(!pool||!sessionMode)return transaction(()=>query(sql,args,'run'));const client=await pool.connect();try{await configure(client);let i=0;return await driver(client,sql.replace(/\?/g,()=>'$'+(++i)),args);}finally{client.release();}},
    async batchWrites(statements:{sql:string,args:any[]}[]){return transaction(async()=>{
      if(statements.some(s=>!/^\s*(INSERT\s+INTO|UPDATE|DELETE\s+FROM)\b/i.test(s.sql)||/;|\bRETURNING\b/i.test(s.sql)))throw Error('Invalid batch write');
      if(!statements.length)return;
      if(!pool){for(const s of statements)await query(s.sql,s.args,'run');return;}
      // Data-modifying CTEs are for independent writes only; clear all cached tables.
      return query('WITH '+statements.map((s,i)=>'w'+i+' AS ('+s.sql+' RETURNING 1)').join(',')+' SELECT 1',statements.flatMap(s=>s.args),'run');
    });},
    afterCommit(fn:()=>void){const ctx=context.getStore();if(!ctx)throw Error('Transaction required');ctx.afterCommit.push(fn);},
    recordTiming(name:string,ms:number){const m=measurement.getStore();if(m)m[name+'Ms']=(m[name+'Ms']||0)+ms;},
    async phase(name:string,fn:()=>any){const start=performance.now();try{return await fn();}finally{const m=measurement.getStore();if(m)m[name+'Ms']=(m[name+'Ms']||0)+performance.now()-start;}},
    async measure(fn:()=>any){const metrics={queries:0,dbMs:0,queueMs:0,cacheHits:0,totalMs:0},start=performance.now();const value=await measurement.run(metrics,fn);metrics.totalMs=performance.now()-start;return {value,metrics:Object.fromEntries(Object.entries(metrics).map(([k,v])=>[k,Math.round(v)]))};},
    get:(sql:string,...args:any[])=>query(sql,args,'get'),all:(sql:string,...args:any[])=>query(sql,args,'all'),run:(sql:string,...args:any[])=>query(sql,args,'run'),
    async exec(sql:string){return transaction(()=>{invalidate(sql);return pool?driver(context.getStore().client,sql):db!.exec(sql);});},
    async initialize(){if(pool)await transaction(async()=>{await driver(context.getStore().client,postgresSchema.replaceAll('sunny.',schema+'.').replace('SCHEMA IF NOT EXISTS sunny;','SCHEMA IF NOT EXISTS '+schema+';').replace('SCHEMA sunny FROM', 'SCHEMA '+schema+' FROM')+'DELETE FROM '+schema+'.sessions WHERE expires < '+Date.now()+';');});else {db!.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;'+sqliteSchema);await query('DELETE FROM sessions WHERE expires < ?',[Date.now()],'run');await query("UPDATE battles SET status='cancelled' WHERE status='open'",[],'run');}},
    async close(){await tail;await Promise.allSettled([...readers]);if(pool)await pool.end();else db!.close();}
  };
}
