import { createServer } from 'node:http';
import { WebSocketServer } from 'ws';
import { LocalGame, GameError } from './game.ts';
import {DomainError} from './domain/errors.ts';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { networkInterfaces } from 'node:os';

export function startServer(options:any={}) {
  const root=dirname(fileURLToPath(import.meta.url));
  const port=options.port??Number(process.env.PORT||8787);
  if(process.env.RENDER&&!process.env.DATABASE_URL&&!options.db)throw Error('DATABASE_URL is required on Render');
  const game=new LocalGame(options.db??process.env.DATABASE_URL??join(root,'data','sunny.sqlite'),options.config??join(root,'assets','ConfigData-en.json'),{fullGame:options.fullGame,schema:options.schema});
  const publicUrl=process.env.PUBLIC_URL||process.env.RENDER_EXTERNAL_URL;
  const attempts=new Map<string,{count:number,until:number}>();
  const log=(s:string)=>console.log(s);
  const server=createServer(async(req,res)=>{
    const json=(value:any,status=200)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(value));};
    try{
      await game.ready;
      const url=new URL(req.url||'/', 'http://localhost');
      if(req.method==='GET'&&url.pathname==='/health'){await game.db.get('SELECT 1 AS ok');return json({ok:true,game:'Sunny Local',version:game.full?'0.3.0':'0.2.0',storage:game.db.kind,protocol:game.full?'original-rebuilt':'local-v2'});}
      if(req.method==='GET'&&url.pathname==='/static/clientConfigData.json')return json({local:true,language_list:['en','vn'],package_sdk:{'com.sunny.local':'local'},version:game.full?'0.3.0':'0.2.0'});
      if(req.method==='GET'&&url.pathname==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end('<meta name="viewport" content="width=device-width"><title>Sunny Local</title><h1>Sunny Local đang chạy</h1><p>Nhập địa chỉ trang này trong ứng dụng Sunny Local trên điện thoại.</p><p>Server cá nhân Sunny Rebirth. Dùng APK giao diện gốc phiên bản 0.3.0 để đăng nhập.</p>');return;}
      if(req.method!=='POST'||url.pathname!=='/auth')return json({error:'Not found'},404);
      const ip=req.socket.remoteAddress||'unknown',now=Date.now();
      for(const [key,value] of attempts)if(value.until<now)attempts.delete(key);
      let bucket=attempts.get(ip);if(!bucket){bucket={count:0,until:now+60000};attempts.set(ip,bucket);}
      if(++bucket.count>30)return json({err_code:429,err_msg:'Too many attempts. Wait one minute.'},429);
      let body='',size=0;for await(const chunk of req){size+=chunk.length;if(size>4096){json({err_code:400,err_msg:'Request too large'},413);req.destroy();return;}body+=chunk.toString('utf8');}
      const args=JSON.parse(body),api=url.searchParams.get('api')||'';
      if(api==='get_server_list'){if(!Array.isArray(args))throw new GameError('Expected params');await game.identify(args[0],args[1]);return json([{id:1,name:'Sunny Local',serverip:publicUrl||('http://'+(req.headers.host||'127.0.0.1:'+port)),status:1}]);}
      json(await game.auth(api,args));
    }catch(e:any){json({err_code:e instanceof DomainError?e.code:400,err_msg:e instanceof GameError||e instanceof DomainError?e.message:e instanceof SyntaxError?'Invalid JSON':'Server temporarily unavailable'},req.url==='/health'?503:200);}
  });
  const wss=new WebSocketServer({server,maxPayload:2097152});
  const connected=new Map<any,number>();
  wss.on('connection',ws=>{
    let account:number|null=null,chain=Promise.resolve(),alive=true,count=0;
    ws.on('pong',()=>alive=true);
    const heartbeat=setInterval(()=>{if(!alive){ws.terminate();return;}alive=false;count=0;ws.ping();},30000);
    ws.on('message',(raw,binary)=>{if(++count>120){ws.close(1008,'Too many requests');return;}chain=chain.then(async()=>{let cmd='';try{
      if(binary)throw Error('Text JSON required');const msg=JSON.parse(raw.toString());cmd=msg.func_name;if(typeof cmd!=='string'||!Array.isArray(msg.params))throw Error('Malformed command');
      if(cmd==='Login'){const identified=await game.identify(msg.params[0],msg.params[1]);if(account&&account!==identified)throw new GameError('Reconnect to switch account');account=identified;connected.set(ws,identified);}else if(!account)throw new GameError('Login required');
      const result=await game.dispatch(account!,cmd,msg.params);
      if(ws.readyState===1){for(const event of result.events)ws.send(JSON.stringify(event));ws.send(JSON.stringify({func_name:cmd,data:result.data}));}
      for(const push of result.pushes||[])for(const [socket,id] of connected)if(socket.readyState===1&&push.targets.includes(id))socket.send(JSON.stringify(push.packet));
    }catch(e:any){if(ws.readyState===1)ws.send(JSON.stringify({func_name:cmd,error:{code:e instanceof DomainError?e.code:-1,msg:e instanceof GameError||e instanceof DomainError?e.message:'Invalid request or server unavailable'}}));}});});
    ws.on('error',()=>{});
    ws.on('close',()=>{clearInterval(heartbeat);connected.delete(ws);});
  });
  game.ready.then(()=>server.listen(port,options.host??'0.0.0.0',()=>{
    console.log('\nSUNNY LOCAL 0.3.0 — '+game.db.kind+'\nĐịa chỉ nhập trên điện thoại:');
    if(publicUrl)console.log(publicUrl);
    for(const group of Object.values(networkInterfaces()))for(const n of group||[])if(n.family==='IPv4'&&!n.internal)console.log('  http://'+n.address+':'+(server.address() as any).port);
    log('Server listening '+(server.address() as any).port);
  })).catch(e=>{console.error('Database initialization failed',e.code||e.name);server.emit('error',new Error('Database initialization failed'));});
  return {server,wss,game,close:()=>new Promise<void>(resolve=>{for(const c of wss.clients)c.terminate();wss.close(()=>server.close(()=>{game.close().then(resolve);}));})};
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
  const app=startServer();app.server.on('error',()=>process.exit(1));let stopping=false;for(const sig of ['SIGINT','SIGTERM'] as const)process.on(sig,()=>{if(!stopping){stopping=true;app.close().then(()=>process.exit(0));}});
}
