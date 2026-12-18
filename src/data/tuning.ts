// Every magic number in one place. Indexed arrays are per island: [island 1, island 2, island 3].

export const TUNING = {
  actionsPerTurn: 3,
  drawPerTurn: 4,
  /** Beating the boss of this floor gives these extras per turn for the rest of the run. */
  bossRewards: { 4: { actions: 1, draw: 0 }, 8: { actions: 0, draw: 1 } } as Record<number, { actions: number; draw: number }>,
  maxHeroes: 4,
  playerHp: 20,
  /** Hidden safety net: the fight is lost after this many rounds. */
  roundCap: 20,

  /** Enemy stat multipliers per island (the final boss fight counts as island 3). */
  islandAttack: [1, 1.3, 1.55],
  islandHp: [1, 1.6, 2.3],
  /** Every enemy's HP (not the goblin's) is multiplied by this on top of the island scaling. */
  enemyHp: 3,
  /** Bosses' HP is multiplied by this per island, on top of everything else (the final boss counts as island 3). */
  bossHp: [1, 1, 2],
  /** Overgrowth: the share of healing past max HP that becomes max HP. */
  overgrowth: 1,

  /** Gold for winning a fight. */
  fightGold: [50, 75, 110],
  /** Full bonus if the boss dies the round it arrives, minus `step` per extra round, never below 0. */
  speedBonus: [30, 45, 55],
  speedStep: [6, 9, 11],

  goblin: {
    /** Arrives at this fraction of the way to the boss round. */
    arriveAt: 0.75,
    /** Gold paid per `chunk` damage taken. */
    chunk: 5,
    goldPerChunk: [2, 3, 4],
    killBonus: [40, 60, 90],
  },

  /** Price ranges by rarity, rounded to `priceStep`. */
  prices: {
    starter: [25, 50],
    common: [25, 75],
    uncommon: [50, 100],
    rare: [75, 150],
  } as Record<string, [number, number]>,
  priceStep: 5,
  /** Weights for [common, uncommon, rare] in shops, chests and recruits. A weight of 0 means never offered. */
  rarityWeights: [
    [75, 25, 0],
    [45, 40, 15],
    [25, 45, 30],
  ],
  /** The floor 1 Recruit offers only common heroes. */
  firstRecruitWeights: [1, 0, 0],

  /** Placeholder blessings: each choice is just this much gold. */
  blessingGold: 50,
  /** Paid upgrades cost step × (paid so far + 1): 20, 40, 60… */
  smithStep: 20,
  /** Paid removals cost base + step × paid so far: 70, 100, 130… */
  troughBase: 70,
  troughStep: 30,

  /** Boss mechanics (docs/ENEMIES.md). Gold, heals and hit damage scale with the island like enemy stats. */
  bosses: {
    jadeHeal: 5,
    pickpocketEvery: 2,
    giantWakeRound: 4,
    giantWakeHits: 5,
    /** Attack The Dozing Giant gains at each cleanup once it's awake. */
    giantGrowth: 2,
    fuseEvery: 2,
    bellCount: 3,
    bellMult: 4,
    tortoiseWard: 2,
    /** Every this many rounds, The Black Tortoise spends all its Ward on attack. */
    tortoiseEvery: 3,
    /** Attack each Drummer gives The Thunder Drums each round. */
    drumAttack: 1,
    /** The Night Mare summons a Night Foal every this many cards you play. */
    strideEvery: 3,
    millstoneCap: 5,
    lightning: 5,
    magpieSteal: 10,
    magpieGoldPerAttack: 20,
    magpieBonus: 30,
    rageStep: 5,
    ghostShare: 0.1,
    /** Attack every enemy gains per nightmare card left in your hand (Insomnia). */
    insomniaAttack: 3,
    mirror: 0.3,
    parade: ["shell", "brute", "hound", "imp"],
    weather: ["rain", "wind", "lightning", "sun", "fog"] as const,
  },

  /** Battle step durations in ms at 1x. */
  anim: {
    phase: 320,
    play: 120,
    attack: 170,
    hit: 190,
    playerHit: 220,
    playerHeal: 220,
    death: 260,
    buff: 220,
    shield: 220,
    heal: 220,
    status: 220,
    move: 320,
    drain: 600,
    echo: 160,
    dawn: 110,
    gain: 260,
    arrive: 340,
    leave: 300,
    gold: 280,
    draw: 0,
    win: 300,
    lose: 300,
  },
  speeds: [1, 2, 4, 0] as const, // 0 = instant
  /** Background music volume, 0–1. */
  musicVolume: 0.5,
};
