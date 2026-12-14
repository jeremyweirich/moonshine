import type { Ability, CardDef, CardLevel, Effect, Element, Rarity } from "../../game/types";

// The Dawn pool (Ox and Rooster). 20 cards: 4 heroes, 6 equipment, 10 standard cards.

const dawn = (effect: Ability["effect"], scope: Ability["scope"] = "self"): Ability => ({ trigger: { k: "dawn" }, scope, effect });
const buff = (atk: number, hp: number) => ({ k: "buff", atk, hp }) as const;

function hero(id: string, name: string, rarity: Rarity, cost: [number, number], stats: [number, number, number, number], abilities: [Ability, Ability]): CardDef {
  const [atk, hp, upAtk, upHp] = stats;
  return {
    id,
    name,
    category: "hero",
    rarity,
    pool: "dawn",
    base: { cost: cost[0], hero: { attack: atk, hp, slots: 1, abilities: [abilities[0]] } },
    up: { cost: cost[1], hero: { attack: upAtk, hp: upHp, slots: 2, abilities: [abilities[1]] } },
  };
}

/** Equipment that gives the wearer an ability. No second ability: the card can't be upgraded. */
function gear(id: string, name: string, rarity: Rarity, cost: [number, number], base: Ability, up?: Ability): CardDef {
  const lv = (c: number, a: Ability): CardLevel => ({ cost: c, target: "ally", effects: [{ k: "grant", ability: a }] });
  return { id, name, category: "equipment", rarity, pool: "dawn", base: lv(cost[0], base), up: up && lv(cost[1], up) };
}

function card(id: string, name: string, rarity: Rarity, base: CardLevel, up?: Partial<CardLevel> & { effects?: Effect[] }, extra: Partial<CardDef> = {}): CardDef {
  return { id, name, category: "standard", rarity, pool: "dawn", base, up: up && { ...base, ...up }, ...extra };
}

const DAWN_CARDS: CardDef[] = [
  // Heroes
  hero("earlyBird", "Early Bird", "common", [1, 1], [2, 5, 3, 7], [dawn(buff(1, 3)), dawn(buff(2, 6))]),
  hero("ironhoof", "Ol' Ironhoof", "uncommon", [2, 1], [5, 2, 6, 4], [
    { trigger: { k: "dawnEffect" }, scope: "self", effect: { k: "shield", n: 2 } },
    { trigger: { k: "dawnEffect" }, scope: "self", effect: { k: "shield", n: 2 } },
  ]),
  hero("harvestCaller", "Harvest Caller", "rare", [1, 1], [10, 5, 11, 7], [dawn(buff(3, 0), "allAllies"), dawn(buff(6, 0), "allAllies")]),
  hero("crowConductor", "Crow Conductor", "rare", [1, 1], [5, 5, 6, 7], [dawn({ k: "triggerDawn" }, "left"), dawn({ k: "triggerDawn" }, "adjacent")]),

  // Equipment
  gear("morningHay", "Morning Hay", "common", [1, 1], dawn(buff(1, 1)), dawn(buff(2, 2))),
  gear("stoutBuckler", "Stout Buckler", "common", [1, 1], dawn({ k: "shield", n: 3 }), dawn({ k: "shield", n: 5 })),
  gear("startingGun", "Starting Gun", "uncommon", [3, 2], dawn({ k: "attack", fresh: true }), dawn({ k: "attack", fresh: true })),
  gear(
    "sunbreakLance",
    "Sunbreak Lance",
    "uncommon",
    [2, 2],
    { trigger: { k: "dawnEffect" }, scope: "weakestEnemy", effect: { k: "damage", n: 2 } },
    { trigger: { k: "dawnEffect" }, scope: "weakestEnemy", effect: { k: "damage", n: 4 } },
  ),
  gear("mobiusBelt", "Möbius Belt", "rare", [3, 2], { trigger: { k: "passive" }, scope: "self", effect: { k: "dawnEcho" } }, { trigger: { k: "passive" }, scope: "self", effect: { k: "dawnEcho" } }),
  gear("rousingGong", "Rousing Gong", "rare", [3, 2], { trigger: { k: "onAttack" }, scope: "self", effect: { k: "triggerDawn" } }, { trigger: { k: "onAttack" }, scope: "self", effect: { k: "triggerDawn" } }),

  // Standard cards
  card("rekindle", "Rekindle", "common", { cost: 1, target: "ally", exhaust: true, effects: [{ k: "triggerDawn", all: false, times: 2 }] }, { exhaust: false }),
  card("countTheDays", "Count the Days", "common", { cost: 1, effects: [{ k: "afterDawn", n: 4, then: { k: "draw", n: 3 } }] }, { cost: 0 }),
  card("trample", "Trample", "common", { cost: 2, target: "enemy", effects: [{ k: "damagePerDawn", n: 2 }] }),
  card("fireBlessing", "Fire Blessing", "uncommon", { cost: 2, target: "ally", effects: [{ k: "buff", atk: 4, hp: 0 }, { k: "grant", ability: dawn(buff(2, 0)) }] }, {
    effects: [{ k: "buff", atk: 8, hp: 0 }, { k: "grant", ability: dawn(buff(4, 0)) }],
  }),
  card("waterBlessing", "Water Blessing", "uncommon", { cost: 2, target: "ally", effects: [{ k: "buff", atk: 0, hp: 4 }, { k: "grant", ability: dawn(buff(0, 2)) }] }, {
    effects: [{ k: "buff", atk: 0, hp: 8 }, { k: "grant", ability: dawn(buff(0, 4)) }],
  }),
  card("bullheaded", "Bullheaded", "uncommon", { cost: 1, target: "ally", effects: [{ k: "afterDawn", n: 10, then: { k: "attack" } }] }, {
    effects: [{ k: "afterDawn", n: 5, then: { k: "attack" } }],
  }),
  card("daybreak", "Daybreak", "uncommon", { cost: 1, effects: [{ k: "triggerDawn", all: true, times: 1 }] }, { keep: true }),
  // Its effect lasts the rest of the fight, so the card itself is spent.
  card("secondSunrise", "Second Sunrise", "rare", { cost: 3, exhaust: true, effects: [{ k: "duskDawn" }] }, { cost: 2 }, { unique: true }),
  card("astralBlessing", "Astral Blessing", "rare", { cost: 4, target: "ally", effects: [{ k: "flurry" }, { k: "grant", ability: dawn(buff(2, 2)) }] }, {
    cost: 3,
    effects: [{ k: "flurry" }, { k: "grant", ability: dawn(buff(4, 4)) }],
  }),
  card("endlessSunrise", "Endless Sunrise", "rare", { cost: 0, x: true, exhaust: true, effects: [{ k: "triggerDawn", all: true, times: 0, x: true }] }, {
    effects: [{ k: "triggerDawn", all: true, times: 1, x: true }],
  }),
];

/** Dawn isn't an elemental mechanic, so each card gets an element by flavor [ASSUMED]. */
const ELEMENT: Record<string, Element> = {
  earlyBird: "wood",
  ironhoof: "metal",
  harvestCaller: "earth",
  crowConductor: "fire",
  morningHay: "wood",
  stoutBuckler: "metal",
  startingGun: "fire",
  sunbreakLance: "fire",
  mobiusBelt: "metal",
  rousingGong: "metal",
  rekindle: "fire",
  countTheDays: "wood",
  trample: "earth",
  fireBlessing: "fire",
  waterBlessing: "water",
  bullheaded: "earth",
  daybreak: "wood",
  secondSunrise: "fire",
  astralBlessing: "water",
  endlessSunrise: "fire",
};

export const DAWN_POOL: CardDef[] = DAWN_CARDS.map((c) => ({ ...c, element: ELEMENT[c.id] }));
