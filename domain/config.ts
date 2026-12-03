import {createHash} from 'node:crypto';
import {requireValue} from './errors.ts';
export class GameConfig {
  raw:any;tables:Record<string,Map<number,any>>={};version:string;
  constructor(raw:any){this.raw=raw;this.version=createHash('sha256').update('sunny-original-0.3.0:'+JSON.stringify(raw)).digest('hex').slice(0,16);for(const [table,rows] of Object.entries(raw))if(Array.isArray(rows))this.tables[table]=new Map(rows.map((row:any)=>[Number(row.id??row.level),row]));}
  find(table:string,id:number){const row=this.tables[table]?.get(Number(id));requireValue(row,'Unknown '+table+' ID: '+id);return row;}
  rows(table:string):any[]{return this.raw[table]||[];}
  optional(table:string,id:number){return this.tables[table]?.get(Number(id));}
  variable(name:string,fallback:number){if(name==='CS_DARK_ARENA_OPEN_LV')return 60;if(name==='GROUP_FIGHT_MIN_NIUM')return 1;if(name==='GROUP_FIGHT_RESOURCE')return 0;const row=this.rows('global_var').find(x=>x.k===name||x.name===name||x.key===name);const n=Number(row?.v_string??row?.value??row?.val);return Number.isFinite(n)?n:fallback;}
  levelProgress(exp:number){const rows=this.rows('level').slice().sort((a,b)=>a.level-b.level);let level=rows[0]?.level||1;for(const row of rows){if(row.level!==level||row===rows.at(-1)||row.upg_exp<=0||exp<row.upg_exp)break;exp-=row.upg_exp;level++;}return {level,exp};}
  levelForExp(exp:number){return this.levelProgress(exp).level;}
}
export function gameCycle(now:number,weekly=false){
  const shifted=new Date(now+2*3600000); // Vietnam 05:00 = UTC previous day 22:00.
  if(weekly)shifted.setUTCDate(shifted.getUTCDate()-shifted.getUTCDay());
  return shifted.toISOString().slice(0,10);
}
export function captainVip(config:GameConfig,properties:any){let exp=properties.vipExp||0,vip=0;for(const row of config.rows('vip_level').slice().sort((a,b)=>a.vip-b.vip)){if(row.vip!==vip||row.upg_vip_exp<=0||exp<row.upg_vip_exp)break;exp-=row.upg_vip_exp;vip++;}return Math.min(Math.max(...config.rows('vip_level').map(x=>x.vip)),Math.max(vip,config.raw.__sunnyContent==='2023'?(properties.vip||0):0,Math.floor(config.levelForExp(properties.teamExp)/5)));}

export function friendshipBonus(config:GameConfig,heroes:any[]){const owned=new Map(heroes.map(h=>[h.id,h])),bonus:Record<string,number>={};for(const row of config.rows('friendship')){const members=String(row.heros).split('/').map(Number);if(!members.every(id=>owned.has(id)))continue;const quality=Math.min(...members.map(id=>owned.get(id).quality));for(const stat of ['hp','atk','def','mp','mp_def','cri','mp_cri'])if(row[stat])bonus[stat]=(bonus[stat]||0)+(row[stat]+(quality-1)*row[stat+'_inc'])*(quality>10?2:1);}return bonus;}
