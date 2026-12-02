import {settleWars} from './war.ts';
import type {FullGame} from './game.ts';
import {gameCycle} from './config.ts';
const DAY=86400000;
function boundary(now:number,weekly:boolean){const cycle=gameCycle(now,weekly);return Date.parse(cycle+'T00:00:00Z')-2*3600000+(weekly?7:1)*DAY;}
async function ranking(game:FullGame,kind:string,now:number){const s=game.store;if(kind==='lottery-weekly')return Object.values((await s.system(10000001,'lottery-global:cross:'+gameCycle(now,true),{ranks:{}})).ranks).sort((a:any,b:any)=>b.luck_point-a.luck_point||a.player_id-b.player_id).map((r:any,i)=>({player:r.player_id,rank:i+1}));if(kind==='guild-weekly'){const groups=(await s.db.all('SELECT id,properties FROM guilds')).map((r:any)=>({id:Number(r.id),...JSON.parse(r.properties)})).sort((a:any,b:any)=>(b.warWins||0)-(a.warWins||0)||a.id-b.id);return (await s.db.all('SELECT m.player,m.guild FROM guild_members m JOIN players p ON p.id=m.player WHERE p.account IS NOT NULL')).map((r:any)=>({player:Number(r.player),rank:groups.findIndex(g=>g.id===Number(r.guild))+1}));}return (await s.db.all("SELECT e.player,e.rank FROM arena_entries e JOIN players p ON p.id=e.player WHERE e.mode='arena' AND p.account IS NOT NULL")).map((r:any)=>({player:Number(r.player),rank:Number(r.rank)}));}
// Persist ranking snapshots, due times and receipts. Sleeping hosts use the last
// saved rank for missed boundaries; they never invent historical rank changes.
export async function runScheduledJobs(game:FullGame){const s=game.store,c=game.config,now=s.clock();return s.db.transaction(async()=>{await settleWars(game);
 for(const [kind,weekly] of [['arena-daily',false],['arena-weekly',true],['lottery-weekly',true],['guild-weekly',true]] as const){
  const pending=await s.db.all('SELECT * FROM scheduled_jobs WHERE kind=? AND completed IS NULL ORDER BY due',kind);
  for(const job of pending){if(Number(job.due)>now)continue;const payload=JSON.parse(job.payload),step=(weekly?7:1)*DAY;
   for(let due=Number(job.due);due<=now;due+=step){const key=kind+':'+due,exists=due===Number(job.due)?job:await s.db.get('SELECT * FROM scheduled_jobs WHERE id=?',key);if(exists?.completed)continue;if(!exists)await s.db.run('INSERT INTO scheduled_jobs VALUES(?,?,?,?,?)',key,kind,due,job.payload,null);
    for(const entry of payload.entries||[]){const table=kind==='lottery-weekly'?'cslucky_rank_box':kind==='guild-weekly'?'war_rank_box':'arena_rank_box',row=c.rows(table).find(r=>entry.rank>=r.rank_start&&entry.rank<=r.rank_end),box=row?.[kind==='arena-weekly'?'box_id2':'box_id'];if(!box)continue;const map:Record<number,number>={1:1,2:2,4:4,5:5,6:6,7:7,8:12,9:11,10:8,11:13},reward=c.rows('box_drop').filter(r=>r.box_id===box&&r.amount>0&&map[r.type]).map(r=>({item_type:map[r.type],item_id:r.item_id,amount:r.amount}));if(!reward.length)continue;const mail=key+':'+entry.player,title=kind==='lottery-weekly'?'Weekly wheel reward':kind==='guild-weekly'?'Weekly guild ranking':weekly?'Weekly arena reward':'Daily arena reward';if(!await s.db.get('SELECT id FROM game_mail WHERE id=?',mail))await s.db.run('INSERT INTO game_mail VALUES(?,?,?,?,?,?,?,?)',mail,entry.player,title,'Rank '+entry.rank+' at the last saved ranking. Reset: '+new Date(due).toISOString(),JSON.stringify(reward),null,null,due);
    }
    await s.db.run('UPDATE scheduled_jobs SET completed=? WHERE id=?',now,key);
   }
  }
  const latest=await s.db.get('SELECT MAX(due) AS due FROM scheduled_jobs WHERE kind=? AND completed IS NOT NULL',kind),due=Math.max(boundary(now,weekly),Number(latest?.due||0)+(weekly?7:1)*DAY);await s.db.run('INSERT INTO scheduled_jobs VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload',kind+':'+due,kind,due,JSON.stringify({entries:await ranking(game,kind,now)}),null);
 }
});}
