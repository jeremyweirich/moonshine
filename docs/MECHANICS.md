# Zodiac mechanics: spirits, packages and elements

The design rules behind the card sheet. Card-by-card data stays in the **Zodiac cards** Google Sheet; this file defines what each package, signature, keyword and element means. Core rules are in [SPEC.md](SPEC.md).

## 1. Class budget

Each spirit (class) sees 100 cards: a 20-card **signature** of its own plus four 20-card **packages**. Each package is shared by exactly 2 spirits, so there are 24 packages and 12 signatures.

Target shape of a 20-card package (a signature starts from the same split and can change type or rarity freely):

| | Common | Uncommon | Rare | Total |
|---|---|---|---|---|
| Heroes | 1 | 2 | 1 | 4 |
| Equipment | 2 | 2 | 2 | 6 |
| Actions | 3 | 4 | 3 | 10 |
| **Total** | 6 | 8 | 6 | 20 |

About 30 / 40 / 30 common / uncommon / rare. A signature should pull from at least two of its spirit's packages. Starter cards sit outside the budget (see [SPEC.md §7.1](SPEC.md#71-starter-deck)).

Every deck has to solve five problems. Each spirit is strong at some and weak at others (§5):

1. **Rising enemy damage.** The leftmost hero is the tank, and enemies hit it harder and harder.
2. **Damage to the back row.** Enemies that hit random heroes, sweep, or poison.
3. **Boss scaling.** Enough damage to get through boss HP.
4. **Targeted burst.** A tank enemy guarding a fragile damage dealer: outlast it, scale through the tank, or snipe the back with direct damage. Direct damage is for this, not for scaling.
5. **Deck manipulation.** Drawing more and cutting duds.

## 2. Spirits and signatures

| Spirit | Packages | Signature | Identity and signature rules |
|---|---|---|---|
| Rat | Poison, Chill, Draw, Plunder | **Stash** | The hoarder; damage from cards that grow while they wait. Stash: at end of turn, stash 1 card from hand; next turn it's added on top of your draws. Ripen: some cards grow each turn in the Stash (stinky cheese bomb). |
| Ox | Thick, Healing, Ward, Dawn | **Yoke** | The steady worker, beginner spirit. Strong defense and growth, weak burst and deck manipulation. Yoke: abilities that name a neighbor (Left Ally, Right Ally, Adjacent Allies) and reward heroes standing next to each other, up to Merging two into one. |
| Tiger | Flurry, Ward, Bulwark, Bloodprice | **Pounce** | The barbarian. Tiger has 5 attack and attacks once a round after the heroes, at the leftmost enemy. Pounce: Tiger attacks any enemy now. Rage: +1 Tiger attack per HP lost this fight. Only cards that say "Tiger" affect the player's attack. |
| Rabbit | Fleeting, Healing, Hex, Potions | **Elixir** (later) | The alchemist (Jade Rabbit). Elixir: collect Herbs from events and Wood cards, spend them to upgrade potions past one upgrade. Parked for later. |
| Dragon | Blast, Burn, Exhaust, Hoard | **Astral** | Bold and direct; no poison and no defensive package. Astral: Dragon-only spells with the Astral element. Constellation X: a bonus if you've played cards of X different elements this turn. |
| Snake | Poison, Burn, Chill, Hex | **Coil** | The venomist; every package is a debuff. Coil X: a bonus if the target has at least X different debuffs (Poison, Burn, Chill, Weaken and Expose each count once). |
| Horse | Flurry, Tempo, Draw, Exhaust | **Stride** | Speed; weak on defense. Stride: each turn starts at 1 (walk); every 3 cards played raises it: 2 trot, 3 canter, 4 gallop. Cards read "At Canter: ..."; some payoffs are defensive. |
| Goat | Rally, Fleeting, Tricks, Bloodprice | **Herd** | The flock. Herd X: if you have no Herd, create a Herd hero with X/X; otherwise the Herd gets +X/+X. Lambs can join the Herd when they die; Rally makes the Herd hit now. |
| Monkey | Tricks, Tempo, Potions, Hoard | **Transform** | The shapeshifter, higher skill. Monkey is about reacting to surprises: Copycat becomes a copy of the last card played, Mimic makes a temporary hero from an enemy's body, and some cards transform permanently after a won fight. Hoard rewards Monkey for skipping the card merchants and making do with what the transforms give it. |
| Rooster | Blast, Sharpen, Dawn, Alarm | **Herald** | Timing within a turn. Herald: a bonus if this is the first card you play this turn. Roost: a bonus if this card spends your last action. A smaller set rewards playing 2 or fewer cards. |
| Dog | Rally, Guard, Sharpen, Alarm | **Fetch** | The hunter. Fetch: return a card from your discard to your hand; some fetch a specific type ("return a Guard card"). |
| Pig | Thick, Guard, Bulwark, Plunder | **Gorge** | The glutton and the spender. Gorge: eat a card from your hand; it leaves your deck for the run and you gain permanent max HP based on its cost (feeds Bulwark). Plunder rewards Pig for going full greed: earn gold, spend all of it, and stuff the deck with whatever the shops have. |

Plunder and Hoard swapped spirits (Plunder was Monkey's, Hoard was Pig's). It's a weaker fit for the animals' flavor and a better fit for how they play.

A spirit never meets its own merchant on a run ([EVENTS.md](EVENTS.md)).

## 3. Packages

| Package | Group | Element | Spirits | Rules and design space |
|---|---|---|---|---|
| **Healing** | Elemental | Wood | Ox, Rabbit | **Heal X** restores HP, up to max HP. **Regrow X**: the hero heals X at each Dawn this fight. **Overgrowth** (on a heal): healing past max HP raises max HP by the same amount. It raises only max HP, not current HP, so the new room is there for the next heal to fill; a heal-focused deck does best when its heals actually heal. Overgrowth never raises attack. Feeds Thick. **Recover**: a hero Recovers when a heal restores at least 1 HP to it; overheal isn't counted. "When healed" abilities trigger on any heal. |
| **Poison** | Elemental | Wood | Rat, Snake | At the end of the enemy phase, the enemy loses X HP, then Poison drops by 1. Rat's poison ripens in the Stash; Snake's layers with other debuffs. |
| **Blast** | Elemental | Fire | Dragon, Rooster | Direct damage to any enemy. The targeted-burst package; deliberately weak at scaling on its own. |
| **Burn** | Elemental | Fire | Dragon, Snake | Part of all Fire damage becomes Burn. The enemy takes Burn damage at the start of its phase, then Burn halves (round down). |
| **Thick** | Elemental | Earth | Ox, Pig | Permanent stat buffs, mostly max HP. **Heft**: this hero's attacks deal damage equal to its **current HP** instead of its attack (a few rares, equipment or one-shot attacks). Other health-into-damage effects (Boulder Bull, Ramming Horns, Shoulder Check, Weight of the Mountain) count max HP, so Overgrowth and HP buffs feed them directly. A few "deal damage equal to Shield" payoffs. |
| **Ward** | Elemental | Metal | Ox, Tiger | **Ward** negates the next hit completely, whatever its size, then loses a stack. Ward stacks (Ward 2 negates the next 2 hits) and lasts until it breaks; it doesn't expire at cleanup. It's checked after Shield: it negates whatever gets past Shield, and a hit Shield absorbs completely doesn't break it. Payoffs trigger when a Ward breaks. Two playstyles: mostly mitigating damage (about 75% of the cards), and stockpiling Ward on one hero for a big payoff (about 25%). |
| **Sharpen** | Elemental | Metal | Rooster, Dog | Sharpen X: your next card-driven damage gets +50% per stack, then all stacks are spent. Card-driven means a card's own damage or an attack a card causes (Rally), never a normal battle attack. |
| **Chill** | Elemental | Water | Rat, Snake | Enemy attacks deal X less. Chill halves at cleanup. Chill at or above the enemy's attack means Frozen (it deals 0). Ice X: damage plus the target's Chill. |
| **Hex** | Elemental | Water | Rabbit, Snake | The other debuffs: **Weaken** (lower attack for the fight), **Expose** (+X damage taken per hit), **Strip** (remove enemy Shield). |
| **Fleeting** | Heroes | (flavor) | Goat, Rabbit | Temporary heroes created by cards, not drawn. They fill empty slots, soak big hits, or detonate for a payoff, and leave at the end of the fight. Goat's lambs join the Herd; Rabbit's decoys heal on death. |
| **Rally** | Heroes | (flavor, leans Metal) | Goat, Dog | Cards that make a hero attack now, and payoffs for attacks outside the battle phase. |
| **Flurry** | Heroes | (flavor, leans Metal) | Tiger, Horse | Extra attacks per round and per-hit payoffs ("each hit this round: +1 attack"). For Tiger, also adds player attacks. |
| **Guard** | Heroes | (flavor, leans Earth) | Dog, Pig | **The Shield (block-matters) package.** **Shield X** absorbs X damage and expires at cleanup; it never overheals, so it's more efficient per action than healing or stat buffs. About 2/3 of the cards are defensive (gain Shield, spread it, keep a little of it); about 1/3 are an optional defense-becomes-offense plan (damage equal to Shield, payoffs for Shield that absorbed a hit, Shield left over at cleanup). |
| **Alarm** | Heroes | (flavor) | Rooster, Dog | Triggers when this hero takes damage: counterattack, an adjacent ally attacks now, gain Shield, thorns. |
| **Dawn** | Heroes | (flavor) | Ox, Rooster | Start-of-turn triggers (see [SPEC.md §5](SPEC.md#5-heroes)). A hero played this turn first triggers next turn. The first package built; all 20 cards are in the sheet. |
| **Draw** | Cards | (flavor) | Rat, Horse | Draw cards, payoffs per card drawn this turn, support for bigger decks. |
| **Tempo** | Cards | (any) | Horse, Monkey | Cheap and 0-cost cards, cost reduction, gaining actions, "deal X for each card played this turn". There's no mana, so this is where action economy lives. |
| **Exhaust** | Cards | (flavor) | Dragon, Horse | Raise exhaust density, reward thin decks, replay an exhausted card a limited number of times, scale with cards exhausted this fight. |
| **Tricks** | Cards | (any) | Monkey, Goat | Trick cards are random, 0-cost, temporary cards from a small pool (small damage, a Chill, a Shield, a draw). Tricks cards create them, and turn nightmare cards (such as Hesitation) into them. |
| **Potions** | Cards | (flavor) | Rabbit, Monkey | A card subtype. Strong, cost 0 or 1, exhaust. Collect one of each, deep upgrades, Cocktail payoffs. Rabbit brews; Monkey drinks and throws. |
| **Bulwark** | Player HP | (flavor, leans Earth) | Tiger, Pig | **Fortify X**: gain X max and current player HP this fight. **Shoulder**: this round, half the damage a target hero takes goes to you instead. Payoffs scale with your HP. Shouldering yourself to 0 HP loses the fight. |
| **Bloodprice** | Player HP | (flavor) | Tiger, Goat | **Bleed X**: a cost paid in your HP, on top of or instead of actions. **Wounded**: a bonus while you're below half HP. HP refills each fight. Goat's version is sacrifice. |
| **Plunder** | Gold | (flavor) | Rat, Pig | Gain gold in combat. Every Plunder card exhausts (so a fight can't be dragged out for gold). Payoffs: bonus goblin gold, and scaling with **total gold spent this run**. Rewards spending. |
| **Hoard** | Gold | (flavor) | Dragon, Monkey | Scale with gold held ("+1 damage per 25 gold you hold"). Rewards skipping the card merchants. |

## 4. Elements (Wu Xing)

Every card has an element. Generating cycle: Wood → Fire → Earth → Metal → Water → Wood. Overcoming cycle: Wood breaks Earth, Earth dams Water, Water quenches Fire, Fire melts Metal, Metal chops Wood.

| Element | Packages that fix it | Theme | Packages that lean toward it |
|---|---|---|---|
| Wood | Healing, Poison | Growth, renewal, herbs | Yoke equipment (a wooden yoke) |
| Fire | Blast, Burn | Burst damage | |
| Earth | Thick | Steadfast defense, nourishment | Guard, Bulwark, Yoke heroes and actions |
| Metal | Ward, Sharpen | Blades, armor, precision | Rally, Flurry |
| Water | Chill, Hex | Control, flow, debuffs | |
| Astral | (Dragon's signature) | Outside the cycle; counts elements | |
| None | | Colorless | Nightmares |

Tricks and Tempo cards can be any element. Native elements of the spirits (Ox Earth, Rooster Metal, and so on) are a good tiebreaker when a card's element is picked by flavor.

## 5. Coverage check

How well each spirit's packages solve the five problems in §1.

| Spirit | Rising enemy dmg | Back-row dmg | Boss scaling | Targeted burst | Deck manip. |
|---|---|---|---|---|---|
| Rat | OK | OK | Strong | OK | Strong |
| Ox | Strong | Strong | Strong | Weak | Weak |
| Tiger | OK | OK | Strong | Strong | Weak |
| Rabbit | Strong | Strong | Weak | OK | OK |
| Dragon | Weak | Weak | Strong | Strong | OK |
| Snake | OK | OK | Strong | OK | Weak |
| Horse | Weak | Weak | Strong | OK | Strong |
| Goat | Strong | OK | Strong | Weak | OK |
| Monkey | OK | Weak | OK | OK | Strong |
| Rooster | OK | Weak | Strong | Strong | Weak |
| Dog | Strong | Strong | OK | Weak | OK |
| Pig | Strong | Strong | OK | Weak | Strong |
