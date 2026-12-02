const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../../../work/decoded/res_common/src'));
const files=['utils/Common.js','netWork/PackageWriter.js','netWork/PackageReader.js','baseConfig/ConfigSkill.js','baseConfig/ConfigHero.js','baseModel/Hero.js','baseModel/Skill.js','baseModel/Equip.js','utils/SCRandom.js',...['BattleEvent','BattleSkillEffect','BattleIdea','BattleAction','BattleModle','ReplayData','BattleAI','BattleActionGenerater','BattleUnit','MonsterUnitGenerater','BattleManager'].map(f=>'modules/battle/'+f+'.js')];
const sources=files.map(file=>{const source=fs.readFileSync(path.join(root,file),'utf8');return {file,sha256:crypto.createHash('sha256').update(source).digest('hex'),source};});
const contracts=['modules/guide/GameGuide.js','modules/login/LoginLogic.js'].map(file=>{const source=fs.readFileSync(path.join(root,file),'utf8');return {file,sha256:crypto.createHash('sha256').update(source).digest('hex'),source};});
fs.writeFileSync(path.join(__dirname,'../assets/engine.json'),JSON.stringify({origin:'Recovered Sunny Rebirth APK 1.0.0.5; no open-source license established',sources,contracts}));
console.log(JSON.stringify({files:files.length,bytes:sources.reduce((n,s)=>n+s.source.length,0)}));
