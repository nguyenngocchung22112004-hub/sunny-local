import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { LocalGame, GameError } from './game.ts';
import {maybeRunScheduledJobs} from './domain/jobs.ts';
import {commandPolicy} from './domain/command-policy.ts';
import {DomainError} from './domain/errors.ts';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { networkInterfaces } from 'node:os';

export function startServer(options:any={}) {
  const root=dirname(fileURLToPath(import.meta.url));
  const maintenance=options.maintenance??process.env.MAINTENANCE_MODE==='true';
  const port=options.port??Number(process.env.PORT||8787);
  if(process.env.RENDER&&!process.env.DATABASE_URL&&!options.db)throw Error('DATABASE_URL is required on Render');
  const game=new LocalGame(options.db??process.env.DATABASE_URL??join(root,'data','sunny.sqlite'),options.config??join(root,'assets','ConfigData-en.json'),{fullGame:options.fullGame,schema:options.schema});
  const publicUrl=options.publicUrl||process.env.PUBLIC_URL||process.env.RENDER_EXTERNAL_URL,pathPrefix=options.pathPrefix||'';
  const updateMessage='Vui lòng cài APK 0.5.0 do chủ server cung cấp.';
  const requiresUpdate=(build:any)=>!!game.config.__sunnyWhoWho&&(!Number.isInteger(build)||build<7);
  const attempts=new Map<string,{count:number,until:number}>();
  const connected=new Map<any,number>();
  const httpClients=new Map<number,{seen:number,packets:any[]}>(),rpcRate=new Map<number,{count:number,until:number}>();
  function publish(pushes:any[]=[]){const now=Date.now();for(const [id,client] of httpClients)if(now-client.seen>300000)httpClients.delete(id);for(const push of pushes){for(const [socket,id] of connected)if(socket.readyState===1&&push.targets.includes(id))socket.send(JSON.stringify(push.packet));for(const id of push.targets){const client=httpClients.get(id);if(client){client.packets.push(push.packet);if(client.packets.length>100)client.packets.shift();}}}}
  const log=(s:string)=>console.log(s);
  function timing(cmd:string,result:any,res?:any){const m=result.metrics;if(!m)return;if(res)res.setHeader('Server-Timing',`auth;dur=${m.authMs||0}, app;dur=${m.totalMs}, queue;dur=${m.queueMs}, db;dur=${m.dbMs}, queries;desc="${m.queries}", combat;dur=${m.combatMs||0}, setup;dur=${m.combatSetupMs||0}, simulation;dur=${m.combatRunMs||0}`);if(process.env.PERF_LOG==='true'||m.totalMs>=1000)console.log('PERF '+JSON.stringify({command:cmd,...m}));}
  const jobsTimer=setInterval(()=>{if(maintenance)return;game.ready.then(()=>game.full&&maybeRunScheduledJobs(game.full)).catch(()=>console.error('Scheduled job retry pending'));},30000);jobsTimer.unref();
  const server=createServer(async(req,res)=>{
    const json=(value:any,status=200)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(value));};
    try{
      await game.ready;
      const url=new URL(req.url||'/', 'http://localhost');
      if(req.method==='GET'&&url.pathname==='/health'){await game.db.get('SELECT 1 AS ok');return json({ok:true,game:'Sunny Local',minClientBuild:game.config.__sunnyWhoWho?7:0,version:game.config.__sunnyWhoWho?'0.5.0':game.full?(game.config.__sunnyContent==='2023'?'0.4.0':'0.3.0'):'0.2.0',storage:game.db.kind,protocol:game.full?'original-rebuilt':'local-v2',content:game.config.__sunnyContent||'2021',maintenance,revision:process.env.RENDER_GIT_COMMIT?.slice(0,7)});}
      if(maintenance)return json({err_code:503,err_msg:'Server is in maintenance. Please try again shortly.'},503);
      if(req.method==='GET'&&url.pathname==='/static/clientConfigData.json')return json({local:true,language_list:['en','vn'],package_sdk:{'com.sunny.local':'local'},version:game.full?(game.config.__sunnyContent==='2023'?'0.4.0':'0.3.0'):'0.2.0'});
      if(req.method==='GET'&&url.pathname==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end('<meta name="viewport" content="width=device-width"><title>Sunny Local</title><h1>Sunny Local đang chạy</h1><p>Nhập địa chỉ trang này trong ứng dụng Sunny Local trên điện thoại.</p><p>Server cá nhân Sunny Rebirth. Dùng APK giao diện gốc phiên bản 0.3.0 để đăng nhập.</p>');return;}
      if(req.method==='POST'&&url.pathname==='/rpc'){
        let body='',size=0;for await(const chunk of req){size+=chunk.length;if(size>2097152){json({error:'Request too large'},413);req.destroy();return;}body+=chunk.toString('utf8');}
        const message=JSON.parse(body),batch=Array.isArray(message.packets),packets=batch?message.packets:[message.packet];let cmd=typeof packets[0]?.func_name==='string'?packets[0].func_name:'';
        try{if(requiresUpdate(message.clientBuild))throw new DomainError(updateMessage,400);if(!Array.isArray(message.session)||!packets.length||packets.length>16||packets.some((p:any)=>typeof p?.func_name!=='string'||!Array.isArray(p?.params))||batch&&packets.some((p:any)=>!commandPolicy(p.func_name).readOnly))throw new GameError('Malformed command or unsafe read batch');const authStart=performance.now(),id=await game.identify(message.session[0],message.session[1]),authMs=Math.round(performance.now()-authStart),now=Date.now();for(const [key,bucket] of rpcRate)if(bucket.until<now)rpcRate.delete(key);let rate=rpcRate.get(id);if(!rate){rate={count:0,until:now+30000};rpcRate.set(id,rate);}rate.count+=packets.length;if(rate.count>120)throw new GameError('Too many requests. Wait thirty seconds.');
          let client=httpClients.get(id);if(!client){if(httpClients.size>=200)httpClients.delete(httpClients.keys().next().value!);client={seen:now,packets:[]};httpClients.set(id,client);}client.seen=now;const waiting=client.packets.splice(0),responses:any[]=[];
          const dispatch=async()=>{for(const packet of packets){cmd=packet.func_name;try{const result=await game.dispatch(id,cmd,cmd==='Login'?message.session:packet.params);result.metrics.authMs=authMs;publish(result.pushes);responses.push(...result.events,{func_name:cmd,data:result.data});if(!batch||packets.length===1)timing(cmd,result,res);}catch(e:any){responses.push({func_name:cmd,error:{code:e instanceof DomainError?e.code:-1,msg:e instanceof GameError||e instanceof DomainError?e.message:'Invalid request or server unavailable'}});}}};
          if(batch&&packets.length>1){const measured=await game.db.measure(()=>game.db.read(dispatch));timing(packets.map((p:any)=>p.func_name).join(','),{metrics:{...measured.metrics,authMs}},res);}else await dispatch();return json({packets:[...waiting,...responses]});
        }catch(e:any){return json({packets:packets.filter((p:any)=>p?.func_name).map((p:any)=>({func_name:p.func_name,error:{code:e instanceof DomainError?e.code:-1,msg:e instanceof GameError||e instanceof DomainError?e.message:'Invalid request or server unavailable'}}))});}
      }
      if(req.method!=='POST'||url.pathname!=='/auth')return json({error:'Not found'},404);
      const ip=req.socket.remoteAddress||'unknown',now=Date.now();
      for(const [key,value] of attempts)if(value.until<now)attempts.delete(key);
      let bucket=attempts.get(ip);if(!bucket){bucket={count:0,until:now+60000};attempts.set(ip,bucket);}
      if(++bucket.count>30)return json({err_code:429,err_msg:'Too many attempts. Wait one minute.'},429);
      let body='',size=0;for await(const chunk of req){size+=chunk.length;if(size>4096){json({err_code:400,err_msg:'Request too large'},413);req.destroy();return;}body+=chunk.toString('utf8');}
      const args=JSON.parse(body),api=url.searchParams.get('api')||'';
      if(requiresUpdate(Array.isArray(args)?args.at(-1)?.clientBuild:undefined))return json({err_code:426,err_msg:updateMessage});
      if(Array.isArray(args)&&args.at(-1)?.clientBuild!==undefined)args.pop();
      if(api==='get_server_list'){if(!Array.isArray(args))throw new GameError('Expected params');await game.identify(args[0],args[1]);return json([{id:1,name:'Sunny Local',serverip:publicUrl||('http://'+(req.headers.host||'127.0.0.1:'+port)+pathPrefix),status:1}]);}
      json(await game.auth(api,args));
    }catch(e:any){json({err_code:e instanceof DomainError?e.code:400,err_msg:e instanceof GameError||e instanceof DomainError?e.message:e instanceof SyntaxError?'Invalid JSON':'Server temporarily unavailable'},req.url==='/health'?503:200);}
  });
  const wss=new WebSocketServer({server,maxPayload:2097152,verifyClient:(_info,done)=>done(!maintenance,503,'Maintenance')});
  wss.on('connection',ws=>{
    let account:number|null=null,chain=Promise.resolve(),alive=true,count=0;
    ws.on('pong',()=>alive=true);
    const heartbeat=setInterval(()=>{if(!alive){ws.terminate();return;}alive=false;count=0;ws.ping();},30000);
    ws.on('message',(raw,binary)=>{if(++count>120){ws.close(1008,'Too many requests');return;}chain=chain.then(async()=>{let cmd='';try{
      if(binary)throw Error('Text JSON required');const msg=JSON.parse(raw.toString());cmd=msg.func_name;if(typeof cmd!=='string'||!Array.isArray(msg.params))throw Error('Malformed command');
      if(cmd==='Login'){if(requiresUpdate(msg.params.at(-1)?.clientBuild))throw new DomainError(updateMessage,400);if(msg.params.at(-1)?.clientBuild!==undefined)msg.params.pop();const identified=await game.identify(msg.params[0],msg.params[1]);if(account&&account!==identified)throw new GameError('Reconnect to switch account');account=identified;connected.set(ws,identified);}else if(!account)throw new GameError('Login required');
      const result=await game.dispatch(account!,cmd,msg.params);timing(cmd,result);
      if(ws.readyState===1){for(const event of result.events)ws.send(JSON.stringify(event));ws.send(JSON.stringify({func_name:cmd,data:result.data}));}
      publish(result.pushes);
    }catch(e:any){if(ws.readyState===1)ws.send(JSON.stringify({func_name:cmd,error:{code:e instanceof DomainError?e.code:-1,msg:e instanceof GameError||e instanceof DomainError?e.message:'Invalid request or server unavailable'}}));}});});
    ws.on('error',()=>{});
    ws.on('close',()=>{clearInterval(heartbeat);connected.delete(ws);});
  });
  game.ready.then(()=>{if(options.listen===false)return;server.listen(port,options.host??'0.0.0.0',()=>{
    console.log('\nSUNNY LOCAL 0.3.0 — '+game.db.kind+'\nĐịa chỉ nhập trên điện thoại:');
    if(publicUrl)console.log(publicUrl);
    for(const group of Object.values(networkInterfaces()))for(const n of group||[])if(n.family==='IPv4'&&!n.internal)console.log('  http://'+n.address+':'+(server.address() as any).port);
    log('Server listening '+(server.address() as any).port);
  });}).catch(e=>{console.error('Database initialization failed',e.code||e.name);server.emit('error',new Error('Database initialization failed'));});
  return {server,wss,game,close:()=>new Promise<void>(resolve=>{clearInterval(jobsTimer);for(const c of wss.clients)c.terminate();wss.close(()=>server.close(()=>{game.close().then(resolve);}));})};
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
  const app=startServer();app.server.on('error',()=>process.exit(1));let stopping=false;for(const sig of ['SIGINT','SIGTERM'] as const)process.on(sig,()=>{if(!stopping){stopping=true;app.close().then(()=>process.exit(0));}});
}
