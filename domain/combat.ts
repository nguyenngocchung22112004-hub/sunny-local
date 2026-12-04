import {readFileSync} from 'node:fs';
import {createContext,Script,constants} from 'node:vm';
import {createHash} from 'node:crypto';
import {requireValue,integer} from './errors.ts';

const engineScripts=new Map<string,Script>();
function getEngineScript(raw:any){const profile=raw.__sunnyContent==='2023'?'2023/':'';if(!engineScripts.has(profile)){const bundle=JSON.parse(readFileSync(new URL('../assets/'+profile+'engine.json',import.meta.url),'utf8'));for(const s of bundle.sources)requireValue(createHash('sha256').update(s.source).digest('hex')===s.sha256,'Combat source checksum mismatch');engineScripts.set(profile,new Script(bundle.sources.map((s:any)=>s.source).join('\n;\n'),{filename:'verified-combat-engine-'+(profile||'2021')+'.js'}));}return engineScripts.get(profile)!;}
export function battleControls(value:any,snapshot:any){if(typeof value!=='string')return undefined;requireValue(value.length<=1800000,'Battle controls too large');const replay=JSON.parse(value);requireValue(Array.isArray(replay.skillCastLists)&&replay.skillCastLists.length===snapshot.waves.length,'Incomplete battle controls');let total=0;const waves=replay.skillCastLists.map((list:any[])=>{requireValue(Array.isArray(list)&&list.length<=30000,'Invalid battle controls');total+=list.length;requireValue(total<=60000,'Too many battle controls');let time=-1;return list.map(event=>{if(Array.isArray(event)){requireValue(event.length===3,'Invalid packed control');event={type:event[0],unit_id:event[1],timepoint:event[2]};}requireValue(event&&typeof event==='object','Invalid control');integer(event.type,1,2);integer(event.unit_id,1,snapshot.attack.length);integer(event.timepoint,0,90000);requireValue(event.timepoint>=time,'Unsorted battle controls');time=event.timepoint;return {type:event.type,unit_id:event.unit_id,timepoint:event.timepoint};});});return waves;}
function extend(this:any,definition:any){const Parent=typeof this==='function'?this:function(){};function Type(this:any,...args:any[]){if(this.ctor)this.ctor(...args);}Type.prototype=Object.create(Parent.prototype);for(const [key,value] of Object.entries(definition))Type.prototype[key]=value;Type.extend=extend;return Type;}

export function createCombatContext(raw:any,globals:any={}){
 const cc:any={Class:{extend},rect:(x:number,y:number,width:number,height:number)=>({x,y,width,height}),p:(x:number,y:number)=>({x,y}),log:()=>{},assert:(value:any,message:string)=>requireValue(value,message||'Combat assertion failed'),sys:{isNative:true}};
 const map=(rows:any[],key='id')=>Object.fromEntries(rows.map(r=>[r[key],{...r}]));
 const Config:any={hero:map(raw.hero),skill:map(raw.skill),equip:map(raw.equip),skillEffect:map(raw.skill_effect),heroQuality:{},heroLevel:map(raw.hero_level,'level'),equip_level:{}};
 for(const skill of Object.values(Config.skill) as any[])skill.getValByKey=function(key:string){return this[key]??0;};
 for(const row of raw.hero_quality)(Config.heroQuality[row.quality]??={})[row.hero_id]={...row};
 for(const row of raw.equip_level)(Config.equip_level[row.lv]??={})[row.quality]={...row};
 const eventBus={addListener:()=>{},removeListener:()=>{},removeListenerByDelgate:()=>{},dispatchEvent:()=>{}};
 const context=createContext(constants.DONT_CONTEXTIFY);Object.assign(context,{UBYTE_MAX:256,USHORT_MAX:65536,UINT_MAX:4294967296,cc,Config,LANSTR:{},Cache:{getServerTime:()=>0},WINSIZE:{width:1136,height:640},BATTLE_POSITION:{x:-392,y:250},EventDispatcher:{shared:()=>eventBus},EventConst:{moneyDroped:'money',itemDroped:'item'},FightDataManager:{instance:()=>({getSkillEffectInfo:(id:number)=>Config.skillEffect[id]})},NumUnit:{prompts:(message:string)=>{throw Error(message);}},output:null,...globals});
 getEngineScript(raw).runInContext(context,{timeout:5000});
 if(raw.__sunnyWhoWho)new Script('Hero.heroLimit2.push(11600);').runInContext(context);
 return context;
}
const adapterScript=new Script(`
 var manager=BattleManager.shared(),uid=0;function makeHero(h){
   var u=MonsterUnitGenerater.gen(h.id,h.quality,h.level,false,h.awake);u.id=++uid;u.isMonster=false;u.hero._skills=[];
   var normal=new Skill(Config.skill[h.id]);normal.setLevel(1);u.hero.addSkill(normal);
   for(var slot=1;slot<=10;slot++){var sid=Config.hero[h.id]['skill_id_'+slot],lv=h.skills[slot-1]||0;if(sid&&lv){var sk=new Skill(Config.skill[sid]);sk.setLevel(lv);u.hero.addSkill(sk);}}
   u.hero._tacticSkills=[];for(var pos in h.secrets){var dial=h.secrets[pos];if(dial.skill&&Config.skill[dial.skill])u.hero._tacticSkills.push({cfg:Config.skill[dial.skill],level:dial.level});}
   if(h.stats){Object.keys(h.stats).forEach(function(key){u.hero[key]=h.stats[key];});var hero=u.hero;u=new BattleUnit(hero,hero.maxhp,0);u.id=uid;u.isMonster=false;}u.setPower(h.currentPower===undefined?0:h.currentPower);if(h.currentHp!==undefined)u.setHp(Math.max(0,Math.min(h.currentHp,u.getMaxHp())));
   if(h.runtimeId)u.hero.id=h.runtimeId;return u;
 }var templates=request.attack.map(makeHero),results=[],remaining=null;
 for(var wave=0;wave<request.waves.length;wave++){
   var party=templates.map(function(template){var u=template.clone();if(remaining){u.setHp(remaining[u.id].hp);u.setPower(remaining[u.id].power);}return u;});
   var model=new BattleModle();model.attackGroup=party;model.attackGroupBackup=party.slice();model.defenceGroup=request.defence?request.defence.map(function(h){var u=makeHero(h);u.isMonster=!!request.defenceIsMonster;return u;}):request.waves[wave].map(function(n){var u=MonsterUnitGenerater.gen(n.hero_id,n.hero_quality,n.hero_level,n.isboss);u.id=++uid;u.dropItem=[];u.dropMoney=0;if(n.currentHp!==undefined)u.setHp(Math.max(0,Math.min(n.currentHp,u.getMaxHp())));if(n.currentPower!==undefined)u.setPower(n.currentPower);return u;});
   manager.init();manager.beginWithModle(model,!!request.record,request.seed,request.controls?{skillCastList:JSON.parse(JSON.stringify(request.controls[wave]||[]))}:null);manager.runOutBattle();
   var replay=null;if(request.record){manager.replaydata.recDmgTotal();replay=manager.replaydata.getStringFromData();}
   results.push({win:!!model.result,hp:model.attackGroupBackup.map(function(u){return {id:u.hero.id,hp:u.getHp(),power:u.getPower()};}),defenceHp:(model.defenceGroupBackup||model.defenceGroup).map(function(u){return {id:u.hero.id,hp:u.getHp(),power:u.getPower()};}),ticks:manager._runningprocess,randomCount:manager.randomNode.count,controls:manager.skillCastList||[],replay:replay});
   remaining={};model.attackGroupBackup.forEach(function(u){remaining[u.id]={hp:u.getHp(),power:u.getPower()};});if(!model.result)break;
 }
 output={win:results.length===request.waves.length&&results[results.length-1].win,waves:results};
 `,{filename:'server-combat-adapter.js'});

export function simulateCombat(raw:any,request:{seed:number,attack:any[],waves:any[][],controls?:any[][],defence?:any[],defenceIsMonster?:boolean,record?:boolean},observe?:(name:string,ms:number)=>void){
 integer(request.seed,1,2147483647);requireValue(request.attack.length>0&&request.attack.length<=5,'Invalid combat party');requireValue(request.waves.length>0&&request.waves.length<=10,'Invalid combat waves');
 if(request.defence)requireValue(request.defence.length>0&&request.defence.length<=5,'Invalid defence party');else for(const wave of request.waves)requireValue(wave.length>0&&wave.length<=5,'Invalid enemy wave');
 const setupStart=performance.now(),context=createCombatContext(raw,{request});observe?.('Setup',performance.now()-setupStart);const runStart=performance.now();
 adapterScript.runInContext(context,{timeout:5000});observe?.('Run',performance.now()-runStart);return JSON.parse(JSON.stringify((context as any).output));
}
