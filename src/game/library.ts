import { BEAST_KINDS, SPIRITS, type BeastKind } from "../data/beasts";
import { ALL_CARDS } from "../data/cards";
import { BASE_SHAPE, BUILT_POOLS, MECHANICS, POOL_SHAPE, SIGNATURE_SHAPE, SPIRIT_MECHANICS, SPIRIT_SIGNATURES, signaturePool, type Mechanic } from "../data/mechanics";
import type { CardDef, Category, Rarity } from "./types";

// The card library: every card pool in the design, with the cards built so far
// and an empty slot for each card still to design. A design reference, not part of a run.

/** Which pools to show: a spirit's base or signature cards, a mechanic pool, or the nightmares. */
export type PoolKey = "base" | "signature" | Mechanic | "nightmare";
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
  /** Over the whole pool, ignoring the filter. `total` is null for pools with no set size (nightmares). */
  built: number;
  total: number | null;
}

export const CATEGORIES: Category[] = ["hero", "equipment", "standard", "nightmare"];
export const RARITIES: Rarity[] = ["starter", "common", "uncommon", "rare"];
const MECHANIC_KEYS = Object.keys(MECHANICS) as Mechanic[];
const spiritName = (s: BeastKind) => SPIRITS.find((x) => x.kind === s)!.name;

type Shape = Record<Category, Partial<Record<Rarity, number>>>;

const tiered = (s: Partial<Record<Category, readonly [number, number, number]>>): Shape => {
  const out = {} as Shape;
  for (const c of CATEGORIES) {
    const [common, uncommon, rare] = s[c] ?? [0, 0, 0];
    out[c] = { common, uncommon, rare };
  }
  return out;
};
const BASE = Object.fromEntries(CATEGORIES.map((c) => [c, { starter: BASE_SHAPE[c] }])) as Shape;
const SIGNATURE = tiered(SIGNATURE_SHAPE);
const MECHANIC = tiered(POOL_SHAPE);

/** Base cards per spirit: its starting hero and its starter action. */
const baseCards = (spirit: BeastKind): CardDef[] => ALL_CARDS.filter((c) => c.rarity === "starter" && c.spirit === spirit);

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
  // A pool may split its rarities differently from the shape: once it has all its cards, it has no empty slots.
  const open = shape ? slots.slice(0, Math.max(0, shapeTotal(shape) - cards.length)) : [];
  const all: Entry[] = [...cards.map((card) => ({ card })), ...open.map((slot) => ({ slot }))];
  // Array sort is stable, so cards keep their data order and come before slots of the same kind.
  return all.sort((a, b) => order("card" in a ? a.card : a.slot) - order("card" in b ? b.card : b.slot));
}

const shapeTotal = (s: Shape) => CATEGORIES.reduce((n, c) => n + Object.values(s[c]).reduce((m, k) => m + (k ?? 0), 0), 0);

function section(key: string, pool: PoolKey, name: string, spirits: BeastKind[], live: boolean, cards: CardDef[], shape: Shape | null): LibrarySection {
  return { key, pool, name, spirits, live, entries: entries(cards, shape), built: cards.length, total: shape && Math.max(shapeTotal(shape), cards.length) };
}

/** Every pool in the design, unfiltered: per spirit its base and signature, then the mechanic pools, then the nightmares. */
export function allSections(): LibrarySection[] {
  const out: LibrarySection[] = [];
  for (const s of BEAST_KINDS) {
    const playable = SPIRITS.find((x) => x.kind === s)!.playable;
    out.push(section(`base:${s}`, "base", `${spiritName(s)} base`, [s], playable, baseCards(s), BASE));
    const sig = ALL_CARDS.filter((c) => c.pool === signaturePool(s));
    // A playable spirit is offered its signature cards as soon as there are any.
    out.push(section(`signature:${s}`, "signature", `${SPIRIT_SIGNATURES[s]} (${spiritName(s)} signature)`, [s], playable && sig.length > 0, sig, SIGNATURE));
  }
  for (const m of MECHANIC_KEYS) {
    const spirits = BEAST_KINDS.filter((s) => SPIRIT_MECHANICS[s].includes(m));
    out.push(section(m, m, MECHANICS[m], spirits, BUILT_POOLS.includes(m), ALL_CARDS.filter((c) => c.pool === m), MECHANIC));
  }
  out.push(section("nightmare", "nightmare", "Nightmares", [...BEAST_KINDS], true, ALL_CARDS.filter((c) => c.pool === "nightmare"), null));
  return out;
}

/** The pool choices that make sense for a spirit (or for all spirits). */
export function poolOptions(spirit: BeastKind | "all"): PoolKey[] {
  if (spirit === "all") return ["base", "signature", ...MECHANIC_KEYS, "nightmare"];
  return ["base", "signature", ...SPIRIT_MECHANICS[spirit], "nightmare"];
}

export function poolLabel(p: PoolKey): string {
  if (p === "base") return "Base";
  if (p === "signature") return "Signature";
  if (p === "nightmare") return "Nightmares";
  return MECHANICS[p];
}

/** The sections and entries the filter shows. Sections left with nothing to show are dropped. */
export function librarySections(f: LibraryFilter): LibrarySection[] {
  return allSections()
    .filter((s) => {
      if (f.pool !== "all" && s.pool !== f.pool) return false;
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
