import {GameConfig} from './config.ts';
import {requireValue} from './errors.ts';

export function upgradePlayerProperties(properties:any,oldConfig:GameConfig,newConfig:GameConfig){
 const next=structuredClone(properties),progress=oldConfig.levelProgress(next.teamExp||0);
 const oldCost=oldConfig.find('level',progress.level).upg_exp,newCost=newConfig.find('level',progress.level).upg_exp;
 const fraction=oldCost>0?Math.min(progress.exp/oldCost,1):0;
 next.teamExp=newConfig.rows('level').filter(r=>r.level<progress.level).reduce((n,r)=>n+r.upg_exp,0)+Math.min(Math.floor(fraction*newCost),Math.max(0,newCost-1));
 requireValue(newConfig.levelForExp(next.teamExp)===progress.level,'Upgrade would change team level');
 return next;
}

export function upgradeHeroExp(level:number,exp:number,oldConfig:GameConfig,newConfig:GameConfig){
 const oldCost=oldConfig.find('hero_level',level).upg_exp,newCost=newConfig.find('hero_level',level).upg_exp;
 return newCost>0?Math.min(Math.floor(Math.min(Math.max(exp,0)/Math.max(1,oldCost),1)*newCost),newCost-1):0;
}
