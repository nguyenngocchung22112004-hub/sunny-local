import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Script,createContext} from 'node:vm';
import {LocalGame} from '../game.ts';
import {createCombatContext} from '../domain/combat.ts';
import {startServer} from '../server.ts';
import {WebSocket} from 'ws';
const config=new URL('../assets/ConfigData-en.json',import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1');

test('APK coalesces identical in-flight reads and batches only read commands while writes remain distinct',()=>{
 const timers:any[]=[],bodies:any[]=[],context:any=createContext({setTimeout:(fn:any)=>{timers.push(fn);return timers.length;},clearTimeout:()=>{},cc:{loader:{getXMLHttpRequest:()=>({open:()=>{},setRequestHeader:()=>{},send:(text:string)=>bodies.push(JSON.parse(text)),abort:()=>{}})}}});new Script(readFileSync(new URL('../client/Original.js',import.meta.url),'utf8')).runInContext(context);const client=context.SunnyOriginal,socket=client.secureTransport();timers.shift()();socket.send(JSON.stringify({func_name:'DailyInfo',params:[]}));socket.send(JSON.stringify({func_name:'GetHeros',params:[]}));socket.send(JSON.stringify({func_name:'Set',params:['a',1]}));assert.equal(bodies.length,1);assert.equal(bodies[0].packet.func_name,'Set');timers.shift()();assert.deepEqual(bodies[1].packets.map((p:any)=>p.func_name),['DailyInfo','GetHeros']);let sends=0;client.sendNext=()=>sends++;client.request('DailyInfo',[],()=>{});client.request('DailyInfo',[],()=>{});assert.equal(client.pending.DailyInfo.length,1);assert.equal(client.pending.DailyInfo[0].callbacks.length,2);client.request('BuyGoods2',[1001]);client.request('BuyGoods2',[1001]);assert.equal(client.pending.BuyGoods2.length,2);assert.equal(sends,2);
});

test('APK transport packs replay controls without dropping action order or zero timepoints',()=>{const context:any=createContext({});new Script(readFileSync(new URL('../client/Original.js',import.meta.url),'utf8')).runInContext(context);const input=JSON.stringify({skillCastLists:[[{type:2,unit_id:1,timepoint:0},{type:1,unit_id:1,timepoint:16}],[]],WINSIZE:{width:1136,height:640}}),packed=context.SunnyOriginal.packControls(input);assert.deepEqual(JSON.parse(packed),{skillCastLists:[[[2,1,0],[1,1,16]],[]]});assert.ok(packed.length<input.length);assert.equal(context.SunnyOriginal.packControls(packed),packed);assert.deepEqual(JSON.parse(context.SunnyOriginal.packControls(JSON.stringify({skillCastList:[{type:2,unit_id:5,timepoint:32}]}))),{skillCastLists:[[[2,5,32]]]});});

test('server hero and guide responses are consumed by the recovered original client code',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-original-')),game=new LocalGame(join(dir,'game.sqlite'),config,{fullGame:true});
 try{
  const [id]=await game.auth('signup',['originalcaptain','password']),wire=(await game.command(id,'GetHeros',[])).heros[11010],context:any=createCombatContext(game.config,{wire});
  new Script("var hero=new Hero(Config.hero[wire.hero_id]);hero.initUpdate(wire);hero.status=Hero.HERO_HAD;var unit=new BattleUnit(hero,hero.maxhp,0);output={hp:unit.getMaxHp(),attack:unit.physicDmg,level:unit.hero.level,skills:unit.hero.getSkills().filter(function(s){return s.status===0;}).map(function(s){return s.id;})};").runInContext(context);
  assert.equal(context.output.hp,wire.hp);assert.equal(context.output.attack,wire.atk);assert.equal(context.output.level,wire.lv);assert.ok(context.output.skills.includes(21011));assert.ok(context.output.hp>0);
  const listeners=new Map<string,any[]>(),queue:Promise<any>[]=[],bus={addListener:(cmd:string,fn:any,owner:any)=>listeners.set(cmd,[...(listeners.get(cmd)||[]),{fn,owner}]),removeListenerByDelgate:(owner:any,cmd:string)=>listeners.set(cmd,(listeners.get(cmd)||[]).filter(x=>x.owner!==owner)),dispatchEvent:(cmd:string,data:any)=>{for(const {fn,owner} of [...listeners.get(cmd)||[]])fn.call(owner,cmd,data);}};
  context.pkgReader={getPkgError:(packet:any)=>packet.error?.code||0};context.EventDispatcher={shared:()=>bus};context.SVRCMD={GetLastGuide:'GetLastGuide',SetLastGuide:'SetLastGuide',Get:'Get',Set:'Set'};context.Netty={shared:()=>({sendPackage:(cmd:string,p:any[])=>queue.push(game.command(id,cmd,p).then(data=>bus.dispatchEvent(cmd,{data})))})};
  const source=JSON.parse(readFileSync(new URL('../assets/engine.json',import.meta.url),'utf8')).contracts.find((s:any)=>s.file==='modules/guide/GameGuide.js');new Script(source.source,{filename:source.file}).runInContext(context);
  new Script('gameGuide.getGuideStep(function(step){output=step;});').runInContext(context);await Promise.all(queue.splice(0));assert.equal(context.output,0);
  new Script('gameGuide.setGuideStep(7);').runInContext(context);await Promise.all(queue.splice(0));assert.equal(context.GameGuideStep,7);
  new Script('gameGuide.getGuideStep(function(step){output=step;});').runInContext(context);await Promise.all(queue.splice(0));assert.equal(context.output,7);
 }finally{await game.close();rmSync(dir,{recursive:true,force:true});}
});

test('original protocol over HTTP/WebSocket delivers state updates before command acknowledgements',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-original-wire-')),app=startServer({port:0,host:'127.0.0.1',db:join(dir,'game.sqlite'),config,fullGame:true});let ws:WebSocket|undefined;
 try{
  await new Promise<void>((resolve,reject)=>{app.server.once('listening',resolve);app.server.once('error',reject);});const port=(app.server.address() as any).port;
  const session=await(await fetch('http://127.0.0.1:'+port+'/auth?api=signup',{method:'POST',body:JSON.stringify(['originalwire','password'])})).json();
  ws=new WebSocket('ws://127.0.0.1:'+port);await new Promise<void>((resolve,reject)=>{ws!.once('open',resolve);ws!.once('error',reject);});
  const packets:any[]=[];
  function request(cmd:string,params:any[]){return new Promise<any>((resolve,reject)=>{const timeout=setTimeout(()=>{ws!.off('message',receive);reject(Error('Timed out: '+cmd));},10000);function receive(raw:any){const packet=JSON.parse(raw.toString());packets.push(packet);if(packet.func_name===cmd){clearTimeout(timeout);ws!.off('message',receive);resolve(packet);}}ws!.on('message',receive);ws!.send(JSON.stringify({func_name:cmd,params}));});}
  await request('Login',session as any[]);
  for(const cmd of ['PlayerInfo','BagInfo','GetSecrets','ChapterInfo','GetHeros','BeastInfo','GetLastGuide'])assert.ok((await request(cmd,[])).data);
  assert.equal((await request('GMAddItem',[10010,999999])).error.code,400);
  packets.length=0;const battle=await request('BeforeFight',[50011,1,'11010,11060,11050']);assert.ok(battle.data.sign);assert.equal(packets[0].func_name,'PlayerAttr');assert.equal(packets.at(-1).func_name,'BeforeFight');
  const controls=JSON.stringify({skillCastLists:[Array.from({length:10000},()=>[2,1,0]),[],[]]});assert.ok(controls.length>65536);
  const settled=await request('AfterFight',[battle.data.sign,true,3,controls]);assert.equal(settled.data.gold,500);assert.deepEqual((await request('AfterFight',[battle.data.sign,true,3,controls])).data,settled.data);assert.equal((await app.game.full!.store.wallet(Number(session[0]))).gold,4500);
 }finally{ws?.terminate();await app.close();rmSync(dir,{recursive:true,force:true});}
});

test('native expedition settlement includes current controls before the original UI archives its wave',()=>{
 const source=readFileSync(new URL('../client/Original.js',import.meta.url),'utf8'),body=source.match(/Netty\.shared\(\)\.sendPackage=function\(cmd,params\)\{([\s\S]*?)\n   \};/)![1];let sent:any;
 const context:any=createContext({cc:{director:{getRunningScene:()=>({layer:{collectFightDatas:()=>JSON.stringify({skillCastLists:[]}),bmList:[{signCode:'battle',skillCastList:[{type:2,unit_id:1,timepoint:0}]}]}})}}});new Script(source).runInContext(context);context.SunnyOriginal.request=(cmd:any,params:any)=>sent={cmd,params};new Script('var send=function(cmd,params){'+body+'};send("AfterNinjaFight",["battle",1,{},{},{}]);').runInContext(context);assert.equal(sent.params.length,6);assert.deepEqual(JSON.parse(sent.params[5]),{skillCastLists:[[[2,1,0]]]});
});

test('APK Bootstrap cache is one-shot, invalidates in-flight reads on writes, and falls back when unsupported',()=>{const timers:any[]=[],ctx:any=createContext({setTimeout:(fn:any)=>timers.push(fn),clearTimeout:()=>{}});new Script(readFileSync(new URL('../client/Original.js',import.meta.url),'utf8')).runInContext(ctx);const c=ctx.SunnyOriginal;let sent=0,delivered=0,called=0;c.sendNext=()=>sent++;c.deliver=()=>delivered++;c.installBootstrap({packets:[{func_name:'Get',params:['releaseSkill'],data:{value:1}}]});c.request('Get',['releaseSkill'],()=>called++);assert.equal(sent,0);timers.shift()();assert.equal(called,1);assert.equal(delivered,1);c.request('Get',['releaseSkill']);assert.equal(sent,1);c.pending={};c.installBootstrap({packets:[{func_name:'DailyInfo',params:[],data:{dailyCount:{}}}]});c.request('DailyInfo',[],()=>called++);c.request('Set',['a',1]);timers.shift()();assert.equal(delivered,1);assert.equal(called,1);assert.ok(c.pending.DailyInfo);let callback:any,done=0;c.request=(_cmd:any,_p:any,cb:any)=>callback=cb;c.prefetchBootstrap(()=>done++);c.clearBootstrap();callback(null,{packets:[{func_name:'BagInfo',params:[],data:{items:{}}}]});assert.equal(Object.keys(c.bootstrapCache).length,0);assert.equal(done,1);c.prefetchBootstrap(()=>done++);callback('Unsupported');assert.equal(Object.keys(c.bootstrapCache).length,0);assert.equal(done,2);});
test('APK optimistic signin retries only transport failures and never retries signup or bad credentials',()=>{const ctx:any=createContext({});new Script(readFileSync(new URL('../client/Original.js',import.meta.url),'utf8')).runInContext(ctx);const c=ctx.SunnyOriginal;let calls=0,wakes=0,result:any;c.wake=(cb:any)=>{wakes++;cb();};c.http=(_api:any,_args:any,cb:any)=>{calls++;if(calls===1)cb('network',null,true);else cb(null,[1,'session']);};c.authenticate('signin',[],(e:any,d:any)=>result=[e,d]);assert.equal(calls,2);assert.equal(wakes,1);assert.equal(result[0],null);calls=0;wakes=0;c.http=(_a:any,_p:any,cb:any)=>{calls++;cb('bad password',null,false);};c.authenticate('signin',[],()=>{});assert.equal(calls,1);assert.equal(wakes,0);c.http=(_a:any,_p:any,cb:any)=>{calls++;cb('network',null,true);};c.authenticate('signup',[],()=>{});assert.equal(calls,2);assert.equal(wakes,0);});
