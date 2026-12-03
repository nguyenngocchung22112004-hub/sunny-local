import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {LocalGame} from '../game.ts';
import {createCombatContext,simulateCombat} from '../domain/combat.ts';
import {startGateway} from '../gateway.ts';
const config=new URL('../assets/2023/ConfigData-en.json',import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1');
test('2023 Sabaody has 500 floors and reset receipts, prices and monthly counters stay consistent',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-2023-')),db=join(dir,'qa.sqlite');let game=new LocalGame(db,config,{fullGame:true});let now=Date.parse('2026-12-03T10:00:00+07:00');
 try {const[id]=await game.auth('signup',['captain2023','qa-password']);let s=game.full!.store;s.clock=()=>now;
  await s.mutate(id,async()=>{const p=await s.player(id);p.properties.teamExp=100000000;p.properties.guide=12;await s.updatePlayer(id,p.properties);await s.change(id,'fixture',{wallet:{stone:2000}});for(const h of await s.heroes(id)){h.level=90;h.quality=15;h.skills=Array(10).fill(50);await s.saveHero(id,h);}});
  assert.equal((await game.command(id,'NoEndTowerInfo',[])).max,500);assert.deepEqual(await game.command(id,'GoodsInfo',['1001;1002']),{goodsId:'1001;1002',buyCount:'0,0'});await assert.rejects(()=>game.command(id,'GoodsInfo',['1001;1001']));await assert.rejects(()=>game.command(id,'GoodsInfo',['wrong']));
  await assert.rejects(()=>game.command(id,'BuyGoods2',[17001,0]));
  const before=await game.command(id,'BeforeNoEndTowerFight',['11010,11060,11050']);const result=await game.command(id,'AfterNoEndTowerFight',[before.sign,1,JSON.stringify({skillCastLists:[[]]})]);assert.equal(result.is_win,true);
  await assert.rejects(()=>game.command(id,'BuyGoods2',[17001,0]));await game.command(id,'OpenNoEndTowerBox',[1]);const wallet=await s.wallet(id);
  const first=await game.command(id,'BuyGoods2',[17001,0]);assert.equal(first.endless.run,1);assert.equal(first.endless.layer,0);assert.deepEqual(await game.command(id,'BuyGoods2',[17001,0]),first);assert.equal((await s.wallet(id)).stone,wallet.stone);
  assert.equal((await game.command(id,'ServerInfo',[])).playerInfo.PLAYER_GOODS2_COUNT_ID_17001,1);
  await s.setSystem(id,'endless',{layer:1,status:1,run:1});const reward=await game.command(id,'OpenNoEndTowerBox',[1]);assert.equal(reward.run,1);const paidWallet=await s.wallet(id);await game.command(id,'BuyGoods2',[17001,1]);assert.equal((await s.wallet(id)).stone,paidWallet.stone-800);
  await s.setSystem(id,'endless',{layer:1,status:0,run:2});await assert.rejects(()=>game.command(id,'BuyGoods2',[17001,2]));
  await game.close();game=new LocalGame(db,config,{fullGame:true});await game.ready;s=game.full!.store;s.clock=()=>now;
  assert.equal((await game.command(id,'NoEndTowerInfo',[])).run,2);now=Date.parse('2027-01-01T00:01:00+07:00');assert.equal((await game.command(id,'ServerInfo',[])).playerInfo.PLAYER_GOODS2_COUNT_ID_17001,0);const balance=await s.wallet(id);await game.command(id,'BuyGoods2',[17001,2]);assert.equal((await s.wallet(id)).stone,balance.stone);
  await s.setSystem(id,'endless',{layer:500,status:1,run:3});assert.equal((await game.command(id,'OpenNoEndTowerBox',[500])).completed,true);
  const ctx:any=createCombatContext(game.config);assert.ok(ctx.Hero.heroLimit2.includes(11500));assert.ok(ctx.Config.skill[21504]);
 } finally {await game.close();rmSync(dir,{recursive:true,force:true});}
});
test('gateway keeps original and 2023 authentication and saves isolated',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-gateway-')),app=startGateway({port:0,host:'127.0.0.1',legacyDb:join(dir,'old.sqlite'),contentDb:join(dir,'new.sqlite'),fullGame:true});
 try{await app.ready;await app.modern!.game.ready;const root='http://127.0.0.1:'+(app.server.address() as any).port;
  assert.equal((await(await fetch(root+'/health')).json()).content,'2021');assert.equal((await(await fetch(root+'/2023/health')).json()).content,'2023');
  const post=(path:string,body:any)=>fetch(root+path,{method:'POST',body:JSON.stringify(body)}).then(r=>r.json());const a=await post('/auth?api=signup',['samecaptain','old-password']),b=await post('/2023/auth?api=signup',['samecaptain','new-password']);assert.ok(Array.isArray(a)&&Array.isArray(b));assert.equal((await post('/2023/auth?api=get_server_list',b))[0].serverip,root+'/2023');assert.equal((await post('/2023/auth?api=signin',['samecaptain','old-password'])).err_code,400);assert.equal((await post('/auth?api=signin',['samecaptain','new-password'])).err_code,400);
 }finally{await app.close();rmSync(dir,{recursive:true,force:true});}
});
import {GameConfig,captainVip} from '../domain/config.ts';
import {upgradePlayerProperties,upgradeHeroExp} from '../domain/content-upgrade.ts';
import {readFileSync} from 'node:fs';

test('2023 Marco combat executes recovered skills deterministically',()=>{
 const raw=JSON.parse(readFileSync(config,'utf8'));
 const request={seed:123,attack:[{id:11500,quality:10,level:90,skills:[90,90,70,50,1],awake:0}],waves:[raw.chapter_npc.filter((n:any)=>n.chapter_id===50011&&n.difficult===1&&n.wave===1)]};
 const result=simulateCombat(raw,request);
 assert.equal(result.win,true);assert.ok(result.waves[0].ticks>0);
 assert.deepEqual(simulateCombat(raw,request),result);
});
test('2023 copy preserves team/hero levels and existing VIP while translating XP progress',()=>{
 const oldConfig=new GameConfig(JSON.parse(readFileSync(new URL('../assets/ConfigData-en.json',import.meta.url),'utf8'))),next=new GameConfig(JSON.parse(readFileSync(new URL('../assets/2023/ConfigData-en.json',import.meta.url),'utf8')));
 for(const level of [1,6,45,90,150,200]){const spent=oldConfig.rows('level').filter(r=>r.level<level).reduce((n,r)=>n+r.upg_exp,0),properties={teamExp:spent+Math.floor(Math.max(0,oldConfig.find('level',level).upg_exp)/2),vip:14,guide:12};const converted=upgradePlayerProperties(properties,oldConfig,next);assert.equal(next.levelForExp(converted.teamExp),level);assert.equal(converted.guide,12);assert.equal(captainVip(next,converted),14);const xp=upgradeHeroExp(level,Math.floor(oldConfig.find('hero_level',level).upg_exp/2),oldConfig,next);assert.ok(xp>=0&&xp<Math.max(1,next.find('hero_level',level).upg_exp));}
});
