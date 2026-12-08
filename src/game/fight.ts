import { enemyDef } from "../data/enemies";
import { TUNING } from "../data/tuning";
import { cardName, isEquipment, isHero, level } from "./cards";
import { discardHand, drawCards, drawOpeningHand, shuffleDeck } from "./deck";
import { Rng } from "./rng";
import type { Ability, CardInst, Effect, FightDef, FightEvent, FightState, FightView, Phase, PlayTarget, Step, Unit } from "./types";

// The fight rules. Every action clones the state, mutates the clone and returns it with the steps
// that happened, each carrying a view of the fight right after it, for the presentation to play back.

export interface Result {
  state: FightState;
  steps: Step[];
}

class Ctx {
  steps: Step[] = [];
  phase: Phase = "player";
  constructor(public s: FightState) {}
  emit(ev: FightEvent) {
    this.steps.push({ ev, phase: this.phase, view: view(this.s) });
  }
}

const over = (s: FightState) => s.status !== "player";
const islandIdx = (s: FightState) => s.island - 1;

export function view(s: FightState): FightView {
  const copy = (u: Unit): Unit => ({ ...u, equipment: [...u.equipment] });
  return {
    heroes: s.heroes.map(copy),
    enemies: s.enemies.map(copy),
    hand: [...s.hand],
    counts: { draw: s.draw.length, discard: s.discard.length, exhaust: s.exhaust.length, limbo: s.limbo.length },
    actions: s.actions,
    playerHp: s.playerHp,
    maxHp: s.maxHp,
    gold: s.gold,
    round: s.round,
    status: s.status,
  };
}

// ---------- setup ----------

export function goblinRound(bossRound: number): number {
  return Math.max(1, Math.round(bossRound * TUNING.goblin.arriveAt));
}

export function startFight(deck: CardInst[], def: FightDef, rngState: number, maxHp: number = TUNING.playerHp): Result {
  const rng = new Rng(rngState);
  const bossRound = Math.max(...def.script.filter((a) => enemyDef(a.enemyId).boss).map((a) => a.round));
  const script = [...def.script];
  if (def.goblin) script.push({ round: goblinRound(bossRound), enemyId: "goblin" });
  const i = def.island - 1;
  const s: FightState = {
    fightId: def.id,
    name: def.name,
    island: def.island,
    round: 1,
    status: "player",
    rng: 0,
    nextUid: 1,
    draw: shuffleDeck(deck.filter((c) => c.on === undefined), rng),
    hand: [],
    worn: deck.filter((c) => c.on !== undefined).map((c) => ({ ...c })),
    limbo: [],
    discard: [],
    exhaust: [],
    actions: 0,
    heroes: [],
    enemies: [],
    playerHp: maxHp,
    maxHp,
    script,
    atkScale: TUNING.islandAttack[i] * def.scale,
    hpScale: TUNING.islandHp[i] * def.scale,
    bossRound,
    gold: 0,
    goblinGold: 0,
  };
  s.rng = rng.state;
  const ctx = new Ctx(s);
  beginRound(ctx, true);
  return { state: s, steps: ctx.steps };
}

function makeEnemy(s: FightState, id: string): Unit {
  const def = enemyDef(id);
  return {
    uid: s.nextUid++,
    side: "enemy",
    id,
    name: def.name,
    attack: def.attack > 0 ? Math.max(1, Math.round(def.attack * s.atkScale)) : 0,
    hp: Math.max(1, Math.round(def.hp * s.hpScale)),
    maxHp: Math.max(1, Math.round(def.hp * s.hpScale)),
    shield: 0,
    attacks: def.attacks ?? 1,
    slots: 0,
    equipment: [],
    abilities: [],
    counter: 0,
    boss: def.boss,
    goblin: def.goblin,
    goblinDamage: def.goblin ? 0 : undefined,
  };
}

function makeHero(s: FightState, card: CardInst): Unit {
  const h = level(card).hero!;
  const gear = s.worn.filter((g) => g.on === card.uid);
  const bonus = gear.flatMap((g) => level(g).effects ?? []).reduce((b, e) => (e.k === "equip" ? { atk: b.atk + e.atk, hp: b.hp + e.hp } : b), { atk: 0, hp: 0 });
  return {
    uid: s.nextUid++,
    side: "hero",
    id: card.id,
    name: cardName(card),
    attack: h.attack + bonus.atk,
    hp: h.hp + bonus.hp,
    maxHp: h.hp + bonus.hp,
    shield: 0,
    attacks: h.attacks ?? 1,
    card,
    slots: h.slots,
    equipment: gear,
    abilities: h.abilities ?? [],
    counter: 0,
  };
}

// ---------- round flow ----------

/** Steps 1–3 of a round: arrivals, Growth, then draw and refill actions for the player turn. */
function beginRound(ctx: Ctx, opening = false) {
  const s = ctx.s;
  ctx.phase = "start";
  ctx.emit({ t: "phase", phase: "start", round: s.round });
  for (const a of s.script.filter((a) => a.round === s.round)) {
    const unit = makeEnemy(s, a.enemyId);
    s.enemies.push(unit);
    if (unit.boss) s.bossArrivedRound = s.round;
    ctx.emit({ t: "arrive", uid: unit.uid });
  }
  for (const hero of [...s.heroes]) {
    for (const ab of hero.abilities) if (ab.trigger.k === "growth" && s.heroes.includes(hero)) applyAbility(ctx, hero, ab);
  }
  if (opening) drawOpeningHand(s, TUNING.drawPerTurn);
  else drawCards(s, TUNING.drawPerTurn);
  s.actions = TUNING.actionsPerTurn;
  ctx.phase = "player";
  ctx.emit({ t: "draw", n: s.hand.length });
}

/** Steps 4–5: the hero phase, then the enemy phase. Stops as soon as the fight is decided. */
function battle(ctx: Ctx) {
  const s = ctx.s;
  if (s.heroes.length && s.enemies.length) {
    ctx.phase = "hero";
    ctx.emit({ t: "phase", phase: "hero", round: s.round });
    for (const hero of [...s.heroes]) {
      if (over(s)) return;
      if (s.heroes.includes(hero)) heroAttack(ctx, hero);
    }
  }
  if (over(s)) return;
  if (s.enemies.some((e) => e.attack > 0 && !e.goblin)) {
    ctx.phase = "enemy";
    ctx.emit({ t: "phase", phase: "enemy", round: s.round });
    for (const enemy of [...s.enemies]) {
      if (over(s)) return;
      if (s.enemies.includes(enemy)) enemyAttack(ctx, enemy);
    }
  }
}

/** Step 6, then the next round begins. */
function cleanup(ctx: Ctx) {
  const s = ctx.s;
  ctx.phase = "end";
  const goblins = s.enemies.filter((e) => e.goblin);
  if (goblins.length) {
    ctx.emit({ t: "leave", uids: goblins.map((g) => g.uid) });
    s.enemies = s.enemies.filter((e) => !e.goblin);
  }
  for (const u of [...s.heroes, ...s.enemies]) u.shield = 0;
  s.round++;
  if (s.round > TUNING.roundCap) return lose(ctx, "cap");
  beginRound(ctx);
}

export function endTurn(state: FightState): Result {
  const s = structuredClone(state);
  const ctx = new Ctx(s);
  if (over(s)) return { state: s, steps: [] };
  discardHand(s);
  battle(ctx);
  if (!over(s)) cleanup(ctx);
  return { state: s, steps: ctx.steps };
}

// ---------- attacks and damage ----------

function heroAttack(ctx: Ctx, hero: Unit) {
  const s = ctx.s;
  for (let i = 0; i < hero.attacks; i++) {
    if (over(s) || !s.heroes.includes(hero)) return;
    const target = s.enemies[0];
    if (!target) return;
    ctx.emit({ t: "attack", from: hero.uid, to: target.uid });
    // "When attacking" lands before the damage, so it counts toward this hit.
    for (const ab of hero.abilities) if (ab.trigger.k === "onAttack") applyAbility(ctx, hero, ab);
    damageUnit(ctx, target, hero.attack);
  }
}

function enemyAttack(ctx: Ctx, enemy: Unit) {
  const s = ctx.s;
  if (enemy.goblin || enemy.attack <= 0) return;
  for (let i = 0; i < enemy.attacks; i++) {
    if (over(s) || !s.enemies.includes(enemy)) return;
    const target = s.heroes[0];
    if (target) {
      ctx.emit({ t: "attack", from: enemy.uid, to: target.uid });
      damageUnit(ctx, target, enemy.attack);
    } else {
      ctx.emit({ t: "attack", from: enemy.uid, to: "player" });
      s.playerHp = Math.max(0, s.playerHp - enemy.attack);
      ctx.emit({ t: "playerHit", amount: enemy.attack });
      if (s.playerHp <= 0) lose(ctx, "hp");
    }
  }
}

function damageUnit(ctx: Ctx, u: Unit, amount: number) {
  const s = ctx.s;
  const blocked = Math.min(u.shield, amount);
  u.shield -= blocked;
  const through = amount - blocked;
  const taken = Math.min(u.hp, through);
  u.hp -= taken;
  ctx.emit({ t: "hit", uid: u.uid, amount: through, blocked });
  if (u.goblin && taken > 0) {
    const chunk = TUNING.goblin.chunk;
    const before = Math.floor(u.goblinDamage! / chunk);
    u.goblinDamage! += taken;
    const chunks = Math.floor(u.goblinDamage! / chunk) - before;
    if (chunks > 0) addGold(ctx, chunks * TUNING.goblin.goldPerChunk[islandIdx(s)], "Goblin", u.uid);
  }
  if (u.hp <= 0) kill(ctx, u);
}

function addGold(ctx: Ctx, amount: number, label: string, uid?: number) {
  ctx.s.gold += amount;
  if (label === "Goblin") ctx.s.goblinGold += amount;
  ctx.emit({ t: "gold", amount, uid, label });
}

function kill(ctx: Ctx, u: Unit) {
  const s = ctx.s;
  ctx.emit({ t: "death", uid: u.uid });
  if (u.side === "hero") {
    s.heroes = s.heroes.filter((h) => h !== u);
    s.exhaust.push(u.card!);
    s.discard.push(...u.equipment.filter((c) => c.on === undefined));
  } else {
    s.enemies = s.enemies.filter((e) => e !== u);
    if (u.goblin) addGold(ctx, TUNING.goblin.killBonus[islandIdx(s)], "Goblin", u.uid);
    if (u.boss) win(ctx);
  }
}

function win(ctx: Ctx) {
  const s = ctx.s;
  if (over(s)) return;
  s.status = "won";
  if (s.enemies.length) {
    ctx.emit({ t: "leave", uids: s.enemies.map((e) => e.uid) });
    s.enemies = [];
  }
  const i = islandIdx(s);
  const bossRounds = s.round - (s.bossArrivedRound ?? s.round);
  const base = TUNING.fightGold[i];
  const speed = Math.max(0, TUNING.speedBonus[i] - TUNING.speedStep[i] * bossRounds);
  s.rewards = { base, speed, bossRounds, goblin: s.goblinGold };
  ctx.emit({ t: "win" });
  addGold(ctx, base, "Victory");
  if (speed > 0) addGold(ctx, speed, "Boss speed bonus");
}

function lose(ctx: Ctx, reason: "hp" | "cap") {
  ctx.s.status = "lost";
  ctx.s.lostReason = reason;
  ctx.emit({ t: "lose" });
}

function abilityTargets(s: FightState, hero: Unit, ab: Ability): Unit[] {
  const i = s.heroes.indexOf(hero);
  if (ab.scope === "self") return [hero];
  if (ab.scope === "selfAndAdjacent") return [s.heroes[i - 1], hero, s.heroes[i + 1]].filter(Boolean);
  return [...s.heroes];
}

function applyAbility(ctx: Ctx, hero: Unit, ab: Ability) {
  const targets = abilityTargets(ctx.s, hero, ab);
  if (ab.effect.k === "buff") buff(ctx, targets, ab.effect.atk, ab.effect.hp);
  else addShield(ctx, targets, ab.effect.n);
}

function buff(ctx: Ctx, units: Unit[], atk: number, hp: number) {
  for (const u of units) {
    u.attack += atk;
    u.hp += hp;
    u.maxHp += hp;
  }
  ctx.emit({ t: "buff", uids: units.map((u) => u.uid), atk, hp });
}

function addShield(ctx: Ctx, units: Unit[], n: number) {
  for (const u of units) u.shield += n;
  ctx.emit({ t: "shield", uids: units.map((u) => u.uid), n });
}

// ---------- playing cards ----------

export function canAfford(s: FightState, card: CardInst): boolean {
  const lv = level(card);
  return !lv.unplayable && lv.cost <= s.actions;
}

/** Every place the card can be dropped right now. Empty if it can't be played. */
export function validTargets(s: FightState, card: CardInst): PlayTarget[] {
  if (over(s) || !canAfford(s, card)) return [];
  if (isHero(card)) {
    if (s.heroes.length < TUNING.maxHeroes) return Array.from({ length: s.heroes.length + 1 }, (_, index) => ({ k: "gap", index }));
    return s.heroes.map((h) => ({ k: "replace", uid: h.uid }));
  }
  // Slots only limit what's worn out of combat; in a fight a hero takes any amount.
  if (isEquipment(card)) return s.heroes.map((h) => ({ k: "unit", uid: h.uid }));
  const unit = (u: Unit): PlayTarget => ({ k: "unit", uid: u.uid });
  switch (level(card).target ?? "none") {
    case "none":
      return [{ k: "none" }];
    case "enemy":
      return s.enemies.map(unit);
    case "ally":
      return s.heroes.map(unit);
    case "any":
      return [...s.enemies, ...s.heroes].map(unit);
  }
}

const sameTarget = (a: PlayTarget, b: PlayTarget) =>
  a.k === b.k && (a.k === "none" || (a.k === "gap" ? a.index === (b as { index: number }).index : a.uid === (b as { uid: number }).uid));

export const isValidTarget = (s: FightState, card: CardInst, target: PlayTarget) => validTargets(s, card).some((t) => sameTarget(t, target));

export function playCard(state: FightState, cardUid: number, target: PlayTarget): Result {
  const s = structuredClone(state);
  const ctx = new Ctx(s);
  const idx = s.hand.findIndex((c) => c.uid === cardUid);
  if (idx < 0) throw new Error("Card not in hand");
  const card = s.hand[idx];
  if (!isValidTarget(s, card, target)) throw new Error(`Can't play ${card.id} there`);
  const lv = level(card);
  s.hand.splice(idx, 1);
  s.actions -= lv.cost;
  const onBoard = [...s.heroes];
  ctx.emit({ t: "play", card });

  let unit: Unit | undefined;
  if (target.k === "unit") unit = [...s.heroes, ...s.enemies].find((u) => u.uid === target.uid);

  if (isHero(card)) placeHero(ctx, card, target);
  else if (isEquipment(card)) unit!.equipment.push(card);
  else (lv.exhaust ? s.exhaust : s.limbo).push(card);

  for (const e of lv.effects ?? []) {
    if (over(s)) break;
    applyEffect(ctx, e, unit);
  }

  // "Every N cards played" counts for heroes that were already on the board.
  for (const hero of onBoard) {
    if (over(s) || !s.heroes.includes(hero)) continue;
    hero.counter++;
    for (const ab of hero.abilities) if (ab.trigger.k === "everyNCards" && hero.counter % ab.trigger.n === 0) applyAbility(ctx, hero, ab);
  }
  return { state: s, steps: ctx.steps };
}

function placeHero(ctx: Ctx, card: CardInst, target: PlayTarget) {
  const s = ctx.s;
  const unit = makeHero(s, card);
  if (target.k === "gap") {
    s.heroes.splice(target.index, 0, unit);
  } else if (target.k === "replace") {
    const i = s.heroes.findIndex((h) => h.uid === target.uid);
    const old = s.heroes[i];
    ctx.emit({ t: "leave", uids: [old.uid] });
    s.exhaust.push(old.card!);
    // Gear added in the fight goes to discard; worn gear leaves with its hero.
    s.discard.push(...old.equipment.filter((c) => c.on === undefined));
    s.heroes[i] = unit;
  }
  ctx.emit({ t: "arrive", uid: unit.uid });
}

function applyEffect(ctx: Ctx, e: Effect, unit: Unit | undefined) {
  const s = ctx.s;
  const alive = unit && (s.heroes.includes(unit) || s.enemies.includes(unit));
  switch (e.k) {
    case "damage":
      if (alive) damageUnit(ctx, unit, e.n);
      break;
    case "shield":
      if (alive) addShield(ctx, [unit], e.n);
      break;
    case "buff":
    case "equip":
      if (alive) buff(ctx, [unit], e.atk, e.hp);
      break;
    case "attackNow":
      if (alive && unit.side === "hero") heroAttack(ctx, unit);
      else if (alive) enemyAttack(ctx, unit);
      break;
    case "draw":
      ctx.emit({ t: "draw", n: drawCards(s, e.n) });
      break;
    case "gainAction":
      s.actions += e.n;
      break;
  }
}

// ---------- preview and info ----------

export interface Preview {
  /** HP each unit will lose in the coming battle phase. */
  damage: Record<number, number>;
  dies: Record<number, boolean>;
  player: number;
}

/** Runs the hero and enemy phases on a copy of the state, so it's exact while the battle is deterministic. */
export function previewBattle(state: FightState): Preview {
  const p: Preview = { damage: {}, dies: {}, player: 0 };
  if (over(state)) return p;
  const ctx = new Ctx(structuredClone(state));
  battle(ctx);
  for (const { ev } of ctx.steps) {
    if (ev.t === "hit") p.damage[ev.uid] = (p.damage[ev.uid] ?? 0) + ev.amount;
    else if (ev.t === "death") p.dies[ev.uid] = true;
    else if (ev.t === "playerHit") p.player += ev.amount;
  }
  return p;
}

export const bossHere = (s: FightState) => s.enemies.some((e) => e.boss);
export const nextArrivals = (s: FightState) => s.script.filter((a) => a.round === s.round + 1).map((a) => a.enemyId);

/** Debug: the boss dies now. */
export function forceWin(state: FightState): Result {
  const s = structuredClone(state);
  const ctx = new Ctx(s);
  if (over(s)) return { state: s, steps: [] };
  s.bossArrivedRound ??= s.round;
  const boss = s.enemies.find((e) => e.boss);
  if (boss) damageUnit(ctx, boss, boss.hp + boss.shield);
  else win(ctx);
  return { state: s, steps: ctx.steps };
}

/** Debug: add a card to the hand. */
export function addToHand(state: FightState, card: CardInst): FightState {
  const s = structuredClone(state);
  s.hand.push(card);
  return s;
}
