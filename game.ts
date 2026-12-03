import { openDatabase } from './storage.ts';
import { randomBytes, randomInt, scrypt, timingSafeEqual, createHash } from 'node:crypto';
import { readFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import {promisify} from 'node:util';
const hashPassword=promisify(scrypt);
import {FullGame} from './domain/game.ts';
import {refreshScheduledRankings} from './domain/jobs.ts';
import {commandPolicy,rankingChanges} from './domain/command-policy.ts';

export class GameError extends Error { code = 400; }
const fail = (s: string): never => { throw new GameError(s); };
export class LocalGame {
  db: any; config: any; chapters: any[];
  full:FullGame|undefined;
  constructor(dbPath: string, configPath: string,options:{fullGame?:boolean,schema?:string}={}) { this.ready=this.initialize(dbPath,configPath,options); }
  bootMetrics:any;
  sessionCache=new Map<string,{account:number,expires:number,cachedUntil:number}>();
  cacheSession(token:string,account:number,expires:number){const now=Date.now();for(const [k,v] of this.sessionCache)if(v.cachedUntil<=now||v.expires<=now)this.sessionCache.delete(k);if(this.sessionCache.size>=500)this.sessionCache.delete(this.sessionCache.keys().next().value!);this.sessionCache.set(token,{account,expires,cachedUntil:Math.min(expires,now+60000)});}
  ready: Promise<void>;
  async initialize(dbPath:string,configPath:string,options:{fullGame?:boolean,schema?:string}) {
    if(!/^postgres(ql)?:/.test(dbPath))mkdirSync(dirname(dbPath), {recursive:true});
    this.config = JSON.parse(readFileSync(configPath,'utf8'));
    this.chapters=this.config.chapter.filter((c:any)=>c.difficult===1&&c.id>=50011&&c.id<=50015).sort((a:any,b:any)=>a.id-b.id);
    if(this.chapters.length!==5) throw Error('Expected five configured PvE chapters');
    this.db=await openDatabase(dbPath,{schema:options.schema});
    const initialize=async()=>{await this.db.initialize();
    if(options.fullGame??process.env.FULL_GAME_ENABLED==='true'){this.full=new FullGame(this.db,this.config);await this.full.initialize();}};const boot=await this.db.measure(()=>this.db.kind==='postgres'?this.db.transaction(initialize):initialize());this.bootMetrics=boot.metrics;
  }
  async close(){await this.ready;this.sessionCache.clear();await this.db.close();}
  async transaction(fn:()=>any){return this.db.transaction(fn);}

  initial(name:string){return {name,gold:3000,teamExp:0,lineup:[11010,11060,11050],heroes:[11010,11060,11050,11030,11040].map(id=>({id,level:1,exp:0})),stars:{},items:{},created:Date.now()};}
  async auth(api:string,args:any){
    await this.ready;
    if(!Array.isArray(args))fail('Expected JSON array');
    const [name,password]=args;
    if(api!=='signin'&&api!=='signup')fail('Unsupported auth command');
    if(typeof name!=='string'||!/^[-A-Za-z0-9_]{3,24}$/.test(name))fail('Account: 3-24 letters, numbers, _ or -');
    if(typeof password!=='string'||password.length<4||password.length>128)fail('Password: 4-128 characters');
    let user:any=await this.db.get('SELECT * FROM accounts WHERE name=?',name);
    if(api==='signup'){
      if(user)fail('Account already exists');
      const salt=randomBytes(16).toString('hex'),hash=Buffer.from(await hashPassword(password,salt,32) as Buffer).toString('hex');
      const id=await this.transaction(async()=>{const r=await this.db.run('INSERT INTO accounts(name,salt,password) VALUES(?,?,?) RETURNING id',name,salt,hash),save=this.initial(name);await this.db.run('INSERT INTO saves VALUES(?,?)',r.lastInsertRowid,JSON.stringify(save));if(this.full)await this.full.store.importLegacy(Number(r.lastInsertRowid),save);return Number(r.lastInsertRowid);});
      user={id};
    }else if(!user||!timingSafeEqual(await hashPassword(password,user.salt,32) as Buffer,Buffer.from(user.password,'hex')))fail('Wrong account or password');
    const token=randomBytes(32).toString('hex');
    const expires=Date.now()+86400000;await this.db.autocommit('INSERT INTO sessions VALUES(?,?,?)',this.hash(token),user.id,expires);this.cacheSession(this.hash(token),Number(user.id),expires);
    return [Number(user.id),token];
  }
  hash(token:string){return createHash('sha256').update(token).digest('hex');}
  async identify(id:any,token:any){await this.ready;if(!Number.isSafeInteger(id)||typeof token!=='string'||token.length!==64)fail('Invalid session');const key=this.hash(token),now=Date.now(),cached=this.sessionCache.get(key);if(cached&&cached.cachedUntil>now&&cached.expires>now){if(cached.account!==id)fail('Invalid session');return id;}this.sessionCache.delete(key);const s=await this.db.get('SELECT account,expires FROM sessions WHERE token=? AND expires>?',key,now);if(!s||Number(s.account)!==id)fail('Session expired; sign in again');this.cacheSession(key,id,Number(s.expires));return id;}

  async load(id:number){await this.ready;const r:any=await this.db.get('SELECT json FROM saves WHERE account=?',id);if(!r)fail('No player save');return JSON.parse(r.json);}
  async save(id:number,s:any){await this.db.run('UPDATE saves SET json=? WHERE account=?',JSON.stringify(s),id);if(this.full)await this.full.store.mirrorLegacy(id,s);}
  async view(id:number){const s=await this.load(id);return {...s,chapters:this.chapters.map((c:any,i:number)=>({id:c.id,name:c.name,gold:c.coin,heroExp:c.hero_exp,teamExp:c.team_exp,stars:s.stars[c.id]||0,unlocked:i===0||!!s.stars[this.chapters[i-1].id]})),heroes:s.heroes.map((h:any)=>({...h,name:this.config.hero.find((x:any)=>x.id===h.id).name,upgradeCost:h.level*100,maxLevel:20}))};}
  async dispatch(id:number,cmd:string,p:any[]){
    await this.ready;
    const measured=await this.db.measure(()=>this.dispatchCommand(id,cmd,p));return {...measured.value,metrics:measured.metrics};
  }
  async dispatchCommand(id:number,cmd:string,p:any[]){
    await this.ready;if(!this.full)return {data:await this.command(id,cmd,p),events:[],pushes:[]};
    if(cmd==='Time'||cmd==='Login')return {data:await this.command(id,cmd,p),events:[],pushes:[]};
    const policy=commandPolicy(cmd),single=['PlayerInfo','BagInfo','GetHeros','GetLastGuide','GetLastDialog','GetSecrets','ChapterInfo','BeastInfo','Get','DailyGet','MidnightGet','DailyInfo','GetFaceBookUrl','GetLvRewardInfo','LanternInfo','Bootstrap','ServerInfo','GetAllEventsProcess'].includes(cmd),run=policy.readOnly?(single?this.db.readSingle:this.db.read):this.db.transaction;
    return run(async()=>{
      const before=policy.effects==='none'?null:await this.full!.snapshot(id,policy.effects);
      if(policy.regenerate)await this.full!.regenerate(id);
      const data=await this.command(id,cmd,p),pushes=data?._push||[];
      if(data&&Object.hasOwn(data,'_push'))delete data._push;
      if(rankingChanges.has(cmd))await refreshScheduledRankings(this.full!,cmd);
      const events=before?this.full!.notifications(before,await this.full!.snapshot(id,policy.effects)):[];
      return {data,pushes,events:[...events,...(data?.converted||[]).map((heroId:number)=>({func_name:'Hero2Soul',data:{heroId}}))]};
    });
  }
  async command(id:number,cmd:string,p:any[]){
    await this.ready;
    if(!Array.isArray(p))fail('Expected params array');
    if(this.full&&['LocalUpgrade','LocalLineup','BeforeFight','AfterFight'].includes(cmd))return this.full.command(id,cmd,p);
    switch(cmd){
      case 'Time': return {time:Date.now()/1000,offset:25200};
      case 'Login': return {local:!this.full,fullGame:!!this.full};
      case 'LocalState': return await this.view(id);
      case 'LocalLineup': return this.transaction(async()=>{let s=await this.load(id),ids=p[0];if(!Array.isArray(ids)||ids.length<1||ids.length>5||new Set(ids).size!==ids.length||ids.some(x=>!s.heroes.some((h:any)=>h.id===x)))fail('Choose 1-5 different owned heroes');s.lineup=ids;await this.save(id,s);return await this.view(id);});
      case 'LocalUpgrade': return this.transaction(async()=>{let s=await this.load(id),h=s.heroes.find((h:any)=>h.id===p[0]);if(!h)fail('Hero not owned');if(h.level>=20)fail('Maximum local level is 20');const cost=h.level*100;if(s.gold<cost)fail('Not enough gold');s.gold-=cost;h.level++;await this.save(id,s);return await this.view(id);});
      case 'BeforeFight': return this.transaction(async()=>{
        const s=await this.load(id),c=this.chapters.find(x=>x.id===p[0]),index=this.chapters.indexOf(c);
        if(!c||p[1]!==1||index>0&&!s.stars[this.chapters[index-1].id])fail('Chapter locked or unsupported');
        const ids=typeof p[2]==='string'?p[2].split(',').map(Number):s.lineup;
        if(JSON.stringify(ids)!==JSON.stringify(s.lineup))fail('Save lineup before fighting');
        if(await this.db.get("SELECT sign FROM battles WHERE account=? AND status='open'",id))fail('Finish or cancel your current fight');
        const sign=randomBytes(20).toString('hex'),seed=randomInt(1,2147483647);
        await this.db.run('INSERT INTO battles VALUES(?,?,?,?,?,?)',sign,id,c.id,Date.now(),'open',null);
        return {sign,seed,items:[],heroes:s.heroes.filter((h:any)=>ids.includes(h.id)),lineup:ids,chapter:c.id};
      });
      case 'LocalCancel': await this.db.run("UPDATE battles SET status='cancelled' WHERE account=? AND status='open'",id);return {};
      case 'AfterFight': return this.transaction(async()=>{
        const [sign,win,stars]=p; if(typeof sign!=='string'||typeof win!=='boolean'||!Number.isInteger(stars)||stars<0||stars>3||win&&stars<1||!win&&stars!==0)fail('Invalid fight result');
        const b:any=await this.db.get('SELECT * FROM battles WHERE sign=? AND account=?',sign,id);
        if(!b)fail('Unknown fight'); if(b.status==='done')return JSON.parse(b.response);
        if(b.status!=='open'||Date.now()-Number(b.created)>1800000)fail('Fight expired or cancelled');
        const c=this.chapters.find(x=>x.id===Number(b.chapter)),s=await this.load(id),first=!(s.stars[c.id]);
        const reward={gold:win?c.coin:0,exp:win?c.team_exp:0,heroExp:win?c.hero_exp:0,items:[],isFirst3Star:win&&stars===3&&(s.stars[c.id]||0)<3,firstClear:win&&first};
        if(win){s.gold+=reward.gold;s.teamExp+=reward.exp;s.stars[c.id]=Math.max(s.stars[c.id]||0,stars);for(const h of s.heroes.filter((h:any)=>s.lineup.includes(h.id))){h.exp+=reward.heroExp;while(h.level<20){const need=this.config.hero_level.find((x:any)=>x.level===h.level).upg_exp;if(h.exp<need)break;h.exp-=need;h.level++;}}}
        await this.save(id,s);await this.db.run("UPDATE battles SET status='done',response=? WHERE sign=?",JSON.stringify(reward),sign);return reward;
      });
      default: if(this.full)return this.full.command(id,cmd,p);fail('Unsupported local command: '+cmd);
    }
  }
}

