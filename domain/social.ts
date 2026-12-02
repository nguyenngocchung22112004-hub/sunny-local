import {publishReplay,replayRecord} from './replays.ts';
import {randomUUID} from 'node:crypto';
import type {FullGame} from './game.ts';
import {integer,requireValue} from './errors.ts';
import {gameCycle} from './config.ts';

// Shared histories live under a permanent bot player, so both database drivers
// retain the same foreign-key guarantees without a separate transient cache.
const HOST=10000001;
export function registerSocial(game:FullGame){
 const s=game.store,c=game.config;
 async function profile(id:number){const p=await s.player(id),guild=await s.db.get('SELECT g.name FROM guild_members m JOIN guilds g ON g.id=m.guild WHERE m.player=?',id);return {player_id:id,player_name:p.name,player_icon:p.properties.icon,player_lv:c.levelForExp(p.properties.teamExp),group_name:guild?.name||'',is_bot:!!p.properties.isBot};}
 async function blocked(id:number){return s.system(id,'blacklist',[]);}
 async function append(owner:number,key:string,message:any){const history=await s.system(owner,key,[]);history.unshift(message);await s.setSystem(owner,key,history.slice(0,100));}
 function text(value:any){requireValue(typeof value==='string','Enter a message');const msg=value.trim();requireValue(msg.length>0&&msg.length<=500&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(msg),'Message must contain 1–500 characters');return msg;}
 async function membership(id:number){return s.db.get('SELECT guild FROM guild_members WHERE player=?',id);}
 async function targets(channel:number,id:number,target:number){if(channel===-2)return [target];if(channel===-1){const m=await membership(id);requireValue(m,'Join a guild first');return (await s.db.all('SELECT player FROM guild_members WHERE guild=?',m.guild)).map((r:any)=>Number(r.player));}return (await s.db.all('SELECT id FROM players WHERE account IS NOT NULL')).map((r:any)=>Number(r.id));}
 async function pushes(packet:any,ids:number[],sender:number){const out=[];for(const id of ids)if(id!==sender&&!(await blocked(id)).includes(sender))out.push({packet,targets:[id]});return out;}
 game.register('ChatMessage',async(id,p)=>{const channel=integer(p[0]??0,-3,0),black=await blocked(id);let chats=[];if(channel===0)chats=await s.system(HOST,'chat:world',[]);else if(channel===-2)chats=await s.system(id,'chat:private',[]);else if(channel===-3)chats=await s.system(HOST,'chat:shout',[]);else {const m=await membership(id);if(m)chats=await s.system(HOST,'chat:guild:'+m.guild,[]);}return {chats:chats.filter((m:any)=>!black.includes(m.player_id))};});
 game.register('GetPlayerId',async(_id,p)=>{const row=await s.db.get('SELECT id FROM players WHERE name=?',String(p[0]||'').trim());requireValue(row,'Captain not found');return {playerId:Number(row.id)};});
 game.register('GetPlayerInfo',async(_id,p)=>{const id=integer(p[0],1),a=await profile(id);return {...a,id,name:a.player_name,icon:a.player_icon,lv:a.player_lv,heros:await game.heroMap(id)};});
 game.register('BlackList',async id=>({blacks:await Promise.all((await blocked(id)).map(async(target:number)=>{const a=await profile(target);return {target_id:target,name:a.player_name,lv:a.player_lv,icon:a.player_icon};}))}));
 game.register('AddBlack',async(id,p)=>s.mutate(id,async()=>{const target=integer(p[0],1);requireValue(target!==id,'Cannot block yourself');await s.player(target);const list=await blocked(id);requireValue(list.includes(target)||list.length<100,'Blacklist is full');if(!list.includes(target))list.push(target);await s.setSystem(id,'blacklist',list);return {};}));
 game.register('RemoveFromBlack',async(id,p)=>s.mutate(id,async()=>{const target=integer(p[0],1);await s.setSystem(id,'blacklist',(await blocked(id)).filter((x:number)=>x!==target));return {};}));
 game.register('GetChatFightData',async(id,p)=>{const row=await replayRecord(game,id,String(p[0]));requireValue(row.mode==='arena','Use the guild war replay viewer');const result=JSON.parse(row.result),history=(await s.system(Number(row.player),'arena-history:arena',[])).find((h:any)=>String(h.id)===String(p[0]));requireValue(history,'Replay summary expired');return {history:{...history,fight_data:result.replays[0]}};});
 game.register('BuyWorldChatCount',async()=>({unlimited:true}));
 game.register('Chat',async(id,p)=>s.mutate(id,async()=>{
  const channel=integer(p[0],-2,0),msg=text(p[3]),target=channel===-2?integer(p[2],1):0;
  let fight_record_id:any=0;if(p[4]){const record=await publishReplay(game,id,String(p[4]),channel,target);const share=JSON.parse(msg);requireValue(share&&share.type===(record.mode==='arena'?0:1)&&typeof share.msg==='string','Invalid replay description');fight_record_id=p[4];}
  if(target){requireValue(target!==id,'Choose another captain');await s.player(target);requireValue(!(await blocked(target)).includes(id),'Captain is unavailable');}
  const rate=await s.system(id,'chat-rate',{last:0});requireValue(s.clock()-rate.last>=1000,'Wait one second before sending again');
  const chat={id:randomUUID(),...await profile(id),send_to:channel===-2?target:channel,send_to_name:target?(await s.player(target)).name:'',msg,create_time:Math.floor(s.clock()/1000),fight_record_id};
  const recipients=await targets(channel,id,target),key=channel===0?'chat:world':channel===-1?'chat:guild:'+(await membership(id)).guild:'chat:private';
  await append(channel===-2?id:HOST,key,chat);if(target)await append(target,key,chat);
  await s.setSystem(id,'chat-rate',{last:s.clock()});const push=await pushes({func_name:'Chat',data:{chat}},recipients,id);
  // Bots are explicitly identified profiles, never impersonated human accounts.
  const bot=target&&game.bots.has(target)?target:channel===-1?recipients.find((x:number)=>game.bots.has(x)):HOST;
  if(bot&&channel!==-2||target&&game.bots.has(target)){
   const reply={id:randomUUID(),...await profile(bot!),send_to:channel===-2?id:channel,send_to_name:channel===-2?chat.player_name:'',msg:'[Bot] Ready to sail, Captain! Upgrade your crew and explore the next island.',create_time:chat.create_time,fight_record_id:0};
   await append(channel===-2?id:HOST,key,reply);if(target)await append(target,key,reply);
   push.push(...await pushes({func_name:'Chat',data:{chat:reply}},channel===-2?[id]:recipients,bot!));
  }
  return {chat,_push:push};
 }));
 game.register('SendLatern',async(id,p)=>s.mutate(id,async()=>{const msg=text(p[0]),key='purchased-attempts:'+gameCycle(s.clock()),credits=await s.system(id,key,{});requireValue(credits[11001]>0,'Purchase a shout first');credits[11001]--;await s.setSystem(id,key,credits);const a=await profile(id),lantern={id:randomUUID(),type:8,params:[a.player_name],msg,create_time:Math.floor(s.clock()/1000)};await append(HOST,'chat:shout',{...lantern,...a,send_to:-3,fight_record_id:0});return {_push:await pushes({func_name:'Lantern',data:{lantern}},await targets(0,id,0),0)};}));
}
