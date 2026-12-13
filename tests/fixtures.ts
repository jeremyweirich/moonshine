import { registerCards } from "../src/data/cards";
import { registerEnemies } from "../src/data/enemies";
import type { CardDef } from "../src/game/types";

// Test-only cards: the old placeholder pool, kept so the generic rules (round order, gear, card counters, plain
// damage) can be tested without depending on how the designed cards change. Not offered in runs.

export const TEST_CARDS: CardDef[] = [
  {
    id: "knight",
    name: "Knight",
    category: "hero",
    rarity: "common",
    element: "metal",
    base: { cost: 1, hero: { attack: 3, hp: 6, slots: 1, abilities: [{ trigger: { k: "onAttack" }, scope: "self", effect: { k: "buff", atk: 1, hp: 1 } }] } },
    up: { cost: 1, hero: { attack: 4, hp: 8, slots: 2, abilities: [{ trigger: { k: "onAttack" }, scope: "self", effect: { k: "buff", atk: 2, hp: 2 } }] } },
  },
  {
    id: "squire",
    name: "Squire",
    category: "hero",
    rarity: "common",
    element: "earth",
    base: { cost: 1, hero: { attack: 2, hp: 6, slots: 1, abilities: [{ trigger: { k: "dawn" }, scope: "self", effect: { k: "shield", n: 3 } }] } },
    up: { cost: 1, hero: { attack: 3, hp: 8, slots: 2, abilities: [{ trigger: { k: "dawn" }, scope: "self", effect: { k: "shield", n: 6 } }] } },
  },
  {
    id: "priest",
    name: "Priest",
    category: "hero",
    rarity: "uncommon",
    element: "wood",
    base: { cost: 1, hero: { attack: 1, hp: 6, slots: 1, abilities: [{ trigger: { k: "everyNCards", n: 3 }, scope: "allAllies", effect: { k: "buff", atk: 1, hp: 1 } }] } },
    up: { cost: 1, hero: { attack: 2, hp: 8, slots: 2, abilities: [{ trigger: { k: "everyNCards", n: 2 }, scope: "allAllies", effect: { k: "buff", atk: 1, hp: 1 } }] } },
  },
  {
    id: "sword",
    name: "Sword",
    category: "equipment",
    rarity: "common",
    base: { cost: 1, target: "ally", effects: [{ k: "equip", atk: 4, hp: 0 }] },
    up: { cost: 1, target: "ally", effects: [{ k: "equip", atk: 6, hp: 0 }] },
  },
  {
    id: "shieldEq",
    name: "Shield",
    category: "equipment",
    rarity: "common",
    base: { cost: 1, target: "ally", effects: [{ k: "equip", atk: 0, hp: 6 }] },
  },
  { id: "rummage", name: "Rummage", category: "standard", rarity: "common", base: { cost: 1, effects: [{ k: "draw", n: 2 }] } },
  { id: "javelin", name: "Javelin", category: "standard", rarity: "common", base: { cost: 1, target: "enemy", effects: [{ k: "damage", n: 5 }] } },
  { id: "spear", name: "Spear", category: "standard", rarity: "uncommon", base: { cost: 2, target: "enemy", effects: [{ k: "damage", n: 12 }] } },
  {
    id: "meteor",
    name: "Meteor",
    category: "standard",
    rarity: "rare",
    base: { cost: 2, target: "enemy", exhaust: true, effects: [{ k: "damage", n: 25 }] },
    up: { cost: 2, target: "enemy", exhaust: true, effects: [{ k: "damage", n: 35 }] },
  },
  { id: "snort", name: "Snort", category: "standard", rarity: "common", base: { cost: 1, target: "ally", effects: [{ k: "shield", n: 5 }] } },
  { id: "spark", name: "Spark", category: "standard", rarity: "common", base: { cost: 0, target: "enemy", effects: [{ k: "damage", n: 3 }] } },
  { id: "brace", name: "Brace", category: "standard", rarity: "common", base: { cost: 1, target: "ally", effects: [{ k: "shield", n: 8 }] } },
  { id: "charge", name: "Charge", category: "standard", rarity: "common", base: { cost: 1, target: "ally", effects: [{ k: "attackNow" }] } },
  { id: "focus", name: "Focus", category: "standard", rarity: "uncommon", base: { cost: 0, exhaust: true, effects: [{ k: "gainAction", n: 1 }, { k: "draw", n: 1 }] } },
];

registerCards(TEST_CARDS);

// A plain boss with no mechanic (the old Dusk Maw), for tests of the generic fight rules.
registerEnemies([{ id: "duskmaw", name: "Dusk Maw", attack: 5, hp: 45, boss: true }]);
