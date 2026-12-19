import { describe, expect, it } from "vitest";
import "./fixtures";
import { BEAST_KINDS } from "../src/data/beasts";
import { ALL_CARDS, cardDef } from "../src/data/cards";
import { MECHANICS, POOL_SHAPE, SPIRIT_MECHANICS } from "../src/data/mechanics";
import { discardHand } from "../src/game/deck";
import { cardText } from "../src/game/cards";
import { offerPool } from "../src/game/events";
import { endTurn, playCard, previewBattle, startFight, validTargets } from "../src/game/fight";
import { debugAddCard, newRun, wearGear } from "../src/game/run";
import type { Arrival, CardInst, FightDef, FightState, PlayTarget } from "../src/game/types";

let nextUid = 5000;
const card = (id: string, up = false): CardInst => ({ uid: nextUid++, id, up });
const filler = (n: number) => Array.from({ length: n }, () => card("rummage"));
const bossAt = (round: number): Arrival => ({ round, enemyId: "duskmaw" });

function fight(script: Arrival[] = [bossAt(9)], deck: CardInst[] = filler(10)): FightState {
  const def: FightDef = { id: "test", name: "Test", island: 1, scale: 1, goblin: false, script };
  return startFight(deck, def, 7).state;
}
const withHand = (s: FightState, cards: CardInst[], actions = 9): FightState => ({ ...s, hand: cards, actions });
const play = (s: FightState, c: CardInst, target: PlayTarget = { k: "none" }) => playCard(s, c.uid, target).state;
const onHero = (s: FightState, i: number): PlayTarget => ({ k: "unit", uid: s.heroes[i].uid });
function placeHeroes(s: FightState, ...cards: CardInst[]): FightState {
  s = withHand(s, cards, 9);
  for (const c of cards) s = play(s, c, { k: "gap", index: s.heroes.length });
  return s;
}
/** Plays a card from a fresh hand. */
const cast = (s: FightState, c: CardInst, target: PlayTarget = { k: "none" }, actions = 9) => play(withHand(s, [c], actions), c, target);
const daybreak = (s: FightState) => cast(s, card("daybreak"));
const stats = (s: FightState) => s.heroes.map((h) => [h.attack, h.maxHp]);

describe("card design structure", () => {
  it("24 mechanics, each shared by exactly 2 spirits, 4 per spirit", () => {
    expect(Object.keys(MECHANICS)).toHaveLength(24);
    for (const kind of BEAST_KINDS) expect(new Set(SPIRIT_MECHANICS[kind]).size).toBe(4);
    for (const m of Object.keys(MECHANICS)) expect(BEAST_KINDS.filter((k) => SPIRIT_MECHANICS[k].includes(m as never))).toHaveLength(2);
  });

  it("the Dawn pool has the 20-card shape", () => {
    const pool = ALL_CARDS.filter((c) => c.pool === "dawn");
    expect(pool).toHaveLength(20);
    for (const [cat, counts] of Object.entries(POOL_SHAPE)) {
      expect(["common", "uncommon", "rare"].map((r) => pool.filter((c) => c.category === cat && c.rarity === r).length)).toEqual(counts);
    }
  });

  it("every card has rules text", () => {
    for (const def of ALL_CARDS) {
      if (def.base.unplayable) continue;
      for (const up of [false, true]) expect(cardText({ uid: 1, id: def.id, up }), def.id).toMatch(/\w/);
    }
  });

  it("Ox is offered Dawn cards, a spirit without Dawn isn't", () => {
    const ox = newRun(1, "ox");
    expect(offerPool(ox, "standard").some((c) => c.pool === "dawn")).toBe(true);
    expect(offerPool(newRun(1, "rat"), "standard").some((c) => c.pool === "dawn")).toBe(false);
    // Only designed cards are offered: Ox's built pools and its Yoke signature, no starter cards, no nightmares.
    expect(new Set(offerPool(ox, "standard").map((c) => c.pool))).toEqual(new Set(["dawn", "healing", "thick", "ward", "yoke"]));
    expect(
      offerPool(ox, "hero")
        .filter((c) => c.pool === "dawn")
        .map((c) => c.id),
    ).toEqual(["earlyBird", "ironhoof", "harvestCaller", "crowConductor"]);
  });

  it("a unique card isn't offered once you own it", () => {
    let run = newRun(1, "ox");
    expect(offerPool(run, "standard").map((c) => c.id)).toContain("secondSunrise");
    run = debugAddCard(run, "secondSunrise", false);
    expect(offerPool(run, "standard").map((c) => c.id)).not.toContain("secondSunrise");
  });
});

describe("Dawn", () => {
  it("triggers at the start of each turn, from the turn after the hero is played", () => {
    let s = placeHeroes(fight(), card("earlyBird"));
    expect(stats(s)).toEqual([[2, 5]]);
    s = endTurn(s).state;
    expect(stats(s)).toEqual([[3, 8]]);
    expect(s.dawnThisTurn).toBe(1);
  });

  it("Harvest Caller gives every ally attack", () => {
    let s = placeHeroes(fight(), card("knight"), card("harvestCaller", true));
    s = daybreak(s);
    expect(s.heroes.map((h) => h.attack)).toEqual([3 + 6, 11 + 6]);
  });

  it("Crow Conductor triggers the ally to its left; promoted, both neighbours", () => {
    let s = placeHeroes(fight(), card("earlyBird"), card("crowConductor"), card("earlyBird", true));
    s = cast(s, card("rekindle", true), onHero(s, 1));
    // Rekindle triggers the crow twice: each time it triggers the bird on its left.
    expect(stats(s)[0]).toEqual([2 + 2, 5 + 6]);
    expect(stats(s)[2]).toEqual([3, 7]);
    expect(s.dawnThisTurn).toBe(4);
  });

  it("two promoted crows side by side don't loop forever", () => {
    let s = placeHeroes(fight(), card("crowConductor", true), card("crowConductor", true));
    s = daybreak(s);
    // Each crow's Dawn triggers the other's, which can't trigger the first again while it's resolving.
    expect(s.dawnThisTurn).toBe(4);
  });

  it("Möbius Belt makes every Dawn effect trigger once more", () => {
    let s = placeHeroes(fight(), card("earlyBird"), card("knight"));
    s = cast(s, card("mobiusBelt"), onHero(s, 1));
    s = daybreak(s);
    expect(stats(s)[0]).toEqual([2 + 2, 5 + 6]);
    expect(s.dawnThisTurn).toBe(2);
  });

  it("Ole' Ironhoof gets shield after each Dawn effect; Sunbreak Lance hits the weakest enemy", () => {
    let s = fight([{ round: 1, enemyId: "shell" }, { round: 1, enemyId: "hound" }, bossAt(9)]);
    s = placeHeroes(s, card("earlyBird"), card("ironhoof"));
    s = cast(s, card("sunbreakLance"), onHero(s, 0));
    const [shell, hound] = s.enemies;
    s = cast(s, card("rekindle"), onHero(s, 0));
    expect(s.heroes[1].shield).toBe(4);
    expect(s.enemies.find((e) => e.uid === hound.uid)!.hp).toBe(hound.hp - 4);
    expect(s.enemies.find((e) => e.uid === shell.uid)!.hp).toBe(shell.hp);
  });

  it("Rekindle exhausts; upgraded it goes to limbo", () => {
    let s = placeHeroes(fight(), card("earlyBird"));
    s = cast(s, card("rekindle"), onHero(s, 0));
    expect(s.exhaust.map((c) => c.id)).toContain("rekindle");
    s = cast(s, card("rekindle", true), onHero(s, 0));
    expect(s.limbo.map((c) => c.id)).toContain("rekindle");
  });

  it("Count the Days draws 3 after 4 more Dawn effects, once", () => {
    let s = placeHeroes(fight(), card("earlyBird"));
    s = cast(s, card("countTheDays"));
    expect(s.watchers).toHaveLength(1);
    s = cast(s, card("rekindle", true), onHero(s, 0));
    expect(s.hand).toHaveLength(0);
    s = cast(s, card("rekindle", true), onHero(s, 0));
    expect(s.hand).toHaveLength(3);
    expect(s.watchers).toHaveLength(0);
  });

  it("Trample deals 2 damage per Dawn effect this turn", () => {
    let s = placeHeroes(fight([{ round: 1, enemyId: "shell" }, bossAt(9)]), card("earlyBird"));
    s = cast(s, card("rekindle", true), onHero(s, 0));
    const hp = s.enemies[0].hp;
    s = cast(s, card("trample"), { k: "unit", uid: s.enemies[0].uid });
    expect(s.enemies[0].hp).toBe(hp - 4);
  });

  it("Fire Blessing: attack now and a new Dawn effect", () => {
    let s = placeHeroes(fight(), card("knight"));
    s = cast(s, card("fireBlessing"), onHero(s, 0));
    expect(s.heroes[0].attack).toBe(7);
    s = daybreak(s);
    expect(s.heroes[0].attack).toBe(9);
  });

  it("Bullheaded: the hero attacks after N more Dawn effects", () => {
    let s = placeHeroes(fight([{ round: 1, enemyId: "shell" }, bossAt(9)]), card("earlyBird"));
    s = cast(s, card("bullheaded", true), onHero(s, 0));
    const hp = s.enemies[0].hp;
    for (let i = 0; i < 2; i++) s = cast(s, card("rekindle", true), onHero(s, 0));
    expect(s.enemies[0].hp).toBe(hp);
    s = daybreak(s);
    expect(s.enemies[0].hp).toBe(hp - s.heroes[0].attack);
  });

  it("Daybreak+ stays in hand at the end of the turn", () => {
    const s = withHand(fight(), [card("daybreak", true), card("daybreak")]);
    discardHand(s);
    expect(s.hand.map((c) => [c.id, c.up])).toEqual([["daybreak", true]]);
    expect(s.discard.map((c) => c.id)).toContain("daybreak");
  });

  it("Second Sunrise: Dawn effects trigger at Dusk, before the heroes attack, and the preview knows", () => {
    let s = placeHeroes(fight([{ round: 1, enemyId: "shell" }, bossAt(9)]), card("earlyBird"));
    s = cast(s, card("secondSunrise"));
    expect(s.duskDawn).toBe(true);
    const shell = s.enemies[0];
    expect(previewBattle(s).damage[shell.uid]).toBe(3);
    const { state, steps } = endTurn(s);
    const dusk = steps.findIndex((x) => x.ev.t === "phase" && x.ev.phase === "dusk");
    const heroes = steps.findIndex((x) => x.ev.t === "phase" && x.ev.phase === "hero");
    expect(dusk).toBeGreaterThan(-1);
    expect(dusk).toBeLessThan(heroes);
    // Dusk +1/+3, then Dawn again at the start of the next turn.
    expect(state.heroes[0].attack).toBe(4);
  });

  it("a unique card takes effect only once per fight: a second copy does nothing", () => {
    let s = placeHeroes(fight(), card("earlyBird"));
    s = cast(s, card("secondSunrise"));
    expect(s.duskDawn).toBe(true);
    const second = card("secondSunrise");
    // Clear the flag so that a second copy taking effect would show.
    const { state, steps } = playCard({ ...withHand(s, [second], 9), duskDawn: false }, second.uid, { k: "none" });
    expect(state.duskDawn).toBe(false);
    expect(steps.map((x) => x.ev.t)).toEqual(["play"]);
    expect(state.actions).toBe(9 - 3);
    expect(state.exhaust.map((c) => c.uid)).toContain(second.uid);
  });

  it("Astral Blessing: Flurry attacks twice", () => {
    let s = placeHeroes(fight([{ round: 1, enemyId: "shell" }, bossAt(9)]), card("knight"));
    s = cast(s, card("astralBlessing", true), onHero(s, 0));
    expect(s.heroes[0].attacks).toBe(2);
    const { steps } = endTurn(s);
    expect(steps.filter((x) => x.ev.t === "attack" && x.ev.from === s.heroes[0].uid)).toHaveLength(2);
  });

  it("Flurry doesn't add hits to a Rally attack (one a card causes)", () => {
    let s = placeHeroes(fight([{ round: 1, enemyId: "shell" }, bossAt(9)]), card("knight"));
    s = cast(s, card("astralBlessing", true), onHero(s, 0));
    const charge = card("charge");
    const after = playCard(withHand(s, [charge], 9), charge.uid, onHero(s, 0));
    expect(after.steps.filter((x) => x.ev.t === "attack")).toHaveLength(1);
  });

  it("Endless Sunrise spends every action: X times (X+1 upgraded)", () => {
    let s = placeHeroes(fight(), card("earlyBird"));
    s = cast(s, card("endlessSunrise"), { k: "none" }, 3);
    expect(s.actions).toBe(0);
    expect(s.dawnThisTurn).toBe(3);
    s = cast(s, card("endlessSunrise", true), { k: "none" }, 2);
    expect(s.dawnThisTurn).toBe(6);
    // X can be 0: the card is still playable with no actions left.
    const zero = card("endlessSunrise");
    expect(validTargets(withHand(s, [zero], 0), zero)).toEqual([{ k: "none" }]);
  });

  it("Starting Gun attacks at Dawn only if the wearer hasn't attacked this turn", () => {
    let s = placeHeroes(fight([{ round: 1, enemyId: "shell" }, bossAt(9)]), card("knight"));
    s = cast(s, card("startingGun"), onHero(s, 0));
    const hp = s.enemies[0].hp;
    s = daybreak(s);
    expect(s.enemies[0].hp).toBeLessThan(hp);
    const after = s.enemies[0].hp;
    s = daybreak(s);
    expect(s.enemies[0].hp).toBe(after);
  });

  it("Rousing Gong triggers the wearer's own Dawn effects when it attacks", () => {
    let s = placeHeroes(fight([{ round: 1, enemyId: "shell" }, bossAt(9)]), card("earlyBird"));
    s = cast(s, card("rousingGong"), onHero(s, 0));
    s = cast(s, card("charge"), onHero(s, 0));
    expect(stats(s)[0]).toEqual([3, 8]);
    expect(s.heroes[0].abilities.some((a) => a.trigger.k === "onAttack")).toBe(true);
  });

  it("worn gear brings its ability into the fight", () => {
    let run = debugAddCard(newRun(1), "morningHay", false);
    const ox = run.deck.find((c) => c.id === "ox")!;
    const hay = run.deck.find((c) => c.id === "morningHay")!;
    run = wearGear(run, hay.uid, ox.uid);
    const deck = run.deck.filter((c) => c.id === "ox" || c.id === "morningHay");
    let s = fight([bossAt(9)], [...deck, ...filler(8)]);
    s = placeHeroes(
      s,
      s.hand.find((c) => c.id === "ox")!,
    );
    s = daybreak(s);
    // Ox +1/+2 to itself, then the hay's +1/+1.
    expect(stats(s)[0]).toEqual([3 + 2, 10 + 3]);
    expect(cardDef("morningHay").up).toBeDefined();
  });
});
