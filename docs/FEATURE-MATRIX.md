# APK command inventory

Source: recovered APK 1.0.0.5. A reference is evidence of use, not proof of a completed feature.

| Wire command | Category | References | Contract | Implementation |
|---|---|---:|---|---|
| Connected | transport-event | 13 | client connection lifecycle, not a server gameplay request | transport-event |
| Disconnected | transport-event | 2 | client connection lifecycle, not a server gameplay request | transport-event |
| ConectError | transport-event | 0 | client connection lifecycle, not a server gameplay request | transport-event |
| ServerDown | transport-event | 0 | client connection lifecycle, not a server gameplay request | transport-event |
| Login | game | 18 | LocalGame transport/auth handler | implemented |
| CreateRole | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| Time | game | 6 | LocalGame transport/auth handler | implemented |
| PlayerInfo | game | 4 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GetHeros | game | 4 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| SkillUpgradeInfo | game | 2 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| UpgradeSkill | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| BagInfo | game | 4 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| UseItem | game | 26 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| SellEquip | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| SellItem | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| SellManyItems | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GetItems | game | 0 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| LearnEquip | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| HeroEquip | game | 0 | requires-source-review | not-implemented |
| Sweep | game | 1 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| UpgradeQuality | game | 7 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| BuyGoods2 | game | 26 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| SpInfo | game | 7 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| ChangeIcon | game | 5 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| ChangeFrame | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| ChapterInfo | game | 4 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| ChapterCountInfo | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GetSecrets | game | 4 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| BuyBox | game | 4 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| Hero2Soul | game | 2 | server notification, not a client request | server-event |
| Hero | game | 4 | server notification, not a client request | server-event |
| Item | game | 2 | server notification, not a client request | server-event |
| Equip | game | 2 | server notification, not a client request | server-event |
| Beast | game | 2 | server notification, not a client request | server-event |
| PlayerAttr | game | 6 | server notification, not a client request | server-event |
| BeastInfo | game | 15 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| UnlockBreast | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| UpgradeBeastByEquip | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| UpgradeBeastByStone | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| DailyTaskAward | game | 1 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| ReceiveAchievement | game | 17 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| ShopInfo | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| BuyShopGoods | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| Goods2Crit | game | 1 | old payment/SDK event; personal server uses earned rewards and Captain Milestones | inactive-external |
| GetSoulShopInfo | game | 2 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| BuySoulShopItem | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| DailyInfo | game | 22 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| ServerInfo | game | 26 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| SignIn | game | 5 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| SignInInfo | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| SignInCharge | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| ArenaFight | game | 4 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| ArenaFightHistory | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| ArenaInfo | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| ArenaRank | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| PlayerArenaInfo | game | 9 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| SetArenaLineup | game | 2 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| MatchFighters | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| ClearArenaFightCD | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| DarkArenaInfo | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| DarkArenaRank | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| PlayerDarkArenaInfo | game | 9 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| MatcDarkhFighters | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| SetDarkArenaLineup | game | 13 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| DarkArenaFight | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| ClearDarkArenaFightCD | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| DarkArenaFightHistory | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| DarkArenaFightHistoryInfo | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| ReceiceDarkArenaRecordPoint | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| CrossDarkArenaInfo | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| CrossDarkArenaRank | game | 9 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| CrossPlayerDarkArenaInfo | game | 9 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| CrossMatcDarkhFighters | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| CrossSetDarkArenaLineup | game | 7 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| CrossDarkArenaFight | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| CrossClearDarkArenaFightCD | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| CrossDarkArenaFightHistory | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| CrossDarkArenaFightHistoryInfo | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| CrossReceiceDarkArenaRecordPoint | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| CrossDarkArenaAllRankInfo | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| BeforeFight | game | 1 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| BeforeSpecialFight | game | 1 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| AfterFight | game | 2 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| NinjaFightInfo | game | 13 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| OpenNinjaFightBox | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| ResetNinjaFight | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| BeforeNinjaFight | game | 2 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| AfterNinjaFight | game | 2 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| SetNinjaFightDifficult | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GetNinjaPassData | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| MessageInfo | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| ReadMessage | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| LanternInfo | game | 2 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| Lantern | game | 3 | server notification, not a client request | server-event |
| GetAllEvents | game | 9 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GetAllEventsProcess | game | 9 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GetEventProcess | game | 0 | requires-source-review | not-implemented |
| ReceivedEventAward | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GetLastDialog | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| SetLastDialog | game | 1 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| BuyWorldChatCount | game | 9 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| Chat | game | 27 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| ChatMessage | game | 18 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GetChatFightData | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| AddBlack | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| BlackList | game | 9 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| RemoveFromBlack | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GetPlayerId | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GetPlayerInfo | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| SendLatern | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| UseGiftBagCode | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| ReceiveFirstRecharge | game | 2 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| ReceiveVipGiftBag | game | 5 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| ResetChapter | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GMBuyRMBGoods | admin | 0 | requires-source-review | not-implemented |
| CreateOrder | game | 8 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GetLastGuide | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| SetLastGuide | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| Get | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| Set | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| DailyGet | game | 62 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| MidnightGet | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GetChapterPerDayCountMulti | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| HasSepcialChapterOpenInEvent | game | 9 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| CreateGroup | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| SearchGroup | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| ApplyGroup | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| CancelApplyGroup | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GroupMembers | game | 12 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| PlayerGroupInfo | game | 33 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GroupApplyLogList | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| SetGroupRole | game | 12 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| ExitGroup | game | 9 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GroupSetting | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| AduitGroupApplyLog | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GroupEventLogs | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| Worship | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| ReceiveWorship | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GetWorShipGold | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| SetGroupNotice | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| TransferBoss | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| SetGroupFightLineup | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| SetGroupFightLineupEx | game | 1 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| ExtendGroupBoss | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GetGroupHires | game | 24 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GetPlayerHires | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GetPlayerHireEx | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| SetHire | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| RemoveHire | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| PlayerTreasure | game | 12 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GetAllHeroStatus | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| DugTreasure | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| TreasureInfo | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| SearchTreasure | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| ReviceTreasure | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| HeroRecall | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| BeforePlunderTreasure | game | 2 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| AfterPlunderTreasure | game | 2 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| ResetTreasureLinneup | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| PlunderHistoryInfo | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| PlunderHistorys | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GetTreasureDropMulti | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| Registration | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GroupFightStatus | game | 5 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| OpponentInfo | game | 9 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GroupFightInfo | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GetHeroLineup | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| BattleInfo | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GetGroupFighter | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| BeforeGroupFight | game | 0 | requires-source-review | not-implemented |
| AfterGroupFight | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GroupRank | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GroupFightHistorys | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GroupFightHistoryInfo | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GroupStatus | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| DynamicBattleInfo | game | 1 | server notification, not a client request | server-event |
| HireStatusInfo | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| HireStatus | game | 1 | requires-source-review | not-implemented |
| GetGroupResource | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GetGroupInfo | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GetGroupLinuUp | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| BestMatchGroups | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| TaskInfo | game | 9 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| RefreshTask | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| BeforeTaskFight | game | 2 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| AfterTaskFight | game | 2 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| TaskSweep | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| PlayerSchoolInfo | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| BeforeSchoolFight | game | 2 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| AfterSchoolFight | game | 2 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| CompleteSchoolWithoutFight | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| SchoolSweep | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| Secret | game | 1 | server notification, not a client request | server-event |
| DeleteSecret | game | 1 | server notification, not a client request | server-event |
| UpgradeSecret | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| WearSecret | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| UnWearSecret | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| ReleaseSecret | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| PlayerTowerInfo | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| BeforeTowerFight | game | 2 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| AfterTowerFight | game | 2 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GetTowerLayer | game | 14 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| OpenTowerBox | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| CheckTowerTime | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| NoEndTowerInfo | game | 9 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| NoEndTowerRank | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| BeforeNoEndTowerFight | game | 2 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| AfterNoEndTowerFight | game | 2 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| OpenNoEndTowerBox | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| Lucky | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| LuckyInfo | game | 9 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| LuckyLogs | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| PlayerLuckyInfo | game | 12 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| CsLuckRank | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| CsLucky | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| CsPlayerLuckyInfo | game | 15 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| CsLuckyBigLogs | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| CsLuckyLogs | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| CsLuckyInfo | game | 12 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GetLvRewardInfo | game | 5 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GetLvReward | game | 2 | APK level reward table is empty; use Captain Milestones | replaced |
| GetHeroAwakeTasks | game | 6 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| GenerateAwakeTask | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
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
| GetFaceBookUrl | game | 3 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| check_user | game | 2 | old payment/SDK event; personal server uses earned rewards and Captain Milestones | inactive-external |
| check_any_sdk_user | game | 0 | requires-source-review | not-implemented |
| check_vietnam_user | game | 0 | requires-source-review | not-implemented |
| check_funpax_user | game | 0 | requires-source-review | not-implemented |
| RechargeSuccess | game | 1 | old payment/SDK event; personal server uses earned rewards and Captain Milestones | inactive-external |
| FiveStar | game | 3 | old payment/SDK event; personal server uses earned rewards and Captain Milestones | inactive-external |
| check_funpax_user | game | 0 | requires-source-review | not-implemented |
| SweepSpecial | game | 1 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
| SweepNinja | game | 1 | implemented; see REBUILD-STATUS.txt for rules and verification coverage | backend-rebuilt |
