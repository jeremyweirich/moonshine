import { enemyDef } from "../data/enemies";
import { isHero, level } from "./cards";
import { Rng } from "./rng";
import type { CardInst, FightState } from "./types";

/**
 * Draws n cards. An empty draw pile is refilled by shuffling the discard pile into it (limbo is not).
 * Returns how many were drawn.
 */
export function drawCards(s: FightState, n: number): number {
  const rng = new Rng(s.rng);
  let drawn = 0;
  for (let i = 0; i < n; i++) {
    if (s.draw.length === 0) {
      if (s.discard.length === 0) break;
      // Bosses on the board may add their cards to every reshuffle (The Prankster, Insomnia).
      const extra = s.enemies.flatMap((e) => enemyDef(e.id).onShuffle ?? []).map((id) => fightCard(s, id));
      s.draw = rng.shuffle([...s.discard, ...extra]);
      s.discard = [];
    }
    s.hand.push(s.draw.pop()!);
    drawn++;
  }
  s.rng = rng.state;
  return drawn;
}

/** A card the fight made (bosses' nightmares and gifts). Its uid can't collide with the deck's. */
export const fightCard = (s: FightState, id: string, temp = false): CardInst => ({ uid: 1_000_000 + s.nextUid++, id, up: false, ...(temp && { temp }) });

/** Shuffles new cards into random places in the draw pile. */
export function shuffleIn(s: FightState, ids: string[], rng: Rng): void {
  for (const id of ids) s.draw.splice(rng.int(s.draw.length + 1), 0, fightCard(s, id));
}

/** End of turn: unplayed cards go to discard (temporary ones to exhaust, Keep ones stay), then limbo goes to discard. */
export function discardHand(s: FightState): void {
  const kept: CardInst[] = [];
  for (const card of s.hand) {
    const lv = level(card);
    (lv.keep && !card.temp ? kept : lv.temporary || card.temp ? s.exhaust : s.discard).push(card);
  }
  s.hand = kept;
  s.discard.push(...s.limbo);
  s.limbo = [];
}

/** Shuffles the deck into a fresh draw pile (the top is the end of the array). */
export function shuffleDeck(deck: CardInst[], rng: Rng): CardInst[] {
  return rng.shuffle(deck.map((c) => ({ ...c })));
}

/**
 * The draw pile a fight starts with, biased so heroes come up in the first few turns: the other cards are shuffled,
 * then the heroes are shuffled into the top third of the pile. If the opening hand (the top `hand` cards) would
 * have no hero, it's dealt again. Only at the start of a fight; reshuffling the discard pile later is a plain shuffle.
 */
export function fightDeck(deck: CardInst[], rng: Rng, hand: number): CardInst[] {
  const cards = deck.map((c) => ({ ...c }));
  const heroes = cards.filter(isHero);
  const others = cards.filter((c) => !isHero(c));
  if (!heroes.length) return rng.shuffle(cards);
  const topSize = Math.max(heroes.length, Math.ceil(cards.length / 3));
  for (let tries = 0; ; tries++) {
    const rest = rng.shuffle(others);
    const top = rng.shuffle([...heroes, ...rest.slice(0, topSize - heroes.length)]);
    const pile = [...rest.slice(topSize - heroes.length), ...top];
    // Retries almost never run long; the cap is a safety net (drawOpeningHand still swaps a hero in).
    if (tries >= 50 || pile.slice(-hand).some(isHero)) return pile;
  }
}

/**
 * Draws the opening hand so that it holds at least one hero, if the deck has one:
 * if none came up, the top hero in the draw pile swaps places with a random card in hand.
 * (fightDeck already deals so that this almost never has to swap.)
 */
export function drawOpeningHand(s: FightState, n: number): void {
  drawCards(s, n);
  if (s.hand.length === 0 || s.hand.some(isHero)) return;
  const heroAt = s.draw.findLastIndex(isHero);
  if (heroAt < 0) return;
  const rng = new Rng(s.rng);
  const swap = rng.int(s.hand.length);
  [s.hand[swap], s.draw[heroAt]] = [s.draw[heroAt], s.hand[swap]];
  s.rng = rng.state;
}
