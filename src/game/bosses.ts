import { cardDef } from "../data/cards";
import { enemyDef } from "../data/enemies";
import { TUNING } from "../data/tuning";
import { cardElement } from "./cards";
import { fightCard, shuffleIn } from "./deck";
import { addStatus, buff, damageUnit, heal, kill, lose, makeEnemy, over, power, type Ctx, type DamageSource } from "./fight";
import { Rng } from "./rng";
import type { CardInst, Element, FightState, Unit, Weather } from "./types";

// Boss mechanics (docs/ENEMIES.md). fight.ts calls these hooks at fixed points in the round; each one does
// nothing unless its boss is on the board. All state lives on the units (Unit.bs), so snapshots and seeds stay exact.

const B = TUNING.bosses;
const on = (s: FightState, id: string) => s.enemies.find((e) => e.id === id);
const alive = (s: FightState, u: Unit) => s.enemies.includes(u) || s.heroes.includes(u);

function rand<T>(s: FightState, f: (rng: Rng) => T): T {
  const rng = new Rng(s.rng);
  const out = f(rng);
  s.rng = rng.state;
  return out;
}

/** Changes attack, keeping the base that gold- and rage-based attack is counted from in step. */
function addAttack(ctx: Ctx, units: Unit[], n: number) {
  if (!units.length || !n) return;
  for (const u of units) if (u.bs?.base !== undefined) u.bs.base += n;
  buff(ctx, units, n, 0);
}

/** Puts an enemy into the row (at the right end unless an index is given), like an arrival. */
export function summon(ctx: Ctx, id: string, at?: number): Unit {
  const s = ctx.s;
  const unit = makeEnemy(s, id);
  if (at === undefined) s.enemies.push(unit);
  else s.enemies.splice(at, 0, unit);
  ctx.emit({ t: "arrive", uid: unit.uid });
  onArrive(ctx, unit);
  return unit;
}

const moveTo = (ctx: Ctx, list: Unit[], u: Unit, at: number) => {
  list.splice(list.indexOf(u), 1);
  list.splice(at < 0 ? list.length : at, 0, u);
  ctx.emit({ t: "move", uid: u.uid });
};

// ---------- fight start, arrivals, rounds ----------

/** Start of combat: bosses in the script shuffle their cards into your draw pile, even before they arrive. */
export function fightStart(s: FightState) {
  const ids = [...new Set(s.script.map((a) => a.enemyId))];
  // A boss's vanguard comes on round 1, after the first wave's arrivals (so on the right).
  const vanguard = ids.flatMap((id) => enemyDef(id).vanguard ?? []);
  s.script.push(...vanguard.map((enemyId) => ({ round: 1, enemyId })));
  const cards = ids.flatMap((id) => enemyDef(id).atStart ?? []);
  if (cards.length) rand(s, (rng) => shuffleIn(s, cards, rng));
}

export function onArrive(ctx: Ctx, u: Unit) {
  const s = ctx.s;
  const def = enemyDef(u.id);
  u.rounds = 0;
  if (def.explode) u.bs = { ...u.bs, fuse: def.explode.fuse };
  switch (u.id) {
    case "dozingGiant":
      u.bs = { asleep: true, hits: 0 };
      break;
    case "midnightBell":
      u.bs = { count: B.bellCount };
      break;
    case "blackTortoise":
      addStatus(ctx, u, "ward", B.tortoiseWard);
      break;
    case "magpie":
      u.bs = { base: u.attack, gold: 0 };
      break;
    case "stalker":
      u.bs = { base: u.attack, taken: 0 };
      break;
    case "packLeader":
      summon(ctx, "hound");
      summon(ctx, "hound");
      break;
    case "thunderDrums":
      // The Drummers march in front of it.
      summon(ctx, "drummer", s.enemies.indexOf(u));
      summon(ctx, "drummer", s.enemies.indexOf(u));
      break;
    case "nightMare":
      u.bs = { cards: 0 };
      break;
    case "calamity":
      // One attack on the round it arrives, one more each round after (roundStart).
      u.attacks = 1;
      break;
    case "nightParade":
      // Its escorts march in front of it.
      for (const id of B.parade) summon(ctx, id, s.enemies.indexOf(u));
      break;
    case "cowherd":
      // The Cowherd stands at the front, the Weaver at the back.
      if (s.enemies.indexOf(u) !== 0) moveTo(ctx, s.enemies, u, 0);
      if (!on(s, "weaver")) summon(ctx, "weaver");
      break;
  }
}

/** After arrivals, before Dawn: count rounds on the board, then the bosses that act on a schedule. */
export function roundStart(ctx: Ctx) {
  const s = ctx.s;
  for (const e of s.enemies) e.rounds = (e.rounds ?? 0) + 1;
  for (const e of [...s.enemies]) {
    if (over(s) || !alive(s, e)) continue;
    const r = e.rounds!;
    switch (e.id) {
      case "fusewick":
        if (r % B.fuseEvery === 0) summon(ctx, "firecracker");
        break;
      case "pilferer":
        if (r % B.pickpocketEvery === 0) summon(ctx, "pickpocket");
        break;
      case "dozingGiant":
        if (e.bs?.asleep && r >= B.giantWakeRound) wake(ctx, e);
        break;
      case "thunderDrums": {
        const drummers = s.enemies.filter((d) => d.id === "drummer").length;
        if (r > 1 && drummers) addAttack(ctx, [e], drummers * B.drumAttack);
        break;
      }
      case "calamity":
        if (r > 1) {
          e.attacks++;
          ctx.emit({ t: "gain", uid: e.uid, text: `Attacks ×${e.attacks}` });
        }
        break;
      case "fickleSky": {
        const weather = rand(s, (rng) => rng.pick([...B.weather])) as Weather;
        e.bs = { ...e.bs, weather };
        ctx.emit({ t: "gain", uid: e.uid, text: WEATHER_NAME[weather] });
        if (weather === "wind") s.enemies = rand(s, (rng) => rng.shuffle(s.enemies));
        break;
      }
      case "turningWyrm":
        e.bs = { ...e.bs, element: CYCLE[(r - 1) % CYCLE.length] };
        break;
    }
  }
  stillWater(s);
}

/** Start of turn: Dawn effects don't trigger while The False Dawn is on the board. */
export const dawnBlocked = (s: FightState) => !!on(s, "falseDawn");
/** Sun: Dawn effects trigger twice this round. */
export const dawnTimes = (s: FightState) => (weather(s) === "sun" ? 2 : 1);
/** Fog: draw 1 fewer card. */
export const drawPenalty = (s: FightState) => (weather(s) === "fog" ? 1 : 0);

/** Enemies' Dawn: The Black Tortoise gains Ward equal to its rounds on the board, and every few rounds spends it all on attack. */
export function enemyDawn(ctx: Ctx) {
  const t = on(ctx.s, "blackTortoise");
  if (!t) return;
  addStatus(ctx, t, "ward", t.rounds ?? 1);
  if ((t.rounds ?? 1) % B.tortoiseEvery === 0 && t.ward > 0) {
    const n = t.ward;
    t.ward = 0;
    ctx.emit({ t: "gain", uid: t.uid, text: "Shell to strength!" });
    addAttack(ctx, [t], n);
  }
}

/** After the draw: The Prankster hands you a random Temporary card from your spirit's pools. */
export function playerTurnStart(ctx: Ctx) {
  const s = ctx.s;
  if (!on(s, "prankster") || !s.pool.length) return;
  const id = rand(s, (rng) => rng.pick(s.pool));
  s.hand.push(fightCard(s, id, true));
  ctx.emit({ t: "draw", n: 1 });
}

/** Each card played: The Thousand Needles pricks a random hero; The Night Mare counts toward its next stride. */
export function onCardPlayed(ctx: Ctx) {
  const s = ctx.s;
  const n = on(s, "thousandNeedles");
  if (n && s.heroes.length && !over(s)) {
    const hero = rand(s, (rng) => rng.pick(s.heroes));
    damageUnit(ctx, hero, n.rounds ?? 1);
  }
  const mare = on(s, "nightMare");
  if (mare && !over(s)) {
    mare.bs = { ...mare.bs, cards: (mare.bs?.cards ?? 0) + 1 };
    if (mare.bs.cards! % B.strideEvery === 0) {
      ctx.emit({ t: "gain", uid: mare.uid, text: "Nightmare Stride" });
      summon(ctx, "nightFoal", s.enemies.indexOf(mare));
    }
  }
}

/** End of your turn, before the hand is discarded. */
export function endPlayerTurn(ctx: Ctx) {
  const s = ctx.s;
  for (const thief of s.enemies.filter((e) => e.id === "pickpocket")) {
    if (!s.hand.length) break;
    const card = rand(s, (rng) => rng.pick(s.hand));
    s.hand = s.hand.filter((c) => c !== card);
    thief.bs = { ...thief.bs, stolen: [...(thief.bs?.stolen ?? []), card] };
    ctx.emit({ t: "gain", uid: thief.uid, text: "Stole a card" });
  }
  if (on(s, "insomnia")) {
    const nightmares = s.hand.filter((c) => cardDef(c.id).category === "nightmare").length;
    addAttack(ctx, [...s.enemies], nightmares * B.insomniaAttack);
  }
}

// ---------- Dusk and the battle ----------

/** Whether a boss needs a Dusk phase this round. */
export const duskNeeded = (s: FightState) => !!on(s, "falseDawn") || (weather(s) === "lightning" && s.heroes.length > 0);

export function bossDusk(ctx: Ctx) {
  const s = ctx.s;
  if (on(s, "falseDawn")) {
    ctx.emit({ t: "gain", uid: on(s, "falseDawn")!.uid, text: "Crows!" });
    addAttack(ctx, [...s.enemies], 1);
  }
  if (weather(s) === "lightning" && s.heroes.length) {
    const hero = rand(s, (rng) => rng.pick(s.heroes));
    damageUnit(ctx, hero, Math.round(B.lightning * s.atkScale));
  }
}

/** Haste: attacks right after Dusk, before the hero phase. While any Drummer lives, every enemy has it. */
export const hasted = (s: FightState) => s.enemies.some((e) => e.id === "drummer");

/** Who an enemy attacks, if not the leftmost hero. */
export function enemyTarget(s: FightState, e: Unit): Unit | undefined {
  if (e.id === "echoBat" && (e.rounds ?? 1) % 2 === 0 && s.heroes.length > 1) return s.heroes[1];
  if (e.id === "stalker") return s.heroes.reduce<Unit | undefined>((low, h) => (!low || h.hp < low.hp ? h : low), undefined);
  return s.heroes[0];
}

/** Before an enemy attacks. False: it doesn't (asleep, counting down, or it did something else instead). */
export function beforeEnemyAttack(ctx: Ctx, e: Unit): boolean {
  const s = ctx.s;
  if (e.id === "stillWater") stillWater(s);
  if (e.bs?.asleep) {
    ctx.emit({ t: "gain", uid: e.uid, text: "Zzz" });
    return false;
  }
  if (e.id === "midnightBell") {
    e.bs = { ...e.bs, count: (e.bs?.count ?? B.bellCount) - 1 };
    if (e.bs.count! > 0) return false;
    e.bs.count = B.bellCount;
    ctx.emit({ t: "gain", uid: e.uid, text: "Toll!" });
    const dmg = power(e, s) * B.bellMult;
    const target = s.heroes[0];
    ctx.emit({ t: "attack", from: e.uid, to: target ? target.uid : "player" });
    if (target) damageUnit(ctx, target, dmg);
    else hitPlayer(ctx, dmg);
    return false;
  }
  return true;
}

/** After an enemy's hit lands (on a hero or on you): The Magpie steals gold. */
export function onEnemyHit(ctx: Ctx, e: Unit) {
  const s = ctx.s;
  if (e.id !== "magpie") return;
  const n = Math.max(0, Math.min(B.magpieSteal, s.purse + s.gold));
  if (!n) return;
  s.gold -= n;
  e.bs = { ...e.bs, gold: (e.bs?.gold ?? 0) + n };
  ctx.emit({ t: "gold", amount: -n, uid: e.uid, label: "Stolen" });
  const atk = (e.bs.base ?? e.attack) + Math.floor(e.bs.gold! / B.magpieGoldPerAttack);
  if (atk !== e.attack) buff(ctx, [e], atk - e.attack, 0);
}

/** End of the enemy phase, after Poison: fuses, Mischief's headbutt, The Wallow's Lethargy. */
export function endEnemyPhase(ctx: Ctx) {
  const s = ctx.s;
  for (const e of [...s.enemies]) {
    const def = enemyDef(e.id);
    if (!def.explode || over(s) || !alive(s, e)) continue;
    e.bs = { ...e.bs, fuse: (e.bs?.fuse ?? def.explode.fuse) - 1 };
    if (e.bs.fuse! > 0) continue;
    ctx.emit({ t: "gain", uid: e.uid, text: "Boom!" });
    kill(ctx, e);
    for (const h of [...s.heroes]) if (!over(s)) damageUnit(ctx, h, Math.round(def.explode.n * s.atkScale));
  }
  if (over(s)) return;
  const goat = on(s, "mischief");
  if (goat && s.heroes.length > 1) {
    // It charges the front hero, which goes tumbling to the back.
    const hero = s.heroes[0];
    ctx.emit({ t: "attack", from: goat.uid, to: hero.uid });
    s.heroes.splice(0, 1);
    s.heroes.push(hero);
    ctx.emit({ t: "move", uid: hero.uid, tumble: true });
  }
  if (on(s, "wallow")) rand(s, (rng) => shuffleIn(s, ["lethargy", "lethargy"], rng));
}

/** Cleanup, after Shield and Chill: the bosses that act at the end of the round. */
export function bossCleanup(ctx: Ctx) {
  const s = ctx.s;
  for (const e of [...s.enemies]) {
    if (over(s) || !alive(s, e)) continue;
    switch (e.id) {
      case "jadePestle":
        if (e.poison <= 0 && e.hp < e.maxHp) heal(ctx, e, Math.round(B.jadeHeal * s.hpScale), false);
        break;
      case "millstone":
        addAttack(ctx, [e], 1);
        break;
      case "dozingGiant":
        if (e.bs && !e.bs.asleep) addAttack(ctx, [e], B.giantGrowth);
        break;
      case "hungryGhost":
        ghostFeeds(ctx, e);
        break;
      case "cowherd":
      case "weaver":
        if (e.bs?.partnerDown) {
          e.bs.partnerDown = false;
          const partner = enemyDef(e.id).partner!;
          const back = summon(ctx, partner, partner === "cowherd" ? 0 : undefined);
          back.rounds = 1;
        }
        break;
    }
  }
}

function ghostFeeds(ctx: Ctx, ghost: Unit) {
  const s = ctx.s;
  const hero = s.heroes.reduce<Unit | undefined>((best, h) => (!best || h.attack > best.attack ? h : best), undefined);
  if (!hero) return;
  const atk = Math.ceil(hero.attack * B.ghostShare);
  const hp = Math.ceil(hero.hp * B.ghostShare);
  if (!atk && !hp) return;
  // The stolen stats drift from the hero to the ghost.
  ctx.emit({ t: "drain", from: hero.uid, to: ghost.uid, text: `${atk}/${hp}` });
  buff(ctx, [hero], -atk, -hp);
  buff(ctx, [ghost], atk, hp);
  if (hero.hp <= 0) kill(ctx, hero);
}

// ---------- hits and deaths ----------

/** The damage a hit on this unit really deals: The Millstone's cap, The Turning Wyrm's elements. */
export function modifyHit(ctx: Ctx, u: Unit, amount: number, src?: DamageSource): number {
  if (u.side !== "enemy") return amount;
  if (u.bs?.hits !== undefined) u.bs.hits++;
  if (u.id === "millstone") amount = Math.min(amount, B.millstoneCap);
  if (u.id === "turningWyrm" && u.bs?.element && src) {
    const el = sourceElement(src);
    if (el === u.bs.element) {
      ctx.emit({ t: "gain", uid: u.uid, text: "Immune" });
      return 0;
    }
    if (el && OVERCOMES[el] === u.bs.element) amount *= 2;
  }
  return amount;
}

/** After a hit took HP: waking, rage, shedding, and The Bronze Mirror's reflection. */
export function afterHit(ctx: Ctx, u: Unit, taken: number, src?: DamageSource) {
  const s = ctx.s;
  if (u.side !== "enemy") return;
  if (u.bs?.asleep && (u.bs.hits ?? 0) >= B.giantWakeHits && alive(s, u)) wake(ctx, u);
  if (u.id === "stalker" && taken > 0 && alive(s, u)) {
    const bs = (u.bs ??= { base: u.attack, taken: 0 });
    bs.taken = (bs.taken ?? 0) + taken;
    const atk = (bs.base ?? u.attack) + Math.floor(bs.taken / B.rageStep);
    if (atk !== u.attack) buff(ctx, [u], atk - u.attack, 0);
  }
  if (u.id === "shedding" && !u.bs?.shed && alive(s, u) && u.hp < u.maxHp / 2) shed(ctx, u);
  if (on(s, "bronzeMirror") && src && taken > 0 && !over(s)) {
    const back = Math.round(taken * B.mirror);
    if (back <= 0) return;
    if (src.unit && s.heroes.includes(src.unit)) damageUnit(ctx, src.unit, back);
    else if (src.card) hitPlayer(ctx, back);
  }
}

function shed(ctx: Ctx, u: Unit) {
  const s = ctx.s;
  u.bs = { ...u.bs, shed: true };
  ctx.emit({ t: "gain", uid: u.uid, text: "Sheds!" });
  const husk = summon(ctx, "husk", s.enemies.indexOf(u));
  husk.hp = husk.maxHp = Math.max(1, Math.floor(u.maxHp / 2));
  husk.chill = u.chill;
  husk.poison = u.poison;
  u.chill = u.poison = 0;
}

/** An enemy died (before the fight checks for a win). */
export function onEnemyDeath(ctx: Ctx, dead: Unit) {
  const s = ctx.s;
  if (dead.bs?.stolen?.length) s.discard.push(...dead.bs.stolen);
  if (dead.id === "magpie" && dead.bs?.gold !== undefined) {
    const n = dead.bs.gold + B.magpieBonus;
    s.gold += n;
    ctx.emit({ t: "gold", amount: n, uid: dead.uid, label: "Magpie" });
  }
  const leader = on(s, "packLeader");
  if (leader && dead !== leader && dead.attack > 0) addAttack(ctx, [leader], dead.attack);
  const partner = enemyDef(dead.id).partner;
  if (partner) {
    const other = on(s, partner);
    if (other) other.bs = { ...other.bs, partnerDown: true };
  }
  if (on(s, "nightParade") && !dead.boss && !dead.goblin && dead.id !== "firecracker" && dead.id !== "husk") {
    const back = makeEnemy(s, dead.id);
    back.hp = back.maxHp = Math.max(1, Math.floor(dead.maxHp / 2));
    back.rounds = 1;
    s.enemies.push(back);
    ctx.emit({ t: "arrive", uid: back.uid });
  }
}

// ---------- helpers ----------

function wake(ctx: Ctx, u: Unit) {
  u.bs = { ...u.bs, asleep: false };
  ctx.emit({ t: "gain", uid: u.uid, text: "Awake!" });
}

/** Still Water's attack is always your strongest hero's. */
function stillWater(s: FightState) {
  const w = on(s, "stillWater");
  if (w) w.attack = s.heroes.reduce((m, h) => Math.max(m, h.attack), 0);
}

function hitPlayer(ctx: Ctx, n: number) {
  const s = ctx.s;
  s.playerHp = Math.max(0, s.playerHp - n);
  ctx.emit({ t: "playerHit", amount: n });
  if (s.playerHp <= 0) lose(ctx, "hp");
}

export const weather = (s: FightState): Weather | undefined => on(s, "fickleSky")?.bs?.weather;
/** Rain: Chill counts double. */
export const chillFactor = (s: FightState) => (weather(s) === "rain" ? 2 : 1);

const CYCLE: Element[] = ["wood", "fire", "earth", "metal", "water"];
/** The overcoming cycle: each element overcomes the one it maps to. Astral is outside the cycle. */
const OVERCOMES: Partial<Record<Element, Element>> = { wood: "earth", earth: "water", water: "fire", fire: "metal", metal: "wood" };
const WEATHER_NAME: Record<Weather, string> = { rain: "Rain", wind: "Wind", lightning: "Lightning", sun: "Sun", fog: "Fog" };

function sourceElement(src: DamageSource): Element | undefined {
  const card: CardInst | undefined = src.card ?? src.unit?.card;
  return card ? cardElement(cardDef(card.id)) : undefined;
}

/** A boss's next big move, counted down on the unit: in rounds, or in cards you play (The Night Mare). */
export interface Countdown {
  n: number;
  /** What happens at 0, as a short tag: "Toll", "Firecracker", … */
  what: string;
  cards?: boolean;
}

export function countdown(u: Unit): Countdown | undefined {
  const r = u.rounds ?? 1;
  const every = (n: number) => n - (r % n);
  const bs = u.bs;
  switch (u.id) {
    case "midnightBell":
      return { n: bs?.count ?? B.bellCount, what: "Toll" };
    case "fusewick":
      return { n: every(B.fuseEvery), what: "Firecracker" };
    case "pilferer":
      return { n: every(B.pickpocketEvery), what: "Pickpocket" };
    case "dozingGiant":
      return bs?.asleep ? { n: Math.max(1, B.giantWakeRound - r), what: "Wakes" } : undefined;
    case "blackTortoise":
      return { n: every(B.tortoiseEvery), what: "Ward to attack" };
    case "nightMare":
      return { n: B.strideEvery - ((bs?.cards ?? 0) % B.strideEvery), what: "Stride", cards: true };
  }
  return bs?.fuse !== undefined ? { n: bs.fuse, what: "Explodes" } : undefined;
}

/** "Toll in 2", "Stride in 1 card". */
export const countdownText = (c: Countdown) => `${c.what} in ${c.n}${c.cards ? ` card${c.n === 1 ? "" : "s"}` : ""}`;

/** A short label under a unit for the boss state the player needs to see. */
export function unitTag(u: Unit): string | undefined {
  const bs = u.bs;
  const c = countdown(u);
  if (bs?.asleep) return "Asleep";
  if (c) return countdownText(c);
  if (!bs) return undefined;
  if (bs.weather) return WEATHER_NAME[bs.weather];
  if (bs.element) return bs.element.charAt(0).toUpperCase() + bs.element.slice(1);
  if (bs.stolen?.length) return `Holds ${bs.stolen.length} card${bs.stolen.length === 1 ? "" : "s"}`;
  if (bs.gold) return `Holds ${bs.gold}g`;
  return undefined;
}
