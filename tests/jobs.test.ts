import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {LocalGame} from '../game.ts';
import {runScheduledJobs} from '../domain/jobs.ts';
const config=new URL('../assets/ConfigData-en.json',import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1');
test('daily and Sunday jobs catch up after sleep, preserve ranking snapshots and mail rewards once',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-jobs-')),path=join(dir,'game.sqlite');let game=new LocalGame(path,config,{fullGame:true});
 try{const [id]=await game.auth('signup',['jobscaptain','password']);let now=Date.parse('2026-12-05T21:59:00Z');game.full!.store.clock=()=>now;
  await game.command(id,'ArenaInfo',[]);await game.db.run('UPDATE arena_entries SET rank=1 WHERE player=? AND mode=?',id,'arena');
  await game.db.run('DELETE FROM scheduled_jobs');await runScheduledJobs(game.full!);assert.equal((await game.db.all('SELECT * FROM game_mail')).length,0);
  now=Date.parse('2026-12-06T22:01:00Z');await Promise.all([runScheduledJobs(game.full!),runScheduledJobs(game.full!)]);
  const mails=await game.db.all('SELECT * FROM game_mail WHERE player=?',id);assert.equal(mails.length,3);assert.equal(mails.filter((m:any)=>m.title.startsWith('Weekly')).length,1);
  await game.close();game=new LocalGame(path,config,{fullGame:true});await game.ready;game.full!.store.clock=()=>now;await runScheduledJobs(game.full!);assert.equal((await game.db.all('SELECT * FROM game_mail WHERE player=?',id)).length,3);
  const before=await game.full!.store.wallet(id);await game.command(id,'ReadMessage',[mails[0].id]);const after=await game.full!.store.wallet(id);assert.ok(after.gold>before.gold||after.stone>before.stone||after.dark_arena_point>before.dark_arena_point);await game.command(id,'ReadMessage',[mails[0].id]);assert.deepEqual(await game.full!.store.wallet(id),after);
 }finally{await game.close();rmSync(dir,{recursive:true,force:true});}
});

test('weekly wheel and guild ranking jobs retain their snapshots and do not send duplicate mail',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-weekly-')),game=new LocalGame(join(dir,'game.sqlite'),config,{fullGame:true});let now=Date.parse('2026-12-06T04:59:00+07:00');try{const [id]=await game.auth('signup',['weeklycaptain','password']),s=game.full!.store;s.clock=()=>now;const {gameCycle}=await import('../domain/config.ts');await s.db.run('DELETE FROM scheduled_jobs');await s.db.run('INSERT INTO guild_members VALUES(?,?,?,?)',1003,id,4,now);await s.setSystem(10000001,'lottery-global:cross:'+gameCycle(now,true),{ranks:{[id]:{player_id:id,luck_point:10}}});await runScheduledJobs(game.full!);now+=120000;await runScheduledJobs(game.full!);const mails=await s.db.all('SELECT * FROM game_mail WHERE player=?',id);assert.equal(mails.filter((m:any)=>m.title==='Weekly wheel reward').length,1);assert.equal(mails.filter((m:any)=>m.title==='Weekly guild ranking').length,1);await runScheduledJobs(game.full!);assert.equal((await s.db.all('SELECT * FROM game_mail WHERE player=?',id)).length,mails.length);
 }finally{await game.close();rmSync(dir,{recursive:true,force:true});}
});
