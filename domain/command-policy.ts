// Unlisted commands retain the conservative write/full-notification path.
const readOnly=new Set(`Time BagInfo GetHeros GetSecrets BeastInfo ChapterInfo GetLastGuide GetLastDialog GetFaceBookUrl Get DailyGet MidnightGet DailyInfo ServerInfo ChapterCountInfo GetChapterPerDayCountMulti HasSepcialChapterOpenInEvent GetItems GetHeroAwakeTasks GetLvRewardInfo LanternInfo SignInInfo MessageInfo GetAllEvents GetAllEventsProcess CaptainGoals NoEndTowerInfo NoEndTowerRank GetNinjaPassData GetAllHeroStatus GetTreasureDropMulti PlunderHistorys PlunderHistoryInfo PlayerGroupInfo BestMatchGroups SearchGroup GroupEventLogs GetGroupResource GetWorShipGold GetPlayerId GetPlayerInfo BlackList ChatMessage GetChatFightData GroupFightHistoryInfo GetGroupLinuUp LuckyInfo PlayerLuckyInfo LuckyLogs CsLuckyInfo CsPlayerLuckyInfo CsLuckyLogs CsLuckRank CsLuckyBigLogs DarkArenaFightHistory CrossDarkArenaFightHistory ArenaFightHistory DarkArenaFightHistoryInfo CrossDarkArenaFightHistoryInfo`.split(' '));
const stateOnly=new Set(`ShopInfo GetSoulShopInfo NinjaFightInfo PlayerTowerInfo GetTowerLayer CheckTowerTime TaskInfo PlayerSchoolInfo PlayerTreasure TreasureInfo SearchTreasure GetPlayerHires GetPlayerHireEx GetGroupHires GroupFightInfo OpponentInfo GetGroupInfo GetGroupFighter HireStatusInfo BattleInfo GetHeroLineup GroupFightHistorys GroupRank GroupFightStatus ArenaInfo DarkArenaInfo CrossDarkArenaInfo CrossDarkArenaAllRankInfo ArenaRank DarkArenaRank CrossDarkArenaRank PlayerArenaInfo PlayerDarkArenaInfo CrossPlayerDarkArenaInfo MatchFighters MatcDarkhFighters CrossMatcDarkhFighters`.split(' '));
const preferences=new Set(['Set','SetLastGuide','SetLastDialog','CancelFight']);
const attributes=new Set(['BeforeFight','BeforeSpecialFight','BuyGoods2','ChangeIcon','ChangeFrame']);
export const rankingChanges=new Set(['ArenaInfo','ArenaFight','CsLucky','ApplyGroup','CreateGroup','ExitGroup','AduitGroupApplyLog']);
export function commandPolicy(command:string){
 if(readOnly.has(command))return {readOnly:true,effects:'none',regenerate:false};
 if(stateOnly.has(command)||preferences.has(command))return {readOnly:false,effects:'none',regenerate:false};
 if(command==='Login'||command==='PlayerInfo')return {readOnly:false,effects:'none',regenerate:true};
 if(command==='SpInfo'||command==='SkillUpgradeInfo')return {readOnly:false,effects:'attributes',regenerate:false};
 return {readOnly:false,effects:attributes.has(command)?'attributes':'all',regenerate:true};
}
