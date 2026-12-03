# Recovered 2023 client

The recovered SR Ultimate 1.0.0.2 package supplies the 2023 client scripts,
resources, configuration and combat sources. This is a reconstructed private
backend, not the original publisher's server or proof of the final official update.
Who's-Who and the proposed SSR-to-UR artwork are not included.

## Deployment and save isolation

`npm start` starts the gateway. The root retains the original 2021 config and
`DATABASE_SCHEMA`. Set `CONTENT_2023_SCHEMA=sunny_2023` to enable `/2023` with
its separate config, combat bundle and saves. Both profiles use the existing
Free Render service. Disabling this variable turns off only the 2023 route.

The source `sunny` schema remains intact. The 2023 copy includes all 24 tables,
passwords, wallets, inventory, heroes and reward receipts. Team/hero XP is
translated to preserve level and progress within the level. Existing hero IDs,
qualities and personal balances are preserved. Open fights are cancelled in
the copied schema. Subsequent progress in the two versions is independent.

Backup/clone tools require the private runtime file outside Git. Clone tools
refuse a populated destination. Do not rerun them against a played save.
Private backups and personal-login.json must never be committed.

## APK

The existing native wrapper and signing key are retained. The local prepared
stage is `work/upgrade-2023/android/apk-local` under the parent workspace.
All 464 recovered JS files must occupy the priority `assets/src` directory;
`tools/verify-2023-assets.cjs` verifies their hashes before building. MP3/OGG
resources must be stored uncompressed for Android audio file descriptors.

Set private personal-login.json host to
`https://sunny-singapore.onrender.com/2023`, then run
`tools/build-original.ps1`. `-AssetsOnly` is valid only when the unsigned APK
already contains the verified 2023 scripts/resources. The APK contains the
requested saved login: treat it as a personal artifact and do not publish it.

## Verification

- MuMu instance 3, ADB 127.0.0.1:16480 only; no physical-phone tests.
- Restored 2023 city/menu, English/Vietnamese restart and login, VIP/milestones,
  Marco model/skills, Sabaody victory/reward and first free reset observed.
- Automated coverage includes isolated gateway authentication, migration XP,
  Marco combat determinism, 500 floors, reset receipts, second reset cost,
  monthly counters and restart persistence.
- Cloud database smoke: 32 commands passed; personal level 14 and all wallet
  balances matched the source snapshot. 24 private tables retain RLS.
- This does not establish exhaustive coverage of every skill, event or floor.
  Some original labels remain in English in Vietnamese mode.

Native screenshots and private parity/smoke reports remain outside Git.

## Vietnamese APK 0.4.1

`client/Vietnamese-content.json` contains 3,767 display-string translations
recovered by matching the 2023 English/Vietnamese config rows and their IDs.
`client/Vietnamese.js` adds missing labels, formatted/quantity strings and
captions for selected English bitmap text. The builder embeds both before
Original.js. Engine/config numbers, IDs, network messages and saves are not
translated. Switching back to English disables the display substitutions.

The build increments Android versionCode to 5 / versionName to 0.4.1. Run one
full build when changing Android metadata; subsequent private-profile or JS
updates can use `-AssetsOnly`. The new APK uses the existing signing key and
2023 endpoint, so it can be installed over 0.4.0 without clearing app data.

QA verified shop purchase, achievement and daily reward claims, wheel spin,
inventory/detail screens and opening advanced modes. Read smoke on deployed
2023 returned 31/31 commands; client/localization tests returned 13/13.
This is not an assertion of exhaustive manual coverage of every event/skill.

## Deep QA and APK 0.4.2

Android versionCode 6 / versionName 0.4.2 adds a fallback panel for the missing
`LostTowerRes.newpanel_reward_bg` reference, preventing the tower reward title,
item and OK button from overlapping. Opponent name/rank/power rows are separated
in the cross-server challenge picker. Lost Tower selection labels are translated.

The 2023-config regression run covers 15 scenarios, including five-item awakening
requirements, level-based VIP, campaign, 500-floor Sabaody, tower, expedition,
lottery, social and guild war. Legacy expectations were adjusted for the 2023
500-floor limit and disabled recharge XP thresholds. Native QA verified a tower
win and free/paid chests, skill 89->90 costing 89000 gold, exclusive 3x5 cross-arena
selection, a cross-arena win with rank 29->26, and the cooldown-clear purchase.
All gameplay mutations used sunnyqa1203. The personal account was not used for
spending or battle tests. MuMu remains hidden and is controlled only through ADB.
