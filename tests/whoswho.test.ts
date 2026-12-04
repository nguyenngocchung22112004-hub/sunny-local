import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {LocalGame} from '../game.ts';
import {simulateCombat,createCombatContext} from '../domain/combat.ts';
import {startGateway} from '../gateway.ts';
import {WebSocket} from 'ws';
import {once} from 'node:events';
import {runInNewContext} from 'node:vm';
const config=new URL('../assets/2023/ConfigData-whoswho.json',import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1');
const raw=JSON.parse(readFileSync(config,'utf8'));
test('custom models bypass native Spine preload/disposal and leave old model loading intact',()=>{
 const ctx:any={languagePack:'en',Config:{hero:{11600:{id:11600}}},NumUnit:{CreateCharModle:()=> 'original-model',GetNeedLoadRes:()=>['original.skel']},Hero:{heroLimit2:[],getHeroAwakenIconId:()=> 'original-icon',getIconByHeroIdNQuality:()=> 'original-icon'},MainSceneLayer:{prototype:{onEnter:()=>{}}},cc:{rect:(x,y,width,height)=>({x,y,width,height}),log:()=>{},spriteFrameCache:{getSpriteFrame:()=>({}),addSpriteFrame:()=>{}}}};
 runInNewContext(readFileSync(new URL('../client/WhoWho.js',import.meta.url),'utf8'),ctx);ctx.SunnyWhoWho.frame=()=>{};ctx.SunnyWhoWho.install();
 assert.deepEqual(Array.from(ctx.NumUnit.GetNeedLoadRes(11600,true,true)),[]);assert.deepEqual(Array.from(ctx.NumUnit.GetNeedLoadRes('11601',true,true)),[]);assert.deepEqual(Array.from(ctx.NumUnit.GetNeedLoadRes('charactor_11600',true,false)),[]);
 assert.deepEqual(Array.from(ctx.NumUnit.GetNeedLoadRes(11280,true,true)),['original.skel']);assert.equal(ctx.NumUnit.CreateCharModle(11280,true),'original-model');assert.equal(ctx.Hero.getHeroAwakenIconId({config:{id:11600},quality:{quality:12}}),'11601');assert.equal(ctx.Hero.getHeroAwakenIconId({config:{id:11600},quality:{quality:11}}),'11600');
});
test('Who’s-Who normal and awakened combat are deterministic and use independent assets/skills',()=>{
 const ctx:any=createCombatContext(raw);assert.ok(ctx.Hero.heroLimit2.includes(11600));
 const h=raw.hero.find((h:any)=>h.id===11600);assert.equal(h.icon,'11600');assert.equal(h.can_awake,1);
 for(const quality of [1,10,12,15]){
  const request={seed:123,attack:[{id:11600,quality,level:90,skills:quality===1?[1]:Array(10).fill(20),awake:quality>=12?1:0}],waves:[raw.chapter_npc.filter((n:any)=>n.chapter_id===50011&&n.difficult===1&&n.wave===1)]};
  const result=simulateCombat(raw,request);assert.equal(result.win,true);assert.deepEqual(simulateCombat(raw,request),result);
 }
 for(const id of [15701,15702,15703]){const t=raw.task.find((t:any)=>t.id===id);assert.match(t.limit_heros,/11600/);assert.ok(raw.chapter_npc.some((n:any)=>n.chapter_id===t.chapter_id));}
});
test('free hero and daily shards survive retries/restarts; verified wins count once, losses/sweeps do not',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-whoswho-')),db=join(dir,'qa.sqlite');let game=new LocalGame(db,config,{fullGame:true});let now=Date.parse('2026-12-04T12:00:00+07:00');
 try{
  const [id]=await game.auth('signup',['whoswhoqa','qa-password']);let s=game.full!.store;s.clock=()=>now;
  await assert.rejects(()=>game.command(id,'ChangeIcon',[11600]));
  const [gift,retry]=await Promise.all([game.command(id,'ClaimWhoWho',[]),game.command(id,'ClaimWhoWho',[])]);assert.deepEqual(retry,gift);assert.deepEqual(await game.command(id,'ClaimWhoWho',[]),gift);assert.equal((await s.heroes(id)).filter(h=>h.id===11600).length,1);assert.equal((await s.hero(id,11600)).quality,1);
  await game.command(id,'ChangeIcon',[11600]);assert.equal((await s.player(id)).properties.icon,11600);await assert.rejects(()=>game.command(id,'ChangeIcon',[11601]));
  await assert.rejects(()=>game.command(id,'ClaimWhoWhoDaily',[]));
  await s.mutate(id,async()=>{const p=await s.player(id);p.properties.teamExp=100000000;p.properties.sp=1000;await s.updatePlayer(id,p.properties);const h=await s.hero(id,11600);h.level=90;h.quality=10;h.skills=[90,90,90,90];await s.saveHero(id,h);await s.change(id,'fixture',{items:[{kind:'item',id:40010,amount:1}]});});
  const lost=await game.command(id,'BeforeFight',[50011,1,'11600']);await game.command(id,'AfterFight',[lost.sign,false,0,[]]);assert.equal((await game.command(id,'WhoWhoInfo',[])).wins,0);
  for(let i=0;i<5;i++){const b=await game.command(id,'BeforeFight',[50011,1,'11600']);await game.command(id,'AfterFight',[b.sign,true,3,[]]);await game.command(id,'AfterFight',[b.sign,true,3,[]]);assert.equal((await game.command(id,'WhoWhoInfo',[])).wins,i+1);}
  await game.command(id,'Sweep',[50011,1,1]);assert.equal((await game.command(id,'WhoWhoInfo',[])).wins,5);
  const claimed=await game.command(id,'ClaimWhoWhoDaily',[]);assert.deepEqual(await game.command(id,'ClaimWhoWhoDaily',[]),claimed);assert.equal((await s.items(id)).find(x=>x.id===21600)?.amount,20);
  await game.close();game=new LocalGame(db,config,{fullGame:true});await game.ready;s=game.full!.store;s.clock=()=>now;
  assert.equal((await game.command(id,'WhoWhoInfo',[])).dailyClaimed,true);await game.command(id,'ClaimWhoWho',[]);assert.equal((await s.heroes(id)).filter(h=>h.id===11600).length,1);
  now+=86400000;const next=await game.command(id,'WhoWhoInfo',[]);assert.equal(next.wins,0);assert.equal(next.dailyClaimed,false);await assert.rejects(()=>game.command(id,'ClaimWhoWhoDaily',[]));
 }finally{await game.close();rmSync(dir,{recursive:true,force:true});}
});
test('feature gates outdated 2023 auth and RPC without blocking legacy or health',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-whoswho-gate-')),app=startGateway({port:0,host:'127.0.0.1',legacyDb:join(dir,'old.sqlite'),contentDb:join(dir,'new.sqlite'),whoWho:true,fullGame:true});
 try{await app.ready;await app.modern!.game.ready;const root='http://127.0.0.1:'+(app.server.address() as any).port;
  const post=(p:string,b:any)=>fetch(root+p,{method:'POST',body:JSON.stringify(b)}).then(r=>r.json());
  assert.equal((await(await fetch(root+'/2023/health')).json()).minClientBuild,7);
  assert.equal((await post('/2023/auth?api=signup',['gateqa','password'])).err_code,426);
  const session=await post('/2023/auth?api=signup',['gateqa','password',{clientBuild:7}]);assert.ok(Array.isArray(session));
  const packet={func_name:'WhoWhoInfo',params:[]};assert.equal((await post('/2023/rpc',{session,packet})).packets[0].error.code,400);
  assert.equal((await post('/2023/rpc',{session,packet,clientBuild:7})).packets[0].data.owned,false);
  assert.ok(Array.isArray(await post('/auth?api=signup',['legacyqa','password'])));
  const ws=new WebSocket(root.replace('http:','ws:')+'/2023');await once(ws,'open');
  try{const reply=async(params:any[])=>{const waiting=once(ws,'message');ws.send(JSON.stringify({func_name:'Login',params}));return JSON.parse(String((await waiting)[0]));};assert.equal((await reply(session)).error.code,400);assert.equal((await reply([...session,{clientBuild:7}])).data.fullGame,true);}finally{ws.close();await once(ws,'close');}
 }finally{await app.close();rmSync(dir,{recursive:true,force:true});}
});
test('awakening verifies all three quests and rolls back missing material costs',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-whoswho-awake-')),game=new LocalGame(join(dir,'qa.sqlite'),config,{fullGame:true});
 try{
  const [id]=await game.auth('signup',['whoswhoawake','qa-password']),s=game.full!.store;await game.command(id,'ClaimWhoWho',[]);
  const cfg=raw.hero.find((x:any)=>x.id===11600),q=raw.hero_quality.find((x:any)=>x.hero_id===11600&&x.quality===11);
  await s.mutate(id,async()=>{const p=await s.player(id);p.properties.teamExp=100000000;p.properties.sp=1000;await s.updatePlayer(id,p.properties);const h=await s.hero(id,11600);h.level=150;h.quality=11;h.skills=[150,150,130,110];h.equipment=Object.fromEntries(Array.from({length:6},(_,i)=>[i+1,q['equip_'+(i+1)]]));await s.saveHero(id,h);await s.change(id,'fixture',{items:[{kind:'item',id:21600,amount:200}]});});
  await assert.rejects(()=>game.command(id,'UpgradeQuality',[11600]),/quests/);
  for(const hero of [11170,11140,11150,11130])await s.db.run('INSERT INTO heroes VALUES(?,?,?,?,?,?)',id,hero,150,0,11,JSON.stringify({skills:[100,100,100,100],awake:0,equipment:{},secrets:{},status:0}));
  for(const x of await s.heroes(id)){if(x.id===11600)continue;x.level=150;x.quality=11;x.skills=[100,100,100,100];await s.saveHero(id,x);}
  for(const task of [15701,15702,15703]){assert.equal((await game.command(id,'GenerateAwakeTask',[11600])).task_id,task);const b=await game.command(id,'BeforeTaskFight',[task===15701?'11600':task===15702?'11600,11030,11040,11050,11060':'11600,11170,11140,11150,11130']);const result=await game.command(id,'AfterTaskFight',[b.sign,true,[]]);assert.equal(result.is_win,true,String(task));await game.command(id,'AfterTaskFight',[b.sign,true,[]]);}
  assert.deepEqual(await game.command(id,'GetHeroAwakeTasks',[11600]),{'15701':1,'15702':1,'15703':1});
  await assert.rejects(()=>game.command(id,'UpgradeQuality',[11600]),/fruit/);
  await s.setSystem(id,'beasts',{11600:Array.from({length:6},(_,i)=>({beast_id:30001+i,lv:10,exp:0}))});
  await assert.rejects(()=>game.command(id,'UpgradeQuality',[11600]),/items/);assert.equal((await s.hero(id,11600)).awake,0);assert.equal((await s.items(id)).find(x=>x.id===21600)?.amount,200);
  // Bounty rewards can already contain some of these Poneglyphs. Give only the missing pieces.
  const owned=await s.items(id,'equip');await s.change(id,'fixture',{items:String(cfg.awake_equip_id).split(',').map(Number).filter(x=>!owned.some(o=>o.id===x)).map(x=>({kind:'equip',id:x,amount:1}))});
  await game.command(id,'UpgradeQuality',[11600]);const hero=await s.hero(id,11600);assert.equal(hero.quality,12);assert.equal(hero.awake,1);assert.equal(hero.skills[4],1);assert.equal((await s.items(id)).find(x=>x.id===21600),undefined);
  await game.command(id,'ChangeIcon',[11601]);assert.equal((await s.player(id)).properties.icon,11601);
 }finally{await game.close();rmSync(dir,{recursive:true,force:true});}
});
