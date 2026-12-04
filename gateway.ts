import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import {startServer} from './server.ts';

// Both clients retain separate saves and combat data behind one Free Render service.
export function startGateway(options:any={}){
 const root=dirname(fileURLToPath(import.meta.url)),url=process.env.PUBLIC_URL||process.env.RENDER_EXTERNAL_URL;
 const legacy=startServer({listen:false,db:options.legacyDb,schema:options.legacySchema,fullGame:options.fullGame});
 const enabled=!!(options.contentDb||process.env.CONTENT_2023_SCHEMA);
 const modern=enabled?startServer({listen:false,db:options.contentDb,config:join(root,'assets','2023',(options.whoWho??process.env.WHOSWHO_ENABLED==='true')?'ConfigData-whoswho.json':'ConfigData-en.json'),schema:options.contentSchema||process.env.CONTENT_2023_SCHEMA,pathPrefix:'/2023',fullGame:options.fullGame,publicUrl:url?url+'/2023':undefined}):null;
 let modernFailure=false;
 legacy.server.on('error',()=>server.emit('error',Error('Legacy database unavailable')));
 modern?.server.on('error',()=>{modernFailure=true;console.error('2023 content unavailable; legacy remains online');});
 function route(req:any){const path=new URL(req.url||'/','http://local').pathname,modernPath=path==='/2023'||path.startsWith('/2023/');if(modernPath){req.url=(req.url.slice(5)||'/');return !modernFailure?modern:null;}return legacy;}
 const server=createServer((req,res)=>{const app=route(req);if(!app){res.writeHead(503,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'2023 content is not available yet'}));return;}app.server.emit('request',req,res);});
 server.on('upgrade',(req,socket,head)=>{const app=route(req);if(!app){socket.end('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n');return;}app.server.emit('upgrade',req,socket,head);});
 const ready=legacy.game.ready.then(()=>new Promise<void>((resolve,reject)=>{server.once('error',reject);server.listen(options.port??Number(process.env.PORT||8787),options.host??'0.0.0.0',()=>{server.off('error',reject);resolve();});}));
 const close=async()=>{server.closeAllConnections();await Promise.allSettled([legacy.close(),modern?.close()]);if(server.listening)await new Promise<void>(resolve=>server.close(()=>resolve()));};
 return {server,legacy,modern,ready,close};
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
 const app=startGateway();app.ready.catch(()=>process.exit(1));app.server.on('error',()=>process.exit(1));let stopping=false;
 for(const signal of ['SIGINT','SIGTERM'] as const)process.on(signal,()=>{if(!stopping){stopping=true;app.close().then(()=>process.exit(0));}});
}
