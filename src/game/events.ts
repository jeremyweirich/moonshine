import type { BeastKind } from "../data/beasts";
import { ALL_CARDS, cardDef } from "../data/cards";
import { BLESSINGS, OFFERS_PER_EVENT } from "../data/events";
import { BUILT_POOLS, signaturePool, SPIRIT_MECHANICS } from "../data/mechanics";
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

/**
 * Up to n distinct cards from the pool, each rarity drawn with the weights ([common, uncommon, rare]).
 * A rarity weighted 0 is never offered, even if that leaves fewer than n cards.
 */
export function pickCards(pool: CardDef[], n: number, weights: readonly number[], rng: Rng): CardDef[] {
  const left = pool.filter((c) => c.rarity !== "starter" && (weights[RARITIES.indexOf(c.rarity)] ?? 0) > 0);
  const out: CardDef[] = [];
  while (out.length < n && left.length) {
    const rarity = RARITIES[rng.weighted(weights)];
    const ofRarity = left.filter((c) => c.rarity === rarity);
    const choice = rng.pick(ofRarity.length ? ofRarity : left);
    out.push(choice);
    left.splice(left.indexOf(choice), 1);
  }
  return out;
}

/**
 * The cards a spirit can be offered: the pools of its mechanics that are built so far, and its signature cards.
 * Unique cards you already own aren't offered again.
 */
export function offerPool(run: RunState, category: CardDef["category"]): CardDef[] {
  const spirit = run.spirit as BeastKind;
  const mechanics = SPIRIT_MECHANICS[spirit] ?? [];
  const pools = new Set<string>([...mechanics.filter((m) => BUILT_POOLS.includes(m)), ...(SPIRIT_MECHANICS[spirit] ? [signaturePool(spirit)] : [])]);
  return ALL_CARDS.filter((c) => c.category === category && c.pool && pools.has(c.pool) && !(c.unique && run.deck.some((d) => d.id === c.id)));
}

export function openEvent(run: RunState, node: number, kind: EventKind, island: number): EventState {
  const rng = new Rng(run.rng);
  let defs: CardDef[] = [];
  const weights = TUNING.rarityWeights[island - 1];
  // A hero you already have promoted can't get any better, so it isn't offered again.
  if (kind === "recruit") {
    const heroes = offerPool(run, "hero").filter((h) => !run.deck.some((c) => c.id === h.id && c.up));
    defs = pickCards(heroes, OFFERS_PER_EVENT, run.floor === 1 ? TUNING.firstRecruitWeights : weights, rng);
  } else if (kind === "cardShop" || kind === "chest") defs = pickCards(offerPool(run, "standard"), OFFERS_PER_EVENT, weights, rng);
  else if (kind === "equipShop") defs = pickCards(offerPool(run, "equipment"), OFFERS_PER_EVENT, weights, rng);
  const shop = kind === "cardShop" || kind === "equipShop";
  const offers: Offer[] = defs.map((def) => ({
    card: { uid: run.nextUid++, id: def.id, up: false },
    price: shop ? price(def.rarity, rng) : 0,
    sold: false,
  }));
  run.rng = rng.state;
  return { node, kind, offers, taken: false, freeUsed: false };
}

/** A blessing: one pick, for now just gold. */
export function takeBlessing(run: RunState, i: number): boolean {
  const ev = run.event!;
  if (ev.kind !== "blessing" || ev.taken || i < 0 || i >= BLESSINGS.length) return false;
  run.gold += TUNING.blessingGold;
  ev.taken = true;
  ev.chosen = i;
  return true;
}

export const smithPrice = (run: RunState) => (run.event?.freeUsed ? TUNING.smithStep * (run.smithPaid + 1) : 0);
export const troughPrice = (run: RunState) => (run.event?.freeUsed ? TUNING.troughBase + TUNING.troughStep * run.troughPaid : 0);

/** Buy (shops) or take (recruit, chest) an offer. Returns false if not allowed. */
export function takeOffer(run: RunState, i: number): boolean {
  const ev = run.event!;
  const offer = ev.offers[i];
  if (!offer || offer.sold || ev.taken || offer.price > run.gold || ownedUnique(run, offer.card)) return false;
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

/** A unique card you already have: another copy can't be taken. */
export const ownedUnique = (run: RunState, card: CardInst) => !!cardDef(card.id).unique && run.deck.some((c) => c.id === card.id);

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
  const cost = troughPrice(run);
  if (i < 0 || cost > run.gold) return false;
  run.gold -= cost;
  if (run.event!.freeUsed) run.troughPaid++;
  run.event!.freeUsed = true;
  const [removed] = run.deck.splice(i, 1);
  for (const c of run.deck) if (c.on === removed.uid) c.on = undefined;
  return true;
}

