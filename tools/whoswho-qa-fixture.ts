import {LocalGame} from '../game.ts';
import {fileURLToPath} from 'node:url';
const game=new LocalGame('backups/whoswho-qa.sqlite',fileURLToPath(new URL('../assets/2023/ConfigData-whoswho.json',import.meta.url)),{fullGame:true});
try{
 await game.ready;const s=game.full!.store,p=await s.db.get("SELECT id,name FROM players WHERE name=?",'whoswhonative');if(!p||p.name!=='whoswhonative')throw Error('Local QA account required');const id=Number(p.id);
 await game.command(id,'ClaimWhoWho',[]);
 if(process.argv[2]==='prepare')await s.mutate(id,async()=>{
  const h=await s.hero(id,11600),q=game.full!.config.rows('hero_quality').find(x=>x.hero_id===11600&&x.quality===11);h.level=90;h.quality=11;h.awake=0;h.skills=[90,90,70,50,0,0,0,0,0,0];h.equipment=Object.fromEntries(Array.from({length:6},(_,i)=>[i+1,q['equip_'+(i+1)]]));await s.saveHero(id,h);
  await s.setSystem(id,'beasts',{11600:Array.from({length:6},(_,i)=>({beast_id:30001+i,lv:10,exp:0}))});await s.setSystem(id,'awake-tasks',{'15701':1,'15702':1,'15703':1});
  const items=await s.items(id);await s.change(id,'local-whoswho-fixture',{items:[{kind:'item',id:21600,amount:200-(items.find(x=>x.id===21600)?.amount||0)},...[21401,21402,21403,21404,21405].map(x=>({kind:'equip',id:x,amount:1}))]});
 });
 if(process.argv[2]==='farm')while((await game.command(id,'WhoWhoInfo',[])).wins<5){const b=await game.command(id,'BeforeFight',[50011,1,'11600']);await game.command(id,'AfterFight',[b.sign,true,3,[]]);}
 console.log(JSON.stringify({qa:true,hero:(await s.hero(id,11600)).quality,progress:await game.command(id,'WhoWhoInfo',[])}));
}finally{await game.close();}
