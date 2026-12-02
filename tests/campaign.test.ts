import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {LocalGame} from '../game.ts';
import {simulateCombat} from '../domain/combat.ts';
const config=new URL('../assets/ConfigData-en.json',import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1'),raw=JSON.parse(readFileSync(config,'utf8'));

test('original combat engine repeats the same result and carries HP/power through waves',()=>{
 const request={seed:123,attack:[11010,11060,11050].map(id=>({id,quality:1,level:1,skills:[1],awake:0})),waves:[1,2,3].map(w=>raw.chapter_npc.filter((n:any)=>n.chapter_id===50011&&n.difficult===1&&n.wave===w))};
 const first=simulateCombat(raw,request),second=simulateCombat(raw,request);assert.deepEqual(second,first);assert.equal(first.win,true);assert.equal(first.waves.length,3);assert.ok(first.waves.every((w:any)=>w.ticks>0&&w.randomCount>0));
 const loss=simulateCombat(raw,{...request,attack:[request.attack[0]],waves:[[...raw.chapter_npc.filter((n:any)=>n.chapter_id===50015&&n.difficult===1&&n.wave===1)].map((n:any)=>({...n,hero_level:100,hero_quality:7}))]});assert.equal(loss.win,false);
});

test('campaign validates gates/stamina and settles a persistent fight exactly once',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-campaign-')),path=join(dir,'game.sqlite');let game=new LocalGame(path,config,{fullGame:true});
 try{
  const [id]=await game.auth('signup',['campaigncaptain','password']),[other]=await game.auth('signup',['campaignother','password']);
  await assert.rejects(()=>game.command(id,'BeforeFight',[50012,1,'11010']));await assert.rejects(()=>game.command(id,'BeforeFight',[50011,2,'11010']));await assert.rejects(()=>game.command(id,'BeforeFight',[50011,1,'11010,11010']));
  const opening=await game.dispatch(id,'BeforeFight',[50011,1,'11010,11060,11050','']);assert.ok(opening.events.some(e=>e.func_name==='PlayerAttr'&&e.data.sp===114));
  const b=opening.data;assert.ok(b.items.length>=1);assert.deepEqual(await game.command(id,'BeforeFight',[50011,1,'11010,11060,11050']),b);await assert.rejects(()=>game.command(other,'AfterFight',[b.sign,true,3,[]]));
  await game.close();game=new LocalGame(path,config,{fullGame:true});await game.ready;
  const [a,duplicate]=await Promise.all([game.dispatch(id,'AfterFight',[b.sign,true,3,[]]),game.dispatch(id,'AfterFight',[b.sign,true,3,[]])]);assert.deepEqual(a.data,duplicate.data);assert.equal(a.data.gold,500);assert.equal(a.data.stars,3);assert.equal((await game.full!.store.wallet(id)).gold,4500);assert.ok(a.events.some(e=>e.func_name==='Item'));assert.equal(duplicate.events.length,0);
  const chapters=await game.command(id,'ChapterInfo',[]);assert.deepEqual(chapters,{chapters:{1:[{chapter_id:50011,star:3}]}});
  const loss=await game.command(id,'BeforeFight',[50012,1,'11010,11060,11050']);const lost=await game.command(id,'AfterFight',[loss.sign,false,0,[]]);assert.equal(lost.gold,0);assert.equal((await game.full!.store.wallet(id)).gold,4500);assert.equal((await game.command(id,'ChapterCountInfo',[50012,1])).todayCount,1);
  const next=await game.command(id,'BeforeFight',[50012,1,'11010,11060,11050']);await assert.rejects(()=>game.command(id,'AfterFight',[next.sign,true,3,'{"skillCastLists":[]}']));await game.command(id,'CancelFight',[]);await assert.rejects(()=>game.command(id,'AfterFight',[next.sign,true,3,[]]));
 }finally{await game.close();rmSync(dir,{recursive:true,force:true});}
});

test('special islands enforce weekdays, shared tier cooldowns and sweep costs',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-special-')),game=new LocalGame(join(dir,'game.sqlite'),config,{fullGame:true});
 try{const [id]=await game.auth('signup',['islandcaptain','password']),s=game.full!.store;let now=Date.parse('2026-12-03T13:00:00+07:00');s.clock=()=>now;await s.mutate(id,async()=>{const player=await s.player(id);player.properties.teamExp=100000000;player.properties.sp=1000;await s.updatePlayer(id,player.properties);for(const h of await s.heroes(id)){h.level=90;h.quality=15;h.awake=1;h.skills=Array(10).fill(50);await s.saveHero(id,h);}await s.change(id,'fixture',{items:[{kind:'item',id:40010,amount:5}]});});await assert.rejects(()=>game.command(id,'BeforeSpecialFight',[55031,5,'11010,11060,11050']));now=Date.parse('2026-12-02T13:00:00+07:00');const before=await game.command(id,'BeforeSpecialFight',[55031,5,'11010,11060,11050']),reward=await game.command(id,'AfterFight',[before.sign,true,3,[]]);assert.equal(reward.stars,3);await assert.rejects(()=>game.command(id,'BeforeSpecialFight',[55032,5,'11010,11060,11050']));await assert.rejects(()=>game.command(id,'SweepSpecial',[55031,5,2]));assert.equal((await s.items(id)).find(i=>i.id===40010)?.amount,5);now+=601000;const sweep=await game.command(id,'SweepSpecial',[55031,5,1]);assert.equal(sweep.allItems.length,1);assert.equal((await s.items(id)).find(i=>i.id===40010)?.amount,4);assert.equal((await s.player(id)).properties.sp,988);const daily=(await game.command(id,'DailyInfo',[])).dailyCount;assert.equal(daily.CHAPTER_DIFFICULT_5503,2);assert.equal(daily.PLAYER_DIALY_TASK_9,2);
 }finally{await game.close();rmSync(dir,{recursive:true,force:true});}
});
