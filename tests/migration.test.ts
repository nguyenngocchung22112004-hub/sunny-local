import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {LocalGame} from '../game.ts';
import {migrate} from '../tools/migrate.ts';
import {openDatabase} from '../storage.ts';

test('migration preserves passwords/save/receipts and refuses overwrite',{skip:!process.env.TEST_MIGRATION_DATABASE_URL},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sunny-migrate-')),file=join(dir,'save.sqlite'),url=process.env.TEST_MIGRATION_DATABASE_URL!;
 const config=new URL('../assets/ConfigData-en.json',import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1');
 const local=new LocalGame(file,config);let remote:any;
 try{
 const [id]=await local.auth('signup',['migrated','password']);await local.command(id,'LocalUpgrade',[11010]);const b=await local.command(id,'BeforeFight',[50011,1,'11010,11060,11050']);const reward=await local.command(id,'AfterFight',[b.sign,true,3]);const before=await local.view(id);await local.close();
 const result=await migrate(file,url,join(dir,'backups'));assert.ok(existsSync(result.backup));assert.equal(result.accounts,1);
 remote=new LocalGame(url,config);const login=await remote.auth('signin',['migrated','password']);assert.equal(login[0],id);assert.deepEqual(await remote.view(id),before);assert.deepEqual(await remote.command(id,'AfterFight',[b.sign,true,3]),reward);
 await assert.rejects(()=>migrate(file,url,join(dir,'backups')),/Destination has accounts/);assert.deepEqual(await remote.view(id),before);
 const source=new DatabaseSync(file,{readOnly:true});assert.equal(JSON.parse(String(source.prepare('SELECT json FROM saves').get()!.json)).gold,before.gold);source.close();
 }finally{if(remote)await remote.close();rmSync(dir,{recursive:true,force:true});}
});
