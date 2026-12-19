# Zodiac design spec

A roguelike deckbuilding autobattler. Zodiac spirits, pulled from the stars by a calamity, fight nightmares to get back to the sky.

This folder is the source of truth for the game's design. Where it disagrees with the code, the docs win and the code gets updated.

| File | What's in it |
|---|---|
| `SPEC.md` (this file) | Rules, run structure, fights, heroes, enemies, card rules, the starter deck, screens, art direction |
| [`MECHANICS.md`](MECHANICS.md) | Spirits (classes), packages, signatures, elements, card keywords, coverage |
| [`ENEMIES.md`](ENEMIES.md) | Boss pools for each island, zodiac nightmares, enemy keywords |
| [`EVENTS.md`](EVENTS.md) | Every event and merchant, spirit merchants, the penguin chain |
| [`BLESSINGS.md`](BLESSINGS.md) | Blessings (stub) |
| [`IMPLEMENTATION.md`](IMPLEMENTATION.md) | Stack, code layout, names in code, how art is built, dev tools, tests |
| [`art/`](art/) | Round 4 art direction handoff and the Midjourney asset plan |

Card-by-card data (names, costs, stats, abilities, status) lives in the **Zodiac cards** Google Sheet in the Drive "Zodiac" folder, not here. These docs hold only the rules the sheet relies on.

**Current build:** a bare-bones, fully playable run for testing game feel. There's no story yet. The battle has to *read* well, and its pacing has to be easy to tune. Every number lives in data, so a balance change is a one-line edit.

Played mostly on a phone: portrait, about 390×844, touch only. On desktop the same layout sits in a centered column. Nothing is hover-only: anything shown on hover can also be reached by a tap.

## 1. Glossary (one name per thing)

- **Run**: one attempt, from the start to the final boss.
- **Island**: one of 3 acts. ("Act" means the same thing.)
- **Floor**: 4 per island, 12 in total. ("Level" means the same thing.)
- **Node**: one thing to do on a floor. Each floor has 3 events and 1 fight.
- **Round**: one player turn, followed by one automatic battle phase.
- **Hero**: a unit card that's placed on the board. **Enemy**: a unit on the enemy side. **Minion**: any unit on the board. **Ally**: a friendly minion. A temporary minion created by a card effect is a minion but not a hero.
- **Action card**: a card that isn't a hero, equipment or nightmare. (The code calls these "standard" cards, because "actions" is also the per-turn resource.)
- **Nightmare card**: a negative card that clogs your deck (§7). Hesitation is the first one. (Enemies are nightmares in the story; "nightmare" on its own in card text means the card type.)
- **Spirit** (also called a class): the zodiac animal you play as. **Package** (also called a mechanic): a theme like Dawn or Poison, with its own 20-card pool. See [MECHANICS.md](MECHANICS.md).
- **Merchant**: an event that sells a service or cards. Some merchants are spirits ([EVENTS.md](EVENTS.md)).

## 2. Run structure

1. A tap-to-start screen (browsers only allow sound after a tap, so this lets the title play its music), the title screen, then spirit select (12 spirits; only Ox is playable so far).
2. Island 1 (Sunset Isle): floors 1–4. Beating the floor 4 boss gives **+1 action per turn** for the rest of the run.
3. Island 2 (Cloud Isle): floors 5–8. Beating the floor 8 boss gives **+1 card drawn per turn** for the rest of the run.
4. Island 3 (Astral Isle): floors 9–12.
5. Final boss fight.
6. End screen: fights lost, gold earned, final deck, seed.

- Each floor shows 4 nodes, 3 events and 1 fight, done in any order. The fight is mandatory.
- Every event must be opened, but an opened event can be closed without taking anything, and then it counts as done. Events can be left and reopened any number of times until you leave the floor (for example: upgrade a card, win the fight, come back with the gold and buy more). A reopened event keeps its offers and remembers what was already taken, bought or used.
- The floor is cleared when the fight is won and all 3 events have been opened.
- Events on a floor never repeat.
- Islands differ in their numbers (enemy stats, gold, shop rarity) and in their look (§11).
- The player has HP (§4.6). Losing a fight never ends the run: the game goes back to just before that fight, back on the floor screen, and the player can try it again when ready.

## 3. Deck and turn rules

- **Actions**: 3 per turn (4 after the island 1 boss). Most cards cost 1. There's no mana: actions are the only resource.
- **Draw**: 4 cards at the start of each turn (5 after the island 2 boss). No hand limit.
- **Piles**: draw, hand, limbo, discard and exhaust.
  - A played card goes to **limbo**, where it can't be redrawn or replayed this turn.
  - At the end of the turn, unplayed cards in hand go to the discard pile (Temporary cards are exhausted instead, and Keep cards stay in hand). Then limbo goes to the discard pile.
  - Drawing from an empty draw pile shuffles the discard pile into it. Limbo isn't shuffled in.
  - Exhausted cards are out until the end of the fight. All piles go back into one deck at the start of each fight.
- **Hero cards** don't go to limbo; they go on the board (§4.2). When a hero dies or is replaced, it's exhausted for the rest of that fight and is back in the deck next fight.
- **Hero draw bias** (start of each fight only): the other cards are shuffled, then the heroes are shuffled into the top third of the draw pile, so they come up in the first few turns. If the opening hand would have no hero, the deal is redone, so the opening hand always has one. Reshuffling the discard pile later in the fight is a plain shuffle.
- **Targeting**: a card targets nothing, one enemy, one ally, or one unit on either side; never more than one. Effects that make a hero attack use its normal target, the leftmost enemy.
- **Upgrades**: every card has a base and an upgraded version, and can be upgraded only once. Upgrading a hero is called **promotion** (§5).

## 4. Fights

### 4.1 Board

- Two rows: enemies on top, heroes below. "Left" means screen left, and the leftmost unit on each side is the front line.
- Up to 4 heroes. No cap on enemies: a crowded enemy row shrinks its units to fit the screen, down to a minimum size, and then scrolls sideways.

### 4.2 Playing heroes

- The first hero goes in the middle. Each later hero goes into any gap: at either end, or between two heroes. The row stays centered.
- With 4 heroes on the board, playing another one means picking one to replace. The replaced hero is exhausted.
- Buffs last for the rest of the fight, and so does damage. Everything resets after the fight.
- Equipment attached to a hero leaves with it. When a hero dies or is replaced, equipment played on it during the fight goes to the discard pile. Equipment it wore into the fight (§7) leaves with the hero.

### 4.3 Round order

1. **Arrivals**: this round's scripted enemies join the right end of the enemy row.
2. **Dawn** (start of turn): Dawn effects trigger, heroes left to right (§5).
3. **Player turn**: draw, get actions, play cards, then tap End Turn.
4. **Dusk** (end of round): nothing happens here unless something says so. Second Sunrise makes Dawn effects trigger again, heroes left to right; then heroes' own Dusk abilities resolve, left to right (Ploughmate, Double Harness). Dusk comes after End Turn and before the hero phase, so Dusk buffs count for this round's attacks.
5. **Hero phase**: heroes attack one at a time, left to right, each at the leftmost enemy. A hero with Flurry X attacks X more times right after its normal attack.
6. **Enemy phase**: enemies attack left to right, each at the leftmost hero. With no heroes on the board, they hit the player instead.
7. **Cleanup**: dead units are removed and the rows close up to the left. A treasure goblin that's still alive leaves. Shield expires (it lasts until the end of the enemy phase). Ward doesn't expire.

### 4.4 Damage order

A hit on a hero (or an enemy) is checked against, in order: **Shield** (absorbs damage point for point), then **Ward** (negates whatever got past Shield, whatever its size, and loses one stack), then HP. A hit Shield absorbs completely never reaches Ward. "Takes damage" means what got past Shield.

### 4.5 Fight script

- Each fight is a script: which enemies arrive on which round, ending with a boss. The boss arrives after 4–8 rounds, later on later islands. Each floor has its own fight.
- **Win**: the boss dies. Any other enemies still on the board flee.
- **Lose**: the player's HP hits 0, or a hidden round cap is reached (20 rounds). Fights are tuned so the boss or the player is dead by about round 10. The cap is a safety net, not a mechanic, so it isn't shown.
- **On a loss**, the run goes back exactly to just before the fight: deck, gold, HP and random state. A "Fight lost" screen sends the player back to the floor screen, where the fight is still waiting (the player can shop or change gear first). Because the random state goes back too, the draws come out the same unless the player plays differently. Losses are counted and shown on the end screen.
- **Abandon fight** (in the menu, during a fight): gives up the fight in progress. It counts as a loss and works the same way.
- The boss speed bonus (§4.6) is the real clock.

### 4.6 Gold from fights

- Base gold per fight, by island: about the price of a common, uncommon or rare card.
- **Boss speed bonus**: the full bonus if the boss dies on the round it arrives, minus a fixed amount for each extra round, never below 0.
- **Treasure goblins**: in 2 of the 4 fights on each island, a goblin arrives 3/4 of the way to the boss round. It stays for **one round only**. It has very high HP, gives gold for every X damage it takes, and gives a big bonus if killed. It enters on the right like any other arrival and can be targeted and hit while other enemies are alive. It doesn't attack. If it's still alive at cleanup, it leaves.
- Gold pops off as it's earned; that's part of the feel.

### 4.7 Player HP

- 20 HP, full at the start of every fight. It only matters within a fight, since a loss goes back to before the fight.
- Enemy attacks hit the player only when there's no hero to hit. A killed hero's extra damage doesn't carry over to the player.
- The Bulwark and Bloodprice packages are the only ways the player chooses to take damage ([MECHANICS.md](MECHANICS.md)).

## 5. Heroes

Stats: cost, attack, HP, number of attacks (usually 1), equipment slots, rarity, and an optional ability.

- In the design tables, **low / med / high** stats mean **2 / 5 / 10**, for attack and HP alike. Promotion adds +1 attack and +2 HP unless the sheet says otherwise.
- **Promotion**: every hero has a default and a promoted version. You can't have two copies of the same hero, so getting a second copy promotes the one you have. Recruit doesn't offer heroes you already have promoted, so a duplicate is rare. The blacksmith doesn't promote heroes.
- **Equipment slots**: 1, or 2 when promoted. These are the equipment points a hero can wear out of combat (§7).
- Recruited heroes always start unpromoted.
- Each spirit's starting hero is its zodiac animal, and it's always promoted. Ox's is in the sheet's Starter rows (Yoke and Dawn).
- There are no neutral heroes. Every hero comes from a package or a signature.

**Hero ability keywords:**

- **Dawn**: triggers at the start of each player turn (§4.3 step 2), and whenever a card triggers it. A hero played this turn hasn't been through a start of turn yet, so its Dawn first triggers next turn.
  - Each time one Dawn ability resolves is **one Dawn effect**. Cards count these ("after 4 Dawn effects", "for each Dawn effect this turn"). A hero's Dawn effects include the ones it got from equipment and blessings.
  - "Dawn effects this turn" are counted from the start of the round, so they include the start-of-turn ones.
  - Loop guard: while a hero's Dawn effects are resolving, they can't be triggered again. Two promoted Crow Conductors side by side trigger each other once, not forever.
- **After each Dawn effect** (written "Dawn effect:" or "Each Dawn trigger:" in the sheet): triggers after any of your Dawn effects resolves.
- **Flurry X**: the hero attacks X more times right after its normal combat attack. It doesn't affect Rally attacks.
- **Rally**: an attack a card causes, outside the normal battle attack ("attacks now", Lead Ox, Blade Dancer). A Rally attack hits once.
- **When attacking**: triggers each time the hero attacks, before the damage lands, so a bonus counts toward that hit.
- **Dusk**: triggers at Dusk (§4.3 step 4).
- **Recover**: triggers when a heal restores at least 1 HP to this hero; the amount is the HP restored, never the overheal. "When healed" triggers on any heal, even at full HP.
- **Permanent**: the effect lasts for the rest of the run (Sprouting Calf's max HP stays with its card after a won fight).
- **Every N cards played** (written "Cards X" in the sheet): counts every card the player plays while this hero (or this equipment's wearer) is on the board. The count carries over between turns and starts at 0 when the hero enters or the equipment is attached.
- **Left Ally / Right Ally**: the nearest living ally on that side, from the player's view. On a hero or its equipment, relative to that hero; on an action, relative to Target Ally. If there is none, the effect does nothing. **Adjacent Allies** are Left and Right Ally together. **Left Enemy / Right Enemy / Adjacent Enemies** work the same on the enemy row.
- **Target Ally / Target Enemy**: the unit the card is played on. A card never targets more than one thing; "when an ally…" and auto-picked units ("the leftmost enemy") aren't targets.
- **Leaves**: a hero Leaves when it dies, is replaced, or is Merged away. The end of a fight isn't Leaving.
- **Merge**: "A Merges with B": A survives. A adds B's current attack, HP and max HP, and takes B's abilities and equipment (ignoring the equipment slot limit). B Leaves.
- **Has / gains**: "has" is an ongoing bonus that lasts while its source does (Oxbow's "Left Ally has +10 max HP" goes when the wearer dies); "gains" is a one-time buff.

## 6. Enemies

Stats: attack, HP, number of attacks, and whether it's a boss or a goblin. Enemies have no flavor text. The aim is around 5 regular types (small and fast, big and slow, tanky, multi-attack…), a pool of bosses for each island, a final boss and the treasure goblin. Enemy stats scale up with the island, and with the floor within an island. The boss pools, zodiac nightmares and enemy keywords (Summon, Haste, Explode, Steal) are in [ENEMIES.md](ENEMIES.md). Regular enemies will need abilities too (summons tanky allies, gains attack when allies die, hits the 3 leftmost heroes, hits random heroes, sweep attacks, poisons heroes).

Current roster (placeholder numbers):

| Enemy | Atk / HP | Attacks | Role |
|---|---|---|---|
| Imp | 1 / 4 (attack 2 from island 2) | 2 | small, fast |
| Brute | 5 / 14 | 1 | big, slow |
| Shellback | 1 / 20 | 1 | tanky |
| Wisp | 1 / 5 | 3 | multi-attack |
| Hound | 3 / 8 | 1 | plain |
| Bosses | see [ENEMIES.md](ENEMIES.md) | | one per floor, from the island's pool |
| The Calamity | 6 / 80 | 1, +1 each round | final boss |
| Treasure Goblin | 0 / 70 | 0 | goblin |

Every enemy's HP is multiplied by 3 on top of the island scaling, and island 3 bosses (the final boss too) by 2 more.

Current fight scripts, until the sheet's Enemies tab is filled in ("R2: 2 imps" means two imps arrive on round 2; G marks a fight with a goblin):

| Floor | Fight | Script |
|---|---|---|
| 1 | Ambush at dusk | R1 imp · R2 hound · R3 2 imps · R4 boss |
| 2 | Long shadows (G) | R1 hound · R2 imp · R3 shellback · R4 wisp · R5 boss |
| 3 | Red horizon | R1 2 imps · R2 brute · R4 hound · R5 boss |
| 4 | The Maw (G) | R1 hound · R2 wisp · R3 brute · R5 2 imps · R6 boss |
| 5 | Cloudbank | R1 2 imps · R2 hound · R3 wisp · R5 boss |
| 6 | Thunderhead (G) | R1 hound · R2 shellback · R3 imp · R4 brute · R6 boss |
| 7 | Hailstorm | R1 wisp · R2 wisp · R3 brute · R5 hound, imp · R6 boss |
| 8 | Eye of the storm (G) | R1 hound, imp · R2 shellback · R3 brute · R5 2 wisps · R7 boss |
| 9 | Starfall | R1 hound · R2 2 imps · R3 brute · R5 wisp · R6 boss |
| 10 | Dark between stars (G) | R1 shellback · R2 hound · R3 wisp · R4 brute · R6 2 imps · R7 boss |
| 11 | Constellation | R1 imp, hound · R2 brute · R4 2 wisps · R5 shellback · R7 boss |
| 12 | The Void Eye (G) | R1 2 hounds · R2 brute · R3 wisp · R5 brute · R6 2 imps · R8 boss |
| Final | The Calamity | R1 hound, imp · R2 brute · R3 2 wisps · R4 shellback · R5 brute, hound · R6 2 imps · R8 The Calamity |

When the Enemies tab is filled in, each Round cell is a list of enemies ("2 imp, hound"), the boss arrives the round after the last filled round, and a goblin fight is marked in its own column.

## 7. Cards

The card list lives in the Zodiac cards sheet. Packages, signatures, elements and package keywords are in [MECHANICS.md](MECHANICS.md). This section covers the rules every card relies on.

Card types: **Hero**, **Equipment**, **Action** and **Nightmare**.

**Equipment** targets one hero (the wearer) and attaches to it for the rest of the fight. Its bonus, or the ability it gives, lasts while it's attached.

- **Out of combat** (Deck, then tap a hero), a hero can wear equipment up to its slots, each piece costing its card cost in points. For example, a promoted hero (2 slots) can wear two 1-cost pieces. Worn equipment isn't drawn: it comes into play attached to the hero when the hero is played.
- **In a fight**, equipment played from your hand can go on any hero, with no limit.

**Nightmares** are negative cards: they take up space in your deck and your hand and do nothing good. They have no rarity and can't be upgraded. Removing them is the main reason to visit the removal merchant early, and some packages turn them into something useful (Tricks turns nightmares into Trick cards).

- **Hesitation**: Unplayable. Temporary. Two are in every starter deck. (This was the Prank; nothing else about it changed.)
- **Lethargy**: costs 1 action. Draw a card. Exhaust. Unlike Hesitation it can be played, and it replaces itself, so what it really costs is an action. Bosses such as The Wallow shuffle it into your deck ([ENEMIES.md](ENEMIES.md)).
- More nightmares can come later, from enemies, events or Bloodprice-style costs.

**Card keywords:**

- **Exhaust**: out until the end of the fight.
- **Temporary**: exhausted instead of discarded at the end of the turn.
- **Unplayable**: can't be played.
- **Keep**: stays in hand at the end of the turn.
- **Unique**: an upgraded Exhaust (a card never says both). It exhausts when played, and only the first copy played in a fight takes effect: duplicate casts (a second copy, Monkey See, Monkey Do) do nothing. You can own only one copy: events don't offer a unique card you already own, and a second copy can't be taken.
- **X cost**: spends all your remaining actions; X is how many. Playable with 0 actions.
- **Starlight X**: you (the spirit) recover X HP, up to your max HP. It's how a card heals the player, and it never heals a hero. Guard (Dog's starter card) has Starlight 5.
- Tapping a card shows a one-line reminder for each keyword in its text, in the words of the sheet's Keywords tab.

**Card text** is the sheet's Ability column word for word, with each (base | up) pair resolved to the level shown. Rules text isn't reworded in the game.

Package keywords (Shield, Ward, Heal, Regrow, Overgrowth, Heft, Poison, Chill and the rest) are defined in [MECHANICS.md](MECHANICS.md).

**Card notation:** (a | b) means base | upgraded, and "-" means nothing. A card with no upgrade written can't be upgraded.

**Pools:** each spirit sees 100 cards: its own 20 (signature) and its 4 packages of 20, each package shared with one other spirit. Recruit, shops and chests offer cards from the spirit's built packages and signature. The old placeholder pool (Knight, Squire, Priest, Sword, Shield and the plain filler actions) is gone.

**Elements:** every card has one of the five Wu Xing elements, Astral (Dragon's, outside the cycle; Astral Blessing is one too), or none (colorless). Elemental packages fix the element of every card in them; other cards pick one by flavor, so all five stay in play for Astral to count.

### 7.1 Starter deck

Every spirit starts with the same deck, except for its starting hero:

- **The starting hero**: the spirit's own animal, always promoted.
- **12 spirit cards**: one starter action for each zodiac spirit, Rat through Pig. Each shows that spirit doing its thing (when there's card art), and each gives a small taste of what that spirit plays like: Dragon and Rooster hit one target hard and exhaust, Snake chills and poisons, Monkey copies, Dog shields, Pig is a greedy X-cost buff, and so on. The 12 cards are the sheet's Starter rows.
- **2 Hesitation**.

That's 15 cards. Starter cards have no rarity gem. They can be upgraded like any other card.

## 8. Events

Events, merchants and the penguin chain are in [EVENTS.md](EVENTS.md). Blessings are in [BLESSINGS.md](BLESSINGS.md).

Prices: common 25–75g, uncommon 50–100g, rare 75–150g.

## 9. Fight screen

From top to bottom:

1. **Top bar**: gold, island and floor ("Island 1 · Floor 2"), menu button.
2. **Fight info** (top right): "Round 3", "Boss in 2" (or "Boss!" once it's here), and small icons for the **next round's arrivals**, so the player can plan.
3. **Enemy row**: all enemies side by side, shrinking to fit. Under each: attack, HP, and Shield and Ward badges.
4. **Hero row**: up to 4 heroes, directly below the enemies, with the same stat line.
5. **Bottom bar**: draw pile count (tap to view), player HP bar, actions left and the **End Turn** button. Discard and exhaust counts can be tapped too.
6. **Hand**: cards fanned along the bottom edge, overlapping when there are many. Each card shows its cost, name, short text and type.

- Cards show rarity as a small gem on the top-right corner (grey common, blue uncommon, gold rare; none on starter or nightmare cards). A green name means upgraded.
- Heroes stand on the island in a parchment frame with their portrait, name and stats. Enemies are painted sprites in the sky above them. Bosses wear a gold crown and glow; the goblin glows green-gold.
- A boss with a countdown (the Midnight Bell's toll, the Fusewick's next Firecracker, …) shows it as a badge on its top-left corner: an hourglass and the number of rounds left (cards for a count of cards played), red when it's next. The tag under it says what's coming ("Toll in 2").

### 9.1 Playing cards (press, drag, release)

- **Press and hold** a card to pick it up. It follows your finger, and valid targets glow.
- A card is played only when it's **released in the play area** (the board, above the hand). A targeted card also needs a valid target under the finger. Releasing anywhere else returns the card to your hand. There's no tap-to-play.
- Untargeted cards: release anywhere in the play area.
- Hero cards: the gaps in the hero row glow (the ends and between heroes); release over one to place the hero. With 4 heroes, the heroes themselves glow as replace targets.
- Equipment cards: every hero glows.
- Cards you can't afford, and unplayable cards, are dimmed and can't be picked up.
- **Tap** a card (press and release without dragging) to see its full details, including the upgraded version. Tap a unit to see its details.
- **Damage preview** (high value for feel): during the player's turn, each enemy shows the damage it will take in the coming hero phase next to its HP (e.g. 40 −15), and each hero shows what it will take in the enemy phase. It updates live as cards are played, and it's exact whenever the battle is deterministic.

### 9.2 Battle presentation (the part that matters most)

- Battle phases play as a sequence of steps: attack, hit, damage number, death, gold. Each attacker lunges toward its target, the target flashes, and a number pops up.
- At 1x speed, a full phase with a few units takes about 2 seconds. Keep it snappy.
- New arrivals slide or fade in at the start of the round, after the battle phase, so the player sees them before choosing cards.
- Speed control: 1x / 2x / 4x / instant, remembered between visits.
- A unit that changes places slides to its new spot. A hero headbutted by Mischief gets charged, then cartwheels to the back of the row. Stats a boss drains (The Hungry Ghost) drift visibly from the hero to the boss.
- Attack order shows as a small number over each unit during the phases.
- Each Dawn effect pops a small gold ☀ over its hero just before it resolves, and Dusk gets a banner like the other phases. Lasting fight effects show as small chips under the fight info: "☀ Dawn at Dusk" for Second Sunrise, and a countdown for each pending "after N Dawn effects" card.

## 10. Other screens

- **Title**: night sky with the twelve masks as faint constellations and "ZODIAC" in stars.
- **Spirit select**: a parchment 3×4 grid of watercolor masks, with the chosen spirit's name, complexity (1–3 stars) and blurb. Every spirit can be picked and shows its blurb; only Ox can start a run yet (the others' button reads "Coming soon").
- **Card library** (from spirit select): every package, with its built cards and a dashed slot for each card still to design. Filters for spirit, package, type, rarity and status. Tapping a card shows both levels. A **Music box** tab lists every track with where it plays and the prompt it was generated from, and can play any of them.
- **Floor screen**: the floor's 4 nodes as 4 tall parchment tiles in a row (3 events and the fight), each with a painted emblem (the fight shows its boss; a spirit merchant shows its mask), a name and one line of text. Finished nodes get a wax seal, and a won fight is greyed out. Tap one to enter it.
- **Event screen**: a panel over the floor screen with the event's offers side by side (e.g. 3 cards), a button under each (Buy 50g / Take / Upgrade / Remove / Feed), and a close button.
- **Island reward**: after the floor 4 and floor 8 bosses, a short banner announces the new action or extra draw.
- Gold and HP are on every screen. The **Deck** button sits at the bottom right, under the thumb, on the floor and event screens (in a fight it's in the top bar). The deck is always shown in this order: heroes; then equipment, worn pieces first (faded, with "On <hero>"), then the rest; then actions; then nightmares. Within each group, rare to common, then costliest first.
- The **menu** (☰) is also on the title and spirit select, with only the settings (battle speed, music).
- The **end screen** shows the final deck as a grid.

## 11. Art direction

The look is "round 4": IM Fell English type, parchment panels with ink borders, navy ink buttons, watercolor paint. Numbers in card text and on badges are set in a bold sans. The approved mockups and palette are in [`art/round4/HANDOFF.md`](art/round4/HANDOFF.md); the Midjourney asset plan and prompts are in [`art/MIDJOURNEY.md`](art/MIDJOURNEY.md).

- **Islands**: each is a painted backdrop of sky and a floating island, in the spirit of stages from a storybook galaxy. In a fight, the island's ground lines up with the hero row, so heroes stand on it and enemies come from the sky.
  - Sunset Isle: dusk sky, the sun setting behind the island, a stone lantern.
  - Cloud Isle: daylight, banks of cumulus, a waterfall off the edge.
  - Astral Isle: the title's night sky, nebulae, constellations, glowing crystals. Enemies get a pale rim so they read against the dark.
- **Enemies**: watercolor-and-ink sprites with an idle motion (hover, breathe, float, flicker). Every boss has its own sprite, so it can be told apart at a glance. Tapping one shows its sprite, its rules and stats.
- **Heroes**: a starting hero uses its spirit's mask; other heroes have painted portraits.
- **Cards**: the frame shows the type. Heroes: an arched navy frame, with attack and HP on the portrait's corners. Actions: a square crimson-ink frame. Equipment: a chamfered bronze plate with rivets. Nightmares: a torn, ink-blotted frame in bruised violet. The footer shows the type, the hero's equipment slots as diamonds, and the element badge: Wood a green leaf, Fire a red flame, Earth an ochre mountain, Metal a silver bell, Water a blue drop, Astral a star, and an empty ring for colorless. The element also tints the top of the parchment.
- **Starter cards**: each shows its spirit in action, once there's card art.

## 12. Later (cut from the current build)

Playable spirits other than Ox · signature cards and the remaining packages · path forks on islands 2–3 (the first and third floors of islands 2 and 3 offer a choice of two paths, such as blacksmith vs card shop) · Monkey's transform merchant · Blessings (beyond the floor 1 placeholder) · a free-promotion event, selling heroes, and per-island recruit variants · recruit rerolls · chest variants (reroll, yes/no) · act- and island-specific events beyond the penguin chain · unique encounters that replace your own spirit's merchant · a final gold sink before the last boss · scoring · more nightmare cards · enemy abilities (the boss pools in ENEMIES.md are designed, not built) · saving a run in progress.
