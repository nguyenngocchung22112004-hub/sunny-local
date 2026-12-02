import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {LocalGame} from '../game.ts';
import {gameCycle} from '../domain/config.ts';
import pg from 'pg';
const config=new URL('../assets/ConfigData-en.json',import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1');

test('normalized migration preserves legacy save, password and a rollback-safe economy',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-domain-')),path=join(dir,'save.sqlite');let game=new LocalGame(path,config);
 try{
  const [id,token]=await game.auth('signup',['domaincaptain','password']);
  await game.command(id,'LocalUpgrade',[11010]);
  const before=await game.load(id),password=await game.db.get('SELECT password FROM accounts WHERE id=?',id);
  await game.close();game=new LocalGame(path,config,{fullGame:true});await game.ready;
  assert.equal(await game.identify(id,token),id);assert.deepEqual(await game.load(id),before);
  assert.deepEqual(await game.db.get('SELECT password FROM accounts WHERE id=?',id),password);
  assert.deepEqual(JSON.parse((await game.db.get('SELECT json FROM migration_snapshots WHERE player=?',id)).json),before);
  const s=game.full!.store;
  assert.equal((await s.wallet(id)).gold,before.gold);assert.equal((await s.hero(id,11010)).level,2);
  const ledger=(await game.db.all('SELECT * FROM economy_ledger')).length;
  await assert.rejects(()=>s.change(id,'rollback',{wallet:{gold:-50,stone:-1}}));
  assert.equal((await s.wallet(id)).gold,before.gold);assert.equal((await game.db.all('SELECT * FROM economy_ledger')).length,ledger);
  const grant=()=>s.claim(id,'test-reward','once',async()=>{await s.change(id,'test-reward',{wallet:{gold:500}});return {gold:500};});
  assert.deepEqual(await Promise.all([grant(),grant(),grant()]),[{gold:500},{gold:500},{gold:500}]);
  assert.equal((await s.wallet(id)).gold,before.gold+500);assert.equal((await game.load(id)).gold,before.gold+500);
  await game.close();game=new LocalGame(path,config,{fullGame:true});await game.ready;
  assert.equal((await game.full!.store.wallet(id)).gold,before.gold+500);
  assert.equal((await game.db.all('SELECT * FROM migration_snapshots')).length,1);
  const player=await game.command(id,'PlayerInfo',[]);assert.equal(player.player_attr.gold,before.gold+500);
  assert.equal((await game.command(id,'GetHeros',[])).heros[11010].lv,2);
  await assert.rejects(()=>game.command(id,'GMAddItem',[10010,999999]));
 }finally{await game.close();rmSync(dir,{recursive:true,force:true});}
});

test('Vietnam daily and weekly resets occur at 05:00, including Sunday boundary',()=>{
 assert.equal(gameCycle(Date.parse('2026-12-02T04:59:59+07:00')),'2026-12-01');
 assert.equal(gameCycle(Date.parse('2026-12-02T05:00:00+07:00')),'2026-12-02');
 assert.equal(gameCycle(Date.parse('2026-12-06T04:59:59+07:00'),true),'2026-11-29');
 assert.equal(gameCycle(Date.parse('2026-12-06T05:00:00+07:00'),true),'2026-12-06');
});

test('hero economy validates ownership, costs, caps and emits original client updates',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-heroes-')),game=new LocalGame(join(dir,'game.sqlite'),config,{fullGame:true});
 try{
  const [id]=await game.auth('signup',['herocaptain','password']),s=game.full!.store;
  await s.mutate(id,async()=>{const p=await s.player(id);p.properties.teamExp=100000;await s.updatePlayer(id,p.properties);await s.change(id,'fixture',{items:[{kind:'item',id:10010,amount:10},{kind:'equip',id:22101,amount:1}]});});
  await assert.rejects(()=>game.command(id,'UseItem',[10010,99999,1]));assert.equal((await s.items(id))[0].amount,10);
  const result=await game.dispatch(id,'UseItem',[10010,11010,1]);assert.ok((await s.hero(id,11010)).level>1);
  assert.ok(result.events.some(e=>e.func_name==='Hero'&&e.data.hero.hero_id===11010));assert.ok(result.events.some(e=>e.func_name==='Item'&&e.data.item.amount===9));
  const gold=(await s.wallet(id)).gold;
  const upgrade=await game.dispatch(id,'UpgradeSkill',[11010,21011]);assert.equal(upgrade.data.skillLv,2);assert.equal(upgrade.data.leftCount,9);assert.ok(upgrade.events.some(e=>e.func_name==='PlayerAttr'));assert.ok((await s.wallet(id)).gold<gold);
  await assert.rejects(()=>game.command(id,'UpgradeSkill',[11010,21012]));await assert.rejects(()=>game.command(id,'LearnEquip',[22101,11010,2]));
  await game.command(id,'LearnEquip',[22101,11010,1]);assert.equal((await s.hero(id,11010)).equipment[1],22101);assert.deepEqual(await s.items(id,'equip'),[]);
  await assert.rejects(()=>game.command(id,'LearnEquip',[22101,11010,1]));await assert.rejects(()=>game.command(id,'UpgradeQuality',[11010]));
  await assert.rejects(()=>game.command(id,'SellItem',[10010,-1]));
  await Promise.all([game.command(id,'SellItem',[10010,5]),game.command(id,'SellItem',[10010,4])]);assert.deepEqual(await s.items(id),[]);
  const balance=(await s.wallet(id)).gold;await assert.rejects(()=>game.command(id,'SellItem',[10010,1]));assert.equal((await s.wallet(id)).gold,balance);
 }finally{await game.close();rmSync(dir,{recursive:true,force:true});}
});

test('PostgreSQL normalized migrations isolate staging and serialize cross-process claims',{skip:!process.env.TEST_DATABASE_URL},async()=>{
 const url=process.env.TEST_DATABASE_URL!,suffix=Date.now().toString(36),schema='sunny_test_'+suffix,other='sunny_stage_'+suffix;
 const a=new LocalGame(url,config,{fullGame:true,schema}),b=new LocalGame(url,config,{fullGame:true,schema}),stage=new LocalGame(url,config,{fullGame:true,schema:other});
 try{
  await Promise.all([a.ready,b.ready,stage.ready]);const [id]=await a.auth('signup',['pgcaptain','password']);
  const grant=(g:LocalGame)=>g.full!.store.claim(id,'cross-process','once',async()=>{await g.full!.store.change(id,'cross-process',{wallet:{gold:100}});return {gold:100};});
  await Promise.all([grant(a),grant(b),grant(a)]);assert.equal((await a.full!.store.wallet(id)).gold,3100);
  assert.equal((await stage.db.all('SELECT * FROM accounts')).length,0);assert.equal((await a.db.all('SELECT * FROM schema_versions')).length,1);
  assert.equal((await a.db.get('SELECT COUNT(*) AS n FROM reward_claims')).n, '1');
 }finally{await Promise.all([a.close(),b.close(),stage.close()]);const pool=new pg.Pool({connectionString:url,ssl:false});try{for(const name of [schema,other])await pool.query('DROP SCHEMA '+name+' CASCADE');}finally{await pool.end();}}
});
