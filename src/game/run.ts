import { starterDeck } from "../data/cards";
import { EVENT_POOL, FIXED_FLOORS, HERO_EVENTS, RECRUIT_FLOORS } from "../data/events";
import { BOSS_POOLS } from "../data/enemies";
import { FINAL_FIGHT, FLOOR_FIGHTS, fightDef, withBoss } from "../data/fights";
import { FINAL_FLOOR, islandOf, LAST_FLOOR, localFloor } from "../data/islands";
import { TUNING } from "../data/tuning";
import { gainCard, goldenPromotion, offerPool, openEvent, refreshOffers, removeCard, takeBlessing, takeOffer, upgradeCard } from "./events";
import { addToHand, endTurn, forceWin, playCard, resolveChoice, startFight } from "./fight";
import { isEquipment, isHero, level } from "./cards";
import { Rng } from "./rng";
import type { CardInst, FloorNode, PlayTarget, RunState, Step } from "./types";

// The run: floors, nodes, events and fights. Every action returns a new run (and the fight steps to play, if any).

export interface RunResult {
  run: RunState;
  steps: Step[];
}

const clone = (run: RunState) => structuredClone(run);
const done = (run: RunState): RunResult => ({ run, steps: [] });

export const islandFor = (floor: number) => islandOf(Math.min(floor, LAST_FLOOR));

export function newRun(seed: number, spirit = "ox"): RunState {
  // The starting hero is always promoted; everything else starts unupgraded.
  const deck = starterDeck(spirit).map((id, i) => ({ uid: i + 1, id, up: i === 0 }));
  const run: RunState = {
    seed,
    spirit,
    rng: new Rng(seed).state,
    nextUid: deck.length + 1,
    deck,
    gold: 0,
    goldEarned: 0,
    maxHp: TUNING.playerHp,
    floor: 1,
    nodes: [],
    smithPaid: 0,
    troughPaid: 0,
    bonusActions: 0,
    bonusDraw: 0,
    losses: 0,
    screen: "floor",
    bossesMet: [],
  };
  run.nodes = makeFloor(run, 1);
  return run;
}

/** Three distinct events (fixed on floor 1; a hero event forced on floors 1 and 3 of each island) and the floor's fight. */
export function makeFloor(run: RunState, floor: number): FloorNode[] {
  if (floor >= FINAL_FLOOR) return [{ kind: "fight", fightId: FINAL_FIGHT.id, done: false }];
  const rng = new Rng(run.rng);
  const slot = RECRUIT_FLOORS.indexOf(localFloor(floor));
  const heroEvent = slot >= 0 ? HERO_EVENTS[islandFor(floor) - 1][slot] : undefined;
  let kinds: FloorNode["kind"][];
  if (FIXED_FLOORS[floor]) kinds = rng.shuffle([...FIXED_FLOORS[floor]]);
  else {
    kinds = rng.shuffle([...EVENT_POOL]).slice(0, heroEvent ? 2 : 3);
    if (heroEvent) kinds.splice(rng.int(kinds.length + 1), 0, heroEvent);
  }
  const bossId = drawBoss(run, islandFor(floor), rng);
  run.rng = rng.state;
  return [...kinds.map((kind) => ({ kind, done: false })), { kind: "fight", fightId: FLOOR_FIGHTS[floor - 1].id, bossId, done: false }];
}

/** A boss from the island's pool that this run hasn't met yet (the whole pool again once it's used up). */
function drawBoss(run: RunState, island: number, rng: Rng): string {
  const pool = BOSS_POOLS[island - 1];
  run.bossesMet ??= [];
  const fresh = pool.filter((id) => !run.bossesMet.includes(id));
  const id = rng.pick(fresh.length ? fresh : pool);
  run.bossesMet.push(id);
  return id;
}

export const floorCleared = (run: RunState) => run.nodes.every((n) => n.done);

export function openNode(prev: RunState, i: number): RunResult {
  const run = clone(prev);
  const node = run.nodes[i];
  if (!node || (node.done && node.kind === "fight")) return done(prev);
  if (node.kind === "fight") return enterFight(run, i);
  // Events can be left and reopened as often as you like; they keep their offers and what you've done there.
  run.event = node.event ?? openEvent(run, i, node.kind, islandFor(run.floor));
  node.event = undefined;
  node.done = true; // Opening an event is enough; it can be closed without taking anything.
  run.screen = "event";
  return done(run);
}

export function closeEvent(prev: RunState): RunState {
  const run = clone(prev);
  if (run.event) run.nodes[run.event.node].event = run.event;
  run.event = undefined;
  run.screen = "floor";
  return run;
}

export function eventTake(prev: RunState, offer: number): RunState {
  const run = clone(prev);
  return takeOffer(run, offer) ? run : prev;
}

/** Swaps the offers for new ones, once per visit (recruit after the first, hero shops). */
export function eventRefresh(prev: RunState): RunState {
  const run = clone(prev);
  return refreshOffers(run) ? run : prev;
}

/** The golden promotion: promote a hero, or give a promoted one another equipment slot. */
export function eventPromote(prev: RunState, uid: number): RunState {
  const run = clone(prev);
  return goldenPromotion(run, uid) ? run : prev;
}

export function eventBless(prev: RunState, i: number): RunState {
  const run = clone(prev);
  return takeBlessing(run, i) ? run : prev;
}

export function eventUpgrade(prev: RunState, uid: number): RunState {
  const run = clone(prev);
  return upgradeCard(run, uid) ? run : prev;
}

export function eventRemove(prev: RunState, uid: number): RunState {
  const run = clone(prev);
  return removeCard(run, uid) ? run : prev;
}

/** Takes the pre-fight snapshot (deck, gold, HP, RNG), then starts the fight. */
function enterFight(run: RunState, node: number): RunResult {
  run.snapshot = clone({ ...run, snapshot: undefined, fight: undefined });
  run.fightNode = node;
  const n = run.nodes[node];
  const { state, steps } = startFight(run.deck, withBoss(fightDef(n.fightId!), n.bossId), run.rng, {
    maxHp: run.maxHp,
    bonusActions: run.bonusActions,
    bonusDraw: run.bonusDraw,
    purse: run.gold,
    pool: offerPool(run, "standard").map((c) => c.id),
  });
  run.fight = state;
  run.screen = "fight";
  return { run, steps };
}

export function fightPlay(run: RunState, cardUid: number, target: PlayTarget): RunResult {
  const { state, steps } = playCard(run.fight!, cardUid, target);
  return { run: { ...run, fight: state }, steps };
}

/** Answers the fight's pending choice: a hand card to exhaust, or null to skip (Trough Feast). */
export function fightChoose(run: RunState, handUid: number | null): RunResult {
  const { state, steps } = resolveChoice(run.fight!, handUid);
  return { run: { ...run, fight: state }, steps };
}

export function fightEndTurn(run: RunState): RunResult {
  const { state, steps } = endTurn(run.fight!);
  return { run: { ...run, fight: state }, steps };
}

/** After a win: bank the gold, keep the fight's RNG, and mark the node done. */
export function collectWin(prev: RunState): RunState {
  const run = clone(prev);
  const f = run.fight!;
  if (f.status !== "won") return prev;
  run.gold += f.gold;
  run.goldEarned += Math.max(0, f.gold);
  const reward = bossReward(run.floor);
  if (reward) {
    run.bonusActions += reward.actions;
    run.bonusDraw += reward.draw;
  }
  run.rng = f.rng;
  // Permanent gains (Sprouting Calf) stay with the hero card for the rest of the run.
  for (const [uid, hp] of Object.entries(f.permanent)) {
    const card = run.deck.find((c) => c.uid === Number(uid));
    if (card) card.bonusHp = (card.bonusHp ?? 0) + hp;
  }
  run.nodes[run.fightNode!].done = true;
  run.fight = undefined;
  run.snapshot = undefined;
  run.fightNode = undefined;
  run.screen = run.floor >= FINAL_FLOOR ? "end" : "floor";
  return run;
}

/** The island reward for beating this floor's boss: extra actions or draws per turn for the rest of the run. */
export const bossReward = (floor: number) => TUNING.bossRewards[floor];

/**
 * After a loss, or when you give up on a fight: restore the run exactly as it was before the fight, count the loss,
 * and go back to the floor. The fight is still there to try again.
 */
export function leaveLostFight(prev: RunState): RunState {
  if (!prev.snapshot) return prev;
  const run = clone(prev.snapshot);
  run.losses = prev.losses + 1;
  run.screen = "floor";
  return run;
}

export function nextFloor(prev: RunState): RunState {
  if (!floorCleared(prev)) return prev;
  const run = clone(prev);
  run.floor++;
  run.nodes = makeFloor(run, run.floor);
  run.screen = "floor";
  return run;
}

// ---------- gear (out of combat) ----------

/** Equipment points a hero card can wear: 1, or 2 when promoted, plus any from the golden promotion. */
export const heroSlots = (hero: CardInst) => (level(hero).hero?.slots ?? 0) + (hero.slots ?? 0);
export const gearOn = (run: RunState, heroUid: number) => run.deck.filter((c) => c.on === heroUid);
/** Each piece costs its card cost in points. */
export const pointsUsed = (run: RunState, heroUid: number) => gearOn(run, heroUid).reduce((n, g) => n + level(g).cost, 0);

export function canWear(run: RunState, gearUid: number, heroUid: number): boolean {
  const gear = run.deck.find((c) => c.uid === gearUid);
  const hero = run.deck.find((c) => c.uid === heroUid);
  if (run.fight || !gear || !hero || !isEquipment(gear) || !isHero(hero) || gear.on === heroUid) return false;
  return pointsUsed(run, heroUid) + level(gear).cost <= heroSlots(hero);
}

/** Puts gear on a hero (moving it off another hero if needed). */
export function wearGear(prev: RunState, gearUid: number, heroUid: number): RunState {
  if (!canWear(prev, gearUid, heroUid)) return prev;
  const run = clone(prev);
  run.deck.find((c) => c.uid === gearUid)!.on = heroUid;
  return run;
}

export function takeOffGear(prev: RunState, gearUid: number): RunState {
  if (prev.fight) return prev;
  const run = clone(prev);
  const gear = run.deck.find((c) => c.uid === gearUid);
  if (gear) gear.on = undefined;
  return run;
}

// ---------- debug ----------

export function debugAddGold(prev: RunState, n: number): RunState {
  return { ...prev, gold: prev.gold + n };
}

export function debugAddCard(prev: RunState, id: string, up: boolean): RunState {
  const run = clone(prev);
  const card = { uid: run.nextUid++, id, up };
  // A duplicate hero promotes the one in the deck; only a card that's really new also goes to hand.
  if (gainCard(run, card) === card && run.fight) run.fight = addToHand(run.fight, { ...card });
  return run;
}

export function debugSetHp(prev: RunState, hp: number): RunState {
  const run = clone(prev);
  if (run.fight) run.fight.playerHp = Math.max(1, hp);
  else run.maxHp = Math.max(1, hp);
  return run;
}

export function debugWin(run: RunState): RunResult {
  if (!run.fight) return done(run);
  const { state, steps } = forceWin(run.fight);
  return { run: { ...run, fight: state }, steps };
}

export function debugJump(prev: RunState, floor: number): RunState {
  const run = clone(prev);
  run.floor = Math.max(1, Math.min(FINAL_FLOOR, floor));
  // Jumping past an island boss gives its reward, as beating it would have.
  const passed = Object.entries(TUNING.bossRewards).filter(([f]) => Number(f) < run.floor);
  run.bonusActions = passed.reduce((n, [, r]) => n + r.actions, 0);
  run.bonusDraw = passed.reduce((n, [, r]) => n + r.draw, 0);
  run.nodes = makeFloor(run, run.floor);
  run.fight = run.snapshot = run.event = run.fightNode = undefined;
  run.screen = "floor";
  return run;
}
