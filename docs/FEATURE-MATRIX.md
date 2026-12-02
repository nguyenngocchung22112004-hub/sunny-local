# APK command inventory

Source: recovered APK 1.0.0.5. A reference is evidence of use, not proof of a completed feature.

| Wire command | Category | References | Contract | Implementation |
|---|---|---:|---|---|
| Connected | transport-event | 13 | requires-source-review | not-implemented |
| Disconnected | transport-event | 2 | requires-source-review | not-implemented |
| ConectError | transport-event | 0 | requires-source-review | not-implemented |
| ServerDown | transport-event | 0 | requires-source-review | not-implemented |
| Login | game | 18 | LocalGame transport/auth handler | implemented |
| CreateRole | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| Time | game | 6 | LocalGame transport/auth handler | implemented |
| PlayerInfo | game | 4 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| GetHeros | game | 4 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| SkillUpgradeInfo | game | 2 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| UpgradeSkill | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| BagInfo | game | 4 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| UseItem | game | 26 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| SellEquip | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| SellItem | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| SellManyItems | game | 3 | requires-source-review | not-implemented |
| GetItems | game | 0 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| LearnEquip | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| HeroEquip | game | 0 | requires-source-review | not-implemented |
| Sweep | game | 1 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| UpgradeQuality | game | 7 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| BuyGoods2 | game | 26 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| SpInfo | game | 7 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| ChangeIcon | game | 5 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| ChangeFrame | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| ChapterInfo | game | 4 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| ChapterCountInfo | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| GetSecrets | game | 4 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| BuyBox | game | 4 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| Hero2Soul | game | 2 | requires-source-review | not-implemented |
| Hero | game | 4 | requires-source-review | not-implemented |
| Item | game | 2 | requires-source-review | not-implemented |
| Equip | game | 2 | requires-source-review | not-implemented |
| Beast | game | 2 | requires-source-review | not-implemented |
| PlayerAttr | game | 6 | requires-source-review | not-implemented |
| BeastInfo | game | 15 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| UnlockBreast | game | 6 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| UpgradeBeastByEquip | game | 6 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| UpgradeBeastByStone | game | 6 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| DailyTaskAward | game | 1 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| ReceiveAchievement | game | 17 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| ShopInfo | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| BuyShopGoods | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| Goods2Crit | game | 1 | requires-source-review | not-implemented |
| GetSoulShopInfo | game | 2 | requires-source-review | not-implemented |
| BuySoulShopItem | game | 3 | requires-source-review | not-implemented |
| DailyInfo | game | 22 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| ServerInfo | game | 26 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| SignIn | game | 5 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| SignInInfo | game | 6 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| SignInCharge | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| ArenaFight | game | 4 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| ArenaFightHistory | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| ArenaInfo | game | 6 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| ArenaRank | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| PlayerArenaInfo | game | 9 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| SetArenaLineup | game | 2 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| MatchFighters | game | 6 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| ClearArenaFightCD | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| DarkArenaInfo | game | 6 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| DarkArenaRank | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| PlayerDarkArenaInfo | game | 9 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| MatcDarkhFighters | game | 6 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| SetDarkArenaLineup | game | 13 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| DarkArenaFight | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| ClearDarkArenaFightCD | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| DarkArenaFightHistory | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| DarkArenaFightHistoryInfo | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| ReceiceDarkArenaRecordPoint | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| CrossDarkArenaInfo | game | 6 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| CrossDarkArenaRank | game | 9 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| CrossPlayerDarkArenaInfo | game | 9 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| CrossMatcDarkhFighters | game | 6 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| CrossSetDarkArenaLineup | game | 7 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| CrossDarkArenaFight | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| CrossClearDarkArenaFightCD | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| CrossDarkArenaFightHistory | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| CrossDarkArenaFightHistoryInfo | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| CrossReceiceDarkArenaRecordPoint | game | 6 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| CrossDarkArenaAllRankInfo | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| BeforeFight | game | 1 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| BeforeSpecialFight | game | 1 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| AfterFight | game | 2 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| NinjaFightInfo | game | 13 | requires-source-review | not-implemented |
| OpenNinjaFightBox | game | 3 | requires-source-review | not-implemented |
| ResetNinjaFight | game | 3 | requires-source-review | not-implemented |
| BeforeNinjaFight | game | 2 | requires-source-review | not-implemented |
| AfterNinjaFight | game | 2 | requires-source-review | not-implemented |
| SetNinjaFightDifficult | game | 3 | requires-source-review | not-implemented |
| GetNinjaPassData | game | 3 | requires-source-review | not-implemented |
| MessageInfo | game | 6 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| ReadMessage | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| LanternInfo | game | 2 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| Lantern | game | 3 | requires-source-review | not-implemented |
| GetAllEvents | game | 9 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| GetAllEventsProcess | game | 9 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| GetEventProcess | game | 0 | requires-source-review | not-implemented |
| ReceivedEventAward | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| GetLastDialog | game | 6 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| SetLastDialog | game | 1 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| BuyWorldChatCount | game | 9 | requires-source-review | not-implemented |
| Chat | game | 27 | requires-source-review | not-implemented |
| ChatMessage | game | 18 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| GetChatFightData | game | 6 | requires-source-review | not-implemented |
| AddBlack | game | 3 | requires-source-review | not-implemented |
| BlackList | game | 9 | requires-source-review | not-implemented |
| RemoveFromBlack | game | 3 | requires-source-review | not-implemented |
| GetPlayerId | game | 3 | requires-source-review | not-implemented |
| GetPlayerInfo | game | 6 | requires-source-review | not-implemented |
| SendLatern | game | 3 | requires-source-review | not-implemented |
| UseGiftBagCode | game | 3 | requires-source-review | not-implemented |
| ReceiveFirstRecharge | game | 2 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| ReceiveVipGiftBag | game | 5 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| ResetChapter | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| GMBuyRMBGoods | admin | 0 | requires-source-review | not-implemented |
| CreateOrder | game | 8 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| GetLastGuide | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| SetLastGuide | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| Get | game | 6 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| Set | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| DailyGet | game | 62 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| MidnightGet | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| GetChapterPerDayCountMulti | game | 6 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| HasSepcialChapterOpenInEvent | game | 9 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| CreateGroup | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| SearchGroup | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| ApplyGroup | game | 6 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| CancelApplyGroup | game | 6 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| GroupMembers | game | 12 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| PlayerGroupInfo | game | 33 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| GroupApplyLogList | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| SetGroupRole | game | 12 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| ExitGroup | game | 9 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| GroupSetting | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| AduitGroupApplyLog | game | 6 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| GroupEventLogs | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| Worship | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| ReceiveWorship | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| GetWorShipGold | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| SetGroupNotice | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| TransferBoss | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| SetGroupFightLineup | game | 3 | requires-source-review | not-implemented |
| SetGroupFightLineupEx | game | 1 | requires-source-review | not-implemented |
| ExtendGroupBoss | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| GetGroupHires | game | 24 | requires-source-review | not-implemented |
| GetPlayerHires | game | 6 | requires-source-review | not-implemented |
| GetPlayerHireEx | game | 3 | requires-source-review | not-implemented |
| SetHire | game | 3 | requires-source-review | not-implemented |
| RemoveHire | game | 3 | requires-source-review | not-implemented |
| PlayerTreasure | game | 12 | requires-source-review | not-implemented |
| GetAllHeroStatus | game | 6 | requires-source-review | not-implemented |
| DugTreasure | game | 3 | requires-source-review | not-implemented |
| TreasureInfo | game | 6 | requires-source-review | not-implemented |
| SearchTreasure | game | 3 | requires-source-review | not-implemented |
| ReviceTreasure | game | 3 | requires-source-review | not-implemented |
| HeroRecall | game | 3 | requires-source-review | not-implemented |
| BeforePlunderTreasure | game | 2 | requires-source-review | not-implemented |
| AfterPlunderTreasure | game | 2 | requires-source-review | not-implemented |
| ResetTreasureLinneup | game | 3 | requires-source-review | not-implemented |
| PlunderHistoryInfo | game | 3 | requires-source-review | not-implemented |
| PlunderHistorys | game | 3 | requires-source-review | not-implemented |
| GetTreasureDropMulti | game | 3 | requires-source-review | not-implemented |
| Registration | game | 3 | requires-source-review | not-implemented |
| GroupFightStatus | game | 5 | requires-source-review | not-implemented |
| OpponentInfo | game | 9 | requires-source-review | not-implemented |
| GroupFightInfo | game | 3 | requires-source-review | not-implemented |
| GetHeroLineup | game | 6 | requires-source-review | not-implemented |
| BattleInfo | game | 3 | requires-source-review | not-implemented |
| GetGroupFighter | game | 6 | requires-source-review | not-implemented |
| BeforeGroupFight | game | 0 | requires-source-review | not-implemented |
| AfterGroupFight | game | 3 | requires-source-review | not-implemented |
| GroupRank | game | 3 | requires-source-review | not-implemented |
| GroupFightHistorys | game | 3 | requires-source-review | not-implemented |
| GroupFightHistoryInfo | game | 6 | requires-source-review | not-implemented |
| GroupStatus | game | 3 | requires-source-review | not-implemented |
| DynamicBattleInfo | game | 1 | requires-source-review | not-implemented |
| HireStatusInfo | game | 3 | requires-source-review | not-implemented |
| HireStatus | game | 1 | requires-source-review | not-implemented |
| GetGroupResource | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| GetGroupInfo | game | 3 | requires-source-review | not-implemented |
| GetGroupLinuUp | game | 3 | requires-source-review | not-implemented |
| BestMatchGroups | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| TaskInfo | game | 9 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| RefreshTask | game | 6 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| BeforeTaskFight | game | 2 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| AfterTaskFight | game | 2 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| TaskSweep | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| PlayerSchoolInfo | game | 6 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| BeforeSchoolFight | game | 2 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| AfterSchoolFight | game | 2 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| CompleteSchoolWithoutFight | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| SchoolSweep | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| Secret | game | 1 | requires-source-review | not-implemented |
| DeleteSecret | game | 1 | requires-source-review | not-implemented |
| UpgradeSecret | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| WearSecret | game | 6 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| UnWearSecret | game | 6 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| ReleaseSecret | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| PlayerTowerInfo | game | 6 | requires-source-review | not-implemented |
| BeforeTowerFight | game | 2 | requires-source-review | not-implemented |
| AfterTowerFight | game | 2 | requires-source-review | not-implemented |
| GetTowerLayer | game | 14 | requires-source-review | not-implemented |
| OpenTowerBox | game | 3 | requires-source-review | not-implemented |
| CheckTowerTime | game | 6 | requires-source-review | not-implemented |
| NoEndTowerInfo | game | 9 | requires-source-review | not-implemented |
| NoEndTowerRank | game | 3 | requires-source-review | not-implemented |
| BeforeNoEndTowerFight | game | 2 | requires-source-review | not-implemented |
| AfterNoEndTowerFight | game | 2 | requires-source-review | not-implemented |
| OpenNoEndTowerBox | game | 3 | requires-source-review | not-implemented |
| Lucky | game | 6 | requires-source-review | not-implemented |
| LuckyInfo | game | 9 | requires-source-review | not-implemented |
| LuckyLogs | game | 3 | requires-source-review | not-implemented |
| PlayerLuckyInfo | game | 12 | requires-source-review | not-implemented |
| CsLuckRank | game | 3 | requires-source-review | not-implemented |
| CsLucky | game | 3 | requires-source-review | not-implemented |
| CsPlayerLuckyInfo | game | 15 | requires-source-review | not-implemented |
| CsLuckyBigLogs | game | 3 | requires-source-review | not-implemented |
| CsLuckyLogs | game | 3 | requires-source-review | not-implemented |
| CsLuckyInfo | game | 12 | requires-source-review | not-implemented |
| GetLvRewardInfo | game | 5 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| GetLvReward | game | 2 | requires-source-review | not-implemented |
| GetHeroAwakeTasks | game | 6 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| GenerateAwakeTask | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| GMAddItem | admin | 0 | requires-source-review | not-implemented |
| GMAddEquip | admin | 0 | requires-source-review | not-implemented |
| GMAddHero | admin | 0 | requires-source-review | not-implemented |
| GMAddStone | admin | 0 | requires-source-review | not-implemented |
| GMAddTeamExp | admin | 0 | requires-source-review | not-implemented |
| GMAddHeroExp | admin | 0 | requires-source-review | not-implemented |
| ReloadBaseData | admin | 0 | requires-source-review | not-implemented |
| GMAddSp | admin | 0 | requires-source-review | not-implemented |
| GMOnDay | admin | 0 | requires-source-review | not-implemented |
| GMRecharge | admin | 0 | requires-source-review | not-implemented |
| GMAddGold | admin | 0 | requires-source-review | not-implemented |
| GMSetSkillCount | admin | 0 | requires-source-review | not-implemented |
| GMResetTask | admin | 0 | requires-source-review | not-implemented |
| SetGroupFightStatus | game | 0 | requires-source-review | not-implemented |
| GMAddGroupResource | admin | 0 | requires-source-review | not-implemented |
| GMCompleteAllChapter | admin | 0 | requires-source-review | not-implemented |
| GMResetSpecialChapter | admin | 0 | requires-source-review | not-implemented |
| GMSetMyGroupStatus | admin | 0 | requires-source-review | not-implemented |
| GMCalDarkArenaPoint | admin | 0 | requires-source-review | not-implemented |
| GMSendArenaReward | admin | 0 | requires-source-review | not-implemented |
| GMAddDarkArenaPoint | admin | 0 | requires-source-review | not-implemented |
| GMClearSecret | admin | 0 | requires-source-review | not-implemented |
| GMSetGroupStatus | admin | 0 | requires-source-review | not-implemented |
| ResetTower | game | 0 | requires-source-review | not-implemented |
| ResetTowerEx | game | 0 | requires-source-review | not-implemented |
| GMSendFiveStar | admin | 0 | requires-source-review | not-implemented |
| GetFaceBookUrl | game | 3 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| check_user | game | 2 | requires-source-review | not-implemented |
| check_any_sdk_user | game | 0 | requires-source-review | not-implemented |
| check_vietnam_user | game | 0 | requires-source-review | not-implemented |
| check_funpax_user | game | 0 | requires-source-review | not-implemented |
| RechargeSuccess | game | 1 | requires-source-review | not-implemented |
| FiveStar | game | 3 | requires-source-review | not-implemented |
| check_funpax_user | game | 0 | requires-source-review | not-implemented |
| SweepSpecial | game | 1 | implemented; see REBUILD-STATUS.txt for test and APK coverage | backend-preview |
| SweepNinja | game | 1 | requires-source-review | not-implemented |
