import type { CardDef } from "../game/types";
import { HEROES } from "./heroes";
import { DAWN_POOL } from "./pools/dawn";

// Placeholder cards. Text is generated from the effects, so a card is just data.

export const EQUIPMENT: CardDef[] = [
  {
    id: "sword",
    name: "Sword",
    category: "equipment",
    rarity: "common",
    element: "metal",
    pool: "placeholder",
    base: { cost: 1, target: "ally", effects: [{ k: "equip", atk: 4, hp: 0 }] },
    up: { cost: 1, target: "ally", effects: [{ k: "equip", atk: 6, hp: 0 }] },
  },
  {
    id: "shieldEq",
    name: "Shield",
    category: "equipment",
    rarity: "common",
    element: "earth",
    pool: "placeholder",
    base: { cost: 1, target: "ally", effects: [{ k: "equip", atk: 0, hp: 6 }] },
    up: { cost: 1, target: "ally", effects: [{ k: "equip", atk: 0, hp: 10 }] },
  },
];

export const STANDARD: CardDef[] = [
  // Ox starter cards
  {
    id: "javelin",
    name: "Javelin",
    category: "standard",
    rarity: "starter",
    element: "metal",
    base: { cost: 1, target: "enemy", effects: [{ k: "damage", n: 5 }] },
    up: { cost: 1, target: "enemy", effects: [{ k: "damage", n: 8 }] },
  },
  {
    id: "gore",
    name: "Gore",
    category: "standard",
    rarity: "starter",
    element: "earth",
    base: { cost: 2, target: "ally", effects: [{ k: "buff", atk: 2, hp: 0 }, { k: "attackNow" }] },
    up: { cost: 2, target: "ally", effects: [{ k: "buff", atk: 5, hp: 0 }, { k: "attackNow" }] },
  },
  {
    id: "snort",
    name: "Snort",
    category: "standard",
    rarity: "starter",
    element: "water",
    base: { cost: 1, target: "ally", effects: [{ k: "shield", n: 5 }, { k: "buff", atk: 0, hp: 2 }] },
    up: { cost: 1, target: "ally", effects: [{ k: "shield", n: 7 }, { k: "buff", atk: 1, hp: 3 }] },
  },
  {
    id: "prank",
    name: "Prank",
    category: "standard",
    rarity: "starter",
    base: { cost: 0, unplayable: true, temporary: true },
  },

  // Placeholder pool
  {
    id: "spark",
    name: "Spark",
    category: "standard",
    rarity: "common",
    element: "fire",
    pool: "placeholder",
    base: { cost: 0, target: "enemy", effects: [{ k: "damage", n: 3 }] },
    up: { cost: 0, target: "enemy", effects: [{ k: "damage", n: 5 }] },
  },
  {
    id: "rally",
    name: "Rally",
    category: "standard",
    rarity: "common",
    element: "metal",
    pool: "placeholder",
    base: { cost: 1, target: "ally", effects: [{ k: "buff", atk: 1, hp: 1 }] },
    up: { cost: 1, target: "ally", effects: [{ k: "buff", atk: 2, hp: 2 }] },
  },
  {
    id: "rummage",
    name: "Rummage",
    category: "standard",
    rarity: "common",
    element: "water",
    pool: "placeholder",
    base: { cost: 1, effects: [{ k: "draw", n: 2 }] },
    up: { cost: 1, effects: [{ k: "draw", n: 3 }] },
  },
  {
    id: "brace",
    name: "Brace",
    category: "standard",
    rarity: "common",
    element: "earth",
    pool: "placeholder",
    base: { cost: 1, target: "ally", effects: [{ k: "shield", n: 8 }] },
    up: { cost: 1, target: "ally", effects: [{ k: "shield", n: 12 }] },
  },
  {
    id: "charge",
    name: "Charge",
    category: "standard",
    rarity: "common",
    element: "metal",
    pool: "placeholder",
    base: { cost: 1, target: "ally", effects: [{ k: "attackNow" }] },
    up: { cost: 0, target: "ally", effects: [{ k: "attackNow" }] },
  },
  {
    id: "focus",
    name: "Focus",
    category: "standard",
    rarity: "uncommon",
    element: "water",
    pool: "placeholder",
    base: { cost: 0, exhaust: true, effects: [{ k: "gainAction", n: 1 }, { k: "draw", n: 1 }] },
    up: { cost: 0, exhaust: true, effects: [{ k: "gainAction", n: 2 }, { k: "draw", n: 1 }] },
  },
  {
    id: "spear",
    name: "Spear",
    category: "standard",
    rarity: "uncommon",
    element: "metal",
    pool: "placeholder",
    base: { cost: 2, target: "enemy", effects: [{ k: "damage", n: 12 }] },
    up: { cost: 2, target: "enemy", effects: [{ k: "damage", n: 18 }] },
  },
  {
    id: "warcry",
    name: "War Cry",
    category: "standard",
    rarity: "uncommon",
    element: "fire",
    pool: "placeholder",
    base: { cost: 1, target: "ally", effects: [{ k: "buff", atk: 3, hp: 0 }] },
    up: { cost: 1, target: "ally", effects: [{ k: "buff", atk: 5, hp: 0 }] },
  },
  {
    id: "fortify",
    name: "Fortify",
    category: "standard",
    rarity: "uncommon",
    element: "earth",
    pool: "placeholder",
    base: { cost: 1, target: "ally", effects: [{ k: "buff", atk: 0, hp: 6 }, { k: "shield", n: 4 }] },
    up: { cost: 1, target: "ally", effects: [{ k: "buff", atk: 0, hp: 10 }, { k: "shield", n: 6 }] },
  },
  {
    id: "meteor",
    name: "Meteor",
    category: "standard",
    rarity: "rare",
    element: "fire",
    pool: "placeholder",
    base: { cost: 2, target: "enemy", exhaust: true, effects: [{ k: "damage", n: 25 }] },
    up: { cost: 2, target: "enemy", exhaust: true, effects: [{ k: "damage", n: 35 }] },
  },
  {
    id: "inspire",
    name: "Inspire",
    category: "standard",
    rarity: "rare",
    element: "wood",
    pool: "placeholder",
    base: { cost: 1, target: "ally", exhaust: true, effects: [{ k: "buff", atk: 4, hp: 4 }, { k: "attackNow" }] },
    up: { cost: 1, target: "ally", exhaust: true, effects: [{ k: "buff", atk: 6, hp: 6 }, { k: "attackNow" }] },
  },
  {
    id: "haste",
    name: "Haste",
    category: "standard",
    rarity: "rare",
    element: "wood",
    pool: "placeholder",
    base: { cost: 0, exhaust: true, effects: [{ k: "gainAction", n: 2 }, { k: "draw", n: 2 }] },
    up: { cost: 0, exhaust: true, effects: [{ k: "gainAction", n: 2 }, { k: "draw", n: 3 }] },
  },
];

/** Placeholder cards (pool "placeholder") stand in for the spirit pools that aren't designed yet. */
export const ALL_CARDS: CardDef[] = [...HEROES, ...EQUIPMENT, ...STANDARD, ...DAWN_POOL];

const BY_ID = new Map(ALL_CARDS.map((c) => [c.id, c]));

export function cardDef(id: string): CardDef {
  const def = BY_ID.get(id);
  if (!def) throw new Error(`Unknown card ${id}`);
  return def;
}

/** The Ox starter deck, as card ids. The hero is promoted; the rest start unupgraded. */
export const STARTER_DECK: string[] = [
  "ox",
  "javelin", "javelin", "javelin",
  "gore", "gore", "gore",
  "snort", "snort", "snort",
  "prank", "prank",
];
