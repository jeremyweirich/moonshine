# Zodiac: Midjourney asset plan and prompts

Companion to `round4/HANDOFF.md`. That file holds the approved look (palette, type, masks).
This one covers what to generate with Midjourney and how to prompt it.

## Resources

- **[Beginner's Guide to Using AI for Game Assets](https://gamineai.com/blog/beginners-guide-ai-game-assets)** (Gamine AI, 2026).
  The source for the prompt structure and terminology below. Key takeaways:
  - Prompt formula: **`[Asset Type], [Description], [Style], [Dimensions], [Technical Requirements], game asset`**.
  - Vocabulary it uses: *game asset, game sprite, game character, game background, game environment,
    game interface, hand-painted style, transparent background, seamless tiling, tileable texture,
    sprite sheet, parallax layers, skybox, atmospheric elements, frames, icons, status bars,
    particle and VFX textures*. Mood words: *atmospheric, mysterious, whimsical*.
  - Workflow: plan the asset list first, write a style guide (style, palette, lighting, mood),
    **batch similar assets together** for consistency, generate several variations and pick,
    **keep a library of prompts that worked**, generate at 2x–4x the target size and scale down,
    PNG for sprites with transparency and JPG for backgrounds, name and version files clearly,
    test at several zoom levels, and check the tool's commercial-use license.
- **[Midjourney parameter list](https://docs.midjourney.com/docs/parameter-list)**: the article
  doesn't cover Midjourney parameters, so these come from the official docs (checked Dec 2026, V8.x).

### Translating the article's advice to Midjourney

The article's templates were written to be tool-agnostic. A few parts need translating:

| Article says | In Midjourney |
|---|---|
| Pixel dimensions in the prompt ("1920x1080", "64x64") | Midjourney ignores these. Use `--ar` for shape, and `--hd` (2048px, V8.1) to get the "generate big, scale down" headroom. |
| "transparent background" | Midjourney can't output alpha. Write `isolated on a plain flat parchment background` (or `plain white background`) and add `--no scenery, ground, shadow`, then cut out with a background remover. Keep the phrase "game asset" in. |
| "seamless tiling" / "tileable texture" | Add `--tile`. |
| Style guide / batch for consistency | Use `--sref <image>` with a render of a round 4 mockup (Beast4 ox mask, Title4 screen) and keep `--sw` the same across a batch. Fix a `--seed` per batch while iterating. |
| "Save prompts" | Log every keeper in the Prompt log at the bottom of this file. |
| (none) | `--no text, letters, watermark, signature, border` on almost everything. Midjourney loves fake calligraphy. |

`--raw` gives more literal results and tends to help UI and sprites. `--niji` (the Eastern-aesthetics
model) is worth an A/B test for spirit portraits, but expect it to drift toward anime.

## Style guide (shared blocks)

Paste these blocks into the `[Style]` slot so every prompt speaks the same language as round 4.

- **INK** (day/earth things, heroes, card art):
  `hand-painted traditional Chinese ink wash and watercolor on aged parchment, loose sumi-e brushwork, pooled pigment at the edges, dark sepia ink outlines, muted earthy palette with crimson and gold leaf accents, subtle paper grain`
- **ASTRAL** (sky, spirits in their star form, island 3):
  `pale starlight linework on deep indigo night sky, constellation points, soft blue glow, gold star accents, thin delicate strokes, ink wash clouds`
- **NIGHTMARE** (enemies):
  `creature made of bleeding black-indigo ink and smoke, ragged dissolving edges, glowing almond eyes with slit pupils, hand-painted ink wash, menacing but readable silhouette`

Palette words that map to the hex values in HANDOFF: parchment cream, sepia ink, crimson
(#8E2A26), bone white (#EDE2C8), warm gold (#E0A93C), night indigo (#05071A to #2A2A62),
moon cream (#EFE2C0). Midjourney doesn't read hex codes reliably, so use the words and rely on `--sref`.

Default tail: `--v 8.1 --hd --raw --no text, letters, watermark, signature`
(drop `--raw` for painterly pieces like backgrounds and card art if results feel stiff).

**Set up once:** export PNGs of the ox mask (ink and astral looks) and the title screen from the
round 4 mockups, upload them, and use them as `--sref` for everything. That ties the Midjourney
output to the art already approved.

## Asset list

### Your list

1. Island backgrounds
2. Spirit portraits
3. Unit sprites
4. Card frames
5. Card art, actual (a few)
6. Card art, placeholder

### Suggested additions, in priority order

1. **Nightmare (enemy) sprites, bosses and the treasure goblin.** The fight screen is half enemies, and
   the spec wants ~5 enemy types, one boss per island, a final boss and a goblin. Worth treating as
   their own batch separate from hero sprites, with their own NIGHTMARE style block so the two sides
   read apart at a glance on a small phone screen.
2. **Floor node / event tiles.** The floor screen shows 4 tall tiles (3 events + the fight) on every
   floor, so these are seen constantly: Recruit, Card shop, Equipment shop, Blacksmith, Tavern, Chest,
   Fight, plus later Mystic, Blessing and Free promotion. Cheap to make and big payoff.
3. **Parchment and panel textures.** Seamless tileable paper for event panels, the deck viewer and card
   bodies (the article's "tileable textures"). Also replaces the CSS noise grain if you prefer real paper.
4. **Card back.** One image, shown on draw/discard piles and card animations.
5. **Parallax layers for islands.** Split each island into sky / far islands / near clouds so the title
   screen's drifting clouds idea can carry into floor and fight screens.
6. **VFX textures.** Ink splash hit, brush slash, star sparkle, gold coin burst, shield glow. The spec
   calls battle feel the most important part, and these make the lunge-flash-number sequence land.
7. **Event NPC portraits.** Blacksmith, tavern keeper, mystic, shopkeeper. Gives events personality
   with one image each.
8. **Boss intro / key art splash.** One wide piece per island boss plus the final boss, and one key art
   for a store page or app icon later.

Skipping on purpose: **small UI icons** (gold, HP, actions, shield, keywords) and the **ZODIAC title
lettering**. Midjourney is weak at crisp, tiny, consistent icons and at lettering, and the round 4 work
already builds these as SVG. Use Midjourney only for a reference sheet if you want ideas.

## Prompts

Format follows the article: `[Asset Type], [Description], [Style], [Dimensions → --ar], [Technical], game asset`.
`{INK}`, `{ASTRAL}`, `{NIGHTMARE}` mean "paste the block above". `<sref>` means your uploaded round 4 PNG URLs.

### 1. Island backgrounds (portrait, behind the floor and fight screens)

The fight screen stacks enemy row, hero row and a hand of cards on top, so keep the middle calm and
put detail at the top and bottom edges.

- **Island 1, sunset, low altitude**
  `Game background, floating island at sunset just above a calm sea, terraced hills with pagoda roofs and pine trees, warm amber and rose sky, soft open space in the middle third, {INK}, atmospheric and whimsical, game environment --ar 9:19 --sref <sref> --hd --no text, characters, watermark`
- **Island 2, early night, high altitude, clouds**
  `Game background, small floating islands high above a sea of clouds in early night, stone bridges and hanging lanterns, first stars appearing, deep blue to violet sky, soft open space in the middle third, {INK}, ink wash clouds, atmospheric and mysterious, game environment --ar 9:19 --sref <sref> --hd --no text, characters, watermark`
- **Island 3, late night, astral**
  `Game background, island floating among stars and a huge pale moon, constellation lines across the sky, crystal and starlight flora, soft open space in the middle third, {ASTRAL}, mysterious, game environment --ar 9:19 --sref <sref> --hd --no text, characters, watermark`
- **Parallax layers** (suggestion 5): run the same island prompt three times with the layer swapped in:
  `parallax layer, only the far islands silhouette, isolated on plain flat parchment background` /
  `parallax layer, only drifting ink wash clouds, isolated on plain flat dark indigo background`.
  Add `--no ground, characters`.

Tip: generate 2–3 candidates per island (the spec wants 2–3 island variants eventually) by swapping the
description: bamboo grove, koi pond terraces, temple stair, crystal observatory.

### 2. Spirit portraits (the 12 zodiac animals)

The game draws the masks in SVG (Beast4), so these are for the select screen detail panel, story beats
and the end screen. Start with Ox.

- **Ink portrait**
  `Game character portrait, ox zodiac spirit wearing a ceremonial mask, broad horns, calm and powerful, bust shot facing forward, crimson cord and gold ornaments, {INK}, glowing almond eyes, isolated on plain flat parchment background, game asset --ar 3:4 --sref <sref> --hd --no text, body below chest`
- **Astral portrait** (same pose, for the sky / victory screen)
  `Game character portrait, ox zodiac spirit as a constellation, horns and face traced in star points and pale light, {ASTRAL}, isolated on plain flat night sky background, game asset --ar 3:4 --sref <sref> --hd --no text`

Batch all 12 with one `--seed` and the same `--sref`, changing only the animal and one or two traits
(rat: sharp whiskers, clever; tiger: striped brow, fierce; dragon: jade scales, whiskers; …).

### 3. Unit sprites (heroes on the board)

Units are small DOM elements that lunge and flash, so one static sprite per unit is enough. No sprite
sheet needed. I've assumed heroes are spirit-world warriors drawn in the INK style; swap the
description if you picture them differently.

- `Game character sprite, small ox-folk knight with a round bronze shield and spear, three-quarter view facing right, full body, bold readable silhouette, {INK}, isolated on plain flat parchment background, transparent background, game asset --ar 1:1 --sref <sref> --raw --hd --no text, ground, shadow, scenery`
- Same template for Squire (`young squire with a large shield, eager`), Priest (`robed temple priest with incense censer`).
- Starter Ox hero: reuse the spirit description but full body, `facing right, ready to charge`.

Test them at the real on-screen size (about 80px wide) before generating more: the article's "test at
multiple zoom levels" matters a lot here.

### 4. Nightmare sprites (suggested)

- **Regular enemy**
  `Game enemy sprite, small fast nightmare like a skittering ink-blot fox with too many tails, three-quarter view facing left, full body, {NIGHTMARE}, isolated on plain flat parchment background, transparent background, game asset --ar 1:1 --sref <sref> --raw --hd --no text, ground, scenery`
  Variants for the archetypes in the spec: `big slow nightmare like a hunched smoke ogre`,
  `tanky nightmare shell like a cracked black lacquer turtle`, `multi-attack nightmare like a swarm of ink moths`.
- **Island boss**
  `Game boss sprite, towering nightmare shaped like a corrupted temple guardian lion, cracked gold mask, ink smoke pouring from its mane, facing left, full body, {NIGHTMARE}, crimson accents, isolated on plain flat parchment background, game asset --ar 1:1 --hd --no text, ground`
- **Final boss**
  `Game boss sprite, the calamity itself, vast ink-black eclipse with a ring of twelve broken constellation chains, one huge slit eye, {NIGHTMARE} mixed with {ASTRAL}, isolated on plain flat night background, game asset --ar 1:1 --hd --no text`
- **Treasure goblin**
  `Game enemy sprite, greedy little nightmare imp clutching an overflowing sack of gold coins, coins spilling, mischievous, facing left, {NIGHTMARE}, warm gold highlights, isolated on plain flat parchment background, game asset --ar 1:1 --raw --hd --no text, ground`

### 5. Card frames

Midjourney won't give a pixel-exact empty art window, so use it for the ornament and build the final
frame in SVG/CSS (as with the masks), or trace it.

- `Game UI card frame, vertical playing card border, ornate thin gold and crimson lacquer trim with cloud scroll corners, empty plain parchment center, symmetrical, front view, flat, hand-painted, game interface --ar 5:7 --raw --hd --no text, characters, illustration in center`
- Rarity variants: swap trim to `bone and sepia ink trim` (common), `crimson lacquer trim` (uncommon),
  `gold leaf trim with star points` (rare).
- Category variants: `small blank emblem cartouche at the top` for Hero / Equipment / Standard.
- **Card back** (suggestion 4): `Game UI card back, vertical playing card, symmetrical zodiac wheel of twelve animal silhouettes around a gold star, deep indigo with gold linework, flat, front view, game interface --ar 5:7 --raw --hd --no text`

### 6. Card art, actual

For the starter deck. Frame the art window at a fixed ratio (say 4:3) and stick to it.

- **Javelin**: `Game card illustration, a bronze javelin streaking through the air trailing ink spray, dynamic diagonal, {INK}, game asset --ar 4:3 --sref <sref> --hd --no text, border, frame`
- **Gore**: `Game card illustration, an ox spirit lowering its horns and charging, dust and ink splashes, dynamic, {INK}, game asset --ar 4:3 --sref <sref> --hd --no text, border, frame`
- **Snort**: `Game card illustration, an ox spirit snorting a burst of warm breath that forms a glowing shield, {INK}, gold glow, game asset --ar 4:3 --sref <sref> --hd --no text, border, frame`
- **Prank**: `Game card illustration, a mischievous paper talisman scribbled with nonsense, fluttering, whimsical, {INK}, game asset --ar 4:3 --sref <sref> --hd --no text, border, frame`
- **Sword / Shield** equipment: `Game card illustration, a single [jian sword / round bronze shield] resting on a silk cloth, still life, {INK}, game asset --ar 4:3 --hd --no text, border, frame`

### 7. Card art, placeholder

Goal: something nicer than a grey box that clearly reads as "not final". One image per *category or
effect*, reused across many cards. Use `--draft` while exploring to halve the cost.

- `Game card placeholder illustration, single bold ink brush ensō circle with a small [crimson sword glyph / blue shield glyph / gold star glyph / green sprout glyph], minimal, lots of empty parchment, sumi-e, game asset --ar 4:3 --raw --no text, letters`
  Map glyphs to effects: sword = damage, shield = shield, sprout = buff/growth, star = draw/action,
  chain = equipment, mask = hero.

### 8. Floor node / event tiles (suggested)

Tall tiles, four side by side on the floor screen.

`Game UI tile illustration, [EVENT], {INK}, warm lantern light, centered subject, vertical composition, game asset --ar 1:2 --sref <sref> --hd --no text, letters, border`

- Recruit: `a lantern-lit gate where a hooded spirit waits to join`
- Card shop: `a merchant's stall of hanging paper talismans`
- Equipment shop: `a weapons rack of spears, swords and shields`
- Blacksmith: `a forge with glowing anvil and sparks`
- Tavern: `a cosy tea house doorway with paper lanterns`
- Chest: `a red lacquer chest with gold clasps, glowing from within`
- Mystic: `a smoky shrine with a floating crystal`
- Blessing: `a small stone shrine with a falling star`
- Fight: `a torn sky where nightmare ink pours down` (use `{NIGHTMARE}` here)

### 9. Textures (suggested)

- `Game texture, aged parchment paper, subtle fibres and faint tea stains, soft even lighting, hand-made paper, seamless tiling, tileable texture, game asset --tile --ar 1:1 --raw --no text, objects`
- Same for `dark indigo silk with faint star flecks` (night panels) and `crimson lacquer with gold flecks` (buttons/frames).

### 10. VFX textures (suggested)

`Game VFX texture, [EFFECT], isolated on plain flat black background, high contrast, centered, game asset --ar 1:1 --raw --no text, background details`

Effects: `single ink splash impact burst`, `curved brush stroke slash`, `four-point star glint`,
`burst of gold coins`, `pale blue protective glow ring`. Black backgrounds are easy to key out or set to
a "screen" blend mode in CSS.

### 11. Event NPCs and splash art (suggested)

- NPC: `Game character portrait, [blacksmith: burly boar-folk smith with soot-stained apron / tavern keeper: plump rabbit-folk host with teapot / mystic: veiled snake-folk seer], bust shot, {INK}, isolated on plain flat parchment background, game asset --ar 3:4 --sref <sref> --hd --no text`
- Boss intro: `Game key art, [boss description] rising over [island] , dramatic low angle, {NIGHTMARE}, cinematic, game asset --ar 9:19 --sref <sref> --hd --no text`

## Workflow checklist (from the article)

1. Upload the round 4 `--sref` images first.
2. Do one asset type at a time (batching). Lock a `--seed` while you iterate on a prompt.
3. Make 4+ variations, pick, then upscale.
4. Export: PNG for sprites, portraits, VFX and frames; JPG (or WebP) for backgrounds.
5. Name files `zodiac_<type>_<subject>_v<n>.png`, e.g. `zodiac_unit_knight_v2.png`.
6. Check at real phone size (390px wide) and at 2x.
7. Log the prompt below. Check Midjourney's current commercial-use terms for your plan before shipping.

## Prompt log

| Date | Asset | Prompt (or diff from template) | Seed | Result file | Keep? |
|---|---|---|---|---|---|
| | | | | | |
