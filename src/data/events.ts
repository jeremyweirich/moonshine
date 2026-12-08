import type { EventKind } from "../game/types";

export const EVENTS: Record<EventKind, { name: string; line: string }> = {
  recruit: { name: "Recruit", line: "Choose a hero, free." },
  cardShop: { name: "Card shop", line: "Buy cards." },
  equipShop: { name: "Armory", line: "Buy equipment." },
  blacksmith: { name: "Blacksmith", line: "Upgrade a card. First one free." },
  tavern: { name: "Tavern", line: "Remove a card. First one free." },
  chest: { name: "Chest", line: "Take a card, free." },
};

/** Events that can fill the non-recruit slots of a floor. */
export const EVENT_POOL: EventKind[] = ["cardShop", "equipShop", "blacksmith", "tavern", "chest"];
/** Local floors (1–4 within an island) where Recruit is forced. */
export const RECRUIT_FLOORS = [1, 3];
export const OFFERS_PER_EVENT = 3;
