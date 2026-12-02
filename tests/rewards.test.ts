import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {LocalGame} from '../game.ts';
import {grantRewards} from '../domain/rewards.ts';
const config=new URL('../assets/ConfigData-en.json',import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1');
test('sign-in, achievement and mail claims survive retries and enforce ownership',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-rewards-')),game=new LocalGame(join(dir,'game.sqlite'),config,{fullGame:true});
 try{
  const [id]=await game.auth('signup',['rewardcaptain','password']),[other]=await game.auth('signup',['rewardother','password']),full=game.full!,s=full.store;let now=Date.parse('2026-12-02T06:00:00+07:00');s.clock=()=>now;
  const claim=()=>game.command(id,'SignIn',[]);assert.deepEqual(await claim(),await claim());assert.equal((await game.command(id,'SignInInfo',[])).days.length,1);const inventory=await s.items(id);await claim();assert.deepEqual(await s.items(id),inventory);
  now=Date.parse('2026-12-03T04:59:59+07:00');await claim();assert.equal((await game.command(id,'SignInInfo',[])).days.length,1);now+=1000;await claim();assert.equal((await game.command(id,'SignInInfo',[])).days.length,2);
  await assert.rejects(()=>game.command(id,'ReceiveAchievement',[10001]));await s.db.run('INSERT INTO chapter_progress VALUES(?,?,?,?)',id,50011,3,1);
  const before=(await s.wallet(id)).stone;const [one,two]=await Promise.all([game.command(id,'ReceiveAchievement',[10001]),game.command(id,'ReceiveAchievement',[10001])]);assert.deepEqual(two,one);assert.equal((await s.wallet(id)).stone,before+50);assert.equal((await game.command(id,'ServerInfo',[])).playerInfo.PLAYER_ACHIEVEMENT_10001,1);
  await s.db.run('INSERT INTO game_mail VALUES(?,?,?,?,?,?,?,?)','fixture-mail',id,'Captain','Reward test',JSON.stringify([{item_type:4,item_id:0,amount:500}]),null,null,now);
  assert.equal((await game.command(id,'MessageInfo',[])).messages.length,1);await assert.rejects(()=>game.command(other,'ReadMessage',['fixture-mail']));const gold=(await s.wallet(id)).gold;await Promise.all([game.command(id,'ReadMessage',['fixture-mail']),game.command(id,'ReadMessage',['fixture-mail'])]);assert.equal((await s.wallet(id)).gold,gold+500);
  await assert.rejects(()=>grantRewards(full,id,'invalid',[{item_type:4,item_id:0,amount:100},{item_type:999,item_id:0,amount:1}]));assert.equal((await s.wallet(id)).gold,gold+500);
  await assert.rejects(()=>game.command(id,'DailyTaskAward',[7]));
  await s.mutate(id,async()=>{const hero=await s.hero(id,11010);hero.level=5;await s.saveHero(id,hero);});
  for(let i=0;i<3;i++)await game.command(id,'UpgradeSkill',[11010,21011]);
  const stone=(await s.wallet(id)).stone;await Promise.all([game.command(id,'DailyTaskAward',[7]),game.command(id,'DailyTaskAward',[7])]);assert.equal((await s.wallet(id)).stone,stone+30);assert.equal((await game.command(id,'DailyInfo',[])).dailyCount.PLAYER_COMPLETE_DAILT_TASK_7,1);
 }finally{await game.close();rmSync(dir,{recursive:true,force:true});}
});
