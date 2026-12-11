# Zodiac: implementation notes

A roguelike deckbuilding autobattler. Zodiac spirits, pulled from the stars by a calamity, fight nightmares to get back to the sky.

## 0. Where the design lives

The game design is in Google Drive, in the **Zodiac** folder, and it's newer than anything here. When it disagrees with the code, the Drive copy wins.

- **[Zodiac design](https://docs.google.com/document/d/1ZBqd2Z9oDnNoD-dNNDfTav_1c_oc2Da_HLAmMfwBBEo/edit)** (Google Doc): rules, run structure, fights, heroes, enemies, events, screens, art direction.- **[Zodiac cards](https://docs.google.com/spreadsheets/d/144ymUdw61B8EogbuxEqnJrLDX9OjSGVw6dUj4Q81kWk/edit)** (Google Sheet): the Cards tab (every card), Enemies (fight scripts by floor), and Reference (packages, classes, signatures, elements, coverage).
- **Zodiac design questions** (Google Doc, same folder): Claude's open questions and assumptions. Claude owns this doc and may trash and recreate it, so find it by title in the folder rather than by id. The user answers inline.

Claude can read the design doc and the sheet but can't edit them. Design changes go: the user edits Drive, then Claude syncs the code. Anything Claude has to guess goes into the questions doc, not into the design doc or this file.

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
- Card text is generated from effects in `src/game/cards.ts`. Effect vocabulary: `damage(n)`, `shield(n)`, `buff(atk, hp)`, `attackNow`, `draw(n)`, `gainAction(n)`, `equip(atk, hp)`, `grant(ability)`, `flurry`, `triggerDawn`, `afterDawn(n, then)`, `damagePerDawn(n)`, `duskDawn`. Ability triggers: `dawn`, `dawnEffect`, `onAttack`, `everyNCards(n)`, `passive`.
- Pools: `SPIRIT_MECHANICS`, `POOL_SHAPE`, `SIGNATURE_SHAPE` and `MECHANIC_ELEMENT` in `src/data/mechanics.ts`; each built pool in `src/data/pools/` (only `dawn.ts` so far). Signature cards use the signature name as their pool id (e.g. `pool: "yoke"`). `cardElement` in `src/game/cards.ts` resolves a card's element.
- Starter cards and the placeholder pool (Knight, Squire, Priest, Sword, Shield and about 10 plain standard cards) are in `src/data/cards.ts` and `src/data/heroes.ts`. The placeholder pool stands in for packages that aren't built yet, so every spirit is offered it alongside its built pools; retire it as real pools land.
- Hero stat words low/med/high mean 2/5/10, written out as numbers in the pool files.
- Fight scripts: `FLOOR_FIGHTS` (indexed by floor − 1) and `FINAL_FIGHT` in `src/data/fights.ts`.

## 3. Rules engine

- Rules actions clone the state and return `{ state, steps }`; each step carries a view snapshot that the UI plays back.
- On a lost fight the run is restored to the snapshot taken just before it (deck, gold, HP, RNG state).
- The damage preview runs Dusk and the battle phase on a copy of the state.
- Battle durations and the speed setting (1x / 2x / 4x / instant, in localStorage) live in `tuning.ts`.

## 4. Art implementation

- Fonts: IM Fell English has only old-style figures, so digits come from a lining serif (a digits-only `@font-face`); numbers in card text and badges use a bold sans.
- Enemies, hero portraits and event emblems are shape lists painted by `src/components/art/paint.ts`; filters are shared from `ArtDefs`. Enemy art is in `enemyArt.ts` (an enemy without art gets a plain shadow), hero portraits in `heroArt.ts` (a hooded figure for heroes not drawn yet). Enemy flavor text is `blurb` in `src/data/enemies.ts`.
- A starting hero whose card id is a spirit uses its `BeastMask` (data in `src/data/beasts.ts`).
- Islands are `IslandScene`; in a fight the island's ground lines up with the hero row.
- The title and spirit select follow the round 4 art direction (`docs/art/round4/`). Both are laid out against the real screen with 390×844 as the reference: on the title the sky and earth span the whole width, the bands keep their 6:3:1 share of the height, and the masks and word sit in a centered column; on the select screen the parchment fills the screen, and the grid's rows share whatever height the detail panel leaves. Safe-area insets are respected.
- Card library logic is in `src/game/library.ts`.
- `?art` shows every island, card, enemy, hero portrait, event emblem and icon on one page.

## 5. Dev tools

A debug panel (toggle with `` ` ``): add gold, add any card, set HP, win current fight, jump to floor N, show seed. Card, enemy and fight data reload with Vite HMR.

## 6. Tests

Card elements (elemental pools set them, every built card but Prank has one, all five are present), deck piles (limbo, shuffle on empty, temp cards exhaust, Keep), hero insertion/replacement, round order and targeting, Dawn timing, every Dawn pool card (retriggers, echoes, the loop guard, watchers, Dusk before the hero phase, X cost), pool shape and the spirit/mechanic table, offers from the spirit's pools, unique cards, Knight's bonus on its attack, Priest's card counter, worn equipment within slots (1/2 by promotion) and unlimited equipment in a fight, a duplicate hero promotes, goblin entering on the right and leaving after one round, boss win and speed bonus, loss and round cap restore the pre-fight snapshot, damage preview matches the real battle phase, goblin gold, service price scaling (free uses don't raise the price), seeded runs reproduce exactly.

## 7. Deferred engineering work

None right now.
