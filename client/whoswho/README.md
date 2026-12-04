# Who’s-Who artwork

Created with the built-in `image_gen.imagegen` tool on 2026-12-04 for this personal game rebuild.

- `characters.png`: 1774 × 887 RGBA. Normal red horned-mask hunter on the left; permanently awakened hunter with purple aura on the right.
- `skills.png`: 1536 × 1024 RGBA, three columns and two rows. Fang strike, bleeding claws, pouncing slash, hunter instinct, awakened predator, normal strike.

Prompt briefs: create original, polished 2D chibi game art inspired by the user's Who’s-Who reference; red horned mask and suit, pink shaggy cloak, black gloves and boots; matching normal and purple-aura awakened forms on transparent background. Create six matching illustrated skill icons, no text, numbers, or watermark.

The client reads texture regions directly and makes 92 px portrait frames and 100 px skill frames using Cocos RenderTexture. `SunnyWhoWho.model` supplies basic whole-body idle, run, attack, hit, death and win animations. This version is not a limb-by-limb animation rig. It does not load or remove native Spine skeletons for the two new model IDs.
