import {registerWhoWho} from './whoswho.ts';
import {endlessResetInfo} from './endless-reset.ts';
import {restoreWarmBoot} from './boot.ts';
import {registerBootstrap,withPlayerProjection} from './bootstrap.ts';
import {achievementCounters} from './achievements.ts';
import {registerWar} from './war.ts';
import {registerLottery} from './lottery.ts';
import {registerMining} from './mining.ts';
import {GameConfig,gameCycle,captainVip,friendshipBonus} from './config.ts';
import {PlayerStore} from './store.ts';
import {integer,requireValue} from './errors.ts';
import {registerHeroes} from './heroes.ts';
import {registerRewards} from './rewards.ts';
import {registerCampaign,heroStats} from './campaign.ts';
import {registerEconomy} from './economy.ts';
import {registerTraits} from './traits.ts';
import {seedBots,loadBotCache} from './bots.ts';
import {registerArena} from './arena.ts';
import {registerMissions} from './missions.ts';
import {registerSchool} from './school.ts';
import {registerGuilds} from './guilds.ts';
import {registerEvents,seedEvents} from './events.ts';
import {registerTower} from './tower.ts';
import {registerEndless} from './endless.ts';
import {registerExpedition} from './expedition.ts';
import {registerSocial} from './social.ts';
import {runScheduledJobs} from './jobs.ts';
import {registerMercenary} from './mercenary.ts';

export function computeRegeneratedProperties(config:GameConfig,properties:any,now:number){const a=structuredClone(properties);a.vip=captainVip(config,a);const spCap=config.find('level',config.levelForExp(a.teamExp)).init_sp,skillCap=a.vip>=5?50+a.vip-5:20;for(const [field,timeField,interval,cap,add] of [['sp','spUpdated',config.variable('INTERVAL_SP',60)*1000,spCap,config.variable('PER_SP_ADD',1)],['skills','skillUpdated',300000,skillCap,1]] as const){if(a[field]>=cap){if(now-a[timeField]>=interval)a[timeField]=now;continue;}const elapsed=Math.max(0,now-a[timeField]),ticks=Math.floor(elapsed/interval);if(ticks){a[field]=Math.min(cap,a[field]+ticks*add);a[timeField]=a[field]>=cap?now:a[timeField]+ticks*interval;}}return a;}
export class FullGame {
  store:PlayerStore;config:GameConfig;handlers:Map<string,(id:number,p:any[])=>Promise<any>>=new Map();
  bots:Map<number,any>=new Map();
  constructor(db:any,raw:any,clock=Date.now){this.config=new GameConfig(raw);this.store=new PlayerStore(db,this.config,clock);this.registerCore();registerHeroes(this);registerRewards(this);registerCampaign(this);registerEconomy(this);registerTraits(this);registerArena(this);registerMissions(this);registerSchool(this);registerGuilds(this);registerEvents(this);registerTower(this);registerEndless(this);registerExpedition(this);registerSocial(this);registerMercenary(this);registerMining(this);registerLottery(this);registerWar(this);registerBootstrap(this);registerWhoWho(this);}
  async initialize(){await this.store.db.transaction(async()=>{if(await restoreWarmBoot(this))return;await this.store.initialize();await seedBots(this);await loadBotCache(this);await seedEvents(this);await runScheduledJobs(this);});}
  register(name:string,handler:(id:number,p:any[])=>Promise<any>){requireValue(!this.handlers.has(name),'Duplicate command handler: '+name);this.handlers.set(name,handler);}
  async command(id:number,name:string,p:any[]){const handler=this.handlers.get(name);requireValue(handler,'Unsupported game command: '+name);return handler(id,p);}
  async regenerate(id:number){return this.store.db.transaction(async()=>{const p=await this.store.player(id),now=this.store.clock(),a=computeRegeneratedProperties(this.config,p.properties,now);if(now-(a.lastSeen||0)>=60000)a.lastSeen=now;if(JSON.stringify(a)!==JSON.stringify(p.properties))await this.store.updatePlayer(id,a);return {...p,properties:a};});}
  async attributes(id:number,known?:any){if(!known&&this.store.db.kind==='postgres')return (await this.snapshot(id,'attributes')).attr;const p=known?.p||await this.store.player(id),w=known?.w||await this.store.wallet(id),a=p.properties,progress=this.config.levelProgress(a.teamExp);return {...w,team_name:p.name,team_lv:progress.level,team_exp:progress.exp,sp:a.sp,vip_lv:a.vip,vip_exp:a.vipExp,icon:a.icon,frame:a.frame,skillPoint:a.skills,best_rank:a.bestRank||0,had_recharge_gift:a.had_recharge_gift||0,had_vip5_gift:a.had_vip5_gift||0,had_vip9_gift:a.had_vip9_gift||0,had_vip11_gift:a.had_vip11_gift||0,had_vip13_gift:a.had_vip13_gift||0,card_time:a.voyagePass?4102444800:0,is_card_forever:a.veteranPass?1:0,card_gold_time:0,card_platina_time:0,start_time:Number(p.created)/1000};}
  async snapshot(id:number,effects='all',regenerate=false){
    if(effects==='attributes'){if(this.store.db.kind==='postgres'){const row=await this.store.db.get('SELECT (SELECT row_to_json(p) FROM players p WHERE id=?) AS player,(SELECT json_agg(w) FROM wallets w WHERE player=?) AS wallet',id,id);return {player:row.player,attr:await this.attributes(id,{p:{...row.player,properties:regenerate?computeRegeneratedProperties(this.config,JSON.parse(row.player.properties),this.store.clock()):JSON.parse(row.player.properties)},w:Object.fromEntries((row.wallet||[]).map((r:any)=>[r.currency,Number(r.amount)]))})};}const p=await this.store.player(id);return {player:p,attr:await this.attributes(id,{p:regenerate?{...p,properties:computeRegeneratedProperties(this.config,p.properties,this.store.clock())}:p,w:await this.store.wallet(id)})};}
    if(this.store.db.kind!=='postgres')return {attr:await this.attributes(id),heroes:await this.heroMap(id),items:await this.store.items(id),equip:await this.store.items(id,'equip'),secrets:await this.store.system(id,'secrets',[]),beasts:await this.store.system(id,'beasts',{})};
    const row=await this.store.db.get("SELECT (SELECT row_to_json(p) FROM players p WHERE id=?) AS player,(SELECT json_agg(w ORDER BY currency) FROM wallets w WHERE player=?) AS wallet,(SELECT json_agg(h ORDER BY hero) FROM heroes h WHERE player=?) AS heroes,(SELECT json_agg(i ORDER BY kind,item) FROM inventory i WHERE player=? AND amount>0) AS inventory,(SELECT json_agg(s) FROM player_systems s WHERE player=? AND system IN ('secrets','beasts')) AS systems",id,id,id,id,id);
    requireValue(row.player,'Player not found');const p={...row.player,properties:JSON.parse(row.player.properties)},w=Object.fromEntries((row.wallet||[]).map((r:any)=>[r.currency,Number(r.amount)])),heroes=(row.heroes||[]).map((r:any)=>({id:Number(r.hero),level:Number(r.level),exp:Number(r.exp),quality:Number(r.quality),...JSON.parse(r.properties)})),bonus=friendshipBonus(this.config,heroes),systems=Object.fromEntries((row.systems||[]).map((r:any)=>[r.system,JSON.parse(r.json)])),inventory=(kind:string)=>(row.inventory||[]).filter((r:any)=>r.kind===kind).map((r:any)=>({id:Number(r.item),amount:Number(r.amount)}));
    return {attr:await this.attributes(id,{p,w}),heroes:Object.fromEntries(heroes.map((h:any)=>[h.id,this.heroWire({...h,friendshipStats:bonus})])),items:inventory('item'),equip:inventory('equip'),secrets:systems.secrets||[],beasts:systems.beasts||{}};
  }
  notifications(before:any,after:any){
    const events:any[]=[];
    if(JSON.stringify(before.attr)!==JSON.stringify(after.attr))events.push({func_name:'PlayerAttr',data:after.attr});
    for(const [id,hero] of Object.entries(after.heroes||{}))if(JSON.stringify(hero)!==JSON.stringify((before.heroes||{})[id]))events.push({func_name:'Hero',data:{hero}});
    for(const kind of ['items','equip']){const old=new Map((before[kind]||[]).map((x:any)=>[x.id,x.amount])),next=new Map((after[kind]||[]).map((x:any)=>[x.id,x.amount]));for(const id of new Set([...old.keys(),...next.keys()]))if(old.get(id)!==next.get(id)){const equip=kind==='equip';events.push({func_name:equip?'Equip':'Item',data:{[equip?'equip':'item']:{[equip?'equip_id':'item_id']:id,amount:next.get(id)||0}}});}}
    const oldSecrets=new Map((before.secrets||[]).map((x:any)=>[x.id,x])),newSecrets=new Map((after.secrets||[]).map((x:any)=>[x.id,x]));
    for(const [id,secret] of newSecrets)if(JSON.stringify(secret)!==JSON.stringify(oldSecrets.get(id)))events.push({func_name:'Secret',data:{secret}});
    for(const id of oldSecrets.keys())if(!newSecrets.has(id))events.push({func_name:'DeleteSecret',data:{secret:id}});
    for(const [hero,list] of Object.entries(after.beasts||{}))for(const beast of list as any[]){const old=((before.beasts||{})[hero]||[]).find((b:any)=>b.beast_id===beast.beast_id);if(old&&JSON.stringify(old)!==JSON.stringify(beast))events.push({func_name:'Beast',data:{beast:{...beast,hero_id:Number(hero)}}});}
    return events;
  }
  heroWire(h:any){const stats=heroStats(this,h),value:any={hero_id:h.id,id:h.id,lv:h.level,exp:h.exp,quality:h.quality,has_awake:h.awake,status:1,idle:h.status,hp:stats.maxhp,atk:stats.physicDmg,def:stats.physicDef,mp:stats.magicDmg,mp_def:stats.magicDef,cri:stats.physicCirt,mp_cri:stats.magicCirt};for(let i=1;i<=10;i++)value['skill_'+i+'_lv']=h.skills[i-1]||0;for(let i=1;i<=6;i++){value['equip_'+i]=h.equipment[i]?1:0;value['secret_'+i+'_id']=h.secrets[i]?.skill||0;value['secret_'+i+'_lv']=h.secrets[i]?.level||0;}return value;}
  async heroMap(id:number){return Object.fromEntries((await this.store.heroes(id)).map(h=>[h.id,this.heroWire(h)]));}
  registerCore(){
    const s=this.store,c=this.config;
    this.register('PlayerInfo',async id=>{const snapshot=await this.snapshot(id,'attributes',true),p=snapshot.player;return {player:{id:Number(p.id),user_id:Number(p.account),user_name:p.name,platform:'sunny-local',create_time:Number(p.created)/1000,last_signin_time:s.clock()/1000},player_attr:snapshot.attr};});
    this.register('CreateRole',async(id,p)=>s.mutate(id,async()=>{const name=String(p[0]||'').trim();requireValue(name.length>=2&&name.length<=24,'Invalid team name',12000);const taken=await s.db.get('SELECT player FROM role_names WHERE name=?',name);requireValue(!taken||Number(taken.player)===id,'Name already exists',12001);await s.db.run('DELETE FROM role_names WHERE player=?',id);await s.db.run('INSERT INTO role_names VALUES(?,?)',name,id);await s.db.run('UPDATE players SET name=? WHERE id=?',name,id);return {};}));
    this.register('BagInfo',async id=>{const rows=await s.db.all('SELECT kind,item,amount FROM inventory WHERE player=? AND amount>0 ORDER BY item',id),kind=(k:string)=>Object.fromEntries(rows.filter((r:any)=>r.kind===k).map((r:any)=>[r.item,{[k==='item'?'item_id':'equip_id']:Number(r.item),amount:Number(r.amount)}]));return {items:kind('item'),equip:kind('equip')};});
    this.register('GetHeros',async id=>({heros:await this.heroMap(id)}));
    this.register('GetSecrets',async id=>({secrets:await s.system(id,'secrets',[])}));
    this.register('BeastInfo',async id=>({Beasts:await s.system(id,'beasts',{})}));
    this.register('ChapterInfo',async id=>{const rows=await s.db.all('SELECT chapter,stars FROM chapter_progress WHERE player=? AND stars>0 ORDER BY chapter',id);const groups:any={};for(const progress of rows){const row=c.find('chapter',Number(progress.chapter));if(![1,2,3,4,5,8].includes(row.difficult))continue;(groups[row.difficult]??=[]).push({chapter_id:row.id,star:Number(progress.stars)});}return {chapters:groups};});
    this.register('GetLastGuide',async id=>({lastGuideId:(await s.player(id)).properties.guide}));
    this.register('GetLastDialog',async id=>({lastDialogId:(await s.system(id,'story',{lastDialogId:0})).lastDialogId}));
    this.register('SetLastDialog',async(id,p)=>s.db.transaction(async()=>{const value=integer(p[0],1),valid=c.rows('dialog').some(row=>row.character_id*10+row.wave===value);requireValue(valid,'Unknown story dialogue');const story=await s.system(id,'story',{lastDialogId:0});story.lastDialogId=Math.max(story.lastDialogId,value);await s.setSystem(id,'story',story);return {};}));
    this.register('GetFaceBookUrl',async()=>({url:'https://www.facebook.com/SunnyRebirth.PirateKing'}));
    this.register('SetLastGuide',async(id,p)=>s.db.transaction(async()=>{const player=await s.player(id);player.properties.guide=integer(p[0],0,100000);await s.updatePlayer(id,player.properties);return {step:player.properties.guide};}));
    this.register('Get',async(id,p)=>({key:p[0],value:((await s.player(id)).properties.guideResults||{})[String(p[0])]||0}));
    this.register('Set',async(id,p)=>s.db.transaction(async()=>{const key=String(p[0]);requireValue(/^[\w-]{1,64}$/.test(key),'Invalid preference key');const player=await s.player(id);player.properties.guideResults[key]=integer(p[1],0,100000);await s.updatePlayer(id,player.properties);return {key,value:p[1]};}));
    this.register('DailyGet',async(id,p)=>({key:p[0],value:(await s.system(id,'daily:'+gameCycle(s.clock())))[String(p[0])]||0}));
    this.register('MidnightGet',async(id,p)=>({key:p[0],value:(await s.system(id,'daily:'+gameCycle(s.clock())))[String(p[0])]||0}));
    this.register('SpInfo',async id=>{const a=(await this.regenerate(id)).properties;return {sp:a.sp,spTime:a.spUpdated/1000};});
    this.register('SkillUpgradeInfo',async id=>{const a=(await this.regenerate(id)).properties;return {leftCount:a.skills,lastTime:a.skillUpdated/1000};});
    this.register('DailyInfo',async id=>withPlayerProjection(this,id,async()=>{const a=(await s.player(id)).properties;return {dailyCount:{...await s.system(id,'daily:'+gameCycle(s.clock()),{}),FIRST_RECHARGE:a.had_recharge_gift||0,...Object.fromEntries([5,9,11,13].map(v=>['VIP_GIFTBAG_'+v,a['had_vip'+v+'_gift']||0])),ARENA_BEAST_RANK:a.bestRank||0}};},['players','player_systems']));
    this.register('ServerInfo',async id=>withPlayerProjection(this,id,async()=>{const attr=await this.attributes(id);return {server_id:1,start_time:attr.start_time,serverInfo:{START_TIME:attr.start_time},config_version:c.version,playerInfo:{...await s.system(id,'server-info',{}),...(c.raw.__sunnyContent==='2023'?await endlessResetInfo(this,id):{}),...Object.fromEntries(Object.entries(await achievementCounters(this,id)).map(([type,value])=>['PLAYER_ACHIEVEMENT_SD_COUNT_'+type,value])),PLAYER_CARD_EXPIRE_TIME:attr.card_time,MONTH_CARD_FOREVER:attr.is_card_forever,...Object.fromEntries((await s.db.all('SELECT source FROM reward_claims WHERE player=? AND cycle=?',id,'once')).filter((r:any)=>r.source.startsWith('achievement:')).map((r:any)=>['PLAYER_ACHIEVEMENT_'+r.source.split(':')[1],1]))}};},['players','wallets','player_systems','heroes','reward_claims']));
  }
}
