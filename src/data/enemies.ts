import type { EnemyDef } from "../game/types";

// Base stats on island 1. Islands multiply them (tuning.ts), and so does each fight's `scale`.
// Bosses come from the island pools below (docs/ENEMIES.md); their mechanics are in game/bosses.ts.

const REGULAR: EnemyDef[] = [
  { id: "imp", name: "Imp", attack: 1, hp: 4, attacks: 2, attackByIsland: [1, 2, 2] }, // small, fast
  { id: "brute", name: "Brute", attack: 5, hp: 14 }, // big, slow
  { id: "shell", name: "Shellback", attack: 1, hp: 20 }, // tanky
  { id: "wisp", name: "Wisp", attack: 1, hp: 5, attacks: 3 }, // multi-attack
  { id: "hound", name: "Hound", attack: 3, hp: 8 },
];

/** Enemies that bosses bring or summon. */
const MINIONS: EnemyDef[] = [
  {
    id: "firecracker",
    name: "Firecracker",
    attack: 0,
    hp: 6,
    explode: { n: 6, fuse: 2 },
    ability: "Explode 6: when its fuse runs out, at the end of the enemy phase, it dies and deals 6 to every hero.",
  },
  { id: "drummer", name: "Drummer", attack: 2, hp: 14, ability: "While any Drummer lives, every enemy has Haste (attacks right after Dusk, before your heroes)." },
  { id: "husk", name: "Husk", attack: 0, hp: 1 },
  { id: "nightFoal", name: "Night Foal", attack: 5, hp: 5, fixed: true },
  {
    id: "pickpocket",
    name: "Pickpocket",
    attack: 1,
    hp: 5,
    ability: "At the end of each of your turns, it steals a random card left in your hand. Kill it to get its cards back.",
  },
];

const ISLAND_1: EnemyDef[] = [
  {
    id: "echoBat",
    name: "Echo Bat",
    attack: 5,
    hp: 40,
    boss: true,
    ability: "Every other round, it attacks the second hero from the left instead of the first.",
  },
  {
    id: "mischief",
    name: "Mischief",
    attack: 4,
    hp: 45,
    boss: true,
    spirit: "goat",
    ability: "At the end of each enemy phase, it headbutts your leftmost hero to the right end of the row.",
  },
  {
    id: "prankster",
    name: "The Prankster",
    attack: 4,
    hp: 40,
    boss: true,
    spirit: "monkey",
    atStart: ["hesitation", "hesitation"],
    onShuffle: ["hesitation", "hesitation"],
    ability:
      "At the start of combat and whenever your discard pile is shuffled in, it shuffles 2 Hesitation into your draw pile. At the start of each of your turns, it adds a random Temporary card from your spirit's pools to your hand.",
  },
  {
    id: "millstone",
    name: "The Millstone",
    attack: 2,
    hp: 30,
    boss: true,
    spirit: "ox",
    ability: "Takes at most 5 damage from any one hit. Gets +1 attack each round.",
  },
  {
    id: "pilferer",
    name: "The Pilferer",
    attack: 3,
    hp: 40,
    boss: true,
    spirit: "rat",
    vanguard: ["pickpocket"],
    ability:
      "A Pickpocket comes at the start of the fight, and the Pilferer summons another every 2 rounds. At the end of each of your turns, each Pickpocket steals a random card left in your hand. Kill a Pickpocket to get its cards back.",
  },
  {
    id: "jadePestle",
    name: "The Jade Pestle",
    attack: 4,
    hp: 45,
    boss: true,
    spirit: "rabbit",
    ability: "Heals 5 at the end of each round, unless it has Poison.",
  },
  {
    id: "dozingGiant",
    name: "The Dozing Giant",
    attack: 5,
    hp: 70,
    boss: true,
    ability: "Asleep: doesn't attack. Wakes on its fourth round on the board, or after it's been hit 5 times. Once awake, it gets +2 attack at the end of each round.",
  },
  {
    id: "stillWater",
    name: "Still Water",
    attack: 1,
    hp: 30,
    boss: true,
    ability: "Its attack always equals the highest attack among your heroes.",
  },
];

const ISLAND_2: EnemyDef[] = [
  {
    id: "fusewick",
    name: "The Fusewick",
    attack: 3,
    hp: 40,
    boss: true,
    ability: "Every 2 rounds, it summons a Firecracker (Explode 6, fuse 2).",
  },
  {
    id: "midnightBell",
    name: "The Midnight Bell",
    attack: 4,
    hp: 45,
    boss: true,
    ability: "Counts down from 3, one each enemy phase. At 0 it tolls: one hit for 4× its attack on your leftmost hero. It doesn't attack otherwise.",
  },
  {
    id: "wallow",
    name: "The Wallow",
    attack: 4,
    hp: 40,
    attacks: 2,
    boss: true,
    spirit: "pig",
    atStart: ["lethargy", "lethargy"],
    ability: "At the start of combat and at the end of every enemy phase, it shuffles 2 Lethargy into your draw pile.",
  },
  {
    id: "blackTortoise",
    name: "The Black Tortoise",
    attack: 4,
    hp: 35,
    boss: true,
    ability: "Arrives with Ward 2. At each Dawn it gains Ward equal to its rounds on the board (+1, then +2, …). Every 3 rounds, it then spends all its Ward and gains that much attack.",
  },
  {
    id: "thunderDrums",
    name: "The Thunder Drums",
    attack: 4,
    hp: 40,
    attacks: 2,
    boss: true,
    ability: "Arrives behind two Drummers. While any Drummer lives, every enemy has Haste. Each round, it gets +1 attack for each Drummer alive.",
  },
  {
    id: "falseDawn",
    name: "The False Dawn",
    attack: 4,
    hp: 40,
    attacks: 2,
    boss: true,
    spirit: "rooster",
    ability: "While it's on the board, Dawn effects don't trigger at the start of your turn. It crows at Dusk instead: every enemy gets +1 attack.",
  },
  {
    id: "packLeader",
    name: "The Pack Leader",
    attack: 4,
    hp: 36,
    boss: true,
    spirit: "dog",
    ability: "Arrives with 2 Hounds. Each time another enemy dies, it gains that enemy's attack.",
  },
  {
    id: "shedding",
    name: "The Shedding",
    attack: 4,
    hp: 50,
    boss: true,
    spirit: "snake",
    ability: "The first time it drops below half HP, it sheds: its debuffs go to a Husk (0 attack, half its max HP) that appears in front of it.",
  },
  {
    id: "nightMare",
    name: "The Night Mare",
    attack: 4,
    hp: 35,
    boss: true,
    spirit: "horse",
    ability: "Nightmare Stride: every 3 cards you play, it summons a 5/5 Night Foal to its left.",
  },
  {
    id: "fickleSky",
    name: "The Fickle Sky",
    attack: 4,
    hp: 40,
    attacks: 2,
    boss: true,
    ability:
      "Each round brings new weather. Rain: Chill counts double. Wind: the enemy row is shuffled. Lightning: a random hero takes 5 at Dusk. Sun: Dawn effects trigger twice. Fog: you draw 1 fewer card.",
  },
  {
    id: "magpie",
    name: "The Magpie",
    attack: 3,
    hp: 40,
    attacks: 2,
    boss: true,
    ability: "Each hit steals 10 gold. +1 attack per 20 gold it holds. Drops everything it stole, plus 30, when it dies.",
  },
  {
    id: "stalker",
    name: "The Stalker",
    attack: 5,
    hp: 40,
    boss: true,
    spirit: "tiger",
    ability: "Attacks the hero with the lowest HP. Rage: +1 attack for each 5 damage it has taken.",
  },
];

const ISLAND_3: EnemyDef[] = [
  {
    id: "hungryGhost",
    name: "The Hungry Ghost",
    attack: 6,
    hp: 55,
    boss: true,
    ability: "Each round, it steals a tenth (rounded up) of your strongest hero's attack and HP, and gains them.",
  },
  {
    id: "thousandNeedles",
    name: "The Thousand Needles",
    attack: 6,
    hp: 55,
    boss: true,
    ability: "Each time you play a card, a random hero takes 1. This grows by 1 each round.",
  },
  {
    id: "bronzeMirror",
    name: "The Bronze Mirror",
    attack: 6,
    hp: 55,
    boss: true,
    ability: "Every enemy reflects 30% of the damage it takes onto whoever dealt it. Damage from cards reflects onto you. Poison isn't reflected.",
  },
  {
    id: "turningWyrm",
    name: "The Turning Wyrm",
    attack: 7,
    hp: 55,
    boss: true,
    spirit: "dragon",
    ability: "Each round it takes the next element (Wood, Fire, Earth, Metal, Water). Immune to damage of that element; double damage from the element that overcomes it.",
  },
  {
    id: "nightParade",
    name: "The Night Parade",
    attack: 6,
    hp: 50,
    boss: true,
    ability: "Arrives behind a line of escorts. Each escort that dies comes back at the right end at half its max HP, until the Parade dies.",
  },
  {
    id: "insomnia",
    name: "Insomnia",
    attack: 6,
    hp: 55,
    boss: true,
    atStart: ["hesitation", "hesitation"],
    onShuffle: ["hesitation", "hesitation"],
    ability:
      "At the start of combat and whenever your discard pile is shuffled in, it shuffles 2 Hesitation into your draw pile. At the end of each of your turns, every enemy gets +3 attack per nightmare card in your hand.",
  },
  {
    id: "cowherd",
    name: "The Cowherd",
    title: "The Parted Lovers",
    attack: 7,
    hp: 40,
    boss: true,
    partner: "weaver",
    ability: "Comes with the Weaver. If only one of them dies, the other brings it back at full HP at the end of the round. Kill both in the same round.",
  },
];

/** The Weaver arrives with the Cowherd; it isn't drawn from the pool on its own. */
const WEAVER: EnemyDef = {
  id: "weaver",
  name: "The Weaver",
  attack: 5,
  hp: 40,
  boss: true,
  partner: "cowherd",
  ability: "If only one of the Lovers dies, the other brings it back at full HP at the end of the round. Kill both in the same round.",
};

const OTHERS: EnemyDef[] = [
  WEAVER,
  { id: "calamity", name: "The Calamity", attack: 6, hp: 80, boss: true, ability: "Attacks once on the round it arrives, and one more time each round after." },
  { id: "goblin", name: "Treasure Goblin", attack: 0, hp: 70, goblin: true },
];

export const ENEMIES: EnemyDef[] = [...REGULAR, ...MINIONS, ...ISLAND_1, ...ISLAND_2, ...ISLAND_3, ...OTHERS];

/** Each island's fights draw their bosses from its pool, without repeats. */
export const BOSS_POOLS: string[][] = [ISLAND_1, ISLAND_2, ISLAND_3].map((pool) => pool.map((e) => e.id));

const BY_ID = new Map(ENEMIES.map((e) => [e.id, e]));

export function enemyDef(id: string): EnemyDef {
  const def = BY_ID.get(id);
  if (!def) throw new Error(`Unknown enemy ${id}`);
  return def;
}

/** Test fixtures only: makes extra enemies known to `enemyDef`. */
export function registerEnemies(defs: EnemyDef[]) {
  for (const d of defs) BY_ID.set(d.id, d);
}
