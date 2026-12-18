# Zodiac events

Every non-fight node on a floor is an event. Floor rules (3 events and 1 fight, open every event, reopen freely until you leave) are in [SPEC.md §2](SPEC.md#2-run-structure).

- Floor 1 always has **Recruit**, **Chest** and a **Blessing**: there is no gold yet, so it offers only free things.
- Every other floor draws 3 different events from the pool below. Floors 1 and 3 of every island always have a hero event: Recruit on island 1, a Hero shop on island 2, and on island 3 a Hero shop (floor 9) then the Golden promotion (floor 11).
- Story events (the penguin chain) take one of the 3 event slots on their floor.
- Prices: common 25–75g, uncommon 50–100g, rare 75–150g.
- Island 1 never offers rare cards (shops, chests, recruits). Rares can still turn up there as temporary cards from boss mechanics.

## 1. Event pool

| Event | Current version |
|---|---|
| **Recruit** (island 1) | Choose 1 of 3 heroes, free. Rarity weighted by island; on floor 1, common heroes only. Appears on floors 1 and 3. Every recruit after the run's first (floor 1) has one free refresh: 3 new heroes in place of the first 3, so you see 6 in all. No more refreshes after that. |
| **Hero shop** (islands 2 and 3) | 3 heroes for sale, priced by rarity like the card shop; buy as many as you can afford. One free refresh per visit (3 new heroes). Takes Recruit's place on floors 5, 7 and 9. |
| **Golden promotion** (island 3, floor 11) | Pick one hero in your deck: an unpromoted hero is promoted, or a promoted hero gets +1 equipment slot for the rest of the run. One pick. |
| **Card shop** | 3 cards for sale; rarity weighted by island. |
| **Equipment shop** | 3 different equipment cards for sale; rarity weighted by island. |
| **Blacksmith** | Upgrade cards (not heroes). Only upgradable cards are shown; tap one to upgrade it. The first upgrade at each blacksmith is free (leaving and coming back doesn't give another). After that, each paid upgrade costs 20, then 40, 60, … (+20 each time). The price climbs across the whole run, and free upgrades don't raise it. Example: visit 1 is free, then 20; visit 2 is free, then 40, then 60; visit 3 is free, then 80. |
| **Pig's Trough** (spirit merchant) | Pig eats cards from your deck, for a price. Same pattern as the blacksmith: the first card at each Trough is free, then 70, 100, 130, … (+30 per paid removal, across the run). Replaces the old Tavern. |
| **Chest** | Choose 1 of 3 cards for free, or skip. |
| **Blessing** (floor 1 only, placeholder) | Choose 1 of 3 blessings, or skip. Until blessings are designed ([BLESSINGS.md](BLESSINGS.md)), each one is just 50 gold. |
| **Monkey's Stall** (spirit merchant, later) | Monkey transforms a card into a random card of the same type from your pools. The first transform at each stall is free, then 50, 100, 150, … (+50 per paid transform, across the run). Replaces the old Mystic. |

## 2. Spirit merchants

Some merchants are zodiac spirits running a stall on the islands: so far **Pig** (removal) and **Monkey** (transform). Each shows its mask on its floor tile and talks in its own voice.

- A spirit never meets itself on a run. Playing as Pig, you never see Pig's Trough; playing as Monkey, you never see Monkey's Stall.
- That spirit's slot goes to a **unique encounter** instead: an event only that spirit can get, which fills the same need in its own way (for example, Pig might find a rival glutton's leftovers to eat). Each one is designed along with its spirit. Until one exists, a plain stall with the same service and no spirit fills the slot.

## 3. The penguin chain

A secret three-part story event for the player who works out the puzzle. Everything here, numbers included, is a placeholder until the mechanics are settled, but the beats and the jokes are the point.

**The pitch.** During the calamity, the twelve spirits weren't the only things that fell out of the sky. A very small penguin fell too. It insists it's the **thirteenth sign of the zodiac** ("the Year of the Penguin is coming, you'll see"). Nobody believes it. It's hungry. It eats cards.

**The puzzle.** At each stage the penguin asks to eat one card from your deck, and it's only happy with one rarity: **common**, then **uncommon**, then **rare**. Feeding it the right thing keeps the chain going, and anything else ends it. Nothing says this out loud. The hint is in how it reacts.

Every penguin event works the same way:

- The panel shows the penguin and your whole deck. Tap a card and press **Feed**, or close the panel to walk away.
- Unless a reaction says otherwise, the penguin takes one card per event and then leaves. A fed card leaves your deck for the run, unless the penguin spits it back.
- Walking away ends the chain. The penguin waddles off, looking over its shoulder.
- Only cards in your deck can be fed (not cards worn as equipment).

### 3.1 Baby penguin (Island 1, floor 3 or 4)

A fluffy grey chick sitting on an upturned teacup. It points at its mouth. It points at your deck. It points at its mouth again.

| You feed it | What happens |
|---|---|
| **Hesitation** (or any nightmare) | The obvious choice, and a free removal. It chews. It stops chewing. Its whole face scrunches up like a toddler who's been tricked into eating broccoli. It spits out a tiny grey cloud, says "BLEH," and storms off on stubby legs. *The chain ends.* |
| **A common** | It gulps the card down, wiggles all over, does a little happy hop, and falls asleep on your foot. When you leave, there's a single grey feather in your pocket. *Secret: the chain continues on Island 2.* The feather shows on the end screen. |
| **An uncommon or rare** | It takes one bite, freezes, and slowly looks up at you with the betrayed face of a child who just sipped black coffee. It shudders, spits the card back out (slightly soggy), and sticks out its tongue. You keep the card. *The chain ends.* |
| **A hero** | See [§3.4](#34-feeding-it-a-hero). |

### 3.2 Adolescent penguin (Island 2, floor 7 or 8)

Only if you fed the baby a common. Same penguin, now gangly, patchy half-grown feathers, one feather sticking straight up like bed hair. It wears tiny headphones. It doesn't make eye contact. "Oh. It's you. ...You got any food or whatever."

It eats whatever you give it (it's a teenager), and complains about everything except the right answer.

| You feed it | What happens |
|---|---|
| **An uncommon** | It eats it. A long pause. "...It's fine, I guess." It walks away, then you see it do the happy hop when it thinks you aren't looking. You find a second feather, black this time. *The chain continues on Island 3.* |
| **A common** | It eats it. "Ugh. This is baby food. I'm not a *baby*." *The chain ends.* |
| **A rare** | It eats it. "Wow. Trying a bit hard, aren't we?" It eats it anyway. *The chain ends.* |
| **A nightmare** | It eats it. "Cringe." *The chain ends.* |
| **A hero** | See [§3.4](#34-feeding-it-a-hero). |

### 3.3 Adult penguin (Island 3, floor 11 or 12)

Only if you fed the teenager an uncommon. A full-grown emperor penguin, a head taller than every spirit, standing on a floating ice floe among the stars. It wears a monocle, which shouldn't be possible. It speaks slowly. "Ah. My old friend. One last meal, before I take my place in the sky."

| You feed it | What happens |
|---|---|
| **A common or uncommon** | It looks at the card through the monocle. It looks at you. "No, thank you." It slides the card back across the ice with one flipper. You keep the card. It turns to the stars and waits. (You can still try again: the event stays open until you leave the floor, and only a rare or a hero ends it.) |
| **A rare** | It eats it in one dignified gulp. It bows. Then it belly-slides off the edge of the floe, straight up into the sky, and the stars rearrange themselves into a thirteenth constellation: a penguin. You get **The Thirteenth Sign** (below). On the title screen, a faint penguin constellation now sits among the twelve masks. |
| **A nightmare** | It eats it without blinking. "I have eaten worse. I was young once." Nothing else happens, and the event stays open. |
| **A hero** | See [§3.4](#34-feeding-it-a-hero). |

**The Thirteenth Sign** (the reward, placeholder numbers):

- **Emperor Penguin.** Hero, Unique, Water. Cost 2. 6/30 (promoted 8/36), and it arrives promoted.
- **Huddle.** Dawn: every ally gains +2/+4 and 4 Shield. Heroes next to Emperor Penguin get double.
- **Belly Slide.** The first time each fight an ally would die, Emperor Penguin slides in front of it: it takes the hit instead (Ward, Shield and HP as usual) and swaps places with that ally.
- **Year of the Penguin.** From then on, every run's spirit select screen shows a 13th tile with a penguin mask that says "Coming soon. Probably."

It's meant to be clearly the strongest card in the deck. It's a reward for solving a puzzle across a whole run.

### 3.4 Feeding it a hero

At any stage, the penguin can be offered a hero card. That's always allowed, and the reaction is always the same, whatever the stage.

It stares at the hero. The hero stares at it. The penguin unhinges its jaw like a snake and swallows the hero whole, hat and all. There's a muffled argument from inside the penguin. Then a penguin waddles out **wearing the hero's hat**, holding the hero's weapon, and doing a very bad impression of its voice.

- The hero card is replaced in your deck by **Penguin \<hero name\>** (Penguin Early Bird, Penguin Ol' Ironhoof, and so on). It keeps the hero's cost, stats, ability, promotion and worn equipment. Its portrait is a penguin in that hero's outfit.
- It also gains **Waddle**: when it enters, it gets +0/+3 for each other penguin you own. (There will only ever be a few. That's the joke.)
- The starting hero can be fed too. Penguin Ox is still always promoted, and still has Yoke. Its mask is a penguin wearing ox horns.
- Feeding a hero counts as the wrong rarity for the chain: the penguin is far too full to continue, and the chain ends. Except at the adult stage, where the penguin hero still becomes a penguin, but the adult mutters "That was not a rare" and the event stays open.

## 4. Later

Path forks on islands 2–3 (a choice between two events, such as blacksmith vs card shop) · selling heroes · chest variants (one card with 3 rerolls; 2 cards, yes or no to each) · act- and island-specific events · more spirit merchants and each spirit's unique encounter · a final gold sink before the last boss. Blessings are in [BLESSINGS.md](BLESSINGS.md).
