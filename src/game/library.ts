import { BEAST_KINDS, SPIRITS, type BeastKind } from "../data/beasts";
import { ALL_CARDS, STARTER_DECK } from "../data/cards";
import { BASE_SHAPE, BUILT_POOLS, MECHANICS, POOL_SHAPE, SIGNATURE_SHAPE, SPIRIT_MECHANICS, SPIRIT_SIGNATURES, signaturePool, type Mechanic } from "../data/mechanics";
import type { CardDef, Category, Rarity } from "./types";

// The card library: every card pool in the design (SPEC §7.3), with the cards built so far
// and an empty slot for each card still to design. A design reference, not part of a run.

/** Which pools to show: a spirit's base or signature cards, a mechanic pool, or the placeholder pool. */
export type PoolKey = "base" | "signature" | Mechanic | "placeholder";
export type Status = "all" | "built" | "wip";

export interface LibraryFilter {
  spirit: BeastKind | "all";
  pool: PoolKey | "all";
  category: Category | "all";
  rarity: Rarity | "all";
  status: Status;
}

export const ALL_FILTER: LibraryFilter = { spirit: "all", pool: "all", category: "all", rarity: "all", status: "all" };

/** A card still to design: its place in the pool's shape. */
export interface Slot {
  category: Category;
  rarity: Rarity;
}

export type Entry = { card: CardDef } | { slot: Slot };

export interface LibrarySection {
  key: string;
  pool: PoolKey;
  name: string;
  /** The spirits whose card pool includes this one. */
  spirits: BeastKind[];
  /** Offered in runs today. */
  live: boolean;
  /** Built cards and empty slots that pass the filter, by category then rarity. */
  entries: Entry[];
  /** Over the whole pool, ignoring the filter. `total` is null for pools with no set size (placeholder). */
  built: number;
  total: number | null;
}

export const CATEGORIES: Category[] = ["hero", "equipment", "standard"];
export const RARITIES: Rarity[] = ["starter", "common", "uncommon", "rare"];
const MECHANIC_KEYS = Object.keys(MECHANICS) as Mechanic[];
const spiritName = (s: BeastKind) => SPIRITS.find((x) => x.kind === s)!.name;

type Shape = Record<Category, Partial<Record<Rarity, number>>>;

const tiered = (s: Record<Category, readonly [number, number, number]>): Shape => {
  const out = {} as Shape;
  for (const c of CATEGORIES) out[c] = { common: s[c][0], uncommon: s[c][1], rare: s[c][2] };
  return out;
};
const BASE: Shape = { hero: { starter: BASE_SHAPE.hero }, equipment: { starter: BASE_SHAPE.equipment }, standard: { starter: BASE_SHAPE.standard } };
const SIGNATURE = tiered(SIGNATURE_SHAPE);
const MECHANIC = tiered(POOL_SHAPE);

/** Base cards per spirit. Only Ox has a starting deck so far. */
function baseCards(spirit: BeastKind): CardDef[] {
  if (spirit !== "ox") return [];
  const ids = new Set(STARTER_DECK);
  return ALL_CARDS.filter((c) => ids.has(c.id));
}

const order = (c: CardDef | Slot) => CATEGORIES.indexOf(c.category) * 10 + RARITIES.indexOf(c.rarity);

/** The cards plus one slot per card the shape still lacks, sorted by category then rarity (cards first). */
function entries(cards: CardDef[], shape: Shape | null): Entry[] {
  const slots: Slot[] = [];
  if (shape)
    for (const category of CATEGORIES)
      for (const rarity of RARITIES) {
        const want = shape[category][rarity] ?? 0;
        const have = cards.filter((c) => c.category === category && c.rarity === rarity).length;
        for (let i = have; i < want; i++) slots.push({ category, rarity });
      }
  const all: Entry[] = [...cards.map((card) => ({ card })), ...slots.map((slot) => ({ slot }))];
  // Array sort is stable, so cards keep their data order and come before slots of the same kind.
  return all.sort((a, b) => order("card" in a ? a.card : a.slot) - order("card" in b ? b.card : b.slot));
}

const shapeTotal = (s: Shape) => CATEGORIES.reduce((n, c) => n + Object.values(s[c]).reduce((m, k) => m + (k ?? 0), 0), 0);

function section(key: string, pool: PoolKey, name: string, spirits: BeastKind[], live: boolean, cards: CardDef[], shape: Shape | null): LibrarySection {
  return { key, pool, name, spirits, live, entries: entries(cards, shape), built: cards.length, total: shape && Math.max(shapeTotal(shape), cards.length) };
}

/** Every pool in the design, unfiltered: per spirit its base and signature, then the mechanic pools, then the placeholder pool. */
export function allSections(): LibrarySection[] {
  const out: LibrarySection[] = [];
  for (const s of BEAST_KINDS) {
    const playable = SPIRITS.find((x) => x.kind === s)!.playable;
    out.push(section(`base:${s}`, "base", `${spiritName(s)} base`, [s], playable, baseCards(s), BASE));
    const sig = signaturePool(s);
    out.push(section(`signature:${s}`, "signature", `${SPIRIT_SIGNATURES[s]} (${spiritName(s)} signature)`, [s], false, ALL_CARDS.filter((c) => c.pool === sig), SIGNATURE));
  }
  for (const m of MECHANIC_KEYS) {
    const spirits = BEAST_KINDS.filter((s) => SPIRIT_MECHANICS[s].includes(m));
    out.push(section(m, m, MECHANICS[m], spirits, BUILT_POOLS.includes(m), ALL_CARDS.filter((c) => c.pool === m), MECHANIC));
  }
  out.push(section("placeholder", "placeholder", "Placeholder", [...BEAST_KINDS], true, ALL_CARDS.filter((c) => c.pool === "placeholder"), null));
  return out;
}

/** The pool choices that make sense for a spirit (or for all spirits). */
export function poolOptions(spirit: BeastKind | "all"): PoolKey[] {
  if (spirit === "all") return ["base", "signature", ...MECHANIC_KEYS, "placeholder"];
  return ["base", "signature", ...SPIRIT_MECHANICS[spirit]];
}

export function poolLabel(p: PoolKey): string {
  if (p === "base") return "Base";
  if (p === "signature") return "Signature";
  if (p === "placeholder") return "Placeholder";
  return MECHANICS[p];
}

/** The sections and entries the filter shows. Sections left with nothing to show are dropped. */
export function librarySections(f: LibraryFilter): LibrarySection[] {
  return allSections()
    .filter((s) => {
      if (f.pool !== "all" && s.pool !== f.pool) return false;
      // The placeholder pool goes to every spirit but belongs to none, so it only shows when asked for or with nothing picked.
      if (s.pool === "placeholder") return f.pool === "placeholder" || f.spirit === "all";
      return f.spirit === "all" || s.spirits.includes(f.spirit);
    })
    .map((s) => ({
      ...s,
      entries: s.entries.filter((e) => {
        if (f.status === "built" && !("card" in e)) return false;
        if (f.status === "wip" && "card" in e) return false;
        const c = "card" in e ? e.card : e.slot;
        return (f.category === "all" || c.category === f.category) && (f.rarity === "all" || c.rarity === f.rarity);
      }),
    }))
    .filter((s) => s.entries.length > 0);
}
