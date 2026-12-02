import {startServer} from '../server.ts';
import {resolve} from 'node:path';
const app=startServer({port:8788,host:'127.0.0.1',db:resolve('../../work/original-preview.sqlite'),fullGame:true});
app.wss.on('connection',ws=>{ws.on('message',raw=>{try{const packet=JSON.parse(raw.toString());if(packet.func_name!=='Time')console.log('QA receive',packet.func_name,raw.toString().length);if(packet.func_name==='AfterFight'){const controls=JSON.parse(packet.params[3]);console.log('QA controls',JSON.stringify({keys:Object.keys(controls),waves:controls.skillCastLists?.map((list:any[])=>({length:list?.length,first:list?.slice(0,2)}))}));}}catch{console.log('QA malformed message');}});ws.on('close',code=>console.log('QA socket closed',code));ws.on('error',(error:any)=>console.log('QA socket error',error.code));});
await app.game.ready;
let account=await app.game.db.get('SELECT id FROM accounts WHERE name=?','previewcaptain');
if(!account){const [id]=await app.game.auth('signup',['previewcaptain','previewtest']);account={id};await app.game.full!.store.mutate(id,async()=>{const s=app.game.full!.store,p=await s.player(id);p.properties.guide=12;p.properties.teamExp=1000;await s.updatePlayer(id,p.properties);await s.change(id,'android-qa-fixture',{wallet:{gold:1000000,stone:10000}});});}
console.log('Android QA server ready on loopback:8788');
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>app.close().then(()=>process.exit(0)));
