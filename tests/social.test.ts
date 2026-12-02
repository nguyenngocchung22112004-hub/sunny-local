import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {LocalGame} from '../game.ts';
const config=new URL('../assets/ConfigData-en.json',import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1');
test('social histories persist, private delivery respects blocks and shout credits cannot be reused',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-social-')),path=join(dir,'game.sqlite');let game=new LocalGame(path,config,{fullGame:true});
 try{const [a]=await game.auth('signup',['chatcaptain','password']),[b]=await game.auth('signup',['othercaptain','password']),s=game.full!.store;
  assert.equal((await game.command(a,'GetPlayerId',['Sunny Bot 01'])).playerId,10000001);
  const sent=await game.dispatch(a,'Chat',[-2,'spoofed name',b,'Hello captain',0]);assert.equal(sent.data.chat.send_to_name,(await s.player(b)).name);assert.ok(!('_push' in sent.data));assert.deepEqual(sent.pushes.map((p:any)=>p.targets),[[b]]);
  assert.equal((await game.command(b,'ChatMessage',[-2])).chats[0].msg,'Hello captain');await game.command(b,'AddBlack',[a,99999,999,'spoof']);assert.equal((await game.command(b,'BlackList',[])).blacks[0].name,(await s.player(a)).name);assert.deepEqual((await game.command(b,'ChatMessage',[-2])).chats,[]);
  await assert.rejects(()=>game.command(a,'Chat',[-2,'',b,'blocked',0]));await assert.rejects(()=>game.command(a,'Chat',[-1,'',0,'guild leak',0]));await assert.rejects(()=>game.command(a,'SendLatern',['no credit']));
  await game.command(b,'RemoveFromBlack',[a]);await s.setSystem(a,'chat-rate',{last:0});const bot=await game.dispatch(a,'Chat',[-2,'',10000030,'Ready',0]);assert.ok(bot.pushes.some((p:any)=>p.targets.includes(a)&&p.packet.data.chat.is_bot));
  await s.setSystem(a,'chat-rate',{last:0});await game.command(a,'Chat',[0,'',0,'World message',0]);
  const {gameCycle}=await import('../domain/config.ts');await s.setSystem(a,'purchased-attempts:'+gameCycle(s.clock()),{11001:1});const shout=await game.dispatch(a,'SendLatern',['Sailing']);assert.equal(shout.pushes.length,2);assert.equal(shout.pushes[0].packet.data.lantern.type,8);await assert.rejects(()=>game.command(a,'SendLatern',['Reuse']));
  await game.close();game=new LocalGame(path,config,{fullGame:true});await game.ready;assert.ok((await game.command(b,'ChatMessage',[0])).chats.some((m:any)=>m.msg==='World message'));assert.equal((await game.command(b,'ChatMessage',[-2])).chats.length,1);
 }finally{await game.close();rmSync(dir,{recursive:true,force:true});}
});

test('arena replay IDs are native numeric values and private shares grant only their recipient access',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-replay-')),game=new LocalGame(join(dir,'game.sqlite'),config,{fullGame:true});
 try{const [a]=await game.auth('signup',['replaycaptain','password']),[b]=await game.auth('signup',['replayviewer','password']),[third]=await game.auth('signup',['replayoutsider','password']),s=game.full!.store;await s.mutate(a,async()=>{const p=await s.player(a);p.properties.teamExp=1000;await s.updatePlayer(a,p.properties);});await game.command(a,'ArenaFight',[10000030]);const id=(await game.command(a,'ArenaFightHistory',[])).history[0].id;assert.equal(typeof id,'number');const replay=await game.command(a,'GetChatFightData',[id]);assert.ok(replay.history.fight_data.length>1000);await assert.rejects(()=>game.command(b,'GetChatFightData',[id]));await game.dispatch(a,'Chat',[-2,'',b,JSON.stringify({type:0,msg:'Watch this battle'}),id]);assert.equal((await game.command(b,'GetChatFightData',[id])).history.fight_data,replay.history.fight_data);await assert.rejects(()=>game.command(third,'GetChatFightData',[id]));await s.setSystem(b,'chat-rate',{last:0});await assert.rejects(()=>game.command(b,'Chat',[0,'',0,JSON.stringify({type:0,msg:'stolen'}),id]));
 }finally{await game.close();rmSync(dir,{recursive:true,force:true});}
});

test('WebSocket chat routes private packets to the authenticated recipient after the sender acknowledgement',async()=>{
 const {startServer}=await import('../server.ts'),{WebSocket}=await import('ws'),dir=mkdtempSync(join(tmpdir(),'sunny-social-wire-')),app=startServer({port:0,host:'127.0.0.1',db:join(dir,'game.sqlite'),config,fullGame:true});const sockets:any[]=[];
 try{await new Promise<void>((r,j)=>{app.server.once('listening',r);app.server.once('error',j);});const [a,ta]=await app.game.auth('signup',['socialwirea','password']),[b,tb]=await app.game.auth('signup',['socialwireb','password']);async function connect(){const ws=new WebSocket('ws://127.0.0.1:'+(app.server.address() as any).port);sockets.push(ws);await new Promise<void>((r,j)=>{ws.once('open',r);ws.once('error',j);});return ws;}function request(ws:any,cmd:string,params:any[]){return new Promise<any>((r,j)=>{const timer=setTimeout(()=>{ws.off('message',receive);j(Error('Chat wire timeout'));},5000);function receive(raw:any){const packet=JSON.parse(raw.toString());if(packet.func_name===cmd){clearTimeout(timer);ws.off('message',receive);r(packet);}}ws.on('message',receive);ws.send(JSON.stringify({func_name:cmd,params}));});}const wa=await connect(),wb=await connect();await request(wa,'Login',[a,ta]);await request(wb,'Login',[b,tb]);const incoming=new Promise<any>((r,j)=>{const timer=setTimeout(()=>j(Error('Private push timed out')),5000);wb.once('message',(raw:any)=>{clearTimeout(timer);r(JSON.parse(raw.toString()));});});const ack=await request(wa,'Chat',[-2,'',b,'Private wire message',0]),packet=await incoming;assert.equal(ack.data._push,undefined);assert.equal(packet.func_name,'Chat');assert.equal(packet.data.chat.send_to,b);assert.equal(packet.data.chat.player_id,a);assert.equal(packet.data.chat.msg,'Private wire message');
 }finally{for(const ws of sockets)ws.terminate();await app.close();rmSync(dir,{recursive:true,force:true});}
});
