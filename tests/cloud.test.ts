import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {LocalGame} from '../game.ts';
import {startServer} from '../server.ts';
import {WebSocket} from 'ws';
const config=join(dirname(fileURLToPath(import.meta.url)),'../assets/ConfigData-en.json');
const remote=process.env.TEST_DATABASE_URL;

for(const kind of ['sqlite',...(remote?['postgres']:[])])test(kind+': auth, concurrent upgrades, receipts and restart persistence',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-test-')),path=kind==='postgres'?remote!:join(dir,'game.sqlite');let game=new LocalGame(path,config);
 const name='p'+Date.now()+Math.floor(Math.random()*10000);
 try{
 const [id,token]=await game.auth('signup',[name,'password']);assert.equal(await game.identify(id,token),id);
 await assert.rejects(()=>game.auth('signin',[name,'wrong']));const [other]=await game.auth('signup',[name+'b','password']);await assert.rejects(()=>game.identify(other,token));
 await assert.rejects(()=>game.command(id,'BeforeFight',[50012,1,'11010,11060,11050']));await assert.rejects(()=>game.command(id,'LocalLineup',[[99999]]));await assert.rejects(()=>game.command(id,'LocalLineup',[[11010,11010]]));
 await game.command(id,'LocalLineup',[[11010,11060]]);
 await Promise.all([game.command(id,'LocalUpgrade',[11010]),game.command(id,'LocalUpgrade',[11010])]);
 let state=await game.view(id);assert.equal(state.heroes[0].level,3);assert.equal(state.gold,2700);
 let gold=state.gold;
 for(let chapter=50011;chapter<=50015;chapter++){
 const b=await game.command(id,'BeforeFight',[chapter,1,'11010,11060']);await assert.rejects(()=>game.command(other,'AfterFight',[b.sign,true,3]));
 const [r,duplicate]=await Promise.all([game.command(id,'AfterFight',[b.sign,true,3]),game.command(id,'AfterFight',[b.sign,true,3])]);
 gold+=r.gold;assert.deepEqual(duplicate,r);assert.equal((await game.view(id)).gold,gold);
 }
 const loss=await game.command(id,'BeforeFight',[50011,1,'11010,11060']);await assert.rejects(()=>game.command(id,'AfterFight',[loss.sign,false,3]));await game.command(id,'AfterFight',[loss.sign,false,0]);assert.equal((await game.view(id)).gold,gold);
 const open=await game.command(id,'BeforeFight',[50011,1,'11010,11060']);await game.close();game=new LocalGame(path,config);state=await game.view(id);assert.equal(state.gold,gold);assert.equal(Object.keys(state.stars).length,5);
 if(kind==='postgres'){const r=await game.command(id,'AfterFight',[open.sign,true,3]);assert.equal((await game.view(id)).gold,gold+r.gold);}
 else await assert.rejects(()=>game.command(id,'AfterFight',[open.sign,true,3]));
 await game.command(id,'LocalCancel',[]);await assert.rejects(()=>game.command(id,'Unknown',[]));
 }finally{await game.close();rmSync(dir,{recursive:true,force:true});}
});

for(const kind of ['sqlite',...(remote?['postgres']:[])])test(kind+' HTTP and WebSocket: disconnect then reconnect settles the same fight exactly once',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-wire-')),app=startServer({port:0,host:'127.0.0.1',db:kind==='postgres'?remote:join(dir,'game.sqlite'),config});let ws:any;
 try{
 await new Promise<void>((r,j)=>{app.server.once('listening',r);app.server.once('error',j);});const port=(app.server.address() as any).port,base='http://127.0.0.1:'+port;
 assert.equal((await(await fetch(base+'/health')).json() as any).storage,kind);
 const session=await(await fetch(base+'/auth?api=signup',{method:'POST',body:JSON.stringify(['wire'+Date.now(),'password'])})).json() as any;
 async function connect(){ws=new WebSocket('ws://127.0.0.1:'+port);await new Promise<void>((r,j)=>{ws.once('open',r);ws.once('error',j);});}
 async function request(cmd:string,params:any[]){const got=new Promise<any>(r=>ws.once('message',(b:any)=>r(JSON.parse(b.toString()))));ws.send(JSON.stringify({func_name:cmd,params}));return got;}
 await connect();assert.ok((await request('LocalState',[])).error);assert.ok((await request('Login',session)).data.local);
 const b=(await request('BeforeFight',[50011,1,'11010,11060,11050'])).data;
 await new Promise<void>(r=>{ws.once('close',r);ws.close();});await connect();await request('Login',session);
 const reward=await request('AfterFight',[b.sign,true,3]);assert.equal(reward.data.gold,500);assert.deepEqual(await request('AfterFight',[b.sign,true,3]),reward);assert.equal((await request('LocalState',[])).data.gold,3500);
 assert.ok((await request('Unimplemented',[])).error);
 }finally{if(ws)ws.terminate();await app.close();rmSync(dir,{recursive:true,force:true});}
});
