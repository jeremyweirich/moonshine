import { EQUIPMENT, STANDARD } from "../data/cards";
import { OFFERS_PER_EVENT } from "../data/events";
import { HEROES } from "../data/heroes";
import { TUNING } from "../data/tuning";
import { canUpgrade, isHero } from "./cards";
import { Rng } from "./rng";
import type { CardDef, CardInst, EventKind, EventState, Offer, Rarity, RunState } from "./types";

// Event offers and services. These mutate the run they're given; run.ts clones before calling.

const RARITIES: Rarity[] = ["common", "uncommon", "rare"];

export function price(rarity: Rarity, rng: Rng): number {
  const [lo, hi] = TUNING.prices[rarity];
  const step = TUNING.priceStep;
  return rng.between(lo / step, hi / step) * step;
}

/** Up to n distinct cards from the pool, each rarity drawn with the island's weights. */
export function pickCards(pool: CardDef[], n: number, island: number, rng: Rng): CardDef[] {
  const left = pool.filter((c) => c.rarity !== "starter");
  const out: CardDef[] = [];
  while (out.length < n && left.length) {
    const rarity = RARITIES[rng.weighted(TUNING.rarityWeights[island - 1])];
    const ofRarity = left.filter((c) => c.rarity === rarity);
    const choice = rng.pick(ofRarity.length ? ofRarity : left);
    out.push(choice);
    left.splice(left.indexOf(choice), 1);
  }
  return out;
}

/** Equipment offers may repeat, since the pool is tiny. */
function pickWithRepeats(pool: CardDef[], n: number, rng: Rng): CardDef[] {
  return Array.from({ length: n }, () => rng.pick(pool));
}

export function openEvent(run: RunState, node: number, kind: EventKind, island: number): EventState {
  const rng = new Rng(run.rng);
  let defs: CardDef[] = [];
  // A hero you already have promoted can't get any better, so it isn't offered again.
  if (kind === "recruit") defs = pickCards(HEROES.filter((h) => !run.deck.some((c) => c.id === h.id && c.up)), OFFERS_PER_EVENT, island, rng);
  else if (kind === "cardShop" || kind === "chest") defs = pickCards(STANDARD, OFFERS_PER_EVENT, island, rng);
  else if (kind === "equipShop") defs = pickWithRepeats(EQUIPMENT, OFFERS_PER_EVENT, rng);
  const shop = kind === "cardShop" || kind === "equipShop";
  const offers: Offer[] = defs.map((def) => ({
    card: { uid: run.nextUid++, id: def.id, up: false },
    price: shop ? price(def.rarity, rng) : 0,
    sold: false,
  }));
  run.rng = rng.state;
  return { node, kind, offers, taken: false, freeUsed: false };
}

export const smithPrice = (run: RunState) => (run.event?.freeUsed ? TUNING.smithStep * (run.smithPaid + 1) : 0);
export const tavernPrice = (run: RunState) => (run.event?.freeUsed ? TUNING.tavernBase + TUNING.tavernStep * run.tavernPaid : 0);

/** Buy (shops) or take (recruit, chest) an offer. Returns false if not allowed. */
export function takeOffer(run: RunState, i: number): boolean {
  const ev = run.event!;
  const offer = ev.offers[i];
  if (!offer || offer.sold || ev.taken || offer.price > run.gold) return false;
  run.gold -= offer.price;
  offer.sold = true;
  if (ev.kind === "recruit" || ev.kind === "chest") ev.taken = true;
  gainCard(run, offer.card);
  return true;
}

/**
 * Adds a card to the deck. Heroes are unique: a second copy of a hero promotes the one you have instead.
 * Returns the card that ended up in the deck.
 */
export function gainCard(run: RunState, card: CardInst): CardInst {
  const owned = isHero(card) ? run.deck.find((c) => c.id === card.id) : undefined;
  if (owned) {
    owned.up = true;
    return owned;
  }
  run.deck.push(card);
  return card;
}

/** Heroes you already own unpromoted: taking another copy promotes them. */
export const promotes = (run: RunState, card: CardInst) => isHero(card) && run.deck.some((c) => c.id === card.id && !c.up);

/** The blacksmith upgrades cards, not heroes (heroes are promoted by recruiting a second copy). */
export const canSmith = (card: CardInst) => canUpgrade(card) && !isHero(card);

export function upgradeCard(run: RunState, uid: number): boolean {
  const card = run.deck.find((c) => c.uid === uid);
  const cost = smithPrice(run);
  if (!card || !canSmith(card) || cost > run.gold) return false;
  run.gold -= cost;
  if (run.event!.freeUsed) run.smithPaid++;
  run.event!.freeUsed = true;
  card.up = true;
  return true;
}

export function removeCard(run: RunState, uid: number): boolean {
  const i = run.deck.findIndex((c) => c.uid === uid);
  const cost = tavernPrice(run);
  if (i < 0 || cost > run.gold) return false;
  run.gold -= cost;
  if (run.event!.freeUsed) run.tavernPaid++;
  run.event!.freeUsed = true;
  const [removed] = run.deck.splice(i, 1);
  for (const c of run.deck) if (c.on === removed.uid) c.on = undefined;
  return true;
}

