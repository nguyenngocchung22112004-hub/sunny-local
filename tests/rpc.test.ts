import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {startServer} from '../server.ts';

test('HTTP command transport authenticates every call, preserves event order and routes private pushes without leaking saves',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-rpc-')),app=startServer({port:0,host:'127.0.0.1',db:join(dir,'qa.sqlite'),fullGame:true});
 try{await once(app.server,'listening');const base='http://127.0.0.1:'+app.server.address().port;
  const signup=async(name:string)=>{const r=await fetch(base+'/auth?api=signup',{method:'POST',body:JSON.stringify([name,'qa-password'])});return r.json();};const a=await signup('rpccaptain'),b=await signup('rpcother');
  const rpc=async(session:any,func_name:string,params:any[]=[])=>{const response=await fetch(base+'/rpc',{method:'POST',body:JSON.stringify({session,packet:{func_name,params}})});assert.equal(response.status,200);return (await response.json()).packets;};
  const login=await rpc(a,'Login',b);assert.equal(login.at(-1).data.fullGame,true);assert.equal(login.at(-1).func_name,'Login');await rpc(b,'Login');
  const bad=await rpc([a[0],'invalid-session'],'BagInfo');assert.ok(bad[0].error);assert.ok(!bad[0].data);
  const batch=async(packets:any[])=>{const r=await fetch(base+'/rpc',{method:'POST',body:JSON.stringify({session:a,packets})});return {headers:r.headers,body:await r.json()};};
  const reads=await batch([{func_name:'GetHeros',params:[]},{func_name:'DailyInfo',params:[]}]);assert.deepEqual(reads.body.packets.map((p:any)=>p.func_name),['GetHeros','DailyInfo']);assert.ok(reads.headers.get('server-timing'));assert.ok(reads.body.packets.every((p:any)=>!p.error));
  const rejected=await batch([{func_name:'UseGiftBagCode',params:['SUNNYLOCAL']},{func_name:'GetHeros',params:[]}]);assert.ok(rejected.body.packets.every((p:any)=>p.error));
  const before=(await rpc(a,'PlayerInfo')).at(-1).data.player_attr;const reward=await rpc(a,'UseGiftBagCode',['SUNNYLOCAL']);assert.ok(reward.findIndex((p:any)=>p.func_name==='PlayerAttr')<reward.length-1);assert.equal(reward.at(-1).func_name,'UseGiftBagCode');const after=(await rpc(a,'PlayerInfo')).at(-1).data.player_attr;assert.ok(after.stone>before.stone);await rpc(a,'UseGiftBagCode',['SUNNYLOCAL']);assert.deepEqual((await rpc(a,'PlayerInfo')).at(-1).data.player_attr,after);
  await rpc(a,'Chat',[-2,'spoof',b[0],'Private HTTPS message',0]);const inbox=await rpc(b,'Time');assert.ok(inbox.some((p:any)=>p.func_name==='Chat'&&p.data.chat.msg==='Private HTTPS message'));assert.ok(!(await rpc(b,'Time')).some((p:any)=>p.func_name==='Chat'));const own=(await rpc(a,'PlayerInfo')).at(-1).data;assert.equal(own.player.id,a[0]);assert.equal(own.player_attr.team_name,'rpccaptain');
 }finally{await app.close();rmSync(dir,{recursive:true,force:true});}
});

if(process.env.TEST_DATABASE_URL)test('HTTP singleton read batches avoid transactions while preserving auth and Bootstrap wire',async()=>{const app=startServer({port:0,host:'127.0.0.1',db:process.env.TEST_DATABASE_URL!,fullGame:true});try{await once(app.server,'listening');const base='http://127.0.0.1:'+app.server.address().port,session=await(await fetch(base+'/auth?api=signup',{method:'POST',body:JSON.stringify(['httpsingle'+Date.now(),'qa-password'])})).json();for(const command of ['DailyInfo','GetHeros','PlayerInfo','ServerInfo','Bootstrap']){const r=await fetch(base+'/rpc',{method:'POST',body:JSON.stringify({session,packets:[{func_name:command,params:[]}]})}),data=await r.json();assert.ok(!data.packets.at(-1).error,command);assert.match(r.headers.get('server-timing')||'',/auth;dur=/);assert.match(r.headers.get('server-timing')||'',/queries;desc="1"/,command);}}finally{await app.close();}});

test('maintenance mode keeps health checks live but blocks HTTP auth/RPC while preventing account creation',async()=>{const dir=mkdtempSync(join(tmpdir(),'sunny-maintenance-')),app=startServer({port:0,host:'127.0.0.1',db:join(dir,'qa.sqlite'),fullGame:true,maintenance:true});try{await once(app.server,'listening');const base='http://127.0.0.1:'+app.server.address().port,r=await fetch(base+'/health');assert.equal(r.status,200);assert.equal((await r.json()).maintenance,true);for(const path of ['/auth?api=signup','/rpc']){const response=await fetch(base+path,{method:'POST',body:JSON.stringify(['maintenanceuser','qa-password'])});assert.equal(response.status,503);}assert.equal(Number((await app.game.db.get('SELECT COUNT(*) AS n FROM accounts')).n),0);}finally{await app.close();rmSync(dir,{recursive:true,force:true});}});
