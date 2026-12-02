import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,Script} from 'node:vm';
test('skipping the scripted intro waits for durable progress, retries failures and never completes a real battle',()=>{
 let reply:any,calls=0,entered=0,paused=0;const context:any=createContext({GameGuideStep:0,isInGuildMode:true,gamePlayer:{isFighting:true},NumUnit:{prompts:()=>{}},Loading:{add:()=>{}},LoginLogic:{initPlayerStart:()=>entered++},BattleManager:{shared:()=>({pauseProcess:()=>paused++})}});new Script(readFileSync(new URL('../client/Original.js',import.meta.url),'utf8')).runInContext(context);context.SunnyOriginal.request=(command:string,params:any,callback:any)=>{assert.equal(command,'SetLastGuide');assert.equal(params[0],1);calls++;reply=callback;};context.SunnyOriginal.finishIntro();context.SunnyOriginal.finishIntro();assert.equal(calls,1);assert.equal(entered,0);reply('Offline');assert.equal(context.GameGuideStep,0);assert.equal(entered,0);context.SunnyOriginal.finishIntro();assert.equal(calls,2);reply(null);assert.equal(entered,1);assert.equal(paused,1);assert.equal(context.GameGuideStep,1);assert.equal(context.isInGuildMode,false);assert.equal(context.gamePlayer.isFighting,false);
});
