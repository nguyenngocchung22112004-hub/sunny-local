import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {LocalGame} from '../game.ts';
import {maybeRunScheduledJobs,runScheduledJobs,refreshScheduledRankings} from '../domain/jobs.ts';
const config=new URL('../assets/ConfigData-en.json',import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1');
for(const kind of ['sqlite',...(process.env.TEST_DATABASE_URL?['postgres']:[])])test(kind+': fast dispatch caches reads within a transaction, invalidates changed tables and rolls back safely',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-performance-')),game=new LocalGame(kind==='sqlite'?join(dir,'qa.sqlite'):process.env.TEST_DATABASE_URL!,config,{fullGame:true});
 try{const [id]=await game.auth('signup',['perf'+Date.now(),'qa-password']),s=game.full!.store;
  const time=await game.dispatch(id,'Time',[]);assert.equal(time.metrics.queries,0);
  const preference=await game.dispatch(id,'Set',['perf_test',1]);assert.ok(preference.metrics.queries<=4);assert.deepEqual(preference.events,[]);assert.equal((await game.command(id,'Get',['perf_test'])).value,1);
  const initial=await s.wallet(id),measured=await game.db.measure(()=>game.db.transaction(async()=>{const sql='SELECT * FROM players WHERE id=?';const a=await game.db.get(sql,id);a.name='uncommitted-object-change';assert.notEqual((await game.db.get(sql,id)).name,a.name);await s.change(id,'cache-test',{wallet:{gold:1}});assert.equal((await s.wallet(id)).gold,initial.gold+1);assert.notEqual((await game.db.get(sql,id)).name,a.name);const p=await s.player(id);p.properties.guide=15;await s.updatePlayer(id,p.properties);assert.equal(JSON.parse((await game.db.get(sql,id)).properties).guide,15);}));assert.ok(measured.metrics.cacheHits>=2);
  let committed=false;await assert.rejects(()=>game.db.transaction(async()=>{await s.change(id,'rollback-cache',{wallet:{gold:-100}});game.db.afterCommit(()=>{committed=true;});throw Error('rollback');}));assert.equal(committed,false);assert.equal((await s.wallet(id)).gold,initial.gold+1);
  await assert.rejects(()=>game.db.read(()=>s.change(id,'forbidden-read-write',{wallet:{gold:-1}})));assert.equal((await s.wallet(id)).gold,initial.gold+1);
  // Production compatibility snapshot must exactly match normalized state.
  await game.db.transaction(()=>s.syncLegacy(id));const legacy=await game.load(id);assert.equal(legacy.gold,(await s.wallet(id)).gold);assert.deepEqual(legacy.heroes,(await s.heroes(id)).map(h=>({id:h.id,level:h.level,exp:h.exp})));
  if(kind==='postgres'){let entered!:()=>void,release!:()=>void;const waiting=new Promise<void>(r=>entered=r),gate=new Promise<void>(r=>release=r);const writer=game.db.transaction(async()=>{await s.change(id,'read-isolation',{wallet:{gold:-50}});entered();await gate;throw Error('rollback');}).catch(()=>{});await waiting;try{const value=await Promise.race([game.db.read(()=>s.wallet(id)),new Promise<never>((_,reject)=>setTimeout(()=>reject(Error('Read blocked behind writer')),2000))]);assert.equal(value.gold,initial.gold+1);}finally{release();await writer;}}
 }finally{await game.close();rmSync(dir,{recursive:true,force:true});}
});
test('background job scheduling retries a due boundary after outer transaction rollback',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-jobs-rollback-')),game=new LocalGame(join(dir,'qa.sqlite'),config,{fullGame:true});try{await game.ready;let now=Date.parse('2026-12-05T21:59:00Z');game.full!.store.clock=()=>now;await runScheduledJobs(game.full!);now+=120000;await assert.rejects(()=>game.db.transaction(async()=>{await maybeRunScheduledJobs(game.full!);throw Error('rollback');}));await maybeRunScheduledJobs(game.full!);assert.ok(Number((await game.db.get('SELECT COUNT(*) AS n FROM scheduled_jobs WHERE completed IS NOT NULL')).n)>0);const quiet=await game.db.measure(()=>maybeRunScheduledJobs(game.full!));assert.equal(quiet.metrics.queries,0);}finally{await game.close();rmSync(dir,{recursive:true,force:true});}
});
test('rank changes persist the next reward snapshot in the same transaction and rollback cannot replace it',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-rank-snapshot-')),game=new LocalGame(join(dir,'qa.sqlite'),config,{fullGame:true});try{const [id]=await game.auth('signup',['rankperf','qa-password']);await game.dispatch(id,'ArenaInfo',[]);const before=await game.db.all("SELECT id,payload FROM scheduled_jobs WHERE kind='arena-daily' AND completed IS NULL");await assert.rejects(()=>game.db.transaction(async()=>{await game.db.run("UPDATE arena_entries SET rank=1 WHERE player=? AND mode='arena'",id);await refreshScheduledRankings(game.full!,'ArenaFight');throw Error('rollback');}));assert.deepEqual(await game.db.all("SELECT id,payload FROM scheduled_jobs WHERE kind='arena-daily' AND completed IS NULL"),before);await game.db.transaction(async()=>{await game.db.run("UPDATE arena_entries SET rank=1 WHERE player=? AND mode='arena'",id);await refreshScheduledRankings(game.full!,'ArenaFight');});const jobs=await game.db.all("SELECT payload FROM scheduled_jobs WHERE kind='arena-daily' AND completed IS NULL");assert.ok(jobs.some((j:any)=>JSON.parse(j.payload).entries.some((e:any)=>e.player===id&&e.rank===1)));}finally{await game.close();rmSync(dir,{recursive:true,force:true});}
});
