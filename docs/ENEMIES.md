# Zodiac enemies: boss pools

Every fight ends with a boss ([SPEC.md §4.5](SPEC.md#45-fight-script)). Each island draws its bosses from its own pool, and each pool has its own job. Regular enemies, stats and fight scripts are in [SPEC.md §6](SPEC.md#6-enemies). The five problems every deck has to solve are in [MECHANICS.md §1](MECHANICS.md#1-class-budget).

Some bosses are **zodiac nightmares**: a spirit's shadow, twisted by the calamity, using a dark version of that spirit's own trick. They sit in the pools like any other boss. A spirit can still meet its own nightmare, and that fight should feel like looking in a cracked mirror.

Stats follow the island's boss baseline (§6) unless the entry says otherwise. Numbers in the entries are starting points for tuning.

## 1. Enemy keywords

- **Summon**: puts a new enemy at the right end of the enemy row, like an arrival.
- **Haste**: this enemy attacks before the hero phase, right after Dusk, instead of in the enemy phase.
- **Explode X**: at the end of the enemy phase on the round its fuse runs out, this enemy dies and deals X to every hero. The fuse is shown as a countdown on the unit.
- **Steal**: takes something (a card, gold, stats) and holds it. Whatever a boss holds comes back when it dies.
- **Countdowns**: a boss whose big move comes on a schedule (a toll, a summon, waking up, a charge, a stride, a fuse) shows a badge with an hourglass, or cards for a count of cards played, and the number left. It turns red when the move is next.

## 2. Island 1: early pool

Fights that are easy, that push the player to try something different, or that would be unfair later in the run. The feeling to aim for: "I didn't realize my spirit had (or could do) that!" Each one leans on a single idea, so a starter deck with one or two good picks can solve it.

### Echo Bat

- Every other round, its attack hits the second hero from the left instead of the first.
- Teaches that the back row matters: a fragile damage dealer in slot 2 gets punished, and a second sturdy hero pays off.

### Mischief (Goat nightmare)

- At the end of each enemy phase, it headbutts your leftmost hero to the right end of the row. Everyone else shifts left.
- Your tank only tanks every few rounds. Teaches hero order, Yoke neighbors, Alarm, and spreading Shield and Ward instead of stacking them on one hero.

### The Prankster (Monkey nightmare)

- At the start of combat and each time your discard pile is shuffled into your draw pile, it shuffles 2 Hesitation into your draw pile.
- At the start of each of your turns, it adds a random Temporary card from your spirit's pools to your hand.
- Chaos in both directions. Shows off exhaust, Tricks and cards that turn nightmares into something useful, and gives a preview of cards the player hasn't picked yet.

### The Millstone (Ox nightmare)

- Low attack. Takes at most 5 damage from any one hit. Gains +1 attack each round.
- Heft, Blast, Sharpen and other big single hits are capped, and the clock is ticking. Many small hits, Poison and multi-hit heroes go straight through.

### The Pilferer (Rat nightmare)

- A **Pickpocket** (low attack, low HP) arrives at the right end of the row at the start of the fight, and the Pilferer summons another every 2 rounds once it's on the board.
- At the end of each of your turns, each Pickpocket steals a random card left in your hand. Killing a Pickpocket returns its cards to your discard pile.
- Race the boss or chase the thieves: direct damage on the back row gets your cards back. Rewards emptying your hand and Keep cards; a deck that plays everything it draws barely notices.

### The Jade Pestle (Rabbit nightmare)

- Heals 5 at cleanup, unless it has Poison or Burn.
- Teaches the damage-over-time packages and shows why steady pressure beats one big hit. A deck with even one Poison card turns the fight off.

### The Dozing Giant

- High HP, and it starts with low attack. It doesn't attack while asleep. It wakes on its fourth round on the board, or when it has been hit 5 times, whichever comes first. Once awake, it gains +2 attack at the end of each round.
- The player gets free setup turns, so this is where Dawn, Thick, Herd and stockpiled Ward show what they can do. The lesson is to set up first and hit second.

### Still Water

- Its attack always equals the highest attack among your heroes. Low HP.
- Counters one big hitter, and rewards a wide board of small heroes or a low-attack, high-HP tank. Chill and Weaken read very differently here.

## 3. Island 2: mid pool

Fights that tax the player in several directions at once, plus fights that would be hard enough for island 3 but are too goofy or random to be fair there. The feeling to aim for: "This fight was a pushover last run, but it's really countering my strategy this time."

### The Fusewick

- Every 2 rounds, it summons a **Firecracker** (0 attack, low HP, Explode 6 with a fuse of 2).
- Firecrackers arrive on the right, where normal attacks don't reach. They have to be shot down with direct damage, soaked with Shield and Ward, or outhealed.

### The Midnight Bell

- Shows a countdown from 3. When it reaches 0, it tolls: one hit for 4 times its attack on the leftmost hero, then the countdown starts again. On other rounds it doesn't attack.
- One Ward stack negates a whole toll, so Ward decks laugh at it. Everyone else needs Shield on the right round, a Fleeting decoy to soak it, Shoulder, or enough speed to kill it before the second toll.

### The Wallow (Pig nightmare)

- At the start of combat, and at the end of every enemy phase, it shuffles 2 Lethargy into your draw pile.
- Taxes actions instead of draws. Rough on action-hungry decks (Stride, Tempo); a treat for Exhaust payoffs and anything that counts cards drawn or exhausted.

### The Black Tortoise

- Starts with Ward 2 and gains Ward equal to the round number at Dawn (+1 on the round it arrives, +2 the next, and so on).
- Every 3 rounds, right after that Dawn, it spends all its Ward and gains that much attack. That round it has no Ward, and it hits hard.
- By about Ward 4, a normal board can't break through it. Multi-hit (Flurry, Rally), Poison (HP loss, not a hit) and a fast finish all work. A slow deck that hits once per hero doesn't.

### The Thunder Drums

- Arrives with two **Drummers** (low attack, medium HP) in front of it. While any Drummer is alive, every enemy has Haste, and at the start of each round after it arrives the boss gains +1 attack for each Drummer alive.
- Enemies hit before your heroes do, so a fresh hero can die before it swings, and the boss grows while the Drummers stand. Answers: kill the Drummers fast, put up Shield and Ward during your turn, or bring a tank that survives the first hit.

### The False Dawn (Rooster nightmare)

- While it's on the board, Dawn effects don't trigger at the start of the turn. It crows at Dusk instead: every enemy gets +1 attack for the fight.
- A pushover for most decks and a wall for a Dawn deck. Cards that trigger Dawn directly still work, so a Dawn deck with a few of them has a way out.

### The Pack Leader (Dog nightmare)

- When it arrives, it summons 2 Hounds. Each time another enemy dies, it gains that enemy's attack.
- Clearing escorts makes the boss stronger, so the order you kill things in matters. Chill, Weaken and burst on the boss beat grinding through the pack.

### The Shedding (Snake nightmare)

- The first time it drops below half HP, it sheds: it loses all its debuffs, and a **Husk** (0 attack, the debuffs it lost, HP equal to half the boss's max HP) appears in front of it.
- Counters debuff stacking right when it's going well. Debuff decks want to save their big stacks for after the shed, or kill it from above half in one push.

### The Night Mare (Horse nightmare)

- **Nightmare Stride**: every 3 cards you play, it summons a 5/5 **Night Foal** to its left (between it and your heroes). Night Foals have fixed stats; they don't scale with the island.
- Playing lots of cheap cards builds a wall in front of it. Rewards fewer, bigger cards, direct damage on the boss, and heroes that hit hard enough to chew through the foals.

### The Fickle Sky

- Each round it shows that round's weather, picked at random:
  - **Rain**: all Chill is doubled this round.
  - **Wind**: the enemy row is shuffled.
  - **Lightning**: a random hero takes 5 at Dusk.
  - **Sun**: Dawn effects trigger twice this round.
  - **Fog**: you draw 1 fewer card.
- Too random to be fair on island 3, which makes it a good island 2 boss. Rewards a deck that can adapt instead of following a script.

### The Magpie

- Each of its hits steals 10 gold. It holds the gold it stole, gains +1 attack per 20 gold held, and drops all of it, plus a bonus, when it dies.
- Hoard decks lose damage while the gold is gone, and Plunder decks are feeding it. Any deck that kills it gets paid.

### The Stalker (Tiger nightmare)

- Attacks the hero with the lowest current HP instead of the leftmost. It has Rage: +1 attack for each 5 damage it has taken this fight.
- Healing and spreading Shield matter, and slow chip damage makes it stronger. Burst it down, or keep every hero healthy.

## 4. Island 3: late pool

Hard fights that combine several taxes. By island 3, a deck should be able to solve more than one kind of problem. Island 3 bosses (and the final boss) have double the HP of the island's baseline. The feeling to aim for: "I'd better take card X now, so I have at least some answer to Y if I meet that fight on island 3."

### The Hungry Ghost

- At the end of every round, it steals 10% of your highest-attack hero's attack and HP (each rounded up) and gains all of it. The stolen stats drift visibly from the hero to the ghost.
- Punishes putting everything on one hero, and keeps growing. Wants a wide board, heroes that are easy to replace, or a fast kill.

### The Thousand Needles

- Each time you play a card, a random hero takes 1. This grows by 1 each round (2 on its second round, 3 on its third, …).
- Taxes card count, which is exactly what Tempo, Tricks and Stride want to do. Its escorts are tough, so playing fewer cards isn't free either. Healing, Shield and fewer, stronger cards are the answers.

### The Bronze Mirror

- It and every other enemy reflect 30% of the damage they take back onto whoever dealt it. Direct damage from cards reflects onto the player's HP.
- Big hitters hurt themselves, and Blast decks hurt you. Poison and Burn aren't reflected, and Shield, Ward and healing on the hitter soak the reflection.

### The Turning Wyrm (Dragon nightmare)

- Each round it takes the next element of the generating cycle (Wood, Fire, Earth, Metal, Water). It takes no damage from cards or heroes of its current element and double damage from the element that overcomes it.
- Rewards a deck that spans elements and punishes a mono-element deck one round in five. A Dragon deck that counts elements already has the answer.

### The Night Parade

- Arrives behind a long line of escorts. Each escort that dies comes back at the right end at half its max HP, until the boss dies.
- The wall never runs out, so grinding through it doesn't work. Needs a way to reach the back (Blast, Pounce, Rally on a short row), a sweep, or enough scaling to punch through a few escorts a round.

### Insomnia

- Shuffles 2 Hesitation into your draw pile at the start of combat and at every reshuffle. At the end of each of your turns, every enemy gains +3 attack for each nightmare card in your hand.
- Deck manipulation and rising damage in one fight. Removal visits, Tricks, exhaust and decks that play or cycle past their nightmares all help; a fat deck feels it twice.

### The Parted Lovers

- Two bosses: the **Cowherd** at the front of the row and the **Weaver** at the back. If only one of them dies, the other brings it back at full HP at cleanup. The fight is won when both die in the same round.
- Needs strength at the front and the back in the same turn: a big hero phase and direct damage, or a sweep. Tests targeted burst and boss scaling together.

## 5. The final boss

### The Calamity

- Double HP like the island 3 bosses. It attacks once on the round it arrives, and one more time each round after (twice the next round, then three times, …).
- The fight is a race: the longer it lives, the more hits each enemy phase brings.
