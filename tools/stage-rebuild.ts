import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {LocalGame} from '../game.ts';
import {FullGame} from '../domain/game.ts';

// Copies a consistent legacy snapshot to an EMPTY isolated schema. Never updates sunny.
const schema=process.argv[2]||'sunny_stage_rebuild';
if(!/^sunny_stage_[a-z0-9_]+$/.test(schema))throw Error('A sunny_stage_* schema is required');
if(!process.env.DATABASE_URL)throw Error('DATABASE_URL required');
const game=new LocalGame(process.env.DATABASE_URL,new URL('../assets/ConfigData-en.json',import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1'),{schema,fullGame:false});
try{
 await game.ready;
 const snapshot=await game.db.get('SELECT (SELECT json_agg(a) FROM sunny.accounts a) AS accounts,(SELECT json_agg(s) FROM sunny.saves s) AS saves,(SELECT json_agg(b) FROM sunny.battles b) AS battles');
 for(const key of ['accounts','saves','battles'])snapshot[key]??=[];
 mkdirSync('backups',{recursive:true});const backup=join('backups','before-rebuild-'+Date.now()+'.json');writeFileSync(backup,JSON.stringify({version:1,created:new Date().toISOString(),...snapshot}),{mode:0o600});
 await game.db.transaction(async()=>{
  if(Number((await game.db.get('SELECT COUNT(*) AS n FROM accounts')).n))throw Error('Staging already contains accounts; refusing to overwrite it');
  for(const a of snapshot.accounts)await game.db.run('INSERT INTO accounts VALUES(?,?,?,?)',a.id,a.name,a.salt,a.password);
  for(const s of snapshot.saves)await game.db.run('INSERT INTO saves VALUES(?,?)',s.account,s.json);
  for(const b of snapshot.battles)await game.db.run('INSERT INTO battles VALUES(?,?,?,?,?,?)',b.sign,b.account,b.chapter,b.created,b.status==='open'?'cancelled':b.status,b.response);
  await game.db.get("SELECT setval('"+schema+".accounts_id_seq',COALESCE((SELECT MAX(id) FROM accounts),1),EXISTS(SELECT 1 FROM accounts)) AS id");
  game.full=new FullGame(game.db,game.config);await game.full.initialize();
  for(const a of snapshot.accounts){const row=await game.db.get('SELECT salt,password FROM accounts WHERE id=?',a.id);if(row.salt!==a.salt||row.password!==a.password)throw Error('Staging password verification failed');}
  for(const save of snapshot.saves){const row=await game.db.get('SELECT json FROM saves WHERE account=?',save.account);if(row.json!==save.json)throw Error('Legacy save changed during normalization');const old=JSON.parse(save.json),wallet=await game.full.store.wallet(Number(save.account));if(wallet.gold!==old.gold)throw Error('Normalized balance mismatch');}
 });
 console.log(JSON.stringify({schema,accounts:snapshot.accounts.length,saves:snapshot.saves.length,battleReceipts:snapshot.battles.length,passwordsPreserved:true,legacySavesPreserved:true,backup,handlers:game.full!.handlers.size}));
}finally{await game.close();}
