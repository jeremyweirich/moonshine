import type { BeastKind } from "./beasts";
import type { CardDef, CardLevel, Element } from "../game/types";
import { HEROES } from "./heroes";
import { DAWN_POOL } from "./pools/dawn";
import { HEALING_POOL } from "./pools/healing";
import { THICK_POOL } from "./pools/thick";
import { WARD_POOL } from "./pools/ward";
import { YOKE_POOL } from "./pools/yoke";

// Starter cards and nightmares. Each card's text is the sheet's, word for word ("(base | up)" picks the level).

/** One starter action per spirit (the sheet's Starter rows). No upgrade written: it can't be upgraded. */
function starter(spirit: BeastKind, id: string, name: string, element: Element, text: string, base: CardLevel, up?: Partial<CardLevel>): CardDef {
  return { id, name, category: "standard", rarity: "starter", spirit, element, text, base, up: up && { ...base, ...up } };
}

const hit = (n: number) => ({ k: "damage", n }) as const;

export const SPIRIT_CARDS: CardDef[] = [
  starter("rat", "scurry", "Scurry", "water", "Draw a card and reduce its cost by 2", { cost: 1, effects: [{ k: "draw", n: 1, discount: 2 }] }),
  starter("ox", "gore", "Gore", "earth", "Target Ally gains +2/+0 and attacks now.", { cost: 2, target: "ally", effects: [{ k: "buff", atk: 2, hp: 0 }, { k: "attackNow" }] }),
  starter("tiger", "rake", "Rake", "metal", "Deal (5 | 10) damage to Target Enemy and give your leftmost ally Ward 1", { cost: 1, target: "enemy", effects: [hit(5), { k: "ward", n: 1, leftmost: true }] }, {
    effects: [hit(10), { k: "ward", n: 1, leftmost: true }],
  }),
  // The sheet's Rabbit row is still a placeholder ("Heal with overgrowth?"), so this borrows Poultice's wording.
  starter("rabbit", "moonHerb", "Moon Herb", "wood", "Heal Target Ally for (5 | 8).  Overgrowth.", { cost: 1, target: "ally", effects: [{ k: "heal", n: 5, overgrowth: true }] }, {
    effects: [{ k: "heal", n: 8, overgrowth: true }],
  }),
  starter("dragon", "dragonBreath", "Dragon's Breath", "fire", "Deal (15 | 30) damage to Target Enemy.  Exhaust", { cost: 1, target: "enemy", exhaust: true, effects: [hit(15)] }, { effects: [hit(30)] }),
  starter("snake", "frozenFangs", "Frozen Fangs", "water", "Chill (2|3) and Poison (3|4)", { cost: 1, target: "enemy", effects: [{ k: "chill", n: 2 }, { k: "poison", n: 3 }] }, {
    effects: [{ k: "chill", n: 3 }, { k: "poison", n: 4 }],
  }),
  starter("horse", "hoofbeats", "Hoofbeats", "fire", "Draw (2 | 3) cards", { cost: 1, effects: [{ k: "draw", n: 2 }] }, { effects: [{ k: "draw", n: 3 }] }),
  starter("goat", "headbutt", "Headbutt", "earth", "Deal 5 damage to Target Enemy and move it left (one place | two places).", { cost: 1, target: "enemy", effects: [hit(5), { k: "push", n: 1 }] }, { effects: [hit(5), { k: "push", n: 2 }] }),
  starter("monkey", "monkeySee", "Monkey See, Monkey Do", "metal", "Duplicate the next card played", { cost: 1, effects: [{ k: "echo" }] }, { cost: 0 }),
  starter("rooster", "blast", "Blast", "fire", "Deal (15 | 30) damage to Target Enemy.  Exhaust", { cost: 1, target: "enemy", exhaust: true, effects: [hit(15)] }, { effects: [hit(30)] }),
  // Starlight 5 is a playtest change the sheet doesn't have yet.
  starter("dog", "guard", "Guard", "earth", "Target Ally gains (8 | 12) Shield. Starlight 5.", { cost: 1, target: "ally", effects: [{ k: "shield", n: 8 }, { k: "starlight", n: 5 }] }, {
    effects: [{ k: "shield", n: 12 }, { k: "starlight", n: 5 }],
  }),
  starter("pig", "gorge", "Gorge", "earth", "Target Ally gains +2/+2 (X | X+1) times", { cost: 0, x: true, target: "ally", effects: [{ k: "buff", atk: 2, hp: 2, times: 0, x: true }] }, {
    effects: [{ k: "buff", atk: 2, hp: 2, times: 1, x: true }],
  }),
];

/** Negative cards. No rarity, no element, no upgrade. */
export const NIGHTMARES: CardDef[] = [
  { id: "hesitation", name: "Hesitation", category: "nightmare", rarity: "starter", pool: "nightmare", text: "Unplayable. Temporary.", base: { cost: 0, unplayable: true, temporary: true } },
  // Shuffled in by bosses such as The Wallow: it replaces itself, so what it costs is an action.
  { id: "lethargy", name: "Lethargy", category: "nightmare", rarity: "starter", pool: "nightmare", base: { cost: 1, exhaust: true, effects: [{ k: "draw", n: 1 }] } },
];

export const ALL_CARDS: CardDef[] = [...HEROES, ...SPIRIT_CARDS, ...NIGHTMARES, ...DAWN_POOL, ...HEALING_POOL, ...THICK_POOL, ...WARD_POOL, ...YOKE_POOL];

const BY_ID = new Map(ALL_CARDS.map((c) => [c.id, c]));

export function cardDef(id: string): CardDef {
  const def = BY_ID.get(id);
  if (!def) throw new Error(`Unknown card ${id}`);
  return def;
}

/** Test fixtures only: makes extra cards known to `cardDef`. */
export function registerCards(defs: CardDef[]) {
  for (const d of defs) BY_ID.set(d.id, d);
}

/**
 * The starter deck, as card ids: the spirit's own hero (always promoted), one starter card per spirit, and 2 Hesitation.
 * Every spirit gets the same deck apart from its hero. A spirit whose hero isn't built yet starts with Ox.
 */
export function starterDeck(spirit: string): string[] {
  const hero = HEROES.some((h) => h.id === spirit) ? spirit : "ox";
  return [hero, ...SPIRIT_CARDS.map((c) => c.id), "hesitation", "hesitation"];
}
