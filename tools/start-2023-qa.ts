import {readFileSync} from 'node:fs';
import {startGateway} from '../gateway.ts';
const app=startGateway({port:8873,host:'127.0.0.1',legacyDb:'backups/qa2021-empty.sqlite',contentDb:readFileSync('backups/qa2023-latest.txt','utf8').trim(),fullGame:true});await app.ready;await app.modern!.game.ready;console.log('2023 QA ready on local port 8873');for(const signal of ['SIGINT','SIGTERM'] as const)process.on(signal,()=>app.close().then(()=>process.exit()));
