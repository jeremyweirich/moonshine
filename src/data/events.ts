import type { BeastKind } from "./beasts";
import type { EventKind } from "../game/types";

export interface EventInfo {
  name: string;
  line: string;
  /** A spirit merchant: the spirit running the stall (its mask is the emblem). */
  spirit?: BeastKind;
}

export const EVENTS: Record<EventKind, EventInfo> = {
  recruit: { name: "Recruit", line: "Choose a hero, free." },
  heroShop: { name: "Hero shop", line: "Buy heroes. One free refresh." },
  promotion: { name: "Golden promotion", line: "Promote a hero, or give a promoted hero another slot." },
  cardShop: { name: "Card shop", line: "Buy cards." },
  equipShop: { name: "Armory", line: "Buy equipment." },
  blacksmith: { name: "Blacksmith", line: "Upgrade a card. First one free." },
  trough: { name: "Pig's Trough", line: "“Feed me a card. First one's on the house.”", spirit: "pig" },
  chest: { name: "Chest", line: "Take a card, free." },
  blessing: { name: "Blessing", line: "Choose one of three blessings." },
};

/** Placeholder blessings until they're designed (docs/BLESSINGS.md): each one is just gold. */
export const BLESSINGS = [{ name: "Blessing of the Sun" }, { name: "Blessing of the Moon" }, { name: "Blessing of the Stars" }];

/**
 * A spirit never meets itself: playing as a merchant's spirit, that merchant's slot is a plain stall with the same
 * service (until the spirit's unique encounter is designed).
 */
const PLAIN: Partial<Record<EventKind, EventInfo>> = {
  trough: { name: "Rubbish heap", line: "Throw a card away. First one free." },
};

export function eventInfo(kind: EventKind, playing: string): EventInfo {
  const info = EVENTS[kind];
  return info.spirit === playing ? (PLAIN[kind] ?? { ...info, spirit: undefined }) : info;
}

/** Floors whose 3 events are fixed (in a random order). Floor 1: nothing to buy yet, so free things only. */
export const FIXED_FLOORS: Record<number, EventKind[]> = { 1: ["recruit", "chest", "blessing"] };

/** Events that can fill the non-recruit slots of a floor. */
export const EVENT_POOL: EventKind[] = ["cardShop", "equipShop", "blacksmith", "trough", "chest"];
/** Local floors (1–4 within an island) that always have a hero event. */
export const RECRUIT_FLOORS = [1, 3];
/** The hero event on each island's RECRUIT_FLOORS: island 1 recruits, island 2 has hero shops, island 3 a hero shop then the golden promotion. */
export const HERO_EVENTS: EventKind[][] = [
  ["recruit", "recruit"],
  ["heroShop", "heroShop"],
  ["heroShop", "promotion"],
];
export const OFFERS_PER_EVENT = 3;
