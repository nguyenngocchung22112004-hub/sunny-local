import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {LocalGame} from '../game.ts';
const config=new URL('../assets/ConfigData-en.json',import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1');

test('captain milestones replace payments and persist pass benefits without duplicate grants',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-goals-')),path=join(dir,'game.sqlite');let game=new LocalGame(path,config,{fullGame:true});
 try{const [id]=await game.auth('signup',['goalscaptain','password']),s=game.full!.store;await assert.rejects(()=>game.command(id,'CreateOrder',[3101]));await assert.rejects(()=>game.command(id,'ReceiveFirstRecharge',[]));await s.mutate(id,async()=>{const player=await s.player(id);player.properties.teamExp=game.config.level.filter((r:any)=>r.level<15).reduce((n:number,r:any)=>n+r.upg_exp,0);await s.updatePlayer(id,player.properties);});
  const milestone=await game.dispatch(id,'ClaimCaptainGoal',[3101]);assert.equal(milestone.data.stone,600);assert.ok(milestone.events.some(e=>e.func_name==='PlayerAttr'&&e.data.card_time>0&&e.data.vip_lv===3));await game.command(id,'CreateOrder',[3101]);assert.equal((await s.wallet(id)).stone,600);await game.command(id,'DailyTaskAward',[0]);assert.equal((await s.wallet(id)).stone,720);await game.command(id,'DailyTaskAward',[0]);assert.equal((await s.wallet(id)).stone,720);await assert.rejects(()=>game.command(id,'ClaimCaptainGoal',[4101]));
  await game.close();game=new LocalGame(path,config,{fullGame:true});await game.ready;assert.ok((await game.command(id,'ServerInfo',[])).playerInfo.PLAYER_CARD_EXPIRE_TIME>0);assert.equal((await game.command(id,'CaptainGoals',[])).goals.find((g:any)=>g.id===3101).claimed,true);
 }finally{await game.close();rmSync(dir,{recursive:true,force:true});}
});

test('voyage event and bonus sign-in require progress and reward each receipt once',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-events-')),game=new LocalGame(join(dir,'game.sqlite'),config,{fullGame:true});
 try{const [id]=await game.auth('signup',['eventscaptain','password']),s=game.full!.store;assert.equal((await game.command(id,'GetAllEvents',[])).events[7].length,2);await assert.rejects(()=>game.command(id,'ReceivedEventAward',[7,900001]));await assert.rejects(()=>game.command(id,'SignInCharge',[1]));await game.command(id,'SignIn',[]);const before=(await s.wallet(id)).stone;const claimed=await game.command(id,'ReceivedEventAward',[7,900001]);assert.equal((await s.wallet(id)).stone,before+100);assert.deepEqual(await game.command(id,'ReceivedEventAward',[7,900001]),claimed);assert.equal((await s.wallet(id)).stone,before+100);const bonus=await game.command(id,'SignInCharge',[1]);assert.deepEqual(await game.command(id,'SignInCharge',[1]),bonus);assert.equal((await game.command(id,'SignInInfo',[])).charge_fetch_count.length,1);await assert.rejects(()=>game.command(id,'SignInCharge',[2]));assert.equal((await game.command(id,'GetAllEventsProcess',[])).process_list.find((e:any)=>e.event_id===900001).has_received,1);
 }finally{await game.close();rmSync(dir,{recursive:true,force:true});}
});

test('stamina rewards follow three Vietnam windows and reject out-of-window and duplicate grants',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-stamina-')),game=new LocalGame(join(dir,'game.sqlite'),config,{fullGame:true});
 try{const [id]=await game.auth('signup',['staminacaptain','password']),s=game.full!.store;let now=Date.parse('2026-12-02T11:59:00+07:00');s.clock=()=>now;await assert.rejects(()=>game.command(id,'DailyTaskAward',[12]));let sp=(await s.player(id)).properties.sp;for(const [hour,amount] of [[12,120],[18,60],[21,60]]){now=Date.parse('2026-12-02T'+hour+':00:00+07:00');await game.command(id,'DailyTaskAward',[12]);sp+=amount;assert.equal((await s.player(id)).properties.sp,sp);await game.command(id,'DailyTaskAward',[12]);assert.equal((await s.player(id)).properties.sp,sp);}
 }finally{await game.close();rmSync(dir,{recursive:true,force:true});}
});
