import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {openDatabase} from '../storage.ts';

// Destination is deliberately empty-only. Sessions are not copied: sign in again.
export async function migrate(source:string,destination:string,backupDir:string){
 if(!/^postgres(ql)?:/.test(destination))throw Error('Destination must be PostgreSQL');
 const input=new DatabaseSync(resolve(source),{readOnly:true});let db:any;
 try{
  if(input.prepare('PRAGMA integrity_check').get()?.integrity_check!=='ok')throw Error('SQLite integrity check failed');
  mkdirSync(backupDir,{recursive:true});
  const backup=join(backupDir,'before-cloud-'+new Date().toISOString().replace(/[:.]/g,'-')+'.sqlite');
  input.exec("VACUUM INTO '"+backup.replaceAll("'","''")+"'");
  const accounts=input.prepare('SELECT * FROM accounts ORDER BY id').all();
  const saves=input.prepare('SELECT * FROM saves ORDER BY account').all();
  const battles=input.prepare('SELECT * FROM battles ORDER BY sign').all();
  if(accounts.length!==saves.length)throw Error('Account/save count mismatch');
  for(const s of saves)JSON.parse(String(s.json));
  db=await openDatabase(destination);await db.initialize();
  await db.transaction(async()=>{
   const count=await db.get('SELECT COUNT(*) AS count FROM accounts');
   if(Number(count.count)!==0)throw Error('Destination has accounts. Import refused to prevent overwriting progress.');
   for(const a of accounts)await db.run('INSERT INTO accounts(id,name,salt,password) VALUES(?,?,?,?)',a.id,a.name,a.salt,a.password);
   for(const s of saves)await db.run('INSERT INTO saves(account,json) VALUES(?,?)',s.account,s.json);
   for(const b of battles)await db.run('INSERT INTO battles VALUES(?,?,?,?,?,?)',b.sign,b.account,b.chapter,b.created,b.status==='open'?'cancelled':b.status,b.response);
   await db.get("SELECT setval('sunny.accounts_id_seq',COALESCE((SELECT MAX(id) FROM accounts),1),EXISTS(SELECT 1 FROM accounts)) AS id");
   for(const a of accounts){const found=await db.get('SELECT name,salt,password FROM accounts WHERE id=?',a.id);if(found.name!==a.name||found.salt!==a.salt||found.password!==a.password)throw Error('Account verification failed');}
   for(const s of saves){const found=await db.get('SELECT json FROM saves WHERE account=?',s.account);if(found.json!==s.json)throw Error('Save verification failed');}
  });
  return {accounts:accounts.length,saves:saves.length,battles:battles.length,backup};
 }finally{input.close();if(db)await db.close();}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const root=dirname(dirname(fileURLToPath(import.meta.url)));
 if(!process.env.DATABASE_URL)throw Error('Set DATABASE_URL locally; do not paste credentials into chat.');
 const result=await migrate(process.argv[2]||join(root,'data/sunny.sqlite'),process.env.DATABASE_URL,join(root,'backups'));
 console.log('Verified import:',JSON.stringify(result));
}
