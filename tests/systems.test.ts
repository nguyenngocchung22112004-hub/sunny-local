import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Script} from 'node:vm';
import {LocalGame} from '../game.ts';
import {grantRewards} from '../domain/rewards.ts';
import {createCombatContext} from '../domain/combat.ts';
import {gameCycle} from '../domain/config.ts';
const config=new URL('../assets/ConfigData-en.json',import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1');

test('shop stock, summon tickets and Dial instances persist and reject duplicate spending',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-economy-')),path=join(dir,'game.sqlite');let game=new LocalGame(path,config,{fullGame:true});
 try{const [id]=await game.auth('signup',['systemscaptain','password']),s=game.full!.store;
  await s.mutate(id,async()=>{await s.change(id,'fixture',{wallet:{gold:1000000,stone:10000,secret_point:1000},items:[{kind:'item',id:10090,amount:1}]});await grantRewards(game.full!,id,'fixture',[{item_type:2,item_id:30101,amount:2}]);});
  const shop=await game.command(id,'ShopInfo',[1]),key=Object.keys(JSON.parse(shop.playerShop.info))[0], [slot,drop]=key.split('_').map(Number);
  await game.command(id,'BuyShopGoods',[slot,1,drop]);const balance=await s.wallet(id);await assert.rejects(()=>game.command(id,'BuyShopGoods',[slot,1,drop]));assert.deepEqual(await s.wallet(id),balance);
  const ticket=await game.command(id,'UseItem',[10090,0,1]);assert.equal(ticket.items.length,10);await assert.rejects(()=>game.command(id,'UseItem',[10090,0,1]));
  const secrets=(await game.command(id,'GetSecrets',[])).secrets;assert.equal(secrets.length,2);assert.notEqual(secrets[0].id,secrets[1].id);
  await assert.rejects(()=>game.command(id,'WearSecret',[11010,6,secrets[0].id]));await game.command(id,'WearSecret',[11010,1,secrets[0].id]);await assert.rejects(()=>game.command(id,'ReleaseSecret',[String(secrets[0].id)]));
  assert.equal((await s.hero(id,11010)).secrets[1].skill,50001);await game.command(id,'UpgradeSecret',[secrets[0].id]);assert.equal((await s.hero(id,11010)).secrets[1].level,2);
  await game.close();game=new LocalGame(path,config,{fullGame:true});await game.ready;const persisted=(await game.command(id,'GetSecrets',[])).secrets.find((x:any)=>x.id===secrets[0].id);assert.equal(persisted.hero_id,11010);assert.equal(persisted.lv,2);
  await game.command(id,'UnWearSecret',[secrets[0].id]);const released=await game.command(id,'ReleaseSecret',[secrets.map((x:any)=>x.id).join(',')]);assert.ok(released.point>20);assert.deepEqual((await game.command(id,'GetSecrets',[])).secrets,[]);
 }finally{await game.close();rmSync(dir,{recursive:true,force:true});}
});

test('30 persistent bots populate three guilds and arena returns a native decodable replay',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-arena-')),game=new LocalGame(join(dir,'game.sqlite'),config,{fullGame:true});
 try{const [id]=await game.auth('signup',['arenacaptain','password']),s=game.full!.store;assert.equal(game.full!.bots.size,30);assert.equal((await game.db.all('SELECT * FROM guilds')).length,3);for(const guild of [1001,1002,1003])assert.equal((await game.db.all('SELECT * FROM guild_members WHERE guild=?',guild)).length,10);
  await s.mutate(id,async()=>{const p=await s.player(id);p.properties.teamExp=1000;await s.updatePlayer(id,p.properties);for(const hero of await s.heroes(id)){hero.level=13;await s.saveHero(id,hero);}});
  const match=await game.command(id,'MatchFighters',[]),foe=Object.values(match).sort((a:any,b:any)=>b.rank-a.rank)[0] as any;assert.equal(foe.rank,30);assert.equal(foe.is_bot,true);
  const fight=await game.command(id,'ArenaFight',[foe.player_id]);assert.ok(fight.fightData.length>1000);assert.equal(typeof fight.is_win,'number');await assert.rejects(()=>game.command(id,'ArenaFight',[foe.player_id]));
  const replay=JSON.parse(fight.fightData),context:any=createCombatContext(game.config,{replay});new Script('var model=BattleModle.getModleFromString(replay.bm.split(","));output={attack:model.attackGroup.length,defence:model.defenceGroup.length};').runInContext(context);assert.equal(context.output.attack,5);assert.equal(context.output.defence,5);assert.equal(replay.result,!!fight.is_win);
  assert.equal((await game.command(id,'ArenaFightHistory',[])).history.length,1);assert.ok((await game.command(id,'PlayerInfo',[])).player_attr.best_rank>0);
  const cross=await game.command(id,'CrossDarkArenaAllRankInfo',[]);assert.equal(cross.my_info.lv,1);assert.equal(cross[1].team_num,3);assert.ok(cross[1].data.icon);assert.equal((await game.command(id,'CrossDarkArenaInfo',[])).team_num,3);const crossRanks=await game.command(id,'CrossDarkArenaRank',[1]);assert.ok(crossRanks.ranks[1]);const target=crossRanks.ranks[1];assert.equal((await game.command(id,'CrossPlayerDarkArenaInfo',[1,target.server_id,target.fighter_id])).player_id,target.player_id);
 }finally{await game.close();rmSync(dir,{recursive:true,force:true});}
});

test('bounty verifies combat, preserves an open battle across restart and settles once',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-bounty-')),path=join(dir,'game.sqlite');let game=new LocalGame(path,config,{fullGame:true});
 try{const [id]=await game.auth('signup',['bountycaptain','password']);await assert.rejects(()=>game.command(id,'BeforeTaskFight',['11010']));const s=game.full!.store;await s.mutate(id,async()=>{const p=await s.player(id);p.properties.teamExp=100000000;await s.updatePlayer(id,p.properties);for(const hero of await s.heroes(id)){hero.level=90;hero.quality=15;hero.awake=1;hero.skills=Array(10).fill(50);await s.saveHero(id,hero);}await s.setSystem(id,'bounty',{cycle:gameCycle(s.clock()),task_id:11011,today_count:0,total_count:20,gold_refresh_count:0});});
  await assert.rejects(()=>game.command(id,'BeforeTaskFight',['11030']));const opened=await game.command(id,'BeforeTaskFight',['11010,11060,11050']);assert.equal((await s.player(id)).properties.sp,112);await game.close();game=new LocalGame(path,config,{fullGame:true});await game.ready;
  const result=await game.command(id,'AfterTaskFight',[opened.sign,true]);assert.equal(result.is_win,true);assert.equal(result.gold,10000);const wallet=await game.full!.store.wallet(id);assert.deepEqual(await game.command(id,'AfterTaskFight',[opened.sign,true]),result);assert.deepEqual(await game.full!.store.wallet(id),wallet);assert.equal((await game.command(id,'TaskInfo',[])).today_count,1);
 }finally{await game.close();rmSync(dir,{recursive:true,force:true});}
});

test('research spends its real cost, grants unique Dials and expires advanced courses',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-school-')),game=new LocalGame(join(dir,'game.sqlite'),config,{fullGame:true});
 try{const [id]=await game.auth('signup',['researchcaptain','password']),s=game.full!.store;await assert.rejects(()=>game.command(id,'CompleteSchoolWithoutFight',[1]));await s.mutate(id,async()=>{const p=await s.player(id);p.properties.teamExp=100000000;await s.updatePlayer(id,p.properties);await s.change(id,'fixture',{wallet:{gold:1000000}});});
  const gold=(await s.wallet(id)).gold,result=await game.command(id,'CompleteSchoolWithoutFight',[1]);assert.equal((await s.wallet(id)).gold,gold-10000);assert.equal(result.playerSchool.school_1,1101);assert.equal(result.items.length,1);const drop=result.items[0];if(drop.type===2)assert.equal((await game.command(id,'GetSecrets',[])).secrets.filter((x:any)=>x.equip_id===drop.item_id).length,drop.amount);else assert.equal((await s.items(id)).find(i=>i.id===drop.item_id)?.amount,drop.amount);
  const failed=await s.wallet(id);await assert.rejects(()=>game.command(id,'CompleteSchoolWithoutFight',[5]));assert.deepEqual(await s.wallet(id),failed);
  const data=await s.system(id,'school');data.school_2=1201;data.school_2_expire_time=Math.floor(s.clock()/1000)-1;await s.setSystem(id,'school',data);assert.equal((await game.command(id,'PlayerSchoolInfo',[])).playerSchool.school_2,0);
 }finally{await game.close();rmSync(dir,{recursive:true,force:true});}
});

test('arena hourly income is persistent and repeated claims cannot recreate rewards',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-income-')),game=new LocalGame(join(dir,'game.sqlite'),config,{fullGame:true});
 try{const [id]=await game.auth('signup',['incomecaptain','password']),s=game.full!.store;let now=Date.parse('2026-12-02T10:00:00+07:00');s.clock=()=>now;await s.mutate(id,async()=>{const p=await s.player(id);p.properties.teamExp=100000000;await s.updatePlayer(id,p.properties);});const info=await game.command(id,'DarkArenaInfo',[]);assert.ok(info.hour_point>0);assert.equal(info.total_point,0);now+=2*3600000;assert.equal((await game.command(id,'DarkArenaInfo',[])).total_point,2*info.hour_point);const paid=await game.command(id,'ReceiceDarkArenaRecordPoint',[]);assert.equal(paid.point,2*info.hour_point);assert.equal((await game.command(id,'ReceiceDarkArenaRecordPoint',[])).point,0);assert.equal((await s.wallet(id)).dark_arena_point,paid.point);
 }finally{await game.close();rmSync(dir,{recursive:true,force:true});}
});

test('guild membership and leadership enforce permissions and worship rewards cannot repeat',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-guild-')),game=new LocalGame(join(dir,'game.sqlite'),config,{fullGame:true});
 try{const [captain]=await game.auth('signup',['guildcaptain','password']),[member]=await game.auth('signup',['guildmember','password']),s=game.full!.store;
  for(const [id,level] of [[captain,30],[member,40]])await s.mutate(id,async()=>{const p=await s.player(id);p.properties.teamExp=game.config.level.filter((r:any)=>r.level<level).reduce((n:number,r:any)=>n+r.upg_exp,0);await s.updatePlayer(id,p.properties);await s.change(id,'fixture',{wallet:{stone:2000}});});
  const created=await game.command(captain,'CreateGroup',['Sunny Test',21405]),guild=created.group.id;assert.equal((await s.wallet(captain)).stone,1000);await game.command(captain,'GroupSetting',[21405,1,1]);await game.command(member,'ApplyGroup',[guild]);assert.equal((await game.command(member,'PlayerGroupInfo',[])).playerGroup,null);assert.equal((await game.command(captain,'GroupApplyLogList',[guild])).logs.length,1);await assert.rejects(()=>game.command(member,'AduitGroupApplyLog',[member,1]));await game.command(captain,'AduitGroupApplyLog',[member,1]);assert.equal((await game.command(member,'PlayerGroupInfo',[])).playerGroup.group_id,guild);
  await assert.rejects(()=>game.command(member,'SetGroupNotice',['unauthorized']));await game.command(captain,'Worship',[member,1]);await assert.rejects(()=>game.command(captain,'Worship',[member,1]));assert.equal((await game.command(member,'GetWorShipGold',[])).gold,1000);assert.equal((await game.command(member,'ReceiveWorship',[])).gold,1000);assert.equal((await game.command(member,'ReceiveWorship',[])).gold,0);
  await assert.rejects(()=>game.command(captain,'ExitGroup',[captain]));await game.command(captain,'TransferBoss',[member]);await assert.rejects(()=>game.command(captain,'GroupSetting',[21405,2,1]));await game.command(member,'ExitGroup',[captain]);await game.command(member,'ExitGroup',[member]);assert.equal((await game.command(member,'PlayerGroupInfo',[])).playerGroup,null);assert.equal((await game.db.all('SELECT * FROM guilds')).length,3);
 }finally{await game.close();rmSync(dir,{recursive:true,force:true});}
});

test('bulk sale validates every stack and soul shop exchanges only surplus max-quality Vivre Cards',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-soul-shop-')),game=new LocalGame(join(dir,'game.sqlite'),config,{fullGame:true});
 try{const [id]=await game.auth('signup',['soulcaptain','password']),s=game.full!.store,soul=game.config.item.find((r:any)=>r.item_type===2&&r.merge_id===11010);await s.mutate(id,async()=>{const hero=await s.hero(id,11010);hero.quality=15;await s.saveHero(id,hero);await s.change(id,'fixture',{items:[{kind:'item',id:soul.id,amount:40},{kind:'item',id:10010,amount:3}]});});const stock=await game.command(id,'GetSoulShopInfo',[]);assert.ok(stock.heroIds.includes(11010));await assert.rejects(()=>game.command(id,'BuySoulShopItem',[11060,1]));const exchange=await game.command(id,'BuySoulShopItem',[11010,1]);assert.equal((await s.items(id)).find(i=>i.id===soul.id)?.amount,20);assert.deepEqual(await game.command(id,'BuySoulShopItem',[11010,1]),exchange);assert.equal((await s.items(id)).find(i=>i.id===soul.id)?.amount,20);await assert.rejects(()=>game.command(id,'BuySoulShopItem',[11010,2]));assert.ok((await game.command(id,'GetSoulShopInfo',[])).buyedHeroIds.includes(11010));const before=await s.wallet(id);await assert.rejects(()=>game.command(id,'SellManyItems',['10010,999999']));assert.deepEqual(await s.wallet(id),before);assert.equal((await s.items(id)).find(i=>i.id===10010)?.amount,3);const sale=await game.command(id,'SellManyItems',['10010']);assert.equal(sale.gold,game.config.item.find((r:any)=>r.id===10010).sell_price*3);assert.equal((await s.wallet(id)).gold,before.gold+sale.gold);assert.ok(!(await s.items(id)).some(i=>i.id===10010));
 }finally{await game.close();rmSync(dir,{recursive:true,force:true});}
});
