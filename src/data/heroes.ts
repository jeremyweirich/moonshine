import type { CardDef } from "../game/types";

// Hero cards. `base` is the recruited version, `up` the promoted one.
export const HEROES: CardDef[] = [
  {
    id: "ox",
    name: "Ox",
    category: "hero",
    rarity: "starter",
    element: "earth",
    // The starter is always promoted, so only `up` matters for now.
    base: {
      cost: 1,
      hero: { attack: 2, hp: 8, slots: 1, abilities: [{ trigger: { k: "dawn" }, scope: "selfAndAdjacent", effect: { k: "buff", atk: 1, hp: 1 } }] },
    },
    up: {
      cost: 1,
      hero: { attack: 3, hp: 10, slots: 2, abilities: [{ trigger: { k: "dawn" }, scope: "selfAndAdjacent", effect: { k: "buff", atk: 2, hp: 2 } }] },
    },
  },
  {
    id: "knight",
    name: "Knight",
    category: "hero",
    rarity: "common",
    element: "metal",
    pool: "placeholder",
    base: {
      cost: 1,
      hero: { attack: 3, hp: 6, slots: 1, abilities: [{ trigger: { k: "onAttack" }, scope: "self", effect: { k: "buff", atk: 1, hp: 1 } }] },
    },
    up: {
      cost: 1,
      hero: { attack: 4, hp: 8, slots: 2, abilities: [{ trigger: { k: "onAttack" }, scope: "self", effect: { k: "buff", atk: 2, hp: 2 } }] },
    },
  },
  {
    id: "squire",
    name: "Squire",
    category: "hero",
    rarity: "common",
    element: "earth",
    pool: "placeholder",
    base: {
      cost: 1,
      hero: { attack: 2, hp: 6, slots: 1, abilities: [{ trigger: { k: "dawn" }, scope: "self", effect: { k: "shield", n: 3 } }] },
    },
    up: {
      cost: 1,
      hero: { attack: 3, hp: 8, slots: 2, abilities: [{ trigger: { k: "dawn" }, scope: "self", effect: { k: "shield", n: 6 } }] },
    },
  },
  {
    id: "priest",
    name: "Priest",
    category: "hero",
    rarity: "uncommon",
    element: "wood",
    pool: "placeholder",
    base: {
      cost: 1,
      hero: { attack: 1, hp: 6, slots: 1, abilities: [{ trigger: { k: "everyNCards", n: 3 }, scope: "allAllies", effect: { k: "buff", atk: 1, hp: 1 } }] },
    },
    up: {
      cost: 1,
      hero: { attack: 2, hp: 8, slots: 2, abilities: [{ trigger: { k: "everyNCards", n: 2 }, scope: "allAllies", effect: { k: "buff", atk: 1, hp: 1 } }] },
    },
  },
];

export const STARTING_HERO = "ox";
