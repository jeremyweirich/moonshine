import type { BeastKind } from "./beasts";

// Card design structure (SPEC §7.3). Each spirit has 4 mechanics (offense, defense, utility, utility), and each
// mechanic is shared by exactly 2 spirits. A mechanic's 20-card pool is offered to both of its spirits.
// Labels are the design doc's words: "minions" are hero cards.

export const MECHANICS = {
  poison: "Poison",
  playMany: "Play many cards",
  extraGold: "Extra gold",
  cardDraw: "Card draw",
  thickMinions: "Thick minions",
  parry: "Parry",
  dawn: "Dawn",
  minionSynergy: "Minion synergy",
  frenzy: "Frenzy",
  bigHp: "Big player HP",
  hpResource: "Health as a resource",
  exhausting: "Exhausting cards",
  tempMinions: "Temporary minions",
  healing: "Healing",
  potions: "Potions",
  debuff: "Debuff enemies",
  fire: "Fire magic",
  frost: "Frost magic",
  mana: "Mana manipulation",
  goldResource: "Gold as a resource",
  minionsAttack: "Minions attack",
  mischief: "Mischief",
  alarm: "Alarm",
  bodyguardMinions: "Bodyguard minions",
} as const;
export type Mechanic = keyof typeof MECHANICS;

/** [offense, defense, utility, utility] */
export const SPIRIT_MECHANICS: Record<BeastKind, [Mechanic, Mechanic, Mechanic, Mechanic]> = {
  rat: ["poison", "playMany", "extraGold", "cardDraw"],
  ox: ["thickMinions", "parry", "dawn", "minionSynergy"],
  tiger: ["frenzy", "bigHp", "hpResource", "exhausting"],
  rabbit: ["tempMinions", "healing", "potions", "debuff"],
  dragon: ["fire", "frost", "mana", "goldResource"],
  snake: ["poison", "frost", "hpResource", "debuff"],
  horse: ["frenzy", "playMany", "mana", "cardDraw"],
  goat: ["minionsAttack", "tempMinions", "mischief", "minionSynergy"],
  monkey: ["mischief", "parry", "potions", "extraGold"],
  rooster: ["fire", "alarm", "dawn", "exhausting"],
  dog: ["minionsAttack", "bodyguardMinions", "healing", "alarm"],
  pig: ["thickMinions", "bigHp", "bodyguardMinions", "goldResource"],
};

/** The shape of every 20-card mechanic pool: [common, uncommon, rare] per category. */
export const POOL_SHAPE = {
  hero: [1, 1, 2],
  equipment: [2, 2, 2],
  standard: [3, 4, 3],
} as const;

/** Mechanic pools that have cards so far. */
export const BUILT_POOLS: Mechanic[] = ["dawn"];
