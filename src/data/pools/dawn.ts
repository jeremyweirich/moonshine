import type { Ability, CardDef, CardLevel, Effect, Element, Rarity } from "../../game/types";

// The Dawn pool (Ox and Rooster). 20 cards: 4 heroes, 6 equipment, 10 standard cards.

const dawn = (effect: Ability["effect"], scope: Ability["scope"] = "self"): Ability => ({ trigger: { k: "dawn" }, scope, effect });
const buff = (atk: number, hp: number) => ({ k: "buff", atk, hp }) as const;

function hero(id: string, name: string, rarity: Rarity, cost: [number, number], stats: [number, number, number, number], text: string, abilities: [Ability, Ability]): CardDef {
  const [atk, hp, upAtk, upHp] = stats;
  return {
    id,
    name,
    category: "hero",
    rarity,
    pool: "dawn",
    text,
    base: { cost: cost[0], hero: { attack: atk, hp, slots: 1, abilities: [abilities[0]] } },
    up: { cost: cost[1], hero: { attack: upAtk, hp: upHp, slots: 2, abilities: [abilities[1]] } },
  };
}

/** Equipment that gives the wearer an ability. No second ability: the card can't be upgraded. */
function gear(id: string, name: string, rarity: Rarity, cost: [number, number], text: string, base: Ability, up?: Ability): CardDef {
  const lv = (c: number, a: Ability): CardLevel => ({ cost: c, target: "ally", effects: [{ k: "grant", ability: a }] });
  return { id, name, category: "equipment", rarity, pool: "dawn", text, base: lv(cost[0], base), up: up && lv(cost[1], up) };
}

function card(id: string, name: string, rarity: Rarity, text: string, base: CardLevel, up?: Partial<CardLevel> & { effects?: Effect[] }, extra: Partial<CardDef> = {}): CardDef {
  return { id, name, category: "standard", rarity, pool: "dawn", text, base, up: up && { ...base, ...up }, ...extra };
}

const DAWN_CARDS: CardDef[] = [
  // Heroes
  hero("earlyBird", "Early Bird", "common", [1, 1], [2, 5, 3, 7], "Dawn: gain (+1/+3 | +2/+6)", [dawn(buff(1, 3)), dawn(buff(2, 6))]),
  hero("ironhoof", "Ol' Ironhoof", "uncommon", [2, 1], [5, 2, 6, 4], "Each Dawn trigger: gain 2 Shield", [
    { trigger: { k: "dawnEffect" }, scope: "self", effect: { k: "shield", n: 2 } },
    { trigger: { k: "dawnEffect" }, scope: "self", effect: { k: "shield", n: 2 } },
  ]),
  hero("harvestCaller", "Harvest Caller", "rare", [1, 1], [10, 5, 11, 7], "Dawn: all allies gain (+3 | +6) attack", [dawn(buff(3, 0), "allAllies"), dawn(buff(6, 0), "allAllies")]),
  hero("crowConductor", "Crow Conductor", "rare", [1, 1], [5, 5, 6, 7], "Dawn: trigger (Left Ally's | Adjacent Allies') Dawn effects", [dawn({ k: "triggerDawn" }, "left"), dawn({ k: "triggerDawn" }, "adjacent")]),

  // Equipment
  gear("morningHay", "Morning Hay", "common", [1, 1], "Dawn: gain (+1/+1 | +2/+2)", dawn(buff(1, 1)), dawn(buff(2, 2))),
  gear("stoutBuckler", "Stout Buckler", "common", [1, 1], "Dawn: gain (3|5) Shield", dawn({ k: "shield", n: 3 }), dawn({ k: "shield", n: 5 })),
  gear("startingGun", "Starting Gun", "uncommon", [3, 2], "Dawn: if you have not attacked this turn, attack", dawn({ k: "attack", fresh: true }), dawn({ k: "attack", fresh: true })),
  gear(
    "sunbreakLance",
    "Sunbreak Lance",
    "uncommon",
    [2, 2],
    "Each Dawn trigger: deal (2 | 4) damage to the weakest enemy",
    { trigger: { k: "dawnEffect" }, scope: "weakestEnemy", effect: { k: "damage", n: 2 } },
    { trigger: { k: "dawnEffect" }, scope: "weakestEnemy", effect: { k: "damage", n: 4 } },
  ),
  gear("mobiusBelt", "Möbius Belt", "rare", [3, 2], "Your Dawn effects trigger an additional time", { trigger: { k: "passive" }, scope: "self", effect: { k: "dawnEcho" } }, { trigger: { k: "passive" }, scope: "self", effect: { k: "dawnEcho" } }),
  gear("rousingGong", "Rousing Gong", "rare", [3, 2], "Trigger your own Dawn effects when attacking", { trigger: { k: "onAttack" }, scope: "self", effect: { k: "triggerDawn" } }, { trigger: { k: "onAttack" }, scope: "self", effect: { k: "triggerDawn" } }),

  // Standard cards
  card("rekindle", "Rekindle", "common", "Trigger Target Ally's Dawn effects 2 times. (Exhaust | -)", { cost: 1, target: "ally", exhaust: true, effects: [{ k: "triggerDawn", all: false, times: 2 }] }, { exhaust: false }),
  card("countTheDays", "Count the Days", "common", "After 4 Dawn effects: draw 3 cards", { cost: 1, effects: [{ k: "afterDawn", n: 4, then: { k: "draw", n: 3 } }] }, { cost: 0 }),
  card("trample", "Trample", "common", "Deal 2 damage to Target Enemy for each Dawn effect this turn", { cost: 2, target: "enemy", effects: [{ k: "damagePerDawn", n: 2 }] }),
  card("fireBlessing", "Fire Blessing", "uncommon", "Give Target Ally (4 | 8) attack and Dawn: gain (2 | 4) attack", { cost: 2, target: "ally", effects: [{ k: "buff", atk: 4, hp: 0 }, { k: "grant", ability: dawn(buff(2, 0)) }] }, {
    effects: [{ k: "buff", atk: 8, hp: 0 }, { k: "grant", ability: dawn(buff(4, 0)) }],
  }),
  card("waterBlessing", "Water Blessing", "uncommon", "Give Target Ally (4 | 8) health and Dawn: gain (2 | 4) health", { cost: 2, target: "ally", effects: [{ k: "buff", atk: 0, hp: 4 }, { k: "grant", ability: dawn(buff(0, 2)) }] }, {
    effects: [{ k: "buff", atk: 0, hp: 8 }, { k: "grant", ability: dawn(buff(0, 4)) }],
  }),
  card("bullheaded", "Bullheaded", "uncommon", "Target Ally will attack after (10 | 5) Dawn effects", { cost: 1, target: "ally", effects: [{ k: "afterDawn", n: 10, then: { k: "attack" } }] }, {
    effects: [{ k: "afterDawn", n: 5, then: { k: "attack" } }],
  }),
  card("daybreak", "Daybreak", "uncommon", "Trigger Dawn effects of all allies (- | Keep)", { cost: 1, effects: [{ k: "triggerDawn", all: true, times: 1 }] }, { keep: true }),
  // Unique: it exhausts when played.
  card("secondSunrise", "Second Sunrise", "rare", "Dawn effects trigger at Dusk. Unique.", { cost: 3, effects: [{ k: "duskDawn" }] }, { cost: 2 }, { unique: true }),
  card("astralBlessing", "Astral Blessing", "rare", "Give Target Ally Flurry and Dawn: gain (+2/+2 | +4/+4)", { cost: 4, target: "ally", effects: [{ k: "flurry", n: 1 }, { k: "grant", ability: dawn(buff(2, 2)) }] }, {
    cost: 3,
    effects: [{ k: "flurry", n: 1 }, { k: "grant", ability: dawn(buff(4, 4)) }],
  }),
  card("endlessSunrise", "Endless Sunrise", "rare", "Trigger Dawn effects (X | X+1) times. Exhaust", { cost: 0, x: true, exhaust: true, effects: [{ k: "triggerDawn", all: true, times: 0, x: true }] }, {
    effects: [{ k: "triggerDawn", all: true, times: 1, x: true }],
  }),
];

/** Dawn isn't an elemental mechanic. The sheet sets Fire, Water and Astral Blessing; the rest get an element by flavor. */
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
  astralBlessing: "astral",
  endlessSunrise: "fire",
};

export const DAWN_POOL: CardDef[] = DAWN_CARDS.map((c) => ({ ...c, element: ELEMENT[c.id] }));
