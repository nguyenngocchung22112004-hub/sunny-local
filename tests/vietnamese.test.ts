import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,Script} from 'node:vm';
test('Vietnamese display translation preserves English mode, unknown names and numeric data',()=>{
 const calls:any[]=[],ctx:any=createContext({languagePack:'vn',NumUnit:{initLabel:(...args:any[])=>{calls.push(args);return 'label';},initImage:()=>null},cc:{},ccui:{}});
 new Script(readFileSync(new URL('../client/Vietnamese.js',import.meta.url),'utf8')).runInContext(ctx);
 ctx.SunnyVietContent=JSON.parse(readFileSync(new URL('../client/Vietnamese-content.json',import.meta.url),'utf8'));
 const vi=ctx.SunnyVietnamese;assert.equal(vi.text('Lv 10  500 Diamonds'),'Cấp 10  500 kim cương');assert.equal(vi.text('Marco'),'Marco');assert.equal(vi.text(500),500);
 assert.notEqual(vi.text('Mace (s)x10'),'Mace (s)x10');assert.match(vi.text('Mace (s)x10'),/ ×10$/);assert.equal(vi.text('[f18]Ranking[/f]'),'[f18]Xếp hạng[/f]');
 const pack={change_language:'change language',menubeast:'Boss Challenge',rule:'15 nakamas',NoEndRuleText:'old'};vi.install(pack);
 assert.equal(pack.change_language,'Đổi ngôn ngữ');assert.equal(pack.rule,'15 đồng đội');assert.match(pack.NoEndRuleText,/800 kim cương/);
 assert.equal(ctx.NumUnit.initLabel(10,20,'parent',22,'Ranking'),'label');assert.equal(calls[0][4],'Xếp hạng');assert.equal(calls[0][2],'parent');
 ctx.languagePack='en';assert.equal(vi.text('Ranking'),'Ranking');ctx.NumUnit.initLabel(10,20,'parent',22,'Ranking');assert.equal(calls[1][4],'Ranking');
});
