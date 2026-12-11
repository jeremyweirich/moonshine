import type { Element } from "../game/types";
import type { BeastKind } from "./beasts";

// Card design structure (SPEC §7.3). Each spirit has 4 mechanics plus a signature, and each
// mechanic is shared by exactly 2 spirits. A mechanic's 20-card pool is offered to both of its spirits.
// Labels are the design doc's words: "minions" are hero cards.

export const MECHANICS = {
  healing: "Healing",
  poison: "Poison",
  blast: "Blast",
  burn: "Burn",
  thick: "Thick",
  ward: "Ward",
  sharpen: "Sharpen",
  chill: "Chill",
  hex: "Hex",
  fleeting: "Fleeting",
  rally: "Rally",
  flurry: "Flurry",
  guard: "Guard",
  alarm: "Alarm",
  dawn: "Dawn",
  draw: "Draw",
  tempo: "Tempo",
  exhaust: "Exhaust",
  tricks: "Tricks",
  potions: "Potions",
  bulwark: "Bulwark",
  bloodprice: "Bloodprice",
  plunder: "Plunder",
  hoard: "Hoard",
} as const;
export type Mechanic = keyof typeof MECHANICS;

/** Elemental mechanics set the element of every card in their pool (SPEC §7.3). Other pools give each card one by flavor. */
export const MECHANIC_ELEMENT: Partial<Record<Mechanic, Element>> = {
  healing: "wood",
  poison: "wood",
  blast: "fire",
  burn: "fire",
  thick: "earth",
  ward: "metal",
  sharpen: "metal",
  chill: "water",
  hex: "water",
};

export const SPIRIT_MECHANICS: Record<BeastKind, [Mechanic, Mechanic, Mechanic, Mechanic]> = {
  rat: ["poison", "chill", "draw", "plunder"],
  ox: ["thick", "healing", "ward", "dawn"],
  tiger: ["flurry", "ward", "bulwark", "bloodprice"],
  rabbit: ["fleeting", "healing", "hex", "potions"],
  dragon: ["blast", "burn", "exhaust", "hoard"],
  snake: ["poison", "burn", "chill", "hex"],
  horse: ["flurry", "tempo", "draw", "exhaust"],
  goat: ["rally", "fleeting", "tricks", "bloodprice"],
  monkey: ["tricks", "tempo", "potions", "plunder"],
  rooster: ["blast", "sharpen", "dawn", "alarm"],
  dog: ["rally", "guard", "sharpen", "alarm"],
  pig: ["thick", "guard", "bulwark", "hoard"],
};

/** Each spirit's signature mechanic (its own 20 cards, SPEC §7.3). */
export const SPIRIT_SIGNATURES: Record<BeastKind, string> = {
  rat: "Stash",
  ox: "Yoke",
  tiger: "Pounce",
  rabbit: "Elixir",
  dragon: "Astral",
  snake: "Coil",
  horse: "Stride",
  goat: "Herd",
  monkey: "Transform",
  rooster: "Herald",
  dog: "Fetch",
  pig: "Gorge",
};

/** The shape of every 20-card mechanic pool: [common, uncommon, rare] per category. */
export const POOL_SHAPE = {
  hero: [1, 1, 2],
  equipment: [2, 2, 2],
  standard: [3, 4, 3],
} as const;

/**
 * The shape of each spirit's 16 signature cards (SPEC §7.3: 4 heroes, 5 equipment, 7 standard; 5 common, 6 uncommon, 5 rare).
 * The category × rarity split is an assumption; the card library uses it to show the signature slots still to design.
 */
export const SIGNATURE_SHAPE = {
  hero: [1, 1, 2],
  equipment: [2, 2, 1],
  standard: [2, 3, 2],
} as const;

/** A spirit's base cards: the promoted starting hero plus about 3 starter cards (SPEC §7.3). */
export const BASE_SHAPE = { hero: 1, equipment: 0, standard: 3 } as const;

/** The pool id of a spirit's signature cards (CardDef.pool), e.g. "yoke" for Ox. */
export const signaturePool = (spirit: BeastKind) => SPIRIT_SIGNATURES[spirit].toLowerCase();

/** Mechanic pools that have cards so far. */
export const BUILT_POOLS: Mechanic[] = ["dawn"];
