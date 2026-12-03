import {settleWars} from './war.ts';
import type {FullGame} from './game.ts';
import {gameCycle} from './config.ts';
const DAY=86400000;
const runners=new WeakMap<FullGame,{dirty:boolean,last:number,due:number,running?:Promise<any>}>();
function runner(game:FullGame){let state=runners.get(game);if(!state){state={dirty:false,last:0,due:0};runners.set(game,state);}return state;}
export function markJobsDirty(game:FullGame){runner(game).dirty=true;}
export async function refreshScheduledRankings(game:FullGame,command:string){
 const arena=command==='ArenaInfo'||command==='ArenaFight',wheel=command==='CsLucky',kinds=arena?['arena-daily','arena-weekly']:wheel?['lottery-weekly']:['guild-weekly'];const s=game.store,now=s.clock();
 for(const kind of kinds){const weekly=kind!=='arena-daily',latest=await s.db.get('SELECT MAX(due) AS due FROM scheduled_jobs WHERE kind=? AND completed IS NOT NULL',kind),due=Math.max(boundary(now,weekly),Number(latest?.due||0)+(weekly?7:1)*DAY);await s.db.run('INSERT INTO scheduled_jobs VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload WHERE scheduled_jobs.completed IS NULL',kind+':'+due,kind,due,JSON.stringify({entries:await ranking(game,kind,now)}),null);}
}
export async function maybeRunScheduledJobs(game:FullGame){const state=runner(game),now=game.store.clock();if(state.running)return state.running;if(now>=state.last&&now<state.due&&(!state.dirty||now-state.last<30000))return;state.running=runScheduledJobs(game);try{return await state.running;}finally{state.running=undefined;}}
function boundary(now:number,weekly:boolean){const cycle=gameCycle(now,weekly);return Date.parse(cycle+'T00:00:00Z')-2*3600000+(weekly?7:1)*DAY;}
async function ranking(game:FullGame,kind:string,now:number){const s=game.store;if(kind==='lottery-weekly')return Object.values((await s.system(10000001,'lottery-global:cross:'+gameCycle(now,true),{ranks:{}})).ranks).sort((a:any,b:any)=>b.luck_point-a.luck_point||a.player_id-b.player_id).map((r:any,i)=>({player:r.player_id,rank:i+1}));if(kind==='guild-weekly'){const groups=(await s.db.all('SELECT id,properties FROM guilds')).map((r:any)=>({id:Number(r.id),...JSON.parse(r.properties)})).sort((a:any,b:any)=>(b.warWins||0)-(a.warWins||0)||a.id-b.id);return (await s.db.all('SELECT m.player,m.guild FROM guild_members m JOIN players p ON p.id=m.player WHERE p.account IS NOT NULL')).map((r:any)=>({player:Number(r.player),rank:groups.findIndex(g=>g.id===Number(r.guild))+1}));}return (await s.db.all("SELECT e.player,e.rank FROM arena_entries e JOIN players p ON p.id=e.player WHERE e.mode='arena' AND p.account IS NOT NULL")).map((r:any)=>({player:Number(r.player),rank:Number(r.rank)}));}
// Persist ranking snapshots, due times and receipts. Sleeping hosts use the last
// saved rank for missed boundaries; they never invent historical rank changes.
export async function runScheduledJobs(game:FullGame){const s=game.store,c=game.config,now=s.clock();return s.db.transaction(async()=>{const warChanged=await settleWars(game);const allPending=await s.db.all('SELECT * FROM scheduled_jobs WHERE completed IS NULL ORDER BY due'),highWater=new Map((await s.db.all('SELECT kind,MAX(due) AS due FROM scheduled_jobs WHERE completed IS NOT NULL GROUP BY kind')).map((r:any)=>[r.kind,Number(r.due)]));
 for(const [kind,weekly] of [['arena-daily',false],['arena-weekly',true],['lottery-weekly',true],['guild-weekly',true]] as const){
  const pending=allPending.filter((j:any)=>j.kind===kind);if(!(kind==='guild-weekly'&&warChanged)&&pending.length&&pending.every((j:any)=>Number(j.due)>now)&&pending.some((j:any)=>Number(j.due)===Math.max(boundary(now,weekly),Number(highWater.get(kind)||0)+(weekly?7:1)*DAY)))continue;
  for(const job of pending){if(Number(job.due)>now)continue;const payload=JSON.parse(job.payload),step=(weekly?7:1)*DAY;
   for(let due=Number(job.due);due<=now;due+=step){const key=kind+':'+due,exists=due===Number(job.due)?job:await s.db.get('SELECT * FROM scheduled_jobs WHERE id=?',key);if(exists?.completed)continue;if(!exists)await s.db.run('INSERT INTO scheduled_jobs VALUES(?,?,?,?,?)',key,kind,due,job.payload,null);
    for(const entry of payload.entries||[]){const table=kind==='lottery-weekly'?'cslucky_rank_box':kind==='guild-weekly'?'war_rank_box':'arena_rank_box',row=c.rows(table).find(r=>entry.rank>=r.rank_start&&entry.rank<=r.rank_end),box=row?.[kind==='arena-weekly'?'box_id2':'box_id'];if(!box)continue;const map:Record<number,number>={1:1,2:2,4:4,5:5,6:6,7:7,8:12,9:11,10:8,11:13},reward=c.rows('box_drop').filter(r=>r.box_id===box&&r.amount>0&&map[r.type]).map(r=>({item_type:map[r.type],item_id:r.item_id,amount:r.amount}));if(!reward.length)continue;const mail=key+':'+entry.player,title=kind==='lottery-weekly'?'Weekly wheel reward':kind==='guild-weekly'?'Weekly guild ranking':weekly?'Weekly arena reward':'Daily arena reward';if(!await s.db.get('SELECT id FROM game_mail WHERE id=?',mail))await s.db.run('INSERT INTO game_mail VALUES(?,?,?,?,?,?,?,?)',mail,entry.player,title,'Rank '+entry.rank+' at the last saved ranking. Reset: '+new Date(due).toISOString(),JSON.stringify(reward),null,null,due);
    }
    await s.db.run('UPDATE scheduled_jobs SET completed=? WHERE id=?',now,key);
   }
  }
  const latest=await s.db.get('SELECT MAX(due) AS due FROM scheduled_jobs WHERE kind=? AND completed IS NOT NULL',kind),due=Math.max(boundary(now,weekly),Number(latest?.due||0)+(weekly?7:1)*DAY);await s.db.run('INSERT INTO scheduled_jobs VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload',kind+':'+due,kind,due,JSON.stringify({entries:await ranking(game,kind,now)}),null);
 }
 s.db.afterCommit(()=>{const state=runner(game);state.dirty=false;state.last=now;state.due=boundary(now,false);});
});}

export function acceptWarmJobs(game:FullGame,pending:any[],completed:any[]){const now=game.store.clock(),high=new Map(completed.map(r=>[r.kind,Number(r.due)]));if(pending.some(j=>Number(j.due)<=now))return false;for(const kind of ['arena-daily','arena-weekly','lottery-weekly','guild-weekly']){const weekly=kind!=='arena-daily',expected=Math.max(boundary(now,weekly),Number(high.get(kind)||0)+(weekly?7:1)*DAY);if(!pending.some(j=>j.kind===kind&&Number(j.due)===expected))return false;}game.store.db.afterCommit(()=>{const state=runner(game);state.last=now;state.due=boundary(now,false);state.dirty=false;});return true;}
