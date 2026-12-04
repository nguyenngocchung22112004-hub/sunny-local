import {readFileSync,writeFileSync} from 'node:fs';
import {startGateway} from '../gateway.ts';
const profile={...JSON.parse(readFileSync('backups/mumu-fullqa-login.json','utf8')),host:'http://127.0.0.1:8874/2023',account:'whoswhonative'};
writeFileSync('backups/whoswho-qa-login.json',JSON.stringify(profile),{mode:0o600});
const app=startGateway({port:8874,host:'127.0.0.1',legacyDb:'backups/whoswho-legacy.sqlite',contentDb:'backups/whoswho-qa.sqlite',whoWho:true,fullGame:true});
await app.ready;await app.modern!.game.ready;
const game=app.modern!.game,s=game.full!.store;
let id:number;try{[id]=await game.auth('signin',[profile.account,profile.password]);}catch{[id]=await game.auth('signup',[profile.account,profile.password]);}
await s.mutate(id,async()=>{const p=await s.player(id);p.properties.teamExp=100000000;p.properties.guide=12;p.properties.sp=1000;await s.updatePlayer(id,p.properties);for(const h of await s.heroes(id)){if(h.id===11600)continue;h.level=90;h.quality=10;h.skills=[90,90,90,90];await s.saveHero(id,h);}});
console.log('Who’s-Who isolated QA ready: port 8874');
for(const signal of ['SIGINT','SIGTERM'] as const)process.on(signal,()=>app.close().then(()=>process.exit()));
