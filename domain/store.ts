import {randomUUID} from 'node:crypto';
import {GameConfig,friendshipBonus} from './config.ts';
import {integer,requireValue} from './errors.ts';
import {migrateDomain} from './migrations.ts';

export class PlayerStore {
  db:any;config:GameConfig;clock:()=>number;
  constructor(db:any,config:GameConfig,clock=Date.now){this.db=db;this.config=config;this.clock=clock;}
  async initialize(){await migrateDomain(this.db);const saves=await this.db.all('SELECT s.account,s.json FROM saves s LEFT JOIN players p ON p.id=s.account WHERE p.id IS NULL');for(const save of saves)await this.importLegacy(Number(save.account),JSON.parse(save.json));await this.db.transaction(async()=>{for(const snapshot of await this.db.all("SELECT m.player,m.json FROM migration_snapshots m JOIN players p ON p.id=m.player WHERE m.version=? AND p.properties NOT LIKE '%\"legacyGuideMigrated\":true%'",2)){const p=await this.player(Number(snapshot.player));if(p.properties.legacyGuideMigrated)continue;const old=JSON.parse(snapshot.json);if(p.properties.guide===0&&Object.values(old.stars||{}).some(star=>Number(star)>0))p.properties.guide=12;p.properties.legacyGuideMigrated=true;await this.updatePlayer(p.id,p.properties);}});}
  async importLegacy(id:number,save:any){return this.db.transaction(async()=>{
    if(await this.db.get('SELECT id FROM players WHERE id=?',id))return;
    requireValue(Number.isSafeInteger(save.gold)&&save.gold>=0,'Invalid legacy balance');
    const now=this.clock(),properties={teamExp:save.teamExp||0,sp:120,spUpdated:now,icon:11010,frame:0,vip:0,vipExp:0,guide:Object.values(save.stars||{}).some(star=>Number(star)>0)?12:0,legacyGuideMigrated:true,guideResults:{},skills:10,skillUpdated:now};
    await this.db.run('INSERT INTO players VALUES(?,?,?,?,?,?)',id,id,save.name,0,JSON.stringify(properties),save.created||now);
    await this.db.run('INSERT INTO role_names VALUES(?,?)',save.name,id);
    await this.db.run('INSERT INTO migration_snapshots VALUES(?,?,?,?)',id,2,JSON.stringify(save),now);
    for(const currency of ['gold','stone','arena_point','group_point','ninja_point','dark_arena_point','cs_dark_arena_point','secret_point'])await this.db.run('INSERT INTO wallets VALUES(?,?,?)',id,currency,currency==='gold'?save.gold:0);
    for(const h of save.heroes){this.config.find('hero',h.id);await this.db.run('INSERT INTO heroes VALUES(?,?,?,?,?,?)',id,h.id,h.level,h.exp||0,1,JSON.stringify({skills:[1,0,0,0,0],awake:0,equipment:{},secrets:{},status:0}));}
    await this.db.run('INSERT INTO lineups VALUES(?,?,?)',id,'pve',JSON.stringify(save.lineup));
    for(const [chapter,stars] of Object.entries(save.stars||{}))await this.db.run('INSERT INTO chapter_progress VALUES(?,?,?,?)',id,Number(chapter),stars,stars?1:0);
    for(const [item,amount] of Object.entries(save.items||{}))if(Number(amount)>0)await this.db.run('INSERT INTO inventory VALUES(?,?,?,?)',id,'item',Number(item),amount);
  });}
  async player(id:number){const p=await this.db.get('SELECT * FROM players WHERE id=?',id);requireValue(p,'Player not found',11002);return {...p,id:Number(p.id),account:Number(p.account),revision:Number(p.revision),properties:JSON.parse(p.properties)};}
  async updatePlayer(id:number,properties:any){await this.db.run('UPDATE players SET properties=?,revision=revision+1 WHERE id=?',JSON.stringify(properties),id);}
  async wallet(id:number){return Object.fromEntries((await this.db.all('SELECT currency,amount FROM wallets WHERE player=?',id)).map((r:any)=>[r.currency,Number(r.amount)]));}
  async heroes(id:number){const heroes=(await this.db.all('SELECT * FROM heroes WHERE player=? ORDER BY hero',id)).map((r:any)=>({id:Number(r.hero),level:Number(r.level),exp:Number(r.exp),quality:Number(r.quality),...JSON.parse(r.properties)}));const bonus=friendshipBonus(this.config,heroes);return heroes.map(h=>({...h,friendshipStats:bonus}));}
  async hero(id:number,hero:number){const h=(await this.heroes(id)).find((h:any)=>h.id===hero);requireValue(h,'Hero not owned');return h;}
  async saveHero(id:number,h:any){const {id:hero,level,exp,quality,friendshipStats,...properties}=h;await this.db.run('UPDATE heroes SET level=?,exp=?,quality=?,properties=? WHERE player=? AND hero=?',level,exp,quality,JSON.stringify(properties),id,hero);}
  async saveHeroes(id:number,heroes:any[]){
    if(!heroes.length)return;
    if(this.db.kind!=='postgres'){for(const h of heroes)await this.saveHero(id,h);return;}
    const rows=heroes.map(h=>{const {id:hero,level,exp,quality,friendshipStats,...properties}=h;return {hero,level,exp,quality,properties:JSON.stringify(properties)};});
    await this.db.run('UPDATE heroes AS h SET level=v.level,exp=v.exp,quality=v.quality,properties=v.properties FROM json_to_recordset(?::json) AS v(hero bigint,level integer,exp bigint,quality integer,properties text) WHERE h.player=? AND h.hero=v.hero',JSON.stringify(rows),id);
  }
  async systems(id:number,keys:string[]){const rows=await this.db.all('SELECT system,json FROM player_systems WHERE player=? AND system IN ('+keys.map(()=>'?').join(',')+')',id,...keys);return Object.fromEntries(rows.map((r:any)=>[r.system,JSON.parse(r.json)]));}
  async setSystems(id:number,values:Record<string,any>){const rows=Object.entries(values);if(!rows.length)return;await this.db.run('INSERT INTO player_systems VALUES '+rows.map(()=>'(?,?,?)').join(',')+' ON CONFLICT(player,system) DO UPDATE SET json=excluded.json',...rows.flatMap(([key,value])=>[id,key,JSON.stringify(value)]));}
  async items(id:number,kind='item'){return (await this.db.all('SELECT item,amount FROM inventory WHERE player=? AND kind=? AND amount>0 ORDER BY item',id,kind)).map((r:any)=>({id:Number(r.item),amount:Number(r.amount)}));}
  async lineup(id:number,mode='pve'){const row=await this.db.get('SELECT json FROM lineups WHERE player=? AND mode=?',id,mode);return row?JSON.parse(row.json):[];}
  async system(id:number,key:string,initial:any={}){const row=await this.db.get('SELECT json FROM player_systems WHERE player=? AND system=?',id,key);return row?JSON.parse(row.json):structuredClone(initial);}
  async setSystem(id:number,key:string,value:any){await this.db.run('INSERT INTO player_systems VALUES(?,?,?) ON CONFLICT(player,system) DO UPDATE SET json=excluded.json',id,key,JSON.stringify(value));}
  async change(id:number,source:string,changes:{wallet?:Record<string,number>,items?:{kind:string,id:number,amount:number}[]}){return this.db.transaction(async()=>{
    requireValue(source.length>0,'Missing economy source');
    const balances=Object.keys(changes.wallet||{}).length?await this.wallet(id):{},writes:{sql:string,args:any[]}[]=[];
    for(const [currency,delta] of Object.entries(changes.wallet||{})){integer(Math.abs(delta));requireValue(Object.hasOwn(balances,currency),'Unknown currency');const next=balances[currency]+delta;requireValue(Number.isSafeInteger(next)&&next>=0,'Not enough '+currency,currency==='gold'?12002:400);writes.push({sql:'UPDATE wallets SET amount=? WHERE player=? AND currency=?',args:[next,id,currency]});}
    const inventory=changes.items?.length?new Map((await this.db.all('SELECT kind,item,amount FROM inventory WHERE player=?',id)).map((r:any)=>[r.kind+':'+r.item,Number(r.amount)])):new Map(),updated=new Map<string,any>();
    for(const item of changes.items||[]){integer(item.id,1);integer(Math.abs(item.amount));requireValue(['item','equip'].includes(item.kind),'Invalid inventory kind');this.config.find(item.kind==='item'?'item':'equip',item.id);const key=item.kind+':'+item.id,next=Number(inventory.get(key)||0)+item.amount;requireValue(Number.isSafeInteger(next)&&next>=0,'Not enough items');inventory.set(key,next);updated.set(key,{...item,amount:next});}
    for(const item of updated.values())writes.push({sql:'INSERT INTO inventory VALUES(?,?,?,?) ON CONFLICT(player,kind,item) DO UPDATE SET amount=excluded.amount',args:[id,item.kind,item.id,item.amount]});
    writes.push({sql:'INSERT INTO economy_ledger VALUES(?,?,?,?,?)',args:[randomUUID(),id,source,JSON.stringify(changes),this.clock()]});
    await this.db.batchWrites(writes);
  });}
  async claim(id:number,source:string,cycle:string,apply:()=>Promise<any>){return this.db.transaction(async()=>{
    const prior=await this.db.get('SELECT receipt FROM reward_claims WHERE player=? AND source=? AND cycle=?',id,source,cycle);if(prior)return JSON.parse(prior.receipt);
    const receipt=await apply();await this.db.run('INSERT INTO reward_claims VALUES(?,?,?,?,?)',id,source,cycle,JSON.stringify(receipt),this.clock());await this.syncLegacy(id);return receipt;
  });}
  async mutate(id:number,apply:()=>Promise<any>){return this.db.transaction(async()=>{await this.player(id);const result=await apply();await this.syncLegacy(id);return result;});}
  async mirrorLegacy(id:number,save:any){return this.db.transaction(async()=>{await this.importLegacy(id,save);const p=await this.player(id),wallet=await this.wallet(id);if(wallet.gold!==save.gold)await this.change(id,'legacy-client',{wallet:{gold:save.gold-wallet.gold}});p.properties.teamExp=save.teamExp;await this.updatePlayer(id,p.properties);for(const h of save.heroes){const owned=await this.hero(id,h.id);await this.saveHero(id,{...owned,level:h.level,exp:h.exp});}const ownedItems=Object.fromEntries((await this.items(id)).map(i=>[i.id,i.amount]));const changes=Array.from(new Set([...Object.keys(ownedItems),...Object.keys(save.items||{})])).map(item=>({kind:'item',id:Number(item),amount:(save.items?.[item]||0)-(ownedItems[item]||0)})).filter(i=>i.amount);if(changes.length)await this.change(id,'legacy-inventory',{items:changes});await this.db.run('INSERT INTO lineups VALUES(?,?,?) ON CONFLICT(player,mode) DO UPDATE SET json=excluded.json',id,'pve',JSON.stringify(save.lineup));for(const [chapter,stars] of Object.entries(save.stars))await this.db.run('INSERT INTO chapter_progress VALUES(?,?,?,?) ON CONFLICT(player,chapter) DO UPDATE SET stars=excluded.stars',id,Number(chapter),stars,stars?1:0);});}
  async syncLegacy(id:number){
    if(this.db.kind==='postgres'){
      await this.db.run(`UPDATE saves AS save SET json=(COALESCE(save.json::jsonb,'{}'::jsonb) || jsonb_build_object(
        'name',p.name,'gold',(SELECT amount FROM wallets WHERE player=p.id AND currency='gold'),
        'teamExp',p.properties::jsonb->'teamExp',
        'lineup',COALESCE((SELECT json::jsonb FROM lineups WHERE player=p.id AND mode='pve'),'[]'::jsonb),
        'heroes',COALESCE((SELECT jsonb_agg(jsonb_build_object('id',hero,'level',level,'exp',exp) ORDER BY hero) FROM heroes WHERE player=p.id),'[]'::jsonb),
        'items',COALESCE((SELECT jsonb_object_agg(item::text,amount) FROM inventory WHERE player=p.id AND kind='item' AND amount>0),'{}'::jsonb),
        'stars',COALESCE((SELECT jsonb_object_agg(chapter::text,stars) FROM chapter_progress WHERE player=p.id),'{}'::jsonb)
      ))::text FROM players AS p WHERE save.account=? AND p.id=save.account`,id);return;
    }
const p=await this.player(id),wallet=await this.wallet(id),heroes=await this.heroes(id),lineup=await this.lineup(id),items=await this.items(id),progress=await this.db.all('SELECT chapter,stars FROM chapter_progress WHERE player=?',id);const row=await this.db.get('SELECT json FROM saves WHERE account=?',id);const old=row?JSON.parse(row.json):{};await this.db.run('UPDATE saves SET json=? WHERE account=?',JSON.stringify({...old,name:p.name,gold:wallet.gold,teamExp:p.properties.teamExp,lineup,heroes:heroes.map((h:any)=>({id:h.id,level:h.level,exp:h.exp})),items:Object.fromEntries(items.map((i:any)=>[i.id,i.amount])),stars:Object.fromEntries(progress.map((c:any)=>[Number(c.chapter),Number(c.stars)]))}),id);}
}
