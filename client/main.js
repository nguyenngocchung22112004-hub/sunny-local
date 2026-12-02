var gateip='',gameFrom='Local',languagePack='en',h5_language='en';
var languageWritablePath='',MUL_LANGUAGE=true,NEED_RESTART=false;
var LANSTR={},Cache={},resource_language=[],WINSIZE=null;
cc.game.onStart=function(){
 cc.view.setDesignResolutionSize(1136,640,cc.ResolutionPolicy.SHOW_ALL);
 cc.view.resizeWithBrowserSize(true);
 jsb.fileUtils.setSearchPaths(['assets/','assets/res_en/','assets/res_common/','res_en/','res_common/']);
 cc.loader.loadJs(['src/Files.js'],function(){cc.loader.loadJs(jsFiles,function(){cc.loader.loadJs(['local/Original.js'],function(){SunnyOriginal.boot();});});});
};
cc.game.run();
