/* Additive content for the restored 2023 client. No recovered scripts are replaced. */
var SunnyWhoWho={
 text:function(en,vn){return languagePack==='vn'?vn:en;},
 model:function(id){
  var node=new cc.Node(),body=cc.Sprite.create('res/spine/whoswho.png',Number(id)===11601?cc.rect(820,0,954,887):cc.rect(0,0,760,887));
  body.setAnchorPoint(0.5,0);body.setScale(210/887);node.addChild(body);node.setCascadeColorEnabled(true);node.setCascadeOpacityEnabled(true);
  node.update=function(){};node.getArmature=node.getDisplay=function(){return body;};
  node.addEventListener=function(callback){node.complete=callback;};node.setPause=function(value){if(value)body.pause();else body.resume();};
  node.gotoAndPlay=function(name){
   body.stopAllActions();body.setPosition(0,0);body.setRotation(0);body.setOpacity(255);name=name||'wait';
   if(name==='wait'||name==='run'||name==='win'){
    var duration=name==='run'?0.14:0.65,dy=name==='run'?6:3;
    body.runAction(cc.repeatForever(cc.sequence(cc.moveBy(duration,0,dy),cc.moveBy(duration,0,-dy))));return;
   }
   var motion=name==='death'?cc.spawn(cc.rotateTo(0.5,80),cc.fadeTo(0.5,70)):name==='hit'?cc.sequence(cc.moveBy(0.08,-10,0),cc.moveBy(0.18,10,0)):cc.sequence(cc.spawn(cc.moveBy(0.16,22,0),cc.rotateTo(0.16,10)),cc.spawn(cc.moveBy(0.32,-22,0),cc.rotateTo(0.32,0)));
   body.runAction(cc.sequence(motion,cc.callFunc(function(){if(node.complete)node.complete({getMovementID:function(){return name;},getArmature:function(){return node;}});}))); 
  };return node;
 },
 frame:function(file,rect,size,name){
  var image=cc.Sprite.create(file,rect),target=cc.RenderTexture.create(size,size);
  // Render targets use a vertically inverted texture in the native Cocos renderer.
  image.setScaleX(size/rect.width);image.setScaleY(-size/rect.height);image.setPosition(size/2,size/2);
  target.begin();image.visit();target.end();
  var frame=cc.SpriteFrame.create(target.getSprite().getTexture(),cc.rect(0,0,size,size));
  cc.spriteFrameCache.addSpriteFrame(frame,name);this.targets.push(target);
 },
 install:function(){
  if(this.installed||!Config.hero[11600])return;this.installed=true;this.targets=[];
  this.frame('res/spine/whoswho.png',cc.rect(220,0,460,460),92,'head_11600.jpg');
  this.frame('res/spine/whoswho.png',cc.rect(1180,0,460,460),92,'head_11601.jpg');
  for(var i=0;i<6;i++){
   var id=i<5?21601+i:11600;this.frame('res/whoswho-skills.png',cc.rect((i%3)*512,Math.floor(i/3)*512,512,512),100,'skill_'+id+'.png');
  }
  // Higher awakened variants use the same five authored skill illustrations.
  for(var j=0;j<3;j++){var advanced=cc.spriteFrameCache.getSpriteFrame('skill_'+(21601+j)+'.png');cc.spriteFrameCache.addSpriteFrame(advanced,'skill_'+(31601+j)+'.png');cc.spriteFrameCache.addSpriteFrame(advanced,'skill_'+(21606+j)+'.png');}
  var createModel=NumUnit.CreateCharModle;NumUnit.CreateCharModle=function(id,isSpine){return Number(id)===11600||Number(id)===11601?SunnyWhoWho.model(id):createModel(id,isSpine);};
  // These two models are Cocos sprites, not native Spine skeletons. Listing them
  // as .skel files makes the old native cache try to dispose a missing skeleton.
  var needed=NumUnit.GetNeedLoadRes;NumUnit.GetNeedLoadRes=function(name,isSpine,isChar){return (isChar&&/^(11600|11601)$/.test(String(name)))||/^charactor_1160[01]$/.test(String(name))?[]:needed(name,isSpine,isChar);};
  var heroIcon=Hero.getHeroAwakenIconId,qualityIcon=Hero.getIconByHeroIdNQuality;
  Hero.getHeroAwakenIconId=function(hero){return Number(hero.config.id)===11600?(hero.quality.quality>=12?'11601':'11600'):heroIcon(hero);};
  Hero.getIconByHeroIdNQuality=function(id,q){return Number(id)===11600?(q>=12?'11601':'11600'):qualityIcon(id,q);};
  if(Hero.heroLimit2.indexOf(11600)<0)Hero.heroLimit2.push(11600);
  var enter=MainSceneLayer.prototype.onEnter;MainSceneLayer.prototype.onEnter=function(){enter.call(this);var owner=this;var b=SunnyOriginal.loginButton(this,"WHO'S-WHO",900,525,function(){SunnyWhoWho.open(owner);});b.setSize(cc.size(150,42));b.setTitleFontSize(18);b.setLocalZOrder(5);b.schedule(function(){b.setVisible(!owner.drop_menu||!owner.drop_menu.isOpen);},0.2);};
  if(languagePack==='vn'){
   var names={11600:'Đòn Nanh',21601:'Nanh Săn Mồi',21602:'Vuốt Xé Rách',21603:'Đột Kích',21604:'Bản Năng Săn Mồi',21605:'Thú Săn Thức Tỉnh',31601:'Nanh Săn Mồi II',31602:'Vuốt Xé Rách II',31603:'Đột Kích II'};
   for(var id in names){var s=Config.skill[id];s.name=names[id];s.intro=id==='21602'?'Gây sát thương vật lý và chảy máu trong 3 giây. Tái áp dụng làm mới thời gian.':id==='21604'||id==='21605'?'Tăng công vật lý vĩnh viễn; sát thương chảy máu cũng tăng theo.':'Gây sát thương vật lý lên kẻ địch.';s.intro2=s.intro;s.intro3='Hiệu quả tăng theo cấp kỹ năng.';}
   Config.hero[11600].intro2='Thức tỉnh vĩnh viễn mở hào quang tím.';
   Config.hero[11600].intro='Thú săn hệ vật lý: dồn sát thương, gây chảy máu và thức tỉnh vĩnh viễn với hào quang tím.';
   for(var t=15701;t<=15703;t++){if(Config.task[t]){Config.task[t].name='Con Đường Thú Săn '+(t-15700);Config.task[t].task_desc="Hoàn thành thử thách thức tỉnh của Who's-Who.";}}
   Config.item[21600].name="Mảnh Who's-Who";Config.item[21600].desc='Thu thập mảnh để chiêu mộ và thức tỉnh Who\'s-Who.';
  }
  cc.log('SUNNY WHOSWHO_ASSETS_READY');
 },
 open:function(owner){
  SunnyOriginal.request('WhoWhoInfo',[],function(error,data){if(error){NumUnit.prompts(error);return;}
   var modal=new cc.LayerColor(cc.color(0,0,0,185));owner.addChild(modal,10000);
   NumUnit.initScale9Sprite(568,320,850,550,modal,2);
   SunnyOriginal.panelLabel(modal,"WHO'S-WHO  ·  "+(data.awakened?'UR':'SSR'),568,555,28);
   var model=NumUnit.CreateCharModle(data.awakened?11601:11600,true);model.setPosition(350,205);model.gotoAndPlay('wait');modal.addChild(model);
   function line(text,y,size){var n=SunnyOriginal.panelLabel(modal,text,735,y,size||19);n.setDimensions(cc.size(430,0));n.setHorizontalAlignment(cc.TEXT_ALIGNMENT_CENTER);return n;}
   line(SunnyWhoWho.text('Physical burst · Bleeding','Dồn sát thương vật lý · Chảy máu'),490);
   line(SunnyWhoWho.text('Story wins today: ','Thắng cốt truyện hôm nay: ')+data.wins+'/'+data.required,445,23);
   line(SunnyWhoWho.text('5 verified wins → 20 shards/day. Sweeps do not count.','5 trận thắng → 20 mảnh/ngày. Không tính quét ải.'),405);
   line(SunnyWhoWho.text('Awaken at quality 11: 6 equipped slots, six Lv10 fruits, 200 shards, five Poneglyphs and 3 awakening quests.','Thức tỉnh ở bậc 11: đủ 6 ô trang bị, 6 trái cấp 10, 200 mảnh, 5 Poneglyph và 3 nhiệm vụ thức tỉnh.'),340,18);
   line(SunnyWhoWho.text('Progress and awakening are permanent. Daily reset: 05:00 Vietnam.','Tiến trình và thức tỉnh được lưu vĩnh viễn. Làm mới ngày: 05:00 Việt Nam.'),260,17);
   function action(cmd){SunnyOriginal.request(cmd,[],function(e){if(e){NumUnit.prompts(e);return;}modal.removeFromParent();SunnyWhoWho.open(owner);});}
   var gift=SunnyOriginal.loginButton(modal,data.owned?SunnyWhoWho.text('OWNED','ĐÃ SỞ HỮU'):SunnyWhoWho.text('CLAIM FREE HERO','NHẬN TƯỚNG MIỄN PHÍ'),420,145,function(){action('ClaimWhoWho');});gift.setTitleFontSize(16);gift.setEnabled(!data.owned);
   var shards=SunnyOriginal.loginButton(modal,data.dailyClaimed?SunnyWhoWho.text('CLAIMED','ĐÃ NHẬN'):SunnyWhoWho.text('CLAIM 20 SHARDS','NHẬN 20 MẢNH'),740,145,function(){action('ClaimWhoWhoDaily');});shards.setEnabled(data.wins>=5&&!data.dailyClaimed);
   var close=SunnyOriginal.loginButton(modal,SunnyWhoWho.text('CLOSE','ĐÓNG'),900,555,function(){modal.removeFromParent();});close.setSize(cc.size(110,40));
  });
 }
};
