import {test} from 'node:test';
import assert from 'node:assert/strict';
import pg from 'pg';
import {postgresOptions} from '../storage.ts';

test('literal percent signs do not crash PostgreSQL URI parsing',()=>{
 const options=postgresOptions('postgresql://owner:pass%word%@db.example.com:5432/postgres');
 const client=new pg.Client(options);
 assert.equal(client.connectionParameters.password,'pass%word%');
 assert.equal(client.connectionParameters.host,'db.example.com');
 assert.equal((options.ssl as any).rejectUnauthorized,true);
});
test('existing encoded special characters remain unchanged',()=>{
 const options=postgresOptions('postgresql://owner:p%25%40%3A%2F@db.example.com/postgres?sslmode=disable');
 const client=new pg.Client(options);
 assert.equal(client.connectionParameters.password,'p%@:/');
 assert.equal((options.ssl as any).rejectUnauthorized,true);
});
test('invalid UTF-8 escapes produce a safe configuration error',()=>{
 assert.throws(()=>postgresOptions('postgresql://owner:pass%AB@db.example.com/postgres'),(e:any)=>e.code==='DATABASE_URL_ENCODING'&&!e.message.includes('pass%AB'));
});
