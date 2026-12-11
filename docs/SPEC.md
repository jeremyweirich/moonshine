# Zodiac: skeleton implementation spec (v2)

A roguelike deckbuilding autobattler. Zodiac spirits, pulled from the stars by a calamity, fight nightmares to get back to the sky.

**Goal of this build:** a bare-bones, fully playable run for testing game feel. No story yet. The battle must *read* well and its pacing must be easy to tune. Everything numeric lives in data files so balance changes are one-line edits. Art and theming are in §5.11.

Items marked **[ASSUMED]** are defaults chosen where the original spec was silent or ambiguous. Each is easy to flip.

---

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
- Seeded RNG (mulberry32, like `muster/src/sim/rng.ts`). The seed is shown on screen and can be set via `?seed=123`, so runs are reproducible.
- DOM + CSS for rendering (cards are DOM elements; animations are CSS transitions driven by an event queue). No canvas needed.
- **Portrait, phone-first.** It's played mostly on a phone. Design for a ~390×844 portrait viewport with touch input. On desktop the same layout sits in a centered column (max width ~480px). No hover-only interactions: anything shown on hover must also be reachable by tap.
- A `README.md` and a short `CLAUDE.md` (stack, layout, "rules in src/game, numbers in src/data").

## 2. Glossary (one name per thing)

- **Run**: one attempt, start to final boss.
- **Island**: one of 3 acts. (The original spec also says "act"; they're the same thing.)
- **Floor**: 4 per island, 12 total. (The original spec also says "level"; same thing.)
- **Node**: one thing to do on a floor: 3 events + 1 fight.
- **Round**: one player turn followed by one automatic battle phase.
- **Hero**: a unit card that is placed on the board. **Enemy**: a unit on the enemy side. The card design docs call heroes **minions**.
- **Standard card**: a card that isn't a hero or equipment. The design docs call these **actions**; the code keeps `standard` because "actions" is also the per-turn resource (§4).
- **Spirit**: the zodiac animal you play as (the class). **Mechanic**: a theme like Dawn or Poison, with its own card pool (§7.3).

## 3. Run structure

```
Title screen → spirit select (12 spirits; only Ox is playable so far)
Island 1: floors 1–4
Island 2: floors 5–8
Island 3: floors 9–12
Final boss fight
End screen (fights lost, gold earned, final deck, seed)
```

- Each floor shows 4 nodes: 3 events and 1 fight, done in any order. The fight is mandatory. Each event must be opened, but once it's open it can be closed without taking anything, and then it counts as done. Events can be left and reopened any number of times until the floor is left (e.g. upgrade a card, win the fight, come back with the gold and pay for more); a reopened event keeps its offers and what was already taken, bought or used there. The floor is cleared when the fight is won and all 3 events have been opened.
- Events on a floor never repeat.
- Islands differ by number scaling (enemy stats, gold, shop rarity) and by look: Sunset Isle, Cloud Isle and Astral Isle each have a painted backdrop (§5.11).
- The player has **HP** (§5.6). Losing a fight never ends the run: the game resets to the moment just before that fight started, and the player tries again.

## 4. Deck and turn rules

- **Actions**: 3 per turn. Most cards cost 1.
- **Draw**: 4 cards at the start of each turn. No hand limit.
- **Piles**: draw, hand, limbo, discard, exhaust.
  - Playing a card puts it in **limbo** (can't be redrawn or replayed this turn).
  - End of turn: unplayed hand cards go to discard (temporary cards go to exhaust instead, and **Keep** cards stay in hand), then limbo goes to discard.
  - Drawing from an empty draw pile shuffles the discard pile into it. Limbo is not shuffled in.
  - **Exhaust** cards are out until the end of the fight. All piles reset to one deck at the start of each fight.
- **Hero cards** don't go to limbo; they go to the board (§5.2). When a hero dies or is replaced it goes to exhaust for the rest of that fight, and is back in the deck next fight.
- **Opening hand** of each fight contains at least one hero card. The bias for hands 2–3 is cut for now.
- **Targeting**: a card targets nothing, one enemy, one ally, or one unit of either side. Never more than one target. Effects that make a hero attack use its normal target (the leftmost enemy).
- **Upgrades**: each card has a base and an upgraded version (written `5 (8)`). Upgraded once only. For hero cards, upgrading is called **promotion** (§6.1).

## 5. Fights

### 5.1 Board

- Two rows, shown stacked: enemies on top, heroes below. "Left" is literal screen left, and **position 0 (leftmost) is the front line** on both sides.
- Heroes: up to 4. Enemies: no cap. When the enemy row gets crowded, units shrink to fit the screen width (down to a minimum size, then the row scrolls sideways).

### 5.2 Playing heroes

- The first hero goes in the middle. Each later hero is inserted at any gap: either end, or between two heroes. The row stays centered visually.
- With 4 heroes on board, playing another hero means picking one to replace. The replaced hero goes to exhaust.
- Buffs (like Gore's +2/+0 and Snort's +0/+2) last for the rest of the fight. Damage stays too. Everything resets after the fight.
- Equipment attached to a hero leaves with it. When a hero dies or is replaced, equipment played on it during the fight goes to the discard pile **[ASSUMED]**; gear it wore into the fight (§7) leaves with it.

### 5.3 Round order

1. **Arrivals**: scripted enemies for this round join the right end of the enemy row. (Goblins are the exception, see §5.5.)
2. **Start of turn (Dawn)**: **Dawn** effects trigger, heroes left to right (§6.1).
3. **Player turn**: draw 4, 3 actions, play cards. Click End Turn.
4. **Dusk**: nothing happens here unless Second Sunrise is in play; then Dawn effects trigger again, heroes left to right. Dusk is after End Turn and before the hero phase, so Dusk buffs count toward this round's attacks.
5. **Hero phase**: heroes attack one by one, left to right. Each attack hits the leftmost enemy. Heroes with N attacks attack N times in a row.
6. **Enemy phase**: enemies attack left to right, hitting the leftmost hero. With no heroes on board, they hit the player's HP instead.
7. **Cleanup**: dead units are removed and rows close up to the left. A goblin that's still alive leaves. Shields expire (they last until the end of the round's enemy phase).

### 5.4 Fight script

- A fight is data: a list of `{ round, enemyId }` arrivals ending with a boss. 4–8 rounds before the boss arrives, more on later islands.
- **Win**: the boss dies. Any other enemies left on the board flee. **[ASSUMED]**
- **Lose**: player HP hits 0, or the hidden round cap is reached (20 rounds, `tuning.ts`). Fights are tuned so the boss or the player is dead by about round 10; the cap is a safety net, not a mechanic, and isn't shown.
- **On a loss**, the run is perfectly restored to the snapshot taken just before the fight: deck, gold, HP and RNG state. A "Fight lost: retry" screen starts it again. There is no penalty. Since the RNG is restored too, the draws come out the same unless the player plays differently. Losses are counted and shown on the end screen.
- The boss speed bonus (below) is the real clock.

### 5.5 Gold from fights

- Base gold per fight: island 1/2/3 ≈ the price of a common/uncommon/rare card (`tuning.ts`).
- **Boss speed bonus**: full bonus if the boss dies on the round it arrives, minus a fixed step per extra round, never below 0.
- **Treasure goblins**: in 2 of the 4 fights on each island, a goblin arrives at 3/4 of the way to the boss round. It's there for **one round only**. It has very high HP, gives gold per X damage taken, and gives a big bonus if killed. If it's still alive at cleanup, it leaves. It enters on the right like any other arrival, and can be targeted and hit while other enemies are alive. It doesn't attack.
- Show gold popping off as it's earned; this is part of the feel.

### 5.6 Player HP

- Enemy attacks with no hero to hit go to the player's HP. No overflow damage from killed heroes.
- 20 HP (`tuning.ts`), full at the start of every fight. It matters only within a fight, since a loss resets to before the fight.

### 5.7 Fight screen layout (portrait)

From top to bottom:

1. **Top bar**: gold, island and floor (e.g. "Island 1 · Floor 2"), menu button.
2. **Fight info** (top right): "Round 3", "Boss in 2" (or "Boss!" once it's here), and small icons for the **next round's arrivals** so the player can plan.
3. **Enemy row**: all enemies, side by side (they shrink to fit). Under each: attack, HP, shield badge.
4. **Hero row**: up to 4 heroes, side by side, directly below the enemies. Same stat line.
5. **Bottom bar**: draw pile count (tap to view), player HP bar, actions left, and the **End Turn** button. Discard and exhaust counts are tappable too.
6. **Hand**: cards fanned along the bottom edge, overlapping when there are many. Each card shows cost, name, short text and category.

Cards show rarity as a small gem on the top-right corner of the frame (grey common, blue uncommon, gold rare; none on starter cards). A green name means upgraded. Each category has its own frame (§5.11), and the footer shows the category and the card's element.

Heroes stand on the island in a parchment frame with their portrait, name and stats; enemies are painted sprites in the sky above them. Bosses wear a gold crown and glow; the goblin glows green-gold.

### 5.8 Playing cards (press, drag, release)

- **Press and hold** a card to pick it up. It follows your finger, and valid targets glow.
- A card plays only when it's **released in the play area** (the board, above the hand). Targeted cards also need a valid target under the finger. Releasing back over the hand, or anywhere else that isn't valid, returns the card to the hand and does nothing. There's no tap-to-play.
- Untargeted cards: release anywhere in the play area.
- Hero cards: the gaps in the hero row where it can go glow (ends and between heroes). Release over a gap to place the hero. With 4 heroes, the heroes themselves glow as replace targets.
- Equipment cards: every hero glows. In a fight there's no limit to how much equipment a hero can take.
- Cards you can't afford can't be picked up, and are dimmed.
- **Tap** a card (press and release without dragging) to show its full details, including the upgraded version. Tap a unit to see its details.
- **Damage preview** (high value for feel): while it's the player's turn, each enemy shows the damage it will take in the coming hero phase next to its HP (e.g. `40 −15`), and each hero shows what it will take from the enemy phase. It updates live as cards are played. Computed by running Dusk and the battle phase on a copy of the state, so it's exact whenever the battle is deterministic.

### 5.9 Battle presentation (the part that matters most)

- Battle phases play as a queue of steps: attack, hit, damage number, death, gold. Each attacker does a short lunge toward its target, the target flashes, and a floating number pops.
- At 1x, a full phase with a few units should take about 2 seconds; keep it snappy.
- New arrivals slide or fade in at the start of the round, after the battle phase, so the player sees them before choosing cards.
- Speed control: 1x / 2x / 4x / instant, remembered in localStorage. All durations live in `tuning.ts`.
- Attack order shown as a small number over each unit during the phases.
- Each Dawn effect pops a small gold ☀ over its hero just before it resolves, and Dusk gets a banner like the other phases. Lasting fight effects show as small chips under the fight info: "☀ Dawn at Dusk" for Second Sunrise, and a countdown for each pending "after N Dawn effects" card.

### 5.10 Event and floor screens

- **Title and spirit select** follow the round 4 art direction (`docs/art/round4/`): night sky with the twelve masks as faint constellations and "ZODIAC" in stars, then a parchment 3×4 grid of watercolor masks with the picked spirit's name, complexity (1–3 stars) and blurb. Both are laid out against the real screen, with 390×844 as the reference size: on the title the sky and earth span the whole width, the bands keep their 6:3:1 proportions of the height, and the masks and word sit in a centered column; on the select screen the parchment fills the screen, and the grid's rows share whatever height the detail panel leaves. Safe-area insets are respected. Masks are `BeastMask` (data in `src/data/beasts.ts`). Spirits other than Ox show placeholder text and can't begin a run yet. A `?seed=` applies to the first run started from the page.
- **Card library** ("Card library" on spirit select): a design reference listing every pool in §7.3, with the built cards and a dashed slot for each card still to design. Filters: spirit, pool (base, signature, a mechanic, placeholder), type, rarity, and status (built / to design), all defaulting to All. Picking a spirit narrows the pools to its base, signature and 4 mechanics; the placeholder pool shows only with no spirit picked. Tapping a card shows its base and upgraded levels. Logic in `src/game/library.ts`.

- **Floor screen**: the floor's 4 nodes shown as 4 tall parchment tiles in a row (3 events and the fight), each with a painted emblem (the fight shows its boss), a name and one line of text. Done nodes get a wax seal, and the won fight is greyed out. Tap one to enter it.
- **Event screen**: a panel over the floor screen with the event's offers side by side (e.g. 3 cards) and a button under each (Buy 50g / Take / Upgrade / Remove), plus a close button that leaves the event.
- Gold, HP and a Deck button (shows the whole deck) are visible on every screen.

### 5.11 Art and theming

The run carries the round 4 look: IM Fell English, parchment panels with ink borders, navy ink buttons, watercolor paint. IM Fell only has old-style figures, so digits come from a lining serif (a digits-only `@font-face`), and numbers in card text and on badges are set in a bold sans.

- **Islands**: each island is a painted backdrop (`IslandScene`): a sky and a floating island. In a fight the island's ground lines up with the hero row, so heroes stand on it and enemies come from the sky. Sunset Isle: dusk sky, the sun setting behind the island, a stone lantern. Cloud Isle: daylight, cumulus banks, a waterfall off the edge. Astral Isle: the title's night sky, nebulae, constellations, glowing crystals; enemies get a pale rim so they read against the dark.
- **Enemies** are watercolor-and-ink sprites with an idle motion (hover, breathe, float, flicker), drawn in `src/components/art/enemyArt.ts`. Their icons also show the next round's arrivals. Tapping one shows its sprite, a line of flavor (`blurb` in `src/data/enemies.ts`) and its stats. An enemy without art gets a plain shadow.
- **Heroes**: a starting hero whose card id is a spirit uses its `BeastMask`; other heroes have painted portraits (`heroArt.ts`), with a hooded figure for heroes not drawn yet.
- **Cards**: the category is the frame. Heroes: arched navy frame, portrait with attack and HP on its corners. Actions (standard cards): square crimson-ink frame. Equipment: chamfered bronze plate with rivets. The frame color fills the name band. The footer has the category icon and name (Hero / Action / Equipment), the hero's slots as diamonds, and the element badge (§7.3): Wood a green leaf, Fire a red flame, Earth an ochre mountain, Metal a silver bell, Water a blue drop; a colorless card shows an empty ring. The element also tints the top of the parchment.
- **Art sheet**: `?art` shows every island, card, enemy, hero portrait, event emblem and icon on one page, for reviewing the art.

## 6. Units

### 6.1 Heroes

Stats: `cost` (actions), `attack`, `hp`, `attacks` (default 1), `equipmentSlots`, `rarity` (common/uncommon/rare), and an optional ability.

The design docs give hero stats as low/med/high: **2 / 5 / 10**, for attack and HP alike. Promotion adds +1 attack and +2 HP.

- **Promotion** is the upgrade system for heroes. Every hero has a default and a promoted version, written `x (y)` as with other cards. A hero is promoted by getting a second copy of it: you can't have two copies of the same hero, so the copy promotes the one you have instead. Recruit doesn't offer heroes you already have promoted, so you hold at most one copy of a hero and getting a duplicate is rare. The blacksmith doesn't upgrade heroes. Equipment slots are 1 (2): the equipment points a hero can wear out of combat (§7).
- Recruited heroes always start unpromoted.
- Each class gives its zodiac animal as the starting hero, and the starting hero is **always promoted**. Only Ox for now.

**Ability keywords:**
- **Dawn** (formerly Growth): triggers at the start of each player turn (§5.3 step 2), and whenever a card triggers it (Rekindle, Daybreak, …). A hero played this turn hasn't been through a start of turn yet, so its Dawn first triggers next turn. Each time one Dawn ability resolves is **one Dawn effect**; cards count these ("after 4 Dawn effects", "for each Dawn effect this turn"). A hero's Dawn effects include those it got from equipment and blessings.
  - "Dawn effects this turn" count from the start of the round, so they include the start-of-turn ones.
  - Loop guard: while a hero's Dawn effects are resolving, they can't be triggered again. Two promoted Crow Conductors side by side trigger each other once, not forever.
- **After each Dawn effect** (the design doc writes "Dawn effect:"): triggers after any of your Dawn effects resolves.
- **Flurry**: attacks twice each hero phase. (Tiger and Horse's mechanic; it may grow when their pools are designed.)
- **When attacking**: triggers each time the hero attacks, before the damage lands. **[ASSUMED]** So the bonus counts toward that hit.
- **Every N cards played**: counts each card the player plays while this hero is on the board. The count carries over between turns, and it starts at 0 when the hero enters.

**Skeleton heroes** (attack/HP are **[ASSUMED]** placeholders to tune):

| Hero | Cost | Atk/HP | Ability |
|---|---|---|---|
| **Ox** (starter, always promoted) | 1 | 3/10 | Dawn: itself and adjacent allies get +2/+2. |
| **Knight** | 1 | 3/6 (4/8) | When attacking: gets +1/+1 (+2/+2). |
| **Squire** | 1 | 2/6 (3/8) | Dawn: gets 3 (6) shield. |
| **Priest** | 1 | 1/6 (2/8) | Every 3 (2) cards played: all allies get +1/+1. |

Ox's base attack and HP and its unpromoted version don't matter yet, since it's always promoted.

The priest's text says "all units". I read it as all heroes, not enemies. **[ASSUMED]**

### 6.2 Enemies

Stats: `attack`, `hp`, `attacks`, plus flags `boss` and `goblin`, and a `blurb` of flavor. Around 5 regular types (e.g. small fast, big slow, tanky, multi-attack), one boss per island, one final boss, one goblin. Island scaling is a stat multiplier from `tuning.ts`.

## 7. Cards

Categories in the skeleton: **Standard**, **Hero** and **Equipment**. (Status is cut. Pranks are Standard cards that are unplayable and temporary.)

**Equipment** cards target one hero (the **wearer**) and attach to it for the rest of the fight. Their bonus, or the ability they give, lasts while they're attached.

- **Out of combat** (Deck → tap a hero), a hero can wear equipment up to its slots, each piece costing its card cost in points. E.g. a promoted hero (2 slots) can wear a Sword and a Shield. Worn equipment isn't drawn: it comes into play attached to the hero when the hero is played.
- **In a fight**, equipment played from hand can go on any hero, with no limit (ten Swords on one hero is fine).

| Equipment | Cost | Effect |
|---|---|---|
| **Sword** | 1 | +4 (+6) attack |
| **Shield** | 1 | +6 (+10) HP |

Cards are data, built from a small effect vocabulary, and their text is generated from it:
`damage(n)`, `shield(n)`, `buff(atk, hp)`, `attackNow`, `draw(n)`, `gainAction(n)`, `equip(atk, hp)`, `grant(ability)`, `flurry`, `triggerDawn`, `afterDawn(n, then)`, `damagePerDawn(n)`, `duskDawn`. Hero and equipment abilities use the triggers `dawn`, `dawnEffect`, `onAttack`, `everyNCards(n)` and `passive`.

Card keywords:
- **Exhaust**, **Temporary**, **Unplayable** as before.
- **Keep**: stays in hand at the end of the turn.
- **Unique**: you can only own one copy, and it takes effect only once per fight. Events don't offer a unique card you own, and a second copy can't be taken; if you still end up with two, the second one played costs its actions and does nothing.
- **X cost**: spends every action you have left; X is how many. Playable with 0 actions.

Card notation in the design docs: `(a | b)` is base | upgraded, `-` means nothing. A card with no upgrade written can't be upgraded.

### 7.1 Ox starter deck (12 cards)

- 1x **Ox** (the starting hero, always promoted; see §6.1).
- 3x **Javelin** (1): deal 5 (8) damage to an enemy.
- 3x **Gore** (2): a hero gets +2/+0 (+5/+0) and attacks now.
- 3x **Snort** (1): a hero gets 5 (7) shield and +0/+2 (+1/+3).
- 2x **Prank**: unplayable, temporary.

### 7.2 Placeholder pool

Heroes: Knight, Squire and Priest from §6.1. Equipment: Sword and Shield. Plus about 10 placeholder standard cards built from the vocabulary above, with plain names and a common/uncommon/rare mix. They stand in for the pools that aren't designed yet (for Ox: its signature cards, Thick, Healing and Ward), so every spirit is offered them alongside its built pools. Retire them as real pools land.

### 7.3 Card design structure

720 cards in the full game: 12 spirits × 20 own cards, plus 24 mechanic pools × 20 cards.

- Each spirit has 4 mechanics, and each mechanic is shared by exactly 2 spirits. A spirit's card pool is 100 cards: its own 20 plus the 4 mechanic pools of 20.
  - **Base, 4 cards**: the promoted starting hero plus about 3 starter cards.
  - **Signature, 16 cards**: 4 heroes, 5 equipment and 7 standard cards; 5 common, 6 uncommon, 5 rare. Assumed split (`SIGNATURE_SHAPE`): heroes 1/1/2, equipment 2/2/1, standard 2/3/2 (common/uncommon/rare). Signature cards use the signature name as their pool id, e.g. `pool: "yoke"`.
  - **Shared, 80 cards**: the 4 mechanic pools.
- Every mechanic pool has the same shape (about 22% heroes, 30% equipment, 48% standard cards; `POOL_SHAPE` in `src/data/mechanics.ts`):

| | Common | Uncommon | Rare | Total |
|---|---|---|---|---|
| Heroes | 1 | 1 | 2 | 4 |
| Equipment | 2 | 2 | 2 | 6 |
| Standard | 3 | 4 | 3 | 10 |
| Total | 6 | 7 | 7 | 20 |

- Recruit, shops and chests offer cards from the spirit's built mechanic pools plus the placeholder pool (§7.2). Only Dawn is built so far.

Spirit mechanics (`SPIRIT_MECHANICS` in `src/data/mechanics.ts`). Each signature's cards should draw on at least two of the spirit's mechanics, so no signature is just a fifth copy of one pool.

| Spirit | Mechanic 1 | Mechanic 2 | Mechanic 3 | Mechanic 4 | Signature |
|---|---|---|---|---|---|
| Rat | Poison | Chill | Draw | Plunder | Stash |
| Ox | Thick | Healing | Ward | Dawn | Yoke |
| Tiger | Flurry | Ward | Bulwark | Bloodprice | Pounce |
| Rabbit | Fleeting | Healing | Hex | Potions | Elixir (later) |
| Dragon | Blast | Burn | Exhaust | Hoard | Astral |
| Snake | Poison | Burn | Chill | Hex | Coil |
| Horse | Flurry | Tempo | Draw | Exhaust | Stride |
| Goat | Rally | Fleeting | Tricks | Bloodprice | Herd |
| Monkey | Tricks | Tempo | Potions | Plunder | Transform |
| Rooster | Blast | Sharpen | Dawn | Alarm | Herald |
| Dog | Rally | Guard | Sharpen | Alarm | Fetch |
| Pig | Thick | Guard | Bulwark | Hoard | Gorge |

**Elements are a card property.** Every card has one of the five Wu Xing elements. The elemental mechanics below are subdomains and set the element of every card in their pool (`MECHANIC_ELEMENT` in `src/data/mechanics.ts`, read through `cardElement` in `src/game/cards.ts`). Cards in other pools get an element by flavor, set as `element` on the card (Guard and Bulwark lean Earth, Rally and Flurry lean Metal, Tricks and Tempo can be anything), so all five elements stay present for Astral to count. A card with no element is colorless (Prank; Astral's colorless spells later).

The Dawn pool, starter and placeholder cards got elements by flavor **[ASSUMED]**:

| Element | Cards |
|---|---|
| Wood | Priest, Inspire, Haste, Early Bird, Morning Hay, Count the Days, Daybreak |
| Fire | Spark, War Cry, Meteor, Crow Conductor, Starting Gun, Sunbreak Lance, Rekindle, Fire Blessing, Second Sunrise, Endless Sunrise |
| Earth | Ox, Gore, Squire, Shield, Brace, Fortify, Harvest Caller, Trample, Bullheaded |
| Metal | Javelin, Sword, Knight, Rally, Charge, Spear, Ole' Ironhoof, Stout Buckler, Möbius Belt, Rousing Gong |
| Water | Snort, Rummage, Focus, Frost Blessing, Astral Blessing |

| Element | Mechanics |
|---|---|
| Wood | Healing, Poison |
| Fire | Blast, Burn |
| Earth | Thick |
| Metal | Ward, Sharpen |
| Water | Chill, Hex |

There is no mana: actions are the only resource, and gaining actions or cost reduction belong to Tempo.

#### Mechanic definitions

Numbers are starting points.

Elemental:
- **Healing** (Wood; Ox, Rabbit): *Heal X* restores hero HP. *Regrow X*: the hero heals X at each Dawn this fight. *Overgrow*: healing past max HP raises max HP by half the excess.
- **Poison** (Wood; Rat, Snake): at the end of the enemy phase the enemy loses X HP, then Poison drops by 1.
- **Blast** (Fire; Dragon, Rooster): direct damage to any enemy. Targeted burst, deliberately weak at scaling on its own.
- **Burn** (Fire; Dragon, Snake): part of all Fire damage becomes Burn. The enemy takes Burn damage at the start of its phase, then Burn halves, rounded down.
- **Thick** (Earth; Ox, Pig): permanent stat buffs, mostly HP. *Heft*: an attack deals damage equal to the hero's HP instead of its attack (a few rare cards, or one attack). A few "deal damage equal to shield" payoffs.
- **Ward** (Metal; Ox, Tiger): negates the next hit completely, whatever its size, then breaks. Applies before shield. Payoffs trigger when a Ward breaks.
- **Sharpen** (Metal; Rooster, Dog): *Sharpen X*: your next card-driven damage gets +50% per stack, then all stacks are spent. Card-driven means a card's own damage or an attack a card causes (Rally), never a normal hero-phase attack.
- **Chill** (Water; Rat, Snake): the enemy's attacks deal X less. Chill halves at cleanup. Chill at least equal to the enemy's attack means it deals 0 (Frozen). *Ice X*: damage plus the target's Chill.
- **Hex** (Water; Rabbit, Snake): the other debuffs. *Weaken* (lower attack for the fight), *Expose* (+X damage taken from each hit), *Strip* (remove enemy shield).

Heroes:
- **Fleeting** (Goat, Rabbit): temporary heroes created by cards, not drawn from the deck. They fill empty slots, soak big hits or detonate for a payoff, and leave at the end of the fight.
- **Rally** (Goat, Dog): cards that make a hero attack now (like Gore), and payoffs for attacks outside the hero phase.
- **Flurry** (Tiger, Horse): extra attacks per round and per-hit payoffs. For Tiger it also adds Tiger attacks.
- **Guard** (Dog, Pig): *Guardian* hero keyword. Damage to adjacent allies from anything other than a normal front-line attack (sweeps, random hits, poison) goes to the Guardian instead.
- **Alarm** (Rooster, Dog): triggers when this hero takes damage: counterattack, an adjacent ally attacks now, gain shield, thorns.
- **Dawn** (Ox, Rooster): start-of-turn triggers (§6.1, §7.4).

Cards:
- **Draw** (Rat, Horse): draw cards, payoffs per card drawn this turn, support for bigger decks.
- **Tempo** (Horse, Monkey): cheap and 0-cost cards, cost reduction, gaining actions, "deal X for each card played this turn".
- **Exhaust** (Dragon, Horse): more exhaust cards, rewards for thin decks, limited replay of exhausted cards, scaling with cards exhausted this fight.
- **Tricks** (Monkey, Goat): *Trick* cards are random, 0-cost and temporary, from a small pool. Tricks cards create them and turn Pranks into them.
- **Potions** (Rabbit, Monkey): a card subtype. Strong, cost 0 or 1, exhaust.

Player HP. The player normally only takes damage when the board is empty; these make the player choose to take damage. Player cards say "you"; no hero-targeting card targets the player.
- **Bulwark** (Tiger, Pig): *Fortify X*: gain X max and current HP this fight. *Shoulder*: this round, half the damage a target hero takes goes to you instead. Payoffs scale with your HP. Shoulder can take you to 0 and lose the fight, by design.
- **Bloodprice** (Tiger, Goat): *Bleed X*: a cost paid in your HP, on top of or instead of actions. *Wounded*: a bonus while you're below half HP.

Gold:
- **Plunder** (Rat, Monkey): gain gold in combat. Every Plunder card exhausts, so fights can't be stalled for gold. Payoffs: bonus goblin gold, scaling with total gold spent this run.
- **Hoard** (Dragon, Pig): cards that scale with gold held. Rewards skipping shops.

#### Signatures

- **Rat, Stash**: at end of turn you may stash 1 card from your hand; next turn it's added to your hand on top of the 4 draws. *Ripen*: some Rat cards grow each turn they sit in the Stash.
- **Ox, Yoke**: yoke two adjacent heroes for the fight. Damage to either is split evenly between them, and a buff to one also applies to the other.
- **Tiger, Pounce**: Tiger (the player, not a hero) has 5 attack and attacks once each round after the heroes, at the leftmost enemy. Only cards that say "Tiger" affect it. *Pounce*: Tiger attacks any enemy now. *Rage*: +1 Tiger attack per HP lost this fight.
- **Rabbit, Elixir** (later): collect Herbs from events and Wood cards, spend them to upgrade potions past one upgrade.
- **Dragon, Astral**: colorless spells. *Constellation X*: a bonus if you've played cards of X different elements this turn.
- **Snake, Coil**: *Coil X*: a bonus if the target has at least X different debuffs (each debuff counts once by name).
- **Horse, Stride**: each turn starts at Stride 1 (walk); every 3 cards played raises it: 2 trot, 3 canter, 4 gallop. Cards read "At Canter: …".
- **Goat, Herd**: *Herd X*: create a Herd hero with X/X, or give your Herd +X/+X. Fleeting lambs can join the Herd when they die.
- **Monkey, Transform**: cards that change, in combat and across the run. *Copycat* becomes a copy of the last card you played; *Mimic* creates a temporary hero copy of an enemy's body; some cards transform permanently when you win a fight.
- **Rooster, Herald**: *Herald*: a bonus if this is the first card you play this turn. *Roost*: a bonus if this card spends your last action. A smaller set rewards playing 2 or fewer cards in a turn.
- **Dog, Fetch**: return a card from your discard pile to your hand.
- **Pig, Gorge**: eat a card from your hand. It leaves your deck for the rest of the run, and you gain permanent max HP based on its cost.

### 7.4 Dawn pool (Ox, Rooster)

Data in `src/data/pools/dawn.ts`. Hero stats follow §6.1's low/med/high numbers.

**Heroes**

| Hero | Rarity | Cost | Atk/HP | Ability |
|---|---|---|---|---|
| **Early Bird** | common | 1 | 2/5 (3/7) | Dawn: gets +1/+3 (+2/+6). |
| **Ole' Ironhoof** | uncommon | 2 (1) | 5/2 (6/4) | After each Dawn effect: gets 2 shield. |
| **Harvest Caller** | rare | 1 | 10/5 (11/7) | Dawn: all allies get +3 (+6) attack. |
| **Crow Conductor** | rare | 1 | 5/5 (6/7) | Dawn: trigger the Dawn effects of the ally to its left (of both adjacent allies). |

**Equipment** (abilities belong to the wearer)

| Equipment | Rarity | Cost | Effect |
|---|---|---|---|
| **Morning Hay** | common | 1 | Dawn: gets +1/+1 (+2/+2). |
| **Stout Buckler** | common | 1 | Dawn: gets 3 shield. |
| **Starting Gun** | uncommon | 3 (2) | Dawn: if the wearer hasn't attacked this turn, it attacks. |
| **Sunbreak Lance** | uncommon | 2 | After each Dawn effect: deal 2 (4) damage to the weakest enemy (lowest HP, leftmost on a tie). |
| **Möbius Belt** | rare | 3 (2) | Your Dawn effects trigger an additional time. Each belt on the board adds one. |
| **Rousing Gong** | rare | 3 (2) | When attacking: trigger the wearer's own Dawn effects (before the hit lands). |

**Standard cards**

| Card | Rarity | Cost | Effect |
|---|---|---|---|
| **Rekindle** | common | 1 | Trigger a hero's Dawn effects 2 times. Exhaust (not upgraded). |
| **Count the Days** | common | 1 (0) | After 4 more Dawn effects, draw 3. Once. |
| **Trample** | common | 2 | Deal 2 damage to an enemy for each Dawn effect this turn. |
| **Fire Blessing** | uncommon | 2 | A hero gets +4 (+8) attack and gains "Dawn: gets +2 (+4) attack". |
| **Frost Blessing** | uncommon | 2 | A hero gets +4 (+8) HP and gains "Dawn: gets +2 (+4) HP". |
| **Bullheaded** | uncommon | 1 | A hero attacks after 10 (5) more Dawn effects. Once. |
| **Daybreak** | uncommon | 1 | Trigger every hero's Dawn effects. Upgraded: Keep. |
| **Second Sunrise** | rare | 1 | Unique. For the rest of the fight, Dawn effects also trigger at Dusk (§5.3). Exhaust, since its effect already lasts the fight. |
| **Astral Blessing** | rare | 4 (3) | A hero gets Flurry and gains "Dawn: gets +2/+2 (+4/+4)". |
| **Endless Sunrise** | rare | X | Trigger every hero's Dawn effects X (X+1) times. Exhaust. |

Notes:
- Astral Blessing's base cost of 4 is above the 3 actions per turn, so it needs extra actions (Focus, Haste) until it's upgraded. Kept as designed.
- Watchers (Count the Days, Bullheaded) count Dawn effects from when the card is played, and fire once. Bullheaded does nothing if its hero is gone by then.

## 8. Events (skeleton set)

| Event | Skeleton version |
|---|---|
| **Recruit** | Choose 1 of 3 heroes, free. Rarity weighted by island. Appears on floors 1 and 3 of every island (so twice per island). |
| **Card shop** | 3 cards for sale; rarity weighted by island. |
| **Equipment shop** | 3 different equipment cards for sale; rarity weighted by island. |
| **Blacksmith** | Upgrade cards (not heroes). Only upgradable cards are shown; tap one to upgrade it. The first upgrade at each blacksmith is free (leaving and coming back to the same one doesn't give another). After that, each paid upgrade costs 20, then 40, 60, … (+20 each time). The price climbs across the whole run, and free upgrades don't raise it. Example: visit 1 is free, then 20. Visit 2 is free, then 40, then 60. Visit 3 is free, then 80. |
| **Tavern** | Remove cards. Same rule: the first removal at each tavern is free, then 70, 100, 130, … (+30 per paid removal, across the run). |
| **Chest** | Choose 1 of 3 cards for free (or skip). |

Each floor draws 3 distinct events from this pool (Recruit forced on floors 1 and 3).

Prices: common 25–75g, uncommon 50–100g, rare 75–150g.

## 9. Dev tools

A debug panel (toggle with `` ` ``): add gold, add any card, set HP, win current fight, jump to floor N, show seed. Card, enemy and fight data reload with Vite HMR.

## 10. Cut from the skeleton (keep for later)

Playable zodiac classes other than Ox (the select screen exists) · signature cards and the other 23 mechanic pools · path forks on islands 2–3 · Mystic (transform) · Blessings · the free-promotion event, hero selling, and per-island recruit variants · recruit rerolls · chest variants (reroll, yes/no) · island- and act-specific events · hand bias for hands 2–3 · final money sink · scoring · status cards · saving a run in progress.

### 10.1 Deferred work (noted, not started)

None right now. (Fitting the title and spirit select to the real screen is done; see §5.10.)

## 11. Tests

Card elements (elemental pools set them, every built card but Prank has one, all five are present), deck piles (limbo, shuffle on empty, temp cards exhaust, Keep), hero insertion/replacement, round order and targeting, Dawn timing, every Dawn pool card (retriggers, echoes, the loop guard, watchers, Dusk before the hero phase, X cost), pool shape and the spirit/mechanic table, offers from the spirit's pools, unique cards, Knight's bonus on its attack, Priest's card counter, worn equipment within slots (1/2 by promotion) and unlimited equipment in a fight, a duplicate hero promotes, goblin entering on the right and leaving after one round, boss win and speed bonus, loss and round cap restore the pre-fight snapshot, damage preview matches the real battle phase, goblin gold, service price scaling (free uses don't raise the price), seeded runs reproduce exactly.

## 12. Open questions

None blocking. Remaining [ASSUMED] items are placeholder numbers or small rules that are easy to change in `tuning.ts`.
