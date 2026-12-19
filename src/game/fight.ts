import { cardDef } from "../data/cards";
import { enemyDef } from "../data/enemies";
import { TUNING } from "../data/tuning";
import { abilityName, cardCost, cardName, isEquipment, isHero, level } from "./cards";
import * as boss from "./bosses";
import { discardHand, drawCards, drawOpeningHand, fightDeck } from "./deck";
import { Rng } from "./rng";
import type { Ability, CardInst, Effect, FightDef, FightEvent, FightState, FightView, Phase, PlayTarget, Spread, Step, Trigger, Unit } from "./types";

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
  /** Abilities resolving right now ("uid:trigger"), so an ability can't set itself off again. */
  busy = new Set<string>();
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
  const hero = (u: Unit): Unit => {
    const strike = power(u, s);
    return { ...copy(u), strike: strike !== Math.max(0, u.attack - u.chill) ? strike : undefined };
  };
  return {
    heroes: s.heroes.map(hero),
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
    stampede: s.stampede,
    echo: s.echo,
    choice: s.choice,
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
    draw: fightDeck(
      deck.filter((c) => c.on === undefined),
      rng,
      TUNING.drawPerTurn + (opts.bonusDraw ?? 0),
    ),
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
    permanent: {},
    echo: 0,
    purse: opts.purse ?? 0,
    pool: opts.pool ?? [],
    played: [],
    maxHpGained: 0,
    wardBreaks: 0,
    wardBreaksLast: 0,
    extraDraw: 0,
    resolves: [],
  };
  s.rng = rng.state;
  boss.fightStart(s);
  const ctx = new Ctx(s);
  beginRound(ctx, true);
  return { state: s, steps: ctx.steps };
}

export function makeEnemy(s: FightState, id: string): Unit {
  const def = enemyDef(id);
  const i = s.island - 1;
  const hpMult = def.fixed ? 1 : s.hpScale * (def.goblin ? 1 : TUNING.enemyHp) * (def.boss ? TUNING.bossHp[i] : 1);
  const hp = Math.max(1, Math.round(def.hp * hpMult));
  const attack = def.fixed ? def.attack : def.attackByIsland ? def.attackByIsland[i] : def.attack > 0 ? Math.max(1, Math.round(def.attack * s.atkScale)) : 0;
  return {
    uid: s.nextUid++,
    side: "enemy",
    id,
    name: def.name,
    attack,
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
  const granted = gear.flatMap((g) => (level(g).effects ?? []).flatMap((e) => (e.k === "grant" ? [{ ...e.ability, from: g.uid }] : [])));
  const ward = gearEffects.reduce((n, e) => n + (e.k === "ward" ? e.n : 0), 0);
  const hp = h.hp + bonus.hp + (card.bonusHp ?? 0);
  return {
    uid: s.nextUid++,
    side: "hero",
    id: card.id,
    name: cardName(card),
    attack: h.attack + bonus.atk,
    hp,
    maxHp: hp,
    shield: 0,
    ward,
    chill: 0,
    poison: 0,
    attacks: h.attacks ?? 1,
    card,
    slots: h.slots + (card.slots ?? 0),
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
  s.played = [];
  s.maxHpGained = 0;
  for (const u of [...s.heroes, ...s.enemies]) u.attacked = false;
  if (!boss.dawnBlocked(s)) for (const hero of [...s.heroes]) triggerDawn(ctx, hero, boss.dawnTimes(s));
  boss.enemyDawn(ctx);
  if (over(s)) return;
  const n = Math.max(0, s.drawPerTurn - boss.drawPenalty(s)) + s.extraDraw;
  s.extraDraw = 0;
  if (opening) drawOpeningHand(s, n);
  else drawCards(s, n);
  s.actions = s.actionsPerTurn;
  ctx.phase = "player";
  ctx.emit({ t: "draw", n: s.hand.length });
  boss.playerTurnStart(ctx);
}

/**
 * Step 4, Dusk: with Second Sunrise in play, every hero's Dawn effects trigger, left to right. Then each hero's Dusk
 * abilities (Ploughmate, Double Harness), left to right. Some bosses act here too.
 */
function dusk(ctx: Ctx) {
  const s = ctx.s;
  if (over(s)) return;
  const dawns = s.duskDawn && s.heroes.some((h) => dawnAbilities(h, s).length);
  const own = s.heroes.some((h) => abilitiesOf(s, h).some((a) => a.trigger.k === "dusk"));
  if (!dawns && !own && !boss.duskNeeded(s)) return;
  ctx.phase = "dusk";
  ctx.emit({ t: "phase", phase: "dusk", round: s.round });
  if (dawns) for (const hero of [...s.heroes]) triggerDawn(ctx, hero, boss.dawnTimes(s));
  for (const hero of [...s.heroes]) if (!over(s) && s.heroes.includes(hero)) fire(ctx, hero, (t) => t.k === "dusk");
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
      if (s.heroes.includes(hero)) heroAttack(ctx, hero, { rally: false });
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
  for (const hero of [...s.heroes]) fire(ctx, hero, (t) => t.k === "cleanup");
  // Shield expires; Chill halves; Ward lasts until it breaks.
  for (const u of [...s.heroes, ...s.enemies]) {
    u.shield = 0;
    u.chill = Math.floor(u.chill / 2);
    u.skipAttack = undefined;
    u.unyielding = undefined;
    u.fate = undefined;
  }
  s.wardBreaksLast = s.wardBreaks;
  s.wardBreaks = 0;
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
  s.choice = undefined;
  boss.endPlayerTurn(ctx);
  discardHand(s);
  dusk(ctx);
  battle(ctx);
  if (!over(s)) cleanup(ctx);
  return { state: s, steps: ctx.steps };
}

// ---------- attacks and damage ----------

/**
 * A hero's attack: each hit goes to the front enemy. In the battle it hits once plus once per Flurry; a Rally attack
 * (one a card or an ability causes, outside the battle) hits once. `heft`: this attack deals its current HP (Earthshaker Charge).
 */
function heroAttack(ctx: Ctx, hero: Unit, { heft = false, rally = true } = {}) {
  const s = ctx.s;
  if (hero.skipAttack) return;
  for (let i = 0; i < (rally ? 1 : hero.attacks); i++) {
    if (over(s) || !s.heroes.includes(hero)) return;
    const target = s.enemies[0];
    if (!target) return;
    ctx.emit({ t: "attack", from: hero.uid, to: target.uid });
    hero.attacked = true;
    // "When attacking" lands before the damage, so it counts toward this hit.
    fire(ctx, hero, (t) => t.k === "onAttack");
    if (over(s) || !s.heroes.includes(hero)) return;
    // The target may have died to a "when attacking" effect; the hit goes to whoever is in front now.
    const now = s.enemies.includes(target) ? target : s.enemies[0];
    if (now) damageUnit(ctx, now, power(hero, s, heft), { unit: hero });
    const right = s.heroes[s.heroes.indexOf(hero) + 1];
    if (right && !over(s)) fire(ctx, right, (t) => t.k === "leftAttacks");
  }
  if (!over(s) && s.heroes.includes(hero)) fire(ctx, hero, (t) => t.k === "afterAttack");
}

/**
 * What a unit's attacks deal: its attack after Chill (doubled in the Fickle Sky's rain); Chill at or above it means Frozen.
 * A hero's attack counts auras, and Heft, Boulder Bull or Tower Pavise swap it for current HP, max HP or Shield;
 * Ramming Horns adds a share of max HP and Duelist's Saber multiplies while it has Ward.
 */
export function power(u: Unit, s?: FightState, heft = false): number {
  const chill = u.chill * (s ? boss.chillFactor(s) : 1);
  if (!s || u.side !== "hero") return Math.max(0, u.attack - chill);
  const abs = abilitiesOf(s, u);
  const has = (k: string) => abs.some((a) => a.effect.k === k);
  const base = heft || has("heft") ? u.hp : has("maxHpStrike") ? u.maxHp : has("shieldStrike") ? u.shield : attackOf(s, u);
  let dmg = Math.max(0, base - chill);
  for (const a of abs) if (a.effect.k === "maxHpBonus") dmg += Math.floor((u.maxHp * a.effect.pct) / 100);
  if (u.ward > 0) {
    const pct = abs.reduce((n, a) => n + (a.effect.k === "wardPower" ? a.effect.pct : 0), 0);
    dmg = Math.floor((dmg * (100 + pct)) / 100);
  }
  return dmg;
}

/** What auras ("Right Ally has +4 attack") on the board give this hero. */
function auraOn(s: FightState, u: Unit): { atk: number; hp: number } {
  const sum = { atk: 0, hp: 0 };
  if (u.side !== "hero" || !s.heroes.includes(u)) return sum;
  for (const h of s.heroes) {
    for (const a of abilitiesOf(s, h)) {
      if (a.effect.k !== "aura" || !abilityTargets(s, h, a).includes(u)) continue;
      sum.atk += a.effect.atk;
      sum.hp += a.effect.hp;
    }
  }
  return sum;
}

/** A hero's attack stat with auras. */
export const attackOf = (s: FightState, u: Unit): number => u.attack + auraOn(s, u).atk;

/**
 * Max HP auras (Oxbow) are kept on the units: after the board changes, each hero's max HP moves by the change in what
 * auras give it. Gaining one raises HP too; losing one only caps HP at the new max.
 */
function syncAuras(ctx: Ctx) {
  const s = ctx.s;
  for (const u of s.heroes) {
    const hp = auraOn(s, u).hp;
    const delta = hp - (u.auraHp ?? 0);
    if (!delta) continue;
    u.auraHp = hp;
    u.maxHp += delta;
    u.hp = delta > 0 ? u.hp + delta : Math.min(u.hp, u.maxHp);
    ctx.emit({ t: "buff", uids: [u.uid], atk: 0, hp: delta });
  }
}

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
  return s.heroes.find((h) => h !== u && abilitiesOf(s, h).some((a) => a.effect.k === "shareDamage" && abilityTargets(s, h, a).includes(u)));
}

/** Hits under this much don't touch the unit's Ward (Discerning Aegis). */
const wardMin = (s: FightState, u: Unit) => Math.max(1, ...abilitiesOf(s, u).map((a) => (a.effect.k === "wardMin" ? a.effect.n : 0)));

/**
 * A hit: Shield absorbs it point for point, then Ward negates whatever gets past Shield (one stack; Discerning Aegis
 * lets hits under its size through). A sharer (Ox, Hitch Up) then takes half (rounded down) of what got through, as its
 * own hit, and the rest comes off HP. An enemy that takes damage passes a share on to its neighbors with Shared Fate
 * and Stampede. `shared`: this hit is already a shared or passed-on part, so it isn't shared or passed on again.
 */
export function damageUnit(ctx: Ctx, u: Unit, amount: number, src?: DamageSource, shared = false) {
  const s = ctx.s;
  amount = boss.modifyHit(ctx, u, amount, src);
  const blocked = Math.min(u.shield, amount);
  const through = amount - blocked;
  if (u.ward > 0 && through > 0 && amount >= wardMin(s, u)) {
    u.shield -= blocked;
    // Unyielding: the Ward negates the hit without breaking.
    if (!u.unyielding) u.ward--;
    ctx.emit({ t: "hit", uid: u.uid, amount: 0, blocked, warded: true });
    if (!u.unyielding) wardBroke(ctx, u, through, src?.unit);
    return;
  }
  u.shield -= blocked;
  const row = u.side === "enemy" ? s.enemies : s.heroes;
  const i = row.indexOf(u);
  const passOn: [Unit | undefined, number][] =
    u.side === "enemy" && !shared ? [[row[i - 1], u.fate ?? 0], [row[i + 1], (u.fate ?? 0) + (s.stampede ?? 0)]] : [];
  const sharer = shared ? undefined : sharerOf(s, u);
  const half = sharer ? Math.floor(through / 2) : 0;
  loseHp(ctx, u, through - half, blocked, src);
  if (sharer && half > 0 && !over(s) && s.heroes.includes(sharer)) damageUnit(ctx, sharer, half, undefined, true);
  // "Takes damage" is what got past Shield.
  for (const [next, pct] of passOn) {
    const n = pctOf(through, pct);
    if (next && n > 0 && !over(s) && s.enemies.includes(next)) damageUnit(ctx, next, n, src, true);
  }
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
    leaving(ctx, u);
    s.heroes = s.heroes.filter((h) => h !== u);
    s.exhaust.push(u.card!);
    s.discard.push(...u.equipment.filter((c) => c.on === undefined));
    syncAuras(ctx);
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

/** What a trigger is about: an amount (healed, negated, gained) and the units involved. */
export interface TriggerInfo {
  amount?: number;
  /** The ally healed, whose Ward broke, or who left. */
  it?: Unit;
  /** Who hit the Ward that broke. */
  attacker?: Unit;
}

const alive = (s: FightState, u: Unit | undefined): u is Unit => !!u && (s.heroes.includes(u) || s.enemies.includes(u));

function abilityTargets(s: FightState, hero: Unit, ab: Ability, info: TriggerInfo = {}): Unit[] {
  const i = s.heroes.indexOf(hero);
  const some = (...us: (Unit | undefined)[]) => us.filter((u): u is Unit => !!u);
  switch (ab.scope) {
    case "self":
      return [hero];
    case "selfAndLeft":
      return i < 0 ? [hero] : some(s.heroes[i - 1], hero);
    case "selfAndAdjacent":
      return i < 0 ? [hero] : some(s.heroes[i - 1], hero, s.heroes[i + 1]);
    case "left":
      return i < 0 ? [] : some(s.heroes[i - 1]);
    case "right":
      return i < 0 ? [] : some(s.heroes[i + 1]);
    case "adjacent":
      return i < 0 ? [] : some(s.heroes[i - 1], s.heroes[i + 1]);
    case "allAllies":
      return [...s.heroes];
    case "it":
      return some(info.it).filter((u) => alive(s, u));
    case "attacker":
      return some(info.attacker).filter((u) => alive(s, u));
    case "weakestEnemy":
      return some(weakestEnemy(s));
    case "allEnemies":
      return [...s.enemies];
    case "frontEnemy":
      return some(s.enemies[0]);
    case "secondEnemy":
      return some(s.enemies[1]);
  }
}

/** A hero's abilities: its own, its equipment's, and any it gained. */
export function abilitiesOf(_s: FightState, u: Unit): Ability[] {
  return u.abilities;
}

/** Resolves a hero's abilities whose trigger matches. An ability already resolving doesn't set itself off again. */
function fire(ctx: Ctx, hero: Unit, match: (t: Trigger) => boolean, info: TriggerInfo = {}) {
  const s = ctx.s;
  for (const ab of abilitiesOf(s, hero)) {
    if (over(s) || !s.heroes.includes(hero)) return;
    if (!match(ab.trigger)) continue;
    const key = `${hero.uid}:${ab.trigger.k}:${ab.effect.k}`;
    if (ctx.busy.has(key)) continue;
    ctx.busy.add(key);
    applyAbility(ctx, hero, ab, info);
    ctx.busy.delete(key);
  }
}

const pctOf = (n: number, pct: number) => Math.floor((n * pct) / 100);

function applyAbility(ctx: Ctx, hero: Unit, ab: Ability, info: TriggerInfo = {}) {
  const s = ctx.s;
  const targets = abilityTargets(s, hero, ab, info);
  const e = ab.effect;
  const amount = info.amount ?? 0;
  switch (e.k) {
    case "buff":
      if (targets.length) buff(ctx, targets, e.atk, e.hp);
      break;
    case "shield": {
      const n = e.pct !== undefined ? pctOf(amount, e.pct) : e.n;
      if (targets.length && n > 0) addShield(ctx, targets, n);
      break;
    }
    case "damage": {
      const n = e.pct === undefined ? e.n : pctOf(e.of === "attack" ? attackOf(s, hero) : amount, e.pct);
      if (n > 0) for (const u of targets) if (!over(s) && alive(s, u)) damageUnit(ctx, u, n, { unit: hero });
      break;
    }
    case "attack":
      for (const u of targets) {
        for (let t = 0; t < (e.times ?? 1); t++) if (!over(s) && s.heroes.includes(u) && !(e.fresh && u.attacked)) heroAttack(ctx, u);
      }
      break;
    case "splitHp":
      if (targets.length) splitHp(ctx, [hero, ...targets]);
      break;
    case "merge":
      for (const u of targets) if (!over(s) && s.heroes.includes(hero) && s.heroes.includes(u)) merge(ctx, hero, u);
      break;
    case "permanentHp":
      for (const u of targets) {
        buff(ctx, [u], 0, e.n);
        if (u.card) s.permanent[u.card.uid] = (s.permanent[u.card.uid] ?? 0) + e.n;
      }
      break;
    case "triggerDawn":
      for (const u of targets) triggerDawn(ctx, u);
      break;
    case "heal":
      for (const u of targets) if (!over(s)) heal(ctx, u, e.n, !!e.regrow && !!s.regrowOvergrowth);
      break;
    case "ward":
      if (e.everyOther && s.round % 2 === 1) break;
      for (const u of targets) if (!(e.ifNone && u.ward > 0)) addStatus(ctx, u, "ward", e.n);
      break;
    case "attackFromAmount": {
      const n = pctOf(amount, e.pct);
      if (n > 0) buff(ctx, targets, n, 0);
      break;
    }
    case "growAndHurt":
      for (const u of targets) {
        buff(ctx, [u], 0, e.hp);
        if (!over(s) && s.heroes.includes(u)) loseHp(ctx, u, e.dmg, 0);
      }
      break;
    case "inherit":
      if (info.it) {
        const atk = pctOf(info.it.attack, e.pct);
        const hp = pctOf(info.it.maxHp, e.pct);
        if (atk || hp) buff(ctx, targets, atk, hp);
      }
      break;
    case "shieldToMaxHp":
      for (const u of targets) {
        const n = pctOf(u.shield, e.pct);
        if (n > 0) buff(ctx, [u], 0, n);
      }
      break;
    default:
      // Passives (Heft, auras, Ward minimums, …) are read where they apply.
      break;
  }
}

// ---------- Dawn ----------

export const dawnAbilities = (u: Unit, s?: FightState) => (s ? abilitiesOf(s, u) : u.abilities).filter((a) => a.trigger.k === "dawn");
/** Möbius Belts on the board: each makes every Dawn effect trigger once more. */
const dawnEchoes = (s: FightState) => s.heroes.reduce((n, h) => n + abilitiesOf(s, h).filter((a) => a.effect.k === "dawnEcho").length, 0);

/**
 * Triggers each of a hero's Dawn effects, `times` times over (each one also echoes once per Möbius Belt).
 * Every resolution counts as one Dawn effect. A hero whose Dawn effects are already resolving is skipped.
 */
function triggerDawn(ctx: Ctx, hero: Unit, times = 1) {
  const s = ctx.s;
  if (ctx.dawning.has(hero.uid)) return;
  ctx.dawning.add(hero.uid);
  for (let t = 0; t < times; t++) {
    for (const ab of dawnAbilities(hero, s)) {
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
    if (s.heroes.includes(hero) && !over(s)) fire(ctx, hero, (t) => t.k === "dawnEffect");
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

/**
 * Ploughmate: pools the group's current HP and splits it evenly. Nobody goes past max HP; what would, goes to the
 * others (smallest max HP first), so HP is lost only if everyone ends up full. Odd points go left to right.
 */
function splitHp(ctx: Ctx, group: Unit[]) {
  const s = ctx.s;
  // In board order, so odd points go left to right.
  group = s.heroes.filter((u) => group.includes(u));
  let pool = group.reduce((t, u) => t + u.hp, 0);
  const next = new Map<Unit, number>();
  const open = [...group].sort((a, b) => a.maxHp - b.maxHp);
  while (open.length) {
    const share = Math.floor(pool / open.length);
    if (open[0].maxHp <= share) {
      const u = open.shift()!;
      next.set(u, u.maxHp);
      pool -= u.maxHp;
      continue;
    }
    let extra = pool - share * open.length;
    for (const u of group) {
      if (!open.includes(u)) continue;
      const add = extra > 0 && share < u.maxHp ? 1 : 0;
      extra -= add;
      next.set(u, share + add);
    }
    break;
  }
  for (const u of group) {
    const d = next.get(u)! - u.hp;
    if (!d) continue;
    u.hp += d;
    if (d > 0) ctx.emit({ t: "heal", uid: u.uid, amount: d, grow: 0 });
    else ctx.emit({ t: "hit", uid: u.uid, amount: -d, blocked: 0 });
  }
}

/**
 * Merge: `a` survives and adds `b`'s current attack, HP and max HP, and takes its abilities and equipment (past the slot
 * limit). Then `b` Leaves.
 */
function merge(ctx: Ctx, a: Unit, b: Unit) {
  const s = ctx.s;
  if (a === b) return;
  a.equipment.push(...b.equipment);
  // Its own abilities show apart from a's card text; equipment abilities stay tied to their card.
  a.abilities.push(...b.abilities.map((ab) => (ab.from === undefined ? { ...ab, gained: true } : ab)));
  // What b has from auras stays behind with the aura.
  const atk = b.attack;
  const max = b.maxHp - (b.auraHp ?? 0);
  const hp = Math.min(b.hp, max);
  leaving(ctx, b);
  s.heroes = s.heroes.filter((h) => h !== b);
  s.exhaust.push(b.card!);
  ctx.emit({ t: "leave", uids: [b.uid] });
  a.attack += atk;
  a.maxHp += max;
  a.hp += hp;
  ctx.emit({ t: "buff", uids: [a.uid], atk, hp: max });
  ctx.emit({ t: "gain", uid: a.uid, text: "Merged" });
  syncAuras(ctx);
}

/**
 * +atk/+hp (HP buffs raise max HP and HP alike). Max HP gains go through `grow`, so Earth Mother, Loam Pouch
 * (`fromCard`) and Growing Boar see them; each hero gets its own event when the gains differ.
 */
export function buff(ctx: Ctx, units: Unit[], atk: number, hp: number, fromCard = false) {
  const s = ctx.s;
  const gains = units.map((u) => {
    u.attack += atk;
    return hp > 0 ? grow(s, u, hp, true, fromCard) : ((u.hp += hp), (u.maxHp += hp), hp);
  });
  for (const g of [...new Set(gains)]) ctx.emit({ t: "buff", uids: units.filter((_, i) => gains[i] === g).map((u) => u.uid), atk, hp: g });
  units.forEach((u, i) => gains[i] > 0 && afterGrow(ctx, u, gains[i]));
}

/** Raises max HP (and HP, unless `maxOnly`), with Earth Mother's and Loam Pouch's extra. Returns the gain; call afterGrow once it's shown. */
function grow(s: FightState, u: Unit, n: number, withHp: boolean, fromCard: boolean): number {
  if (u.side === "hero") {
    const mult = s.heroes.reduce((p, h) => p + abilitiesOf(s, h).reduce((q, a) => q + (a.effect.k === "maxHpMult" ? a.effect.pct : 0), 0), 0);
    n += pctOf(n, mult);
    if (fromCard) for (const a of abilitiesOf(s, u)) if (a.effect.k === "cardMaxHp") n += a.effect.n;
    s.maxHpGained += n;
  }
  u.maxHp += n;
  if (withHp) u.hp += n;
  return n;
}

/** "Whenever this gains max HP" (Growing Boar). */
function afterGrow(ctx: Ctx, u: Unit, n: number) {
  if (u.side === "hero" && !over(ctx.s)) fire(ctx, u, (t) => t.k === "gainMaxHp", { amount: n });
}

function addShield(ctx: Ctx, units: Unit[], n: number) {
  for (const u of units) u.shield += n;
  ctx.emit({ t: "shield", uids: units.map((u) => u.uid), n });
  for (const u of units) if (u.side === "hero") fire(ctx, u, (t) => t.k === "gainShield", { amount: n });
}

/**
 * Heals up to max HP and returns the HP restored. Overgrowth (or Banyan Crown): the excess (times
 * `TUNING.overgrowth`, rounded down) raises max HP only, leaving room for the next heal. Then "when healed" abilities
 * (any heal), Recover (if it restored at least 1 HP), and "when an ally is healed" abilities of every hero.
 */
export function heal(ctx: Ctx, u: Unit, n: number, overgrowth: boolean): number {
  const s = ctx.s;
  if (u.side === "hero" && abilitiesOf(s, u).some((a) => a.effect.k === "overgrowAll")) overgrowth = true;
  const amount = Math.max(0, Math.min(n, u.maxHp - u.hp));
  const excess = overgrowth ? Math.floor((n - amount) * TUNING.overgrowth) : 0;
  u.hp += amount;
  const grew = excess > 0 ? grow(s, u, excess, false, false) : 0;
  ctx.emit({ t: "heal", uid: u.uid, amount, grow: grew });
  if (u.side !== "hero") return amount;
  if (grew) afterGrow(ctx, u, grew);
  fire(ctx, u, (t) => t.k === "healed" || (t.k === "recover" && amount > 0), { amount, it: u });
  for (const h of [...s.heroes]) if (!over(s)) fire(ctx, h, (t) => t.k === "allyHealed", { amount, it: u });
  return amount;
}

/** One of a hero's Ward stacks broke (negating `negated` damage from `attacker`): every break payoff. */
function wardBroke(ctx: Ctx, u: Unit, negated: number, attacker?: Unit) {
  const s = ctx.s;
  if (u.side !== "hero") return;
  s.wardBreaks++;
  const info: TriggerInfo = { amount: negated, it: u, attacker };
  if (s.watchful && s.watchful.round !== s.round) {
    s.watchful.round = s.round;
    s.extraDraw++;
    ctx.emit({ t: "gain", uid: u.uid, text: "Draw next turn" });
    if (s.watchful.shield) addShield(ctx, [u], s.watchful.shield);
  }
  for (const r of s.resolves.filter((r) => r.hero === u.uid && r.round === s.round)) {
    s.resolves = s.resolves.filter((x) => x !== r);
    for (const pile of [s.limbo, s.discard]) {
      const i = pile.findIndex((c) => c.uid === r.card);
      if (i < 0) continue;
      const [card] = pile.splice(i, 1);
      if (r.free) card.discount = (card.discount ?? 0) + level(card).cost;
      s.hand.push(card);
      ctx.emit({ t: "gain", uid: u.uid, text: `${cardName(card)} returns` });
      break;
    }
  }
  fire(ctx, u, (t) => t.k === "wardBreak", info);
  for (const h of [...s.heroes]) if (!over(s)) fire(ctx, h, (t) => t.k === "allyWardBreak", info);
}

/** A hero Leaves (dies, is replaced or is Merged away): Memorial Bell on its Right Ally. */
function leaving(ctx: Ctx, u: Unit) {
  const s = ctx.s;
  const right = s.heroes[s.heroes.indexOf(u) + 1];
  if (right && !over(s)) fire(ctx, right, (t) => t.k === "leftLeaves", { it: u });
}

export function addStatus(ctx: Ctx, u: Unit, kind: "ward" | "chill" | "poison", n: number) {
  u[kind] += n;
  ctx.emit({ t: "status", uid: u.uid, kind, n });
}

// ---------- playing cards ----------

export function canAfford(s: FightState, card: CardInst): boolean {
  const lv = level(card);
  return !lv.unplayable && !s.choice && (lv.x || cardCost(card) <= s.actions);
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
    case "ally": {
      const needs = level(card).needs;
      const ok = (h: Unit, i: number) => (needs === "ward" ? h.ward > 0 : needs === "left" ? i > 0 : needs === "right" ? i < s.heroes.length - 1 : true);
      return s.heroes.filter(ok).map(unit);
    }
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
  s.played.push(card.id);
  const onBoard = [...s.heroes];
  // Copies waiting for this card (Monkey See, Monkey Do). Taken now, so a copier played next queues for the card after it.
  const copies = s.echo;
  s.echo = 0;
  ctx.emit({ t: "play", card });

  let unit: Unit | undefined;
  if (target.k === "unit") unit = [...s.heroes, ...s.enemies].find((u) => u.uid === target.uid);

  if (isHero(card)) placeHero(ctx, card, target);
  else if (isEquipment(card)) unit!.equipment.push(card);
  else (lv.exhaust || cardDef(card.id).unique ? s.exhaust : s.limbo).push(card);

  // A unique card exhausts and takes effect once per fight; another copy is spent for nothing.
  const def = cardDef(card.id);
  const spent = !!def.unique && s.uniquePlayed.includes(card.id);
  if (def.unique) s.uniquePlayed.push(card.id);
  for (const e of spent ? [] : (lv.effects ?? [])) {
    if (over(s)) break;
    applyEffect(ctx, e, unit, card, x);
  }

  // Nurse Cow: an action that targets it is copied to its Right Ally (and on down the line of Nurse Cows).
  if (!spent && def.category === "standard" && unit?.side === "hero") {
    const seen = new Set([unit.uid]);
    for (let at: Unit | undefined = unit; at && s.heroes.includes(at) && !over(s);) {
      const twin: Ability | undefined = abilitiesOf(s, at).find((a) => a.effect.k === "twin");
      const next: Unit | undefined = twin && abilityTargets(s, at, twin)[0];
      if (!next || seen.has(next.uid)) break;
      seen.add(next.uid);
      ctx.emit({ t: "gain", uid: next.uid, text: "Copied" });
      for (const e of lv.effects ?? []) if (!over(s)) applyEffect(ctx, e, next, card, x);
      at = next;
    }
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
    fire(ctx, hero, (t) => t.k === "everyNCards" && hero.counter % t.n === 0);
  }
  if (!over(s)) syncAuras(ctx);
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
    leaving(ctx, old);
    ctx.emit({ t: "leave", uids: [old.uid] });
    s.exhaust.push(old.card!);
    // Gear added in the fight goes to discard; worn gear leaves with its hero.
    s.discard.push(...old.equipment.filter((c) => c.on === undefined));
    s.heroes[i] = unit;
  }
  ctx.emit({ t: "arrive", uid: unit.uid });
  syncAuras(ctx);
  fire(ctx, unit, (t) => t.k === "enter");
}

/** Who a card effect lands on: the target, or with `to`, all allies, its neighbors, or it and one neighbor. */
function spread(s: FightState, unit: Unit | undefined, to?: Spread): Unit[] {
  if (to === "all") return [...s.heroes];
  if (!unit || !(s.heroes.includes(unit) || s.enemies.includes(unit))) return [];
  const row = unit.side === "hero" ? s.heroes : s.enemies;
  const i = row.indexOf(unit);
  const some = (...us: (Unit | undefined)[]) => us.filter((u): u is Unit => !!u);
  if (to === "adjacent") return some(row[i - 1], row[i + 1]);
  if (to === "withRight") return some(unit, row[i + 1]);
  if (to === "withLeft") return some(unit, row[i - 1]);
  return [unit];
}

/** A buff from a card (Loam Pouch sees it). */
function cardBuff(ctx: Ctx, units: Unit[], atk: number, hp: number) {
  if (units.length) buff(ctx, units, atk, hp, true);
}

/** Pick a card from the hand to exhaust and resolve the pending effects again, or `null` to skip (Trough Feast). */
export function resolveChoice(state: FightState, handUid: number | null): Result {
  const s = structuredClone(state);
  const ctx = new Ctx(s);
  const choice = s.choice;
  if (!choice) return { state: s, steps: [] };
  s.choice = undefined;
  const i = handUid === null ? -1 : s.hand.findIndex((c) => c.uid === handUid);
  if (i >= 0) {
    const [gone] = s.hand.splice(i, 1);
    s.exhaust.push(gone);
    ctx.emit({ t: "gain", uid: s.heroes[0]?.uid ?? 0, text: `Exhausted ${cardName(gone)}` });
    const unit = [...s.heroes, ...s.enemies].find((u) => u.uid === choice.target);
    for (const e of choice.effects) if (!over(s)) applyEffect(ctx, e, unit, choice.card, 0);
  }
  return { state: s, steps: ctx.steps };
}

function applyEffect(ctx: Ctx, e: Effect, unit: Unit | undefined, card: CardInst, x: number) {
  const s = ctx.s;
  const alive = unit && (s.heroes.includes(unit) || s.enemies.includes(unit));
  switch (e.k) {
    case "damage":
      if (alive) damageUnit(ctx, unit, e.n + (e.ifWard && s.heroes.some((h) => h.ward > 0) ? e.ifWard : 0), { card });
      break;
    case "shield": {
      const to = spread(s, unit, e.to);
      if (to.length) addShield(ctx, to, e.n);
      break;
    }
    case "buff": {
      const n = (e.times ?? 1) + (e.x ? x : 0);
      if (n > 0) cardBuff(ctx, spread(s, unit, e.to), e.atk * n, e.hp * n);
      break;
    }
    case "equip":
      if (alive) buff(ctx, [unit], e.atk, e.hp, true);
      break;
    case "heal": {
      const others = e.perHealing ? s.played.filter((id) => cardDef(id).pool === "healing").length - 1 : 0;
      for (let r = 0; r < 1 + Math.max(0, others); r++) for (const u of spread(s, unit, e.to)) if (!over(s)) heal(ctx, u, e.n, !!e.overgrowth);
      break;
    }
    case "ward": {
      const to = e.leftmost ? [s.heroes[0]].filter(Boolean) : spread(s, unit, e.to);
      for (const u of to) addStatus(ctx, u, "ward", e.n);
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
      for (let t = 0; t < (e.times ?? 1); t++) {
        if (over(s) || !(unit && (s.heroes.includes(unit) || s.enemies.includes(unit)))) break;
        if (unit.side === "hero") heroAttack(ctx, unit, { heft: !!e.heft });
        else enemyAttack(ctx, unit);
      }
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
    case "starlight": {
      const n = Math.min(e.n, s.maxHp - s.playerHp);
      s.playerHp += n;
      ctx.emit({ t: "playerHeal", amount: n });
      break;
    }
    case "grant":
      if (alive) {
        unit.abilities.push(isEquipment(card) ? { ...e.ability, from: card.uid } : { ...e.ability, gained: true });
        ctx.emit({ t: "gain", uid: unit.uid, text: abilityName(e.ability) });
      }
      break;
    case "flurry":
      if (alive) {
        unit.attacks += e.n;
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
      else if (alive && unit.side === "hero")
        s.watchers.push({ id: s.nextUid++, name: `${cardName(card)}: ${unit.name}`, left: e.n, total: e.n, then: { k: "attack", uid: unit.uid } });
      break;
    case "damagePerDawn":
      if (alive && s.dawnThisTurn > 0) damageUnit(ctx, unit, e.n * s.dawnThisTurn, { card });
      break;
    case "duskDawn":
      s.duskDawn = true;
      break;

    // Healing
    case "regrow":
      for (const u of spread(s, unit, e.to)) {
        const i = u.abilities.findIndex((a) => a.effect.k === "heal" && a.effect.regrow);
        const n = (i >= 0 && u.abilities[i].effect.k === "heal" ? u.abilities[i].effect.n : 0) + e.n;
        const regrow: Ability = { trigger: { k: "dawn" }, scope: "self", effect: { k: "heal", n, regrow: true }, gained: true };
        if (i >= 0) u.abilities[i] = regrow;
        else u.abilities.push(regrow);
        ctx.emit({ t: "gain", uid: u.uid, text: `Regrow ${n}` });
      }
      break;
    case "regrowOvergrowth":
      s.regrowOvergrowth = true;
      break;
    case "damageAll":
      for (const u of [...s.heroes, ...s.enemies]) if (!over(s) && (s.heroes.includes(u) || s.enemies.includes(u))) damageUnit(ctx, u, e.n, { card });
      break;
    case "healToDamage": {
      const hurt = s.heroes.reduce<Unit | undefined>((best, h) => (h.maxHp - h.hp > (best ? best.maxHp - best.hp : 0) ? h : best), undefined);
      const healed = hurt ? heal(ctx, hurt, hurt.maxHp - hurt.hp, false) : 0;
      if (healed > 0 && !over(s) && unit && s.enemies.includes(unit)) damageUnit(ctx, unit, healed, { card });
      break;
    }

    // Thick
    case "maxHpHit":
      if (alive && s.enemies[0]) damageUnit(ctx, s.enemies[0], pctOf(unit.maxHp, e.pct), { card });
      break;
    case "shieldIfBig":
      if (alive && unit.maxHp >= e.min) addShield(ctx, [unit], e.n);
      break;
    case "exhaustForMore":
      if (!s.choice && s.hand.length) {
        const effects = (level(card).effects ?? []).filter((f) => f.k !== "exhaustForMore");
        s.choice = { k: "exhaust", name: cardName(card), card: { ...card }, effects, target: unit?.uid };
      }
      break;
    case "gainedHit":
      if (alive && s.maxHpGained > 0) damageUnit(ctx, unit, pctOf(s.maxHpGained, e.pct), { card });
      break;
    case "doubleMaxHp":
      if (alive) buff(ctx, [unit], 0, unit.maxHp, true);
      break;
    case "massHit": {
      const n = pctOf(
        s.heroes.reduce((t, h) => t + h.maxHp, 0),
        e.pct,
      );
      if (alive && n > 0) damageUnit(ctx, unit, n, { card });
      break;
    }

    // Ward
    case "skipAttack":
      if (alive) {
        unit.skipAttack = true;
        ctx.emit({ t: "gain", uid: unit.uid, text: "Won't attack" });
      }
      break;
    case "breakWard":
      if (alive && unit.ward > 0) {
        unit.ward--;
        ctx.emit({ t: "hit", uid: unit.uid, amount: 0, blocked: 0, warded: true });
        wardBroke(ctx, unit, 0);
      }
      break;
    case "reforge":
      if (alive) addStatus(ctx, unit, "ward", Math.min(e.max, Math.max(1, s.wardBreaksLast)));
      break;
    case "returnIfBroken":
      if (alive) s.resolves.push({ card: card.uid, hero: unit.uid, round: s.round, free: !!e.free });
      break;
    case "watchful":
      s.watchful = { shield: Math.max(e.shield, s.watchful?.shield ?? 0), round: s.watchful?.round ?? 0 };
      break;
    case "unyielding":
      if (alive) {
        unit.unyielding = true;
        ctx.emit({ t: "gain", uid: unit.uid, text: "Unyielding" });
      }
      break;

    // Yoke
    case "perNeighbor": {
      const n = alive ? spread(s, unit, "adjacent").length : 0;
      if (n > 0) cardBuff(ctx, [unit!], e.atk * n, e.hp * n);
      break;
    }
    case "shareLoad":
      if (alive && unit.side === "hero") {
        const group = spread(s, unit, "adjacent");
        const each = Math.floor((unit.maxHp - unit.hp) / (group.length + 1));
        let moved = 0;
        for (const g of group) {
          // Neighbors take their share of the wound, but it can't kill them.
          const n = Math.min(each, g.hp - 1);
          if (n <= 0) continue;
          moved += n;
          loseHp(ctx, g, n, 0);
        }
        if (moved > 0 && !over(s)) heal(ctx, unit, moved, false);
        if (e.heal) for (const u of [unit, ...group]) if (!over(s) && s.heroes.includes(u)) heal(ctx, u, e.heal, false);
      }
      break;
    case "borrowAttack": {
      const left = alive ? s.heroes[s.heroes.indexOf(unit) - 1] : undefined;
      const n = left ? pctOf(attackOf(s, left), e.pct) : 0;
      if (n > 0) cardBuff(ctx, [unit!], n, 0);
      break;
    }
    case "mergeLeft": {
      const left = alive ? s.heroes[s.heroes.indexOf(unit) - 1] : undefined;
      if (left) merge(ctx, unit!, left);
      break;
    }
    case "sharedFate":
      if (alive && unit.side === "enemy") {
        unit.fate = Math.max(unit.fate ?? 0, e.pct);
        ctx.emit({ t: "gain", uid: unit.uid, text: "Shared Fate" });
      }
      break;
    case "stampede":
      s.stampede = Math.max(s.stampede ?? 0, e.pct);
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
