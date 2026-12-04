const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
function buildWhoWho(base){
 const c=structuredClone(base);
 function row(table,id){const r=c[table].find(x=>x.id===id);if(!r)throw Error(`Missing ${table}:${id}`);return structuredClone(r);}
 function add(table,value){if(c[table].some(x=>x.id===value.id))throw Error(`Occupied ${table}:${value.id}`);c[table].push(value);return value;}
 const h=row('hero',11280);Object.assign(h,{id:11600,icon:'11600',name:"Who's-Who",can_awake:1,awake_task_ids:'15701/15702/15703',intro:'A feline hunter. Physical burst damage and bleeding; permanent awakening unlocks a purple aura.'});
 const skillSources=[11280,21281,21282,21283,21284,21285,31281,31282,31283],skillIds=[11600,21601,21602,21603,21604,21605,31601,31602,31603];
 skillSources.forEach((old,i)=>{const id=skillIds[i],s=row('skill',old);s.id=id;s.img_id=String(i?21600+Math.min(i,5):11600);add('skill',s);for(const e of base.skill_effect.filter(e=>e.id===old))c.skill_effect.push({...e,id,caster_effect_id:0});if(i)h['skill_id_'+i]=id;});
 add('hero',h);
 for(const [icon_id,type1,type2] of [[11600,1,0],[11601,0,1]]){
  if(c.player_head.some(x=>Number(x.icon_id)===icon_id))throw Error('Occupied portrait '+icon_id);
  c.player_head.push({scale:1,itme_id:0,icon_id,hero_id:11600,type1,type2,type3:0});
 }
 c.hero_quality.push(...base.hero_quality.filter(x=>x.hero_id===11280).map(x=>({...x,hero_id:11600})));
 add('item',{...row('item',21280),id:21600,icon_id:'11600',merge_id:11600,name:"Who's-Who shards",desc:"Collect shards to recruit and awaken Who's-Who.",function:'Win five story battles each day to claim 20 shards.'});
 function skill(id,patch){Object.assign(c.skill.find(x=>x.id===id),patch);}
 skill(11600,{name:'Fang Strike'});
 skill(21601,{name:'Predator Fang',intro:'Strike one enemy with physical damage and knockback.',intro2:'Physical damage and knockback.',intro3:'Damage increases with skill level.'});
 // Existing physical DoT effect 45 is shared by the recovered native and server engines.
 skill(21602,{name:'Rending Claws',lauch_num:1,target_point:170,priority:4,hit_recover_time:500,type:4,category:0,quality:2,start_rnd:1,cd_rnd:3,arng:1,dam_time:1000,dam_times:3,time:3000,time_inc:0,max_time:3000,var_1_effect:1,var_1_type:1,var_1_base:1.05,var_1_inc:0.005,var_1_rat:1,var_1_rat_inc:0,var_2_effect:45,var_2_type:1,var_2_base:0.15,var_2_inc:0.001,var_2_rat:1,var_2_rat_inc:0,var_3_effect:0,intro:'Physical strike followed by bleeding over three seconds. Reapplying refreshes bleeding.',intro2:'Physical strike and three seconds of bleeding.',intro3:'Strike and bleeding damage increase.'});
 skill(21603,{name:'Pouncing Slash',var_1_effect:1,arng:4,target_range:250,intro:'Leap forward and strike enemies in a line with physical damage.',intro2:'Physical damage in a line.',intro3:'Damage increases.'});
 const passive=row('skill',52006);
 for(const [id,name,quality] of [[21604,'Hunter Instinct',4],[21605,'Awakened Predator',5]]){
  const target=c.skill.find(x=>x.id===id);Object.assign(target,passive,{id,img_id:String(id),name,quality,max_level:100,var_1_up:0,var_2_up:0,var_3_up:0,var_1_effect:7,var_1_type:1,var_1_base:id===21605?0.12:0.04,var_1_inc:0.002,var_1_rat:1,var_1_rat_inc:0,var_2_effect:id===21604?59:0,var_3_effect:0,intro:'Permanently increases physical attack. Stronger attacks also increase bleeding damage.',intro2:'Physical attack increases.',intro3:'Physical attack increases with skill level.'});
 }
 // Preserve the original higher-quality progression with matching, independent skill IDs.
 for(let i=0;i<3;i++){const target=c.skill.find(x=>x.id===31601+i),quality=target.quality;Object.assign(target,structuredClone(c.skill.find(x=>x.id===21601+i)),{id:31601+i,quality,name:['Predator Fang II','Rending Claws II','Pouncing Slash II'][i]});}
 for(let i=0;i<3;i++){
  const old=15511+i,id=15701+i,t=row('task',old),chapter=75701+i;
  Object.assign(t,{id,chapter_id:chapter,name:['Path of the Hunter I','Path of the Hunter II','Path of the Hunter III'][i],limit_heros:String(t.limit_heros).replace(/11010/g,'11600'),next_id:i<2?id+1:0,task_desc:"Complete Who's-Who's awakening challenge."});add('task',t);
  add('chapter',{...row('chapter',75511+i),id:chapter,name:t.name});
  c.chapter_npc.push(...base.chapter_npc.filter(x=>x.chapter_id===75511+i).map(x=>({...x,chapter_id:chapter})));
 }
 c.__sunnyWhoWho=true;return c;
}
module.exports={buildWhoWho};
if(require.main===module){
 const c=buildWhoWho(JSON.parse(fs.readFileSync(path.join(root,'assets/2023/ConfigData-en.json'),'utf8')));
 fs.writeFileSync(path.join(root,'assets/2023/ConfigData-whoswho.json'),JSON.stringify(c));
 console.log('Prepared Who’s-Who configuration: '+c.hero.length+' heroes');
}
