import {readFileSync} from 'node:fs';
import {createContext,Script} from 'node:vm';
import {createHash} from 'node:crypto';
import {requireValue,integer} from './errors.ts';

const bundle=JSON.parse(readFileSync(new URL('../assets/engine.json',import.meta.url),'utf8'));
const scripts=bundle.sources.map((s:any)=>{requireValue(createHash('sha256').update(s.source).digest('hex')===s.sha256,'Combat source checksum mismatch');return new Script(s.source,{filename:s.file});});
function extend(this:any,definition:any){const Parent=typeof this==='function'?this:function(){};function Type(this:any,...args:any[]){if(this.ctor)this.ctor(...args);}Type.prototype=Object.create(Parent.prototype);for(const [key,value] of Object.entries(definition))Type.prototype[key]=value;Type.extend=extend;return Type;}

export function createCombatContext(raw:any,globals:any={}){
 const cc:any={Class:{extend},rect:(x:number,y:number,width:number,height:number)=>({x,y,width,height}),p:(x:number,y:number)=>({x,y}),log:()=>{},assert:(value:any,message:string)=>requireValue(value,message||'Combat assertion failed'),sys:{isNative:true}};
 const map=(rows:any[],key='id')=>Object.fromEntries(rows.map(r=>[r[key],{...r}]));
 const Config:any={hero:map(raw.hero),skill:map(raw.skill),equip:map(raw.equip),skillEffect:map(raw.skill_effect),heroQuality:{},heroLevel:map(raw.hero_level,'level'),equip_level:{}};
 for(const skill of Object.values(Config.skill) as any[])skill.getValByKey=function(key:string){return this[key]??0;};
 for(const row of raw.hero_quality)(Config.heroQuality[row.quality]??={})[row.hero_id]={...row};
 for(const row of raw.equip_level)(Config.equip_level[row.level]??={})[row.quality]={...row};
 const eventBus={addListener:()=>{},removeListener:()=>{},removeListenerByDelgate:()=>{},dispatchEvent:()=>{}};
 const context=createContext({UBYTE_MAX:256,USHORT_MAX:65536,UINT_MAX:4294967296,cc,Config,LANSTR:{},Cache:{getServerTime:()=>0},WINSIZE:{width:1136,height:640},BATTLE_POSITION:{x:-392,y:250},EventDispatcher:{shared:()=>eventBus},EventConst:{moneyDroped:'money',itemDroped:'item'},FightDataManager:{instance:()=>({getSkillEffectInfo:(id:number)=>Config.skillEffect[id]})},NumUnit:{prompts:(message:string)=>{throw Error(message);}},output:null,...globals});
 for(const script of scripts)script.runInContext(context,{timeout:1000});
 return context;
}
export function simulateCombat(raw:any,request:{seed:number,attack:any[],waves:any[][],controls?:any[][]}){
 integer(request.seed,1,2147483647);requireValue(request.attack.length>0&&request.attack.length<=5,'Invalid combat party');requireValue(request.waves.length>0&&request.waves.length<=10,'Invalid combat waves');
 for(const wave of request.waves)requireValue(wave.length>0&&wave.length<=5,'Invalid enemy wave');
 const context=createCombatContext(raw,{request});
 const run=new Script(`
 var manager=BattleManager.shared(),uid=0,templates=request.attack.map(function(h){
   var u=MonsterUnitGenerater.gen(h.id,h.quality,h.level,false,h.awake);u.id=++uid;u.isMonster=false;u.hero._skills=[];
   var normal=new Skill(Config.skill[h.id]);normal.setLevel(1);u.hero.addSkill(normal);
   for(var slot=1;slot<=10;slot++){var sid=Config.hero[h.id]['skill_id_'+slot],lv=h.skills[slot-1]||0;if(sid&&lv){var sk=new Skill(Config.skill[sid]);sk.setLevel(lv);u.hero.addSkill(sk);}}
   if(h.stats){Object.keys(h.stats).forEach(function(key){u.hero[key]=h.stats[key];});var hero=u.hero;u=new BattleUnit(hero,hero.maxhp,0);u.id=uid;u.isMonster=false;}u.setPower(0);
   return u;
 }),results=[],remaining=null;
 for(var wave=0;wave<request.waves.length;wave++){
   var party=templates.map(function(template){var u=template.clone();if(remaining){u.setHp(remaining[u.id].hp);u.setPower(remaining[u.id].power);}return u;});
   var model=new BattleModle();model.attackGroup=party;model.attackGroupBackup=party.slice();model.defenceGroup=request.waves[wave].map(function(n){var u=MonsterUnitGenerater.gen(n.hero_id,n.hero_quality,n.hero_level,n.isboss);u.id=++uid;u.dropItem=[];u.dropMoney=0;return u;});
   manager.init();manager.beginWithModle(model,false,request.seed,request.controls?{skillCastList:JSON.parse(JSON.stringify(request.controls[wave]||[]))}:null);manager.runOutBattle();
   results.push({win:!!model.result,hp:model.attackGroupBackup.map(function(u){return {id:u.hero.id,hp:u.getHp(),power:u.getPower()};}),ticks:manager._runningprocess,randomCount:manager.randomNode.count,controls:manager.skillCastList||[]});
   remaining={};model.attackGroupBackup.forEach(function(u){remaining[u.id]={hp:u.getHp(),power:u.getPower()};});if(!model.result)break;
 }
 output={win:results.length===request.waves.length&&results[results.length-1].win,waves:results};
 `,{filename:'server-combat-adapter.js'});
 run.runInContext(context,{timeout:5000});return JSON.parse(JSON.stringify((context as any).output));
}
