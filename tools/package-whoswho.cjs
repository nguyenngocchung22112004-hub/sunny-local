const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..'),stage=process.argv[2];if(!stage)throw Error('APK stage required');
for(const p of ['res/spine','res/spine_json'])fs.mkdirSync(path.join(stage,'assets',p),{recursive:true});
fs.copyFileSync(path.join(root,'client/whoswho/characters.png'),path.join(stage,'assets/res/spine/whoswho.png'));
fs.copyFileSync(path.join(root,'client/whoswho/skills.png'),path.join(stage,'assets/res/whoswho-skills.png'));
fs.copyFileSync(path.join(root,'assets/2023/ConfigData-whoswho.json'),path.join(stage,'assets/res/ConfigData.json'));
console.log('Packaged custom Who’s-Who art for Cocos 2D animations');
