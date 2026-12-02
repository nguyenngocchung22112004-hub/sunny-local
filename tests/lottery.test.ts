import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {LocalGame} from '../game.ts';
const config=new URL('../assets/ConfigData-en.json',import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1');
test('wheel costs and limits are atomic, persistent and reset at the Vietnam day boundary',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-wheel-')),path=join(dir,'game.sqlite');let game=new LocalGame(path,config,{fullGame:true}),now=Date.parse('2026-12-02T04:59:00+07:00');
 try{const [id]=await game.auth('signup',['wheelcaptain','password']);let s=game.full!.store;s.clock=()=>now;await assert.rejects(()=>game.command(id,'Lucky',[901101,1]));await s.mutate(id,async()=>{const p=await s.player(id);p.properties.teamExp=10000000;await s.updatePlayer(id,p.properties);await s.change(id,'fixture',{wallet:{gold:1000000,stone:10000},items:[{kind:'item',id:40010,amount:1}]});});const info=await game.command(id,'LuckyInfo',[]);assert.equal(info.items[901101].filter((r:any)=>r.lucky_type===1).length,12);const original=await s.wallet(id);await assert.rejects(()=>game.command(id,'Lucky',[901103,1]));assert.deepEqual(await s.wallet(id),original);const item=await game.command(id,'Lucky',[901101,3]);assert.ok(info.items[901101].some((r:any)=>r.seq===item.log.seq));await assert.rejects(()=>game.command(id,'Lucky',[901101,3]));assert.equal((await game.command(id,'PlayerLuckyInfo',[901101])).item,1);
  await Promise.all(Array.from({length:10},()=>game.command(id,'Lucky',[901101,1])));await assert.rejects(()=>game.command(id,'Lucky',[901101,1]));assert.equal((await game.command(id,'PlayerLuckyInfo',[901101])).gold,10);await game.command(id,'CsLucky',[901103]);assert.equal((await game.command(id,'CsLuckRank',[901103])).rank[0].luck_point,10);assert.equal((await game.command(id,'CsLuckyLogs',[901103])).logs.length,1);
  await game.close();game=new LocalGame(path,config,{fullGame:true});await game.ready;s=game.full!.store;s.clock=()=>now;assert.equal((await game.command(id,'PlayerLuckyInfo',[901101])).gold,10);now+=60000;assert.equal((await game.command(id,'PlayerLuckyInfo',[901101])).gold,0);await game.command(id,'Lucky',[901101,1]);assert.equal((await game.command(id,'PlayerLuckyInfo',[901101])).gold,1);assert.equal((await game.command(id,'LuckyLogs',[901101])).logs.length,12);
 }finally{await game.close();rmSync(dir,{recursive:true,force:true});}
});
