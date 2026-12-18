# Zodiac: implementation notes

A roguelike deckbuilding autobattler. Zodiac spirits, pulled from the stars by a calamity, fight nightmares to get back to the sky.

## 0. Where the design lives

The design is in this folder: [SPEC.md](SPEC.md) (rules), [MECHANICS.md](MECHANICS.md) (spirits, packages, elements), [EVENTS.md](EVENTS.md) and [BLESSINGS.md](BLESSINGS.md). Card-by-card data is in the **Zodiac cards** Google Sheet in the Drive "Zodiac" folder. When the design disagrees with the code, the design wins.

This file keeps only what's about the code.

## 1. Stack and repo

Match `jeremyweirich/spider` (and `muster`):

- TypeScript, React 19, Vite, Vitest, same versions as spider. No other runtime dependencies.
- `vite.config.ts` with `base: "./"` so it works under the Pages subpath.
- GitHub Pages via `.github/workflows/pages.yml` copied from spider (every push to `main` runs `npm test`, `npm run build` and deploys).
- Scripts: `dev`, `build` (`tsc --noEmit && vite build`), `preview`, `typecheck`, `test`.
- Layout:
  - `src/game/`: pure TypeScript rules, no React (deck, fight, run, events). Fully testable.
  - `src/data/`: cards, heroes, enemies, fights, islands, events, `tuning.ts` (all magic numbers).
  - `src/components/`: React UI that only draws state and dispatches actions.
  - `tests/`: Vitest tests for the rules.
- Seeded RNG (mulberry32, like `muster/src/sim/rng.ts`). The seed is shown on screen and can be set via `?seed=123`, so runs are reproducible. A `?seed=` applies to the first run started from the page.
- DOM + CSS for rendering (cards are DOM elements; animations are CSS transitions driven by an event queue). No canvas.
- Portrait, phone-first: ~390×844 with touch input; on desktop the same layout sits in a centered column (max width ~480px). No hover-only interactions.

## 2. Names in code

- Action cards are `category: "standard"`, because "actions" is also the per-turn resource.
- Heroes are "minions" in the design docs; packages are "mechanics" in code.
- Card text is generated from effects in `src/game/cards.ts`. Effect vocabulary: `damage(n, ifWard?)`, `shield(n)`, `buff(atk, hp, times?, x?)`, `heal(n, overgrowth?, perHealing?)`, `ward(n, leftmost?)`, `chill(n)`, `poison(n)`, `push(n)` (move an enemy left), `echo` (copy the next card), `attackNow(times?, heft?)`, `draw(n, discount?)`, `gainAction(n)`, `starlight(n)` (heals the player), `equip(atk, hp)`, `grant(ability)`, `flurry`, `triggerDawn`, `afterDawn(n, then)`, `damagePerDawn(n)`, `duskDawn`; Healing `regrow(n)`, `regrowOvergrowth`, `damageAll(n)`, `healToDamage`; Thick `maxHpHit(pct)`, `shieldIfBig(n, min)`, `exhaustForMore` (sets `FightState.choice`, answered by `resolveChoice`), `gainedHit(pct)`, `doubleMaxHp`, `massHit(pct)`; Ward `skipAttack`, `breakWard`, `reforge(max)`, `returnIfBroken(free?)`, `watchful(shield)`, `unyielding`; Yoke `swapLeft`, `perNeighbor(atk, hp)`, `shareLoad(heal)`, `borrowAttack(pct)`, `harness`, `perYoke(atk, hp)`, `absorbRight`. `shield`, `buff`, `heal`, `ward` and `regrow` take `to` (`all`, `adjacent`, `withRight`, `withLeft`) to spread from the target; `CardLevel.needs` (`ward`, `left`, `right`) narrows ally targets.
- Abilities: triggers `dawn`, `dawnEffect`, `onAttack`, `everyNCards(n)`, `passive`, `healed(hurt?)`, `allyHealed`, `enter`, `wardBreak`, `allyWardBreak`, `gainMaxHp`, `gainShield`, `afterAttack`, `leftAttacks`, `leftLeaves`, `cleanup`; scopes add `right`, `it` (the unit the trigger is about), `allEnemies`, `frontEnemy`, `secondEnemy`, `attacker`. An ability with `yoke: true` reads "Yoke: …"; one from equipment carries `from` (its card uid) so One Body can move it. Passive effects (`shareDamage`, `shareHealing`, `twin`, `heft`, `shieldStrike`, `maxHpBonus`, `wardPower`, `wardMin`, `overgrowAll`, `aura`, `maxHpMult`, `cardMaxHp`, `starbound`, `dawnEcho`) are read where they apply. In `fight.ts` everything funnels through a few functions: `heal` (Overgrowth, healed triggers, Nurse Cow's share), `buff`/`grow` (max HP gains with Earth Mother, Loam Pouch, Growing Boar; `maxHpGained` for Avalanche), `damageUnit`/`wardBroke` (Ward minimum, Unyielding, every break payoff), `power`/`attackOf` (what an attack deals: auras, Heft, Shield, Saber; shown as `Unit.strike` in the view), and `fire`, which resolves matching abilities from `abilitiesOf` (Starbound Yoke adds its neighbors' Yoke abilities) with a guard so an ability can't set itself off again.
- Units carry `ward`, `chill` and `poison`. A hit checks Ward, then Shield; a Yoke sharer takes half (rounded down) of what gets past both, and the rest comes off HP. Poison ticks after the enemy phase (past Ward and Shield); Chill halves at cleanup; Ward never expires. A discounted card (`CardInst.discount`, from Scurry) keeps the discount until it's played; `cardCost` gives the cost to pay.
- Pools: `SPIRIT_MECHANICS`, `POOL_SHAPE`, `SIGNATURE_SHAPE` and `MECHANIC_ELEMENT` in `src/data/mechanics.ts`; each built pool in `src/data/pools/` (`dawn`, `healing`, `thick`, `ward`, and Ox's signature `yoke`; the newer files use the builders in `kit.ts`). Signature cards use the signature name as their pool id (e.g. `pool: "yoke"`). `cardElement` in `src/game/cards.ts` resolves a card's element. Runs offer only built mechanic pools and the spirit's signature pool.
- Starter cards: the 12 spirit actions (`SPIRIT_CARDS`, each with `spirit`) and Hesitation (`NIGHTMARES`, category `nightmare`) in `src/data/cards.ts`; starting heroes in `src/data/heroes.ts` (only Ox). `starterDeck(spirit)` builds the 15-card deck. Tests keep the old placeholder cards (Knight, Squire, Priest, Sword…) as fixtures in `tests/fixtures.ts`, registered with `registerCards`; they're never offered.
- Events: `EVENTS` and `eventInfo(kind, spirit)` in `src/data/events.ts`. Pig's Trough is EventKind `trough` (removal); playing as Pig shows a plain stall instead. Hero events per island are `HERO_EVENTS` (recruit, `heroShop`, `promotion`); `EventState.refresh` is the free refresh left, and the golden promotion's extra slots live on the hero card (`CardInst.slots`, added in `heroSlots`). Island rewards are `TUNING.bossRewards` (floor → extra actions/draw), kept on the run as `bonusActions` / `bonusDraw` and passed to `startFight`.
- Hero stat words low/med/high mean 2/5/10, written out as numbers in the pool files.
- Fight scripts: `FLOOR_FIGHTS` (indexed by floor − 1) and `FINAL_FIGHT` in `src/data/fights.ts`. Floor fights name their boss `BOSS`; `makeFloor` draws one per floor from `BOSS_POOLS[island − 1]` (`src/data/enemies.ts`), skipping bosses in `run.bossesMet`, and stores it as the fight node's `bossId`. `withBoss(def, bossId)` fills the slot.
- Bosses (docs/ENEMIES.md): data and rules text (`ability`) in `src/data/enemies.ts`, numbers in `TUNING.bosses`, mechanics in `src/game/bosses.ts` as hooks that `fight.ts` calls at fixed points (arrival, round start, Dawn, after the draw, card played, end of your turn, Dusk, before and after each enemy hit, `modifyHit`/`afterHit` around every hit, end of the enemy phase, cleanup, death). Boss state lives on `Unit.bs` and `Unit.rounds` (rounds on the board, 1 on arrival). Minions (Firecracker, Drummer, Husk) and the Weaver are in `MINIONS`/`OTHERS`. `atStart`/`onShuffle` card lists are shuffled in at the start of the fight and at each reshuffle; cards a fight makes get uids from 1,000,000 up (`fightCard`), and `CardInst.temp` cards exhaust at the end of the turn. A fight is won when the last boss on the board dies. `countdown` gives a boss's next scheduled move (shown as a badge) and `unitTag` the label under a unit (Asleep, Toll in N, the weather, the element). Enemy stats scale with the island and fight unless `fixed` (Night Foals); `attackByIsland` overrides the attack (Imps); `TUNING.bossHp` multiplies boss HP per island.
- Hits carry a `DamageSource` (`{ unit }` for attacks and hero abilities, `{ card }` for card damage; none for Poison and boss effects), for The Bronze Mirror and The Turning Wyrm.

## 3. Rules engine

- Rules actions clone the state and return `{ state, steps }`; each step carries a view snapshot that the UI plays back.
- On a lost or abandoned fight (`leaveLostFight`) the run is restored to the snapshot taken just before it (deck, gold, HP, RNG state) and goes back to the floor screen.
- The damage preview runs Dusk and the battle phase on a copy of the state.
- Battle durations and the speed setting (1x / 2x / 4x / instant, in localStorage) live in `tuning.ts`.

## 4. Art implementation

- Fonts: IM Fell English has only old-style figures, so digits come from a lining serif (a digits-only `@font-face`); numbers in card text and badges use a bold sans.
- Enemies, hero portraits and event emblems are shape lists painted by `src/components/art/paint.ts`; filters are shared from `ArtDefs`. Enemy art is in `enemyArt.ts` and, for the bosses and their minions, `bossArt.ts` (merged into `ENEMY_ART`; an enemy without art gets a plain shadow), hero portraits in `heroArt.ts` (a hooded figure for heroes not drawn yet). Enemies have no flavor text, only rules (`ability`).
- A starting hero whose card id is a spirit uses its `BeastMask` (data in `src/data/beasts.ts`).
- Islands are `IslandScene`; in a fight the island's ground lines up with the hero row.
- The title and spirit select follow the round 4 art direction (`docs/art/round4/`). Both are laid out against the real screen with 390×844 as the reference: on the title the sky and earth span the whole width, the bands keep their 6:3:1 share of the height, and the masks and word sit in a centered column; on the select screen the parchment fills the screen, and the grid's rows share whatever height the detail panel leaves. Safe-area insets are respected.
- Card library logic is in `src/game/library.ts`.
- `?art` shows every island, card, enemy, hero portrait, event emblem and icon on one page.
- Music: `src/data/music.ts` lists the tracks (`TRACKS`: title, file in `src/assets/music/`, generation prompt) and maps each cue (title, the two alternating floor tracks, the island-boss floors 4/8/12, final) to one (`MUSIC`; `floorCue(floor)` picks the cue); the card library's Music box tab (`MusicBox.tsx`) shows them and can play one in place of the screen's music; `useMusic` in `src/components/useMusic.ts` loops it, waits for the first tap (browsers block sound until then; the `TapToStart` splash before the title is that tap), pauses while the tab is hidden, and keeps playing across cues that share a file. Volume is `TUNING.musicVolume`; the menu toggles it (saved as `music`). Tracks are MP3 (ffmpeg, `-q:a 5`, about 130 kbps) for phone downloads, encoded from the WAV originals in `D:\Music\Games\Zodiac`.

## 5. Dev tools

A debug panel (toggle with `` ` ``): add gold, add any card, set HP, win current fight, jump to floor N, show seed. Card, enemy and fight data reload with Vite HMR.

## 6. Tests

Card elements (elemental pools set them, every built card but nightmares has one, all five are present), the starter deck and every starter card (Ward stacking and lasting, Ox's Yoke share and its preview, Chill and Frozen, Poison past Shield and killing a boss, Heal and Overgrowth, Scurry's discount, Headbutt, Gorge's X, Monkey See copies and fizzles), Hesitation, island rewards, Pig never meeting Pig's Trough, the Plunder/Hoard spirits, deck piles (limbo, shuffle on empty, temp cards exhaust, Keep), hero insertion/replacement, round order and targeting, Dawn timing, every Dawn pool card (retriggers, echoes, the loop guard, watchers, Dusk before the hero phase, X cost), the Healing, Thick, Ward and Yoke cards (`tests/ox.test.ts`), pool shape and the spirit/mechanic table, offers from the spirit's pools, unique cards, Knight's bonus on its attack, Priest's card counter, worn equipment within slots (1/2 by promotion) and unlimited equipment in a fight, a duplicate hero promotes, goblin entering on the right and leaving after one round, boss win and speed bonus, every boss mechanic and the boss draw per island (`tests/bosses.test.ts`; the generic tests use a plain test boss, `duskmaw`, from the fixtures), loss and round cap restore the pre-fight snapshot, damage preview matches the real battle phase, goblin gold, service price scaling (free uses don't raise the price), seeded runs reproduce exactly.

## 7. Deferred engineering work

None right now.
