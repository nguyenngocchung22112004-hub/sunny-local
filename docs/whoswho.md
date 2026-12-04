# Who’s-Who 0.5.0

The restored 2023 profile adds hero 11600, shard item 21600, five skills 21601–21605, higher-quality replacements 31601–31603 and awakening quests 15701–15703. Stats and equipment progression use Rob Lucci as the baseline; artwork is separate. Physical bleeding uses the recovered engine's effect 45 on both server and client.

Run `node tools/prepare-whoswho.cjs` after modifying the additive content generator. It leaves the recovered base configuration untouched. Enable `WHOSWHO_ENABLED=true` on the existing gateway to select the expanded configuration and require client build 7. Set it to false to roll back content selection. Do not roll back after players acquire the new hero without a compatible configuration retaining that hero.

Use APK 0.5.0 (Android version code 7). Existing 2023 APKs receive a clear update message. Original 2021 authentication/content stays separate. Install the signed APK over the previous application to retain application data; use the same server account. Personal APKs include the owner's saved login and must not be uploaded to public releases.

Open WHO'S-WHO in the city to claim the normal hero once. Complete five verified story wins to claim 20 shards per server day (05:00 Vietnam reset). Sweeps, losses and duplicate settlements do not count. Claims and daily progress use existing transactional player systems and reward receipts; no database migration is required.

First awakening follows the original quality 11 → 12 rules: six equipped slots, six level 10 fruits, 200 shards, Poneglyphs 21401–21405 and all three awakening quests. The awakened appearance persists on relogin. Higher quality progression retains the original fruit/shard/material requirements.

QA uses only MuMu instance 3, Sunny QA Auto, at 127.0.0.1:16480. A separate ADB server on port 5038 avoids interference with the desktop's usual ADB server. `tools/start-whoswho-qa.ts` creates an isolated SQLite QA server on port 8874; its fixture script is limited to the `whoswhonative` account in that local database. Never use fixtures on the personal account or phone.
