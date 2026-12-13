import { describe, expect, it } from "vitest";
import "./fixtures";
import { TUNING } from "../src/data/tuning";
import { discardHand, drawCards, fightDeck } from "../src/game/deck";
import { Rng } from "../src/game/rng";
import { endTurn, goblinRound, playCard, previewBattle, startFight, validTargets } from "../src/game/fight";
import type { Arrival, CardInst, FightDef, FightState, PlayTarget } from "../src/game/types";

let nextUid = 1000;
const card = (id: string, up = false): CardInst => ({ uid: nextUid++, id, up });

function fight(script: Arrival[], opts: Partial<FightDef> = {}, deck: CardInst[] = filler(10)): FightState {
  const def: FightDef = { id: "test", name: "Test", island: 1, scale: 1, goblin: false, script, ...opts };
  return startFight(deck, def, 7).state;
}
const filler = (n: number) => Array.from({ length: n }, () => card("rummage"));
const bossAt = (round: number): Arrival => ({ round, enemyId: "duskmaw" });

/** Puts these cards in hand (replacing it) with full actions. */
function withHand(s: FightState, cards: CardInst[], actions = 9): FightState {
  return { ...s, hand: cards, actions };
}

function play(s: FightState, c: CardInst, target: PlayTarget = { k: "none" }): FightState {
  return playCard(s, c.uid, target).state;
}

/** Plays hero cards into the rightmost gap, in order. */
function placeHeroes(s: FightState, ...cards: CardInst[]): FightState {
  s = withHand(s, cards, 9);
  for (const c of cards) s = play(s, c, { k: "gap", index: s.heroes.length });
  return s;
}

describe("deck piles", () => {
  it("played cards go to limbo; end of turn sends hand to discard, temporary cards to exhaust, then limbo to discard", () => {
    const jav = card("javelin");
    const keep = card("snort");
    const prank = card("hesitation");
    let s = withHand(fight([{ round: 1, enemyId: "shell" }, bossAt(5)]), [jav, keep, prank]);
    s = play(s, jav, { k: "unit", uid: s.enemies[0].uid });
    expect(s.limbo.map((c) => c.uid)).toEqual([jav.uid]);
    expect(s.hand.map((c) => c.uid)).toEqual([keep.uid, prank.uid]);
    discardHand(s);
    expect(s.exhaust.map((c) => c.uid)).toEqual([prank.uid]);
    expect(s.discard.map((c) => c.uid)).toEqual([keep.uid, jav.uid]);
    expect(s.limbo).toEqual([]);
  });

  it("drawing from an empty draw pile shuffles the discard pile in, but not limbo", () => {
    const s = fight([bossAt(5)]);
    const inLimbo = card("spark");
    s.discard = [...s.draw, ...s.hand];
    s.draw = [];
    s.hand = [];
    s.limbo = [inLimbo];
    const total = s.discard.length;
    drawCards(s, 4);
    expect(s.hand).toHaveLength(4);
    expect(s.draw).toHaveLength(total - 4);
    expect(s.discard).toEqual([]);
    expect(s.limbo).toEqual([inLimbo]);
    expect(s.hand).not.toContain(inLimbo);
  });

  it("exhaust cards go to exhaust, not limbo", () => {
    const focus = card("focus");
    let s = withHand(fight([bossAt(5)]), [focus], 3);
    s = play(s, focus);
    expect(s.exhaust.map((c) => c.uid)).toEqual([focus.uid]);
    expect(s.actions).toBe(4);
  });

  it("the opening hand always holds a hero", () => {
    for (let seed = 1; seed < 40; seed++) {
      const deck = [card("ox", true), ...filler(11)];
      const s = startFight(deck, { id: "t", name: "t", island: 1, scale: 1, goblin: false, script: [bossAt(4)] }, seed).state;
      expect(s.hand.some((c) => c.id === "ox")).toBe(true);
      expect(s.hand.length + s.draw.length).toBe(12);
    }
  });

  it("at fight start, heroes are dealt into the top third of the deck; later reshuffles are plain", () => {
    const rng = new Rng(11);
    for (let i = 0; i < 40; i++) {
      const deck = [card("knight"), card("squire"), card("priest"), ...filler(15)];
      const pile = fightDeck(deck, rng, 4);
      expect(pile).toHaveLength(18);
      // Top of the pile is the end of the array: every hero sits in the top 6, and one is in the top 4.
      expect(pile.slice(-6).filter((c) => ["knight", "squire", "priest"].includes(c.id))).toHaveLength(3);
      expect(pile.slice(-4).some((c) => ["knight", "squire", "priest"].includes(c.id))).toBe(true);
    }
    // More heroes than a third of the deck: the top grows to hold them all.
    const many = fightDeck([card("knight"), card("squire"), card("priest"), card("ox", true), ...filler(2)], rng, 4);
    expect(many.slice(-4).every((c) => c.id !== "rummage")).toBe(true);
    // Drawing from an empty pile reshuffles the discard without the bias.
    const s = fight([bossAt(9)]);
    const discard = [...filler(9), card("knight")];
    const t = { ...s, draw: [], hand: [], discard };
    drawCards(t, 1);
    expect(t.draw.length + t.hand.length).toBe(10);
  });

  it("unplayable and unaffordable cards have no targets", () => {
    const s = withHand(fight([bossAt(5)]), [card("hesitation"), card("spear")], 1);
    expect(validTargets(s, s.hand[0])).toEqual([]);
    expect(validTargets(s, s.hand[1])).toEqual([]);
  });
});

describe("heroes on the board", () => {
  it("inserts heroes at any gap, then only offers replacement at 4", () => {
    const [a, b, c, d, e] = [card("knight"), card("squire"), card("priest"), card("knight"), card("squire")];
    let s = withHand(fight([bossAt(5)]), [a, b, c, d, e]);
    expect(validTargets(s, a)).toEqual([{ k: "gap", index: 0 }]);
    s = play(s, a, { k: "gap", index: 0 });
    s = play(s, b, { k: "gap", index: 0 }); // left of the knight
    s = play(s, c, { k: "gap", index: 1 }); // between them
    expect(s.heroes.map((h) => h.id)).toEqual(["squire", "priest", "knight"]);
    s = play(s, d, { k: "gap", index: 3 });
    expect(validTargets(s, e).every((t) => t.k === "replace")).toBe(true);
    expect(validTargets(s, e)).toHaveLength(4);
  });

  it("a replaced hero goes to exhaust and its equipment to discard", () => {
    const [k, sword, q, p, k2, sq] = [card("knight"), card("sword"), card("squire"), card("priest"), card("knight"), card("squire")];
    let s = placeHeroes(fight([bossAt(5)]), k, q, p, k2);
    s = withHand(s, [sword, sq]);
    const knight = s.heroes[0];
    s = play(s, sword, { k: "unit", uid: knight.uid });
    expect(s.heroes[0].attack).toBe(7);
    s = play(s, sq, { k: "replace", uid: knight.uid });
    expect(s.heroes[0].id).toBe("squire");
    expect(s.exhaust.map((c) => c.uid)).toContain(k.uid);
    expect(s.discard.map((c) => c.uid)).toContain(sword.uid);
  });

  it("in a fight, any hero takes any amount of equipment, whatever its slots", () => {
    const swords = Array.from({ length: 5 }, () => card("sword"));
    let s = placeHeroes(fight([bossAt(5)]), card("knight"));
    s = withHand(s, swords, 9);
    const knight = s.heroes[0];
    expect(knight.slots).toBe(1);
    for (const sw of swords) s = play(s, sw, { k: "unit", uid: knight.uid });
    expect(s.heroes[0].equipment).toHaveLength(5);
    expect(s.heroes[0].attack).toBe(3 + 5 * 4);
  });

  it("worn gear isn't drawn, comes into play on its hero, and leaves with it", () => {
    const knight = card("knight", true);
    const sword = { ...card("sword"), on: knight.uid };
    const shield = { ...card("shieldEq"), on: knight.uid };
    const loose = card("sword");
    let s = startFight([knight, sword, shield, loose, ...filler(8)], { id: "t", name: "t", island: 1, scale: 1, goblin: false, script: [bossAt(9)] }, 3).state;
    const piles = [...s.draw, ...s.hand].map((c) => c.uid);
    expect(piles).not.toContain(sword.uid);
    expect(piles).not.toContain(shield.uid);
    expect(piles).toContain(loose.uid);
    s = withHand(s, [s.hand.find((c) => c.uid === knight.uid) ?? knight, s.hand.find((c) => c.uid === loose.uid) ?? loose, card("knight")]);
    s = play(s, s.hand[0], { k: "gap", index: 0 });
    expect(s.heroes[0].equipment.map((c) => c.uid)).toEqual([sword.uid, shield.uid]);
    expect([s.heroes[0].attack, s.heroes[0].hp]).toEqual([4 + 4, 8 + 6]);
    s = play(s, s.hand[0], { k: "unit", uid: s.heroes[0].uid }); // a loose sword on top
    s = withHand(s, [card("knight"), card("squire"), card("priest"), card("squire")]);
    for (let i = 0; i < 3; i++) s = play(s, s.hand[0], { k: "gap", index: s.heroes.length });
    s = play(s, s.hand[0], { k: "replace", uid: s.heroes[0].uid });
    // Only the sword played in the fight goes to discard.
    expect(s.discard.map((c) => c.uid)).toEqual([loose.uid]);
  });
});

describe("round order and abilities", () => {
  it("heroes attack left to right into the leftmost enemy, then enemies into the leftmost hero", () => {
    const script: Arrival[] = [{ round: 1, enemyId: "shell" }, { round: 1, enemyId: "hound" }, bossAt(9)];
    let s = placeHeroes(fight(script), card("knight"), card("squire"));
    const [knight, squire] = s.heroes;
    const [shell, hound] = s.enemies;
    const attacks = endTurn(s).steps.flatMap(({ ev }) => (ev.t === "attack" ? [[ev.from, ev.to]] : []));
    expect(attacks).toEqual([
      [knight.uid, shell.uid],
      [squire.uid, shell.uid],
      [shell.uid, knight.uid],
      [hound.uid, knight.uid],
    ]);
  });

  it("with no heroes, enemies hit the player's HP", () => {
    const s = fight([{ round: 1, enemyId: "hound" }, bossAt(9)]);
    const after = endTurn(s).state;
    expect(after.playerHp).toBe(TUNING.playerHp - 3);
  });

  it("dead units leave and the next attack hits the next one in line", () => {
    const script: Arrival[] = [{ round: 1, enemyId: "imp" }, { round: 1, enemyId: "shell" }, bossAt(9)];
    let s = fight(script);
    s.enemies[0].hp = 4;
    s = placeHeroes(s, card("knight", true), card("knight", true));
    const shell = s.enemies[1];
    s = endTurn(s).state;
    expect(s.enemies.map((e) => e.uid)).toEqual([shell.uid]);
    expect(s.enemies[0].hp).toBeLessThan(shell.hp);
  });

  it("Dawn first triggers on the turn after a hero is played", () => {
    let s = placeHeroes(fight([bossAt(9)]), card("knight"), card("ox", true), card("squire"), card("priest"));
    expect(s.heroes.map((h) => h.attack)).toEqual([3, 3, 2, 1]);
    s = endTurn(s).state;
    // Ox: +1/+2 to itself; Squire: 3 shield to itself.
    expect(s.heroes.map((h) => [h.attack, h.hp])).toEqual([
      [3, 6],
      [4, 12],
      [2, 6],
      [1, 6],
    ]);
    expect(s.heroes[2].shield).toBe(3);
  });

  it("shields expire at cleanup", () => {
    let s = placeHeroes(fight([bossAt(9)]), card("knight"));
    s = withHand(s, [card("brace")]);
    s = play(s, s.hand[0], { k: "unit", uid: s.heroes[0].uid });
    expect(s.heroes[0].shield).toBe(8);
    s = endTurn(s).state;
    expect(s.heroes[0].shield).toBe(0);
  });

  it("Knight's bonus lands before its own hit", () => {
    let s = placeHeroes(fight([{ round: 1, enemyId: "shell" }, bossAt(9)]), card("knight"));
    const { state, steps } = endTurn(s);
    const hit = steps.find(({ ev }) => ev.t === "hit")!.ev;
    expect(hit).toMatchObject({ t: "hit", amount: 4 });
    expect(state.heroes[0].attack).toBe(4);
    expect(state.heroes[0].maxHp).toBe(7);
  });

  it("Priest counts cards played after it enters, across turns", () => {
    let s = placeHeroes(fight([bossAt(9)]), card("knight"), card("priest"));
    expect(s.heroes[1].counter).toBe(0); // its own card doesn't count
    s = withHand(s, [card("rummage"), card("rummage")]);
    s = play(s, s.hand[0]);
    s = play(s, s.hand[0]);
    expect(s.heroes.map((h) => h.attack)).toEqual([3, 1]);
    s = endTurn(s).state;
    s = withHand(s, [card("rummage")]);
    s = play(s, s.hand[0]);
    expect(s.heroes.map((h) => [h.attack, h.hp])).toEqual([
      [4, 7],
      [2, 7],
    ]);
  });

  it("Gore buffs and attacks the leftmost enemy now", () => {
    let s = placeHeroes(fight([{ round: 1, enemyId: "shell" }, bossAt(9)]), card("ox", true));
    s = withHand(s, [card("gore")]);
    const hp = s.enemies[0].hp;
    s = play(s, s.hand[0], { k: "unit", uid: s.heroes[0].uid });
    expect(s.enemies[0].hp).toBe(hp - 5);
    expect(s.limbo).toHaveLength(1);
  });
});

describe("fight script, gold and endings", () => {
  it("the goblin enters on the right at 3/4 of the way to the boss, can be hit, and leaves after one round", () => {
    const at = goblinRound(4);
    expect(at).toBe(3);
    let s = fight([{ round: 1, enemyId: "shell" }, bossAt(4)], { goblin: true });
    while (s.round < at) s = endTurn(s).state;
    expect(s.enemies.map((e) => !!e.goblin)).toEqual([false, true]);
    s = withHand(s, [card("javelin")]);
    expect(validTargets(s, s.hand[0])).toContainEqual({ k: "unit", uid: s.enemies[1].uid });
    s = endTurn(s).state;
    expect(s.enemies.some((e) => e.goblin)).toBe(false);
  });

  it("the goblin pays gold per chunk of damage, and a bonus if killed", () => {
    let s = fight([bossAt(4)], { goblin: true });
    while (!s.enemies.some((e) => e.goblin)) s = endTurn(s).state;
    const goblin = s.enemies[0];
    s = withHand(s, [card("javelin"), card("javelin"), card("meteor", true), card("meteor", true)]);
    s = play(s, s.hand[0], { k: "unit", uid: goblin.uid }); // 5 damage: one chunk
    expect(s.gold).toBe(TUNING.goblin.goldPerChunk[0]);
    s = play(s, s.hand[0], { k: "unit", uid: goblin.uid }); // 10
    expect(s.gold).toBe(2 * TUNING.goblin.goldPerChunk[0]);
    s = play(s, s.hand[0], { k: "unit", uid: goblin.uid });
    s = play(s, s.hand[0], { k: "unit", uid: goblin.uid }); // dead (70 hp)
    expect(s.enemies.some((e) => e.goblin)).toBe(false);
    expect(s.gold).toBe((goblin.maxHp / TUNING.goblin.chunk) * TUNING.goblin.goldPerChunk[0] + TUNING.goblin.killBonus[0]);
  });

  it("killing the boss wins, with the full speed bonus on its arrival round, less a step per extra round", () => {
    const killBoss = (s: FightState) => {
      s = withHand(s, [card("meteor", true), card("meteor", true)]);
      s = { ...s, enemies: s.enemies.map((e) => (e.boss ? { ...e, hp: 40 } : e)) };
      s = play(s, s.hand[0], { k: "unit", uid: s.enemies.find((e) => e.boss)!.uid });
      return play(s, s.hand[0], { k: "unit", uid: s.enemies.find((e) => e.boss)!.uid });
    };
    let s = fight([{ round: 1, enemyId: "hound" }, bossAt(2)]);
    s = endTurn(s).state;
    const fast = killBoss(s);
    expect(fast.status).toBe("won");
    expect(fast.enemies).toEqual([]); // the rest flee
    expect(fast.rewards).toMatchObject({ base: TUNING.fightGold[0], speed: TUNING.speedBonus[0], bossRounds: 0 });
    const slow = killBoss(endTurn(endTurn(s).state).state);
    expect(slow.rewards!.speed).toBe(TUNING.speedBonus[0] - 2 * TUNING.speedStep[0]);
    expect(slow.gold).toBe(TUNING.fightGold[0] + slow.rewards!.speed);
  });

  it("the fight is lost when player HP hits 0", () => {
    let s = fight([{ round: 1, enemyId: "brute" }, bossAt(19)]);
    while (s.status === "player") s = endTurn(s).state;
    expect(s.status).toBe("lost");
    expect(s.lostReason).toBe("hp");
    expect(s.playerHp).toBe(0);
  });

  it("the fight is lost after the hidden round cap", () => {
    let s = fight([bossAt(30)]);
    let rounds = 0;
    while (s.status === "player") {
      s = endTurn(s).state;
      rounds++;
    }
    expect(s.lostReason).toBe("cap");
    expect(rounds).toBe(TUNING.roundCap);
  });
});

describe("damage preview", () => {
  it("matches the real battle phase", () => {
    const script: Arrival[] = [{ round: 1, enemyId: "imp" }, { round: 1, enemyId: "hound" }, { round: 1, enemyId: "wisp" }, bossAt(3)];
    let s = placeHeroes(fight(script), card("knight", true), card("ox", true), card("squire"));
    for (let turn = 0; turn < 4 && s.status === "player"; turn++) {
      const preview = previewBattle(s);
      const before = new Map([...s.heroes, ...s.enemies].map((u) => [u.uid, u]));
      const { state, steps } = endTurn(s);
      const deaths = new Set(steps.flatMap(({ ev }) => (ev.t === "death" ? [ev.uid] : [])));
      for (const [uid, u] of before) {
        const after = [...state.heroes, ...state.enemies].find((x) => x.uid === uid);
        if (deaths.has(uid)) expect(preview.dies[uid]).toBe(true);
        else if (after && (preview.damage[uid] ?? 0) > 0) {
          // HP after = HP before − previewed damage + whatever Dawn added at the start of the next round.
          const dawn = after.maxHp - u.maxHp;
          expect(after.hp).toBe(u.hp - preview.damage[uid] + dawn);
        }
      }
      s = state;
    }
  });
});
