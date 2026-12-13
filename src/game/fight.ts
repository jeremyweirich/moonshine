import { cardDef } from "../data/cards";
import { enemyDef } from "../data/enemies";
import { TUNING } from "../data/tuning";
import { abilityName, cardCost, cardName, isEquipment, isHero, level } from "./cards";
import * as boss from "./bosses";
import { discardHand, drawCards, drawOpeningHand, fightDeck } from "./deck";
import { Rng } from "./rng";
import type { Ability, CardInst, Effect, FightDef, FightEvent, FightState, FightView, Phase, PlayTarget, Step, Unit } from "./types";

// The fight rules. Every action clones the state, mutates the clone and returns it with the steps
// that happened, each carrying a view of the fight right after it, for the presentation to play back.

export interface Result {
  state: FightState;
  steps: Step[];
}

export class Ctx {
  steps: Step[] = [];
  phase: Phase = "player";
  /** Units whose Dawn effects are resolving right now. They can't be triggered again until done, so retriggers can't loop. */
  dawning = new Set<number>();
  constructor(public s: FightState) {}
  emit(ev: FightEvent) {
    this.steps.push({ ev, phase: this.phase, view: view(this.s) });
  }
}

export const over = (s: FightState) => s.status !== "player";

/** Who a hit came from, for bosses that care (The Bronze Mirror, The Turning Wyrm). Poison and boss effects have none. */
export interface DamageSource {
  unit?: Unit;
  card?: CardInst;
}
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
    watchers: s.watchers.map((w) => ({ ...w })),
    duskDawn: s.duskDawn,
    echo: s.echo,
  };
}

// ---------- setup ----------

export function goblinRound(bossRound: number): number {
  return Math.max(1, Math.round(bossRound * TUNING.goblin.arriveAt));
}

export interface FightOptions {
  maxHp?: number;
  /** Extra actions and draws per turn (island rewards). */
  bonusActions?: number;
  bonusDraw?: number;
  /** Gold outside the fight (The Magpie steals from it). */
  purse?: number;
  /** Card ids of the spirit's pools (The Prankster hands them out). */
  pool?: string[];
}

export function startFight(deck: CardInst[], def: FightDef, rngState: number, opts: FightOptions = {}): Result {
  const maxHp = opts.maxHp ?? TUNING.playerHp;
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
    draw: fightDeck(deck.filter((c) => c.on === undefined), rng, TUNING.drawPerTurn + (opts.bonusDraw ?? 0)),
    hand: [],
    worn: deck.filter((c) => c.on !== undefined).map((c) => ({ ...c })),
    limbo: [],
    discard: [],
    exhaust: [],
    actions: 0,
    actionsPerTurn: TUNING.actionsPerTurn + (opts.bonusActions ?? 0),
    drawPerTurn: TUNING.drawPerTurn + (opts.bonusDraw ?? 0),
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
    dawnThisTurn: 0,
    duskDawn: false,
    watchers: [],
    uniquePlayed: [],
    echo: 0,
    purse: opts.purse ?? 0,
    pool: opts.pool ?? [],
  };
  s.rng = rng.state;
  boss.fightStart(s);
  const ctx = new Ctx(s);
  beginRound(ctx, true);
  return { state: s, steps: ctx.steps };
}

export function makeEnemy(s: FightState, id: string): Unit {
  const def = enemyDef(id);
  const hp = Math.max(1, Math.round(def.hp * s.hpScale * (def.goblin ? 1 : TUNING.enemyHp)));
  return {
    uid: s.nextUid++,
    side: "enemy",
    id,
    name: def.name,
    attack: def.attack > 0 ? Math.max(1, Math.round(def.attack * s.atkScale)) : 0,
    hp,
    maxHp: hp,
    shield: 0,
    ward: 0,
    chill: 0,
    poison: 0,
    attacks: def.attacks ?? 1,
    slots: 0,
    equipment: [],
    abilities: [],
    counter: 0,
    attacked: false,
    boss: def.boss,
    goblin: def.goblin,
    goblinDamage: def.goblin ? 0 : undefined,
  };
}

function makeHero(s: FightState, card: CardInst): Unit {
  const h = level(card).hero!;
  const gear = s.worn.filter((g) => g.on === card.uid);
  const gearEffects = gear.flatMap((g) => level(g).effects ?? []);
  const bonus = gearEffects.reduce((b, e) => (e.k === "equip" ? { atk: b.atk + e.atk, hp: b.hp + e.hp } : b), { atk: 0, hp: 0 });
  const granted = gearEffects.flatMap((e) => (e.k === "grant" ? [e.ability] : []));
  return {
    uid: s.nextUid++,
    side: "hero",
    id: card.id,
    name: cardName(card),
    attack: h.attack + bonus.atk,
    hp: h.hp + bonus.hp,
    maxHp: h.hp + bonus.hp,
    shield: 0,
    ward: 0,
    chill: 0,
    poison: 0,
    attacks: h.attacks ?? 1,
    card,
    slots: h.slots,
    equipment: gear,
    abilities: [...(h.abilities ?? []), ...granted],
    counter: 0,
    attacked: false,
  };
}

// ---------- round flow ----------

/** Steps 1–3 of a round: arrivals, Dawn, then draw and refill actions for the player turn. */
function beginRound(ctx: Ctx, opening = false) {
  const s = ctx.s;
  ctx.phase = "start";
  ctx.emit({ t: "phase", phase: "start", round: s.round });
  for (const a of s.script.filter((a) => a.round === s.round)) {
    const unit = makeEnemy(s, a.enemyId);
    s.enemies.push(unit);
    if (unit.boss) s.bossArrivedRound = s.round;
    ctx.emit({ t: "arrive", uid: unit.uid });
    boss.onArrive(ctx, unit);
  }
  boss.roundStart(ctx);
  if (over(s)) return;
  s.dawnThisTurn = 0;
  for (const u of [...s.heroes, ...s.enemies]) u.attacked = false;
  if (!boss.dawnBlocked(s)) for (const hero of [...s.heroes]) triggerDawn(ctx, hero, boss.dawnTimes(s));
  boss.enemyDawn(ctx);
  if (over(s)) return;
  const n = Math.max(0, s.drawPerTurn - boss.drawPenalty(s));
  if (opening) drawOpeningHand(s, n);
  else drawCards(s, n);
  s.actions = s.actionsPerTurn;
  ctx.phase = "player";
  ctx.emit({ t: "draw", n: s.hand.length });
  boss.playerTurnStart(ctx);
}

/** Step 4, Dusk: with Second Sunrise in play, every hero's Dawn effects trigger, left to right. Some bosses act here too. */
function dusk(ctx: Ctx) {
  const s = ctx.s;
  if (over(s)) return;
  const heroes = s.duskDawn && s.heroes.some((h) => dawnAbilities(h).length);
  if (!heroes && !boss.duskNeeded(s)) return;
  ctx.phase = "dusk";
  ctx.emit({ t: "phase", phase: "dusk", round: s.round });
  if (heroes) for (const hero of [...s.heroes]) triggerDawn(ctx, hero, boss.dawnTimes(s));
  if (!over(s)) boss.bossDusk(ctx);
}

/** Steps 5–6: the hero phase, then the enemy phase, then Poison and the end-of-enemy-phase bosses. Stops as soon as the fight is decided. */
function battle(ctx: Ctx) {
  fightPhases(ctx);
  if (!over(ctx.s)) poisonTick(ctx);
  if (!over(ctx.s)) boss.endEnemyPhase(ctx);
}

/** At the end of the enemy phase, each poisoned unit loses its Poison in HP (past Ward and Shield), then Poison drops by 1. */
function poisonTick(ctx: Ctx) {
  const s = ctx.s;
  for (const u of [...s.enemies, ...s.heroes]) {
    if (over(s)) return;
    if (u.poison <= 0 || !(s.enemies.includes(u) || s.heroes.includes(u))) continue;
    const n = u.poison;
    u.poison--;
    loseHp(ctx, u, n, 0);
  }
}

function enemyPhase(ctx: Ctx) {
  const s = ctx.s;
  if (over(s) || !s.enemies.some((e) => e.attack > 0 && !e.goblin)) return;
  ctx.phase = "enemy";
  ctx.emit({ t: "phase", phase: "enemy", round: s.round });
  for (const enemy of [...s.enemies]) {
    if (over(s)) return;
    if (s.enemies.includes(enemy)) enemyAttack(ctx, enemy);
  }
}

/** The hero phase, then the enemy phase. With Haste (the Thunder Drums), the enemies go first. */
function fightPhases(ctx: Ctx) {
  const s = ctx.s;
  const haste = boss.hasted(s);
  if (haste) enemyPhase(ctx);
  if (over(s)) return;
  if (s.heroes.length && s.enemies.length) {
    ctx.phase = "hero";
    ctx.emit({ t: "phase", phase: "hero", round: s.round });
    for (const hero of [...s.heroes]) {
      if (over(s)) return;
      if (s.heroes.includes(hero)) heroAttack(ctx, hero);
    }
  }
  if (!haste) enemyPhase(ctx);
}

/** Step 7, then the next round begins. */
function cleanup(ctx: Ctx) {
  const s = ctx.s;
  ctx.phase = "end";
  const goblins = s.enemies.filter((e) => e.goblin);
  if (goblins.length) {
    ctx.emit({ t: "leave", uids: goblins.map((g) => g.uid) });
    s.enemies = s.enemies.filter((e) => !e.goblin);
  }
  // Shield expires; Chill halves; Ward lasts until it breaks.
  for (const u of [...s.heroes, ...s.enemies]) {
    u.shield = 0;
    u.chill = Math.floor(u.chill / 2);
  }
  boss.bossCleanup(ctx);
  if (over(s)) return;
  s.round++;
  if (s.round > TUNING.roundCap) return lose(ctx, "cap");
  beginRound(ctx);
}

export function endTurn(state: FightState): Result {
  const s = structuredClone(state);
  const ctx = new Ctx(s);
  if (over(s)) return { state: s, steps: [] };
  boss.endPlayerTurn(ctx);
  discardHand(s);
  dusk(ctx);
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
    hero.attacked = true;
    // "When attacking" lands before the damage, so it counts toward this hit.
    for (const ab of hero.abilities) if (ab.trigger.k === "onAttack" && !over(s)) applyAbility(ctx, hero, ab);
    if (over(s) || !s.heroes.includes(hero)) return;
    // The target may have died to a "when attacking" effect; the hit goes to whoever is in front now.
    const now = s.enemies.includes(target) ? target : s.enemies[0];
    if (now) damageUnit(ctx, now, power(hero, s), { unit: hero });
  }
}

/** Attack after Chill (doubled in the Fickle Sky's rain). Chill at or above attack means Frozen: it deals nothing. */
export const power = (u: Unit, s?: FightState) => Math.max(0, u.attack - u.chill * (s ? boss.chillFactor(s) : 1));

function enemyAttack(ctx: Ctx, enemy: Unit) {
  const s = ctx.s;
  if (enemy.goblin) return;
  if (!boss.beforeEnemyAttack(ctx, enemy) || enemy.attack <= 0) return;
  if (power(enemy, s) <= 0) {
    ctx.emit({ t: "gain", uid: enemy.uid, text: "Frozen" });
    return;
  }
  for (let i = 0; i < enemy.attacks; i++) {
    if (over(s) || !s.enemies.includes(enemy)) return;
    const target = boss.enemyTarget(s, enemy);
    const dmg = power(enemy, s);
    if (target) {
      ctx.emit({ t: "attack", from: enemy.uid, to: target.uid });
      damageUnit(ctx, target, dmg, { unit: enemy });
    } else {
      ctx.emit({ t: "attack", from: enemy.uid, to: "player" });
      s.playerHp = Math.max(0, s.playerHp - dmg);
      ctx.emit({ t: "playerHit", amount: dmg });
      if (s.playerHp <= 0) lose(ctx, "hp");
    }
    if (!over(s)) boss.onEnemyHit(ctx, enemy);
  }
}

/** The ally whose Yoke shares this hero's damage (Ox, standing to its right), if any. */
function sharerOf(s: FightState, u: Unit): Unit | undefined {
  if (u.side !== "hero") return undefined;
  return s.heroes.find((h) => h !== u && h.abilities.some((a) => a.effect.k === "shareDamage" && abilityTargets(s, h, a).includes(u)));
}

/**
 * A hit: Ward negates it whole (one stack), else a Yoke sharer takes half (rounded down) as its own hit,
 * then Shield absorbs point for point, then HP. `shared`: this hit is already a shared half, so it isn't shared again.
 */
export function damageUnit(ctx: Ctx, u: Unit, amount: number, src?: DamageSource, shared = false) {
  const s = ctx.s;
  amount = boss.modifyHit(ctx, u, amount, src);
  if (u.ward > 0 && amount > 0) {
    u.ward--;
    ctx.emit({ t: "hit", uid: u.uid, amount: 0, blocked: 0, warded: true });
    return;
  }
  const sharer = shared ? undefined : sharerOf(s, u);
  const half = sharer ? Math.floor(amount / 2) : 0;
  amount -= half;
  const blocked = Math.min(u.shield, amount);
  u.shield -= blocked;
  loseHp(ctx, u, amount - blocked, blocked, src);
  if (sharer && half > 0 && !over(s) && s.heroes.includes(sharer)) damageUnit(ctx, sharer, half, undefined, true);
}

/** HP loss that got past Ward and Shield (or ignores them, like Poison). */
function loseHp(ctx: Ctx, u: Unit, through: number, blocked: number, src?: DamageSource) {
  const s = ctx.s;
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
  if (!over(s)) boss.afterHit(ctx, u, taken, src);
}

function addGold(ctx: Ctx, amount: number, label: string, uid?: number) {
  ctx.s.gold += amount;
  if (label === "Goblin") ctx.s.goblinGold += amount;
  ctx.emit({ t: "gold", amount, uid, label });
}

export function kill(ctx: Ctx, u: Unit) {
  const s = ctx.s;
  ctx.emit({ t: "death", uid: u.uid });
  if (u.side === "hero") {
    s.heroes = s.heroes.filter((h) => h !== u);
    s.exhaust.push(u.card!);
    s.discard.push(...u.equipment.filter((c) => c.on === undefined));
  } else {
    s.enemies = s.enemies.filter((e) => e !== u);
    if (u.goblin) addGold(ctx, TUNING.goblin.killBonus[islandIdx(s)], "Goblin", u.uid);
    boss.onEnemyDeath(ctx, u);
    // Won when the last boss falls (The Parted Lovers are two).
    if (u.boss && !s.enemies.some((e) => e.boss)) win(ctx);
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

export function lose(ctx: Ctx, reason: "hp" | "cap") {
  ctx.s.status = "lost";
  ctx.s.lostReason = reason;
  ctx.emit({ t: "lose" });
}

/** The weakest enemy: lowest HP, leftmost on a tie. */
const weakestEnemy = (s: FightState) => s.enemies.reduce<Unit | undefined>((best, e) => (!best || e.hp < best.hp ? e : best), undefined);

function abilityTargets(s: FightState, hero: Unit, ab: Ability): Unit[] {
  const i = s.heroes.indexOf(hero);
  switch (ab.scope) {
    case "self":
      return [hero];
    case "selfAndAdjacent":
      return [s.heroes[i - 1], hero, s.heroes[i + 1]].filter(Boolean);
    case "left":
      return [s.heroes[i - 1]].filter(Boolean);
    case "adjacent":
      return [s.heroes[i - 1], s.heroes[i + 1]].filter(Boolean);
    case "allAllies":
      return [...s.heroes];
    case "weakestEnemy":
      return [weakestEnemy(s)].filter((u): u is Unit => !!u);
  }
}

function applyAbility(ctx: Ctx, hero: Unit, ab: Ability) {
  const s = ctx.s;
  const targets = abilityTargets(s, hero, ab);
  const e = ab.effect;
  switch (e.k) {
    case "buff":
      if (targets.length) buff(ctx, targets, e.atk, e.hp);
      break;
    case "shield":
      if (targets.length) addShield(ctx, targets, e.n);
      break;
    case "damage":
      for (const u of targets) if (!over(s)) damageUnit(ctx, u, e.n, { unit: hero });
      break;
    case "attack":
      if (!(e.fresh && hero.attacked) && s.heroes.includes(hero)) heroAttack(ctx, hero);
      break;
    case "triggerDawn":
      for (const u of targets) triggerDawn(ctx, u);
      break;
    case "dawnEcho":
    case "shareDamage":
      break;
  }
}

// ---------- Dawn ----------

export const dawnAbilities = (u: Unit) => u.abilities.filter((a) => a.trigger.k === "dawn");
/** Möbius Belts on the board: each makes every Dawn effect trigger once more. */
const dawnEchoes = (s: FightState) => s.heroes.reduce((n, h) => n + h.abilities.filter((a) => a.effect.k === "dawnEcho").length, 0);

/**
 * Triggers each of a hero's Dawn effects, `times` times over (each one also echoes once per Möbius Belt).
 * Every resolution counts as one Dawn effect. A hero whose Dawn effects are already resolving is skipped.
 */
function triggerDawn(ctx: Ctx, hero: Unit, times = 1) {
  const s = ctx.s;
  if (ctx.dawning.has(hero.uid)) return;
  ctx.dawning.add(hero.uid);
  for (let t = 0; t < times; t++) {
    for (const ab of dawnAbilities(hero)) {
      for (let r = 0; r < 1 + dawnEchoes(s); r++) {
        if (over(s) || !s.heroes.includes(hero)) break;
        ctx.emit({ t: "dawn", uid: hero.uid });
        applyAbility(ctx, hero, ab);
        afterDawnEffect(ctx);
      }
    }
  }
  ctx.dawning.delete(hero.uid);
}

/** After each Dawn effect: count it, then "after each Dawn effect" abilities, then watchers count down. */
function afterDawnEffect(ctx: Ctx) {
  const s = ctx.s;
  s.dawnThisTurn++;
  for (const hero of [...s.heroes]) {
    for (const ab of hero.abilities) if (ab.trigger.k === "dawnEffect" && s.heroes.includes(hero) && !over(s)) applyAbility(ctx, hero, ab);
  }
  for (const w of [...s.watchers]) {
    if (over(s)) return;
    w.left--;
    if (w.left > 0) continue;
    s.watchers = s.watchers.filter((x) => x !== w);
    if (w.then.k === "draw") ctx.emit({ t: "draw", n: drawCards(s, w.then.n) });
    else {
      const uid = w.then.uid;
      const hero = s.heroes.find((h) => h.uid === uid);
      if (hero) heroAttack(ctx, hero);
    }
  }
}

export function buff(ctx: Ctx, units: Unit[], atk: number, hp: number) {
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

/** Heals up to max HP. Overgrowth: half the excess (rounded down) raises max HP only, leaving room for the next heal. */
export function heal(ctx: Ctx, u: Unit, n: number, overgrowth: boolean) {
  const amount = Math.min(n, u.maxHp - u.hp);
  const grow = overgrowth ? Math.floor((n - amount) / 2) : 0;
  u.hp += amount;
  u.maxHp += grow;
  ctx.emit({ t: "heal", uid: u.uid, amount, grow });
}

export function addStatus(ctx: Ctx, u: Unit, kind: "ward" | "chill" | "poison", n: number) {
  u[kind] += n;
  ctx.emit({ t: "status", uid: u.uid, kind, n });
}

// ---------- playing cards ----------

export function canAfford(s: FightState, card: CardInst): boolean {
  const lv = level(card);
  return !lv.unplayable && (lv.x || cardCost(card) <= s.actions);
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
  // An X card spends every action left.
  const x = lv.x ? s.actions : 0;
  s.actions -= lv.x ? x : cardCost(card);
  card.discount = undefined;
  const onBoard = [...s.heroes];
  // Copies waiting for this card (Monkey See, Monkey Do). Taken now, so a copier played next queues for the card after it.
  const copies = s.echo;
  s.echo = 0;
  ctx.emit({ t: "play", card });

  let unit: Unit | undefined;
  if (target.k === "unit") unit = [...s.heroes, ...s.enemies].find((u) => u.uid === target.uid);

  if (isHero(card)) placeHero(ctx, card, target);
  else if (isEquipment(card)) unit!.equipment.push(card);
  else (lv.exhaust ? s.exhaust : s.limbo).push(card);

  // A unique card takes effect once per fight; another copy is spent for nothing.
  const def = cardDef(card.id);
  const spent = !!def.unique && s.uniquePlayed.includes(card.id);
  if (def.unique) s.uniquePlayed.push(card.id);
  for (const e of spent ? [] : (lv.effects ?? [])) {
    if (over(s)) break;
    applyEffect(ctx, e, unit, card, x);
  }

  // A copy resolves the same effects on the same target, at the same X. It fizzles if the target is gone;
  // heroes and unique cards can't be copied (there's only ever one of each).
  for (let i = 0; i < copies && !spent && !def.unique && !isHero(card); i++) {
    const targeted = (lv.target ?? "none") !== "none" || isEquipment(card);
    if (over(s) || (targeted && !(unit && (s.heroes.includes(unit) || s.enemies.includes(unit))))) break;
    for (const e of lv.effects ?? []) {
      if (over(s)) break;
      applyEffect(ctx, e, unit, card, x);
    }
  }

  // "Every N cards played" counts for heroes that were already on the board.
  for (const hero of onBoard) {
    if (over(s) || !s.heroes.includes(hero)) continue;
    hero.counter++;
    for (const ab of hero.abilities) if (ab.trigger.k === "everyNCards" && hero.counter % ab.trigger.n === 0) applyAbility(ctx, hero, ab);
  }
  boss.onCardPlayed(ctx);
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

function applyEffect(ctx: Ctx, e: Effect, unit: Unit | undefined, card: CardInst, x: number) {
  const s = ctx.s;
  const alive = unit && (s.heroes.includes(unit) || s.enemies.includes(unit));
  switch (e.k) {
    case "damage":
      if (alive) damageUnit(ctx, unit, e.n, { card });
      break;
    case "shield":
      if (alive) addShield(ctx, [unit], e.n);
      break;
    case "buff": {
      const n = (e.times ?? 1) + (e.x ? x : 0);
      if (alive && n > 0) buff(ctx, [unit], e.atk * n, e.hp * n);
      break;
    }
    case "equip":
      if (alive) buff(ctx, [unit], e.atk, e.hp);
      break;
    case "heal":
      if (alive) heal(ctx, unit, e.n, !!e.overgrowth);
      break;
    case "ward": {
      const to = e.leftmost ? s.heroes[0] : alive ? unit : undefined;
      if (to) addStatus(ctx, to, "ward", e.n);
      break;
    }
    case "chill":
    case "poison":
      if (alive) addStatus(ctx, unit, e.k, e.n);
      break;
    case "push":
      if (alive && unit.side === "enemy") {
        const i = s.enemies.indexOf(unit);
        s.enemies.splice(i, 1);
        s.enemies.splice(Math.max(0, i - e.n), 0, unit);
        ctx.emit({ t: "move", uid: unit.uid });
      }
      break;
    case "echo":
      s.echo++;
      ctx.emit({ t: "echo" });
      break;
    case "attackNow":
      if (alive && unit.side === "hero") heroAttack(ctx, unit);
      else if (alive) enemyAttack(ctx, unit);
      break;
    case "draw": {
      const n = drawCards(s, e.n);
      if (e.discount) for (const c of s.hand.slice(s.hand.length - n)) c.discount = (c.discount ?? 0) + e.discount;
      ctx.emit({ t: "draw", n });
      break;
    }
    case "gainAction":
      s.actions += e.n;
      break;
    case "grant":
      if (alive) {
        unit.abilities.push(e.ability);
        ctx.emit({ t: "gain", uid: unit.uid, text: abilityName(e.ability) });
      }
      break;
    case "flurry":
      if (alive) {
        unit.attacks = Math.max(unit.attacks, 2);
        ctx.emit({ t: "gain", uid: unit.uid, text: "Flurry" });
      }
      break;
    case "triggerDawn": {
      const times = e.times + (e.x ? x : 0);
      if (e.all) for (const hero of [...s.heroes]) triggerDawn(ctx, hero, times);
      else if (alive && unit.side === "hero") triggerDawn(ctx, unit, times);
      break;
    }
    case "afterDawn":
      if (e.then.k === "draw") s.watchers.push({ id: s.nextUid++, name: cardName(card), left: e.n, total: e.n, then: e.then });
      else if (alive && unit.side === "hero") s.watchers.push({ id: s.nextUid++, name: `${cardName(card)}: ${unit.name}`, left: e.n, total: e.n, then: { k: "attack", uid: unit.uid } });
      break;
    case "damagePerDawn":
      if (alive && s.dawnThisTurn > 0) damageUnit(ctx, unit, e.n * s.dawnThisTurn, { card });
      break;
    case "duskDawn":
      s.duskDawn = true;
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
  boss.endPlayerTurn(ctx);
  discardHand(ctx.s);
  dusk(ctx);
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
  for (const b of s.enemies.filter((e) => e.boss)) if (!over(s)) kill(ctx, b);
  if (!over(s)) win(ctx);
  return { state: s, steps: ctx.steps };
}

/** Debug: add a card to the hand. */
export function addToHand(state: FightState, card: CardInst): FightState {
  const s = structuredClone(state);
  s.hand.push(card);
  return s;
}
