import { describe, expect, it } from "vitest";
import "./fixtures";
import { cardDef, SPIRIT_CARDS } from "../src/data/cards";
import { eventInfo } from "../src/data/events";
import { SPIRIT_MECHANICS } from "../src/data/mechanics";
import { TUNING } from "../src/data/tuning";
import { cardCost, cardText } from "../src/game/cards";
import { canAfford, endTurn, playCard, previewBattle, startFight, validTargets } from "../src/game/fight";
import { collectWin, debugJump, debugWin, newRun, openNode } from "../src/game/run";
import type { Arrival, CardInst, FightDef, FightState, PlayTarget, Unit } from "../src/game/types";

let nextUid = 9000;
const card = (id: string, up = false): CardInst => ({ uid: nextUid++, id, up });
const filler = (n: number) => Array.from({ length: n }, () => card("rummage"));
const bossAt = (round: number): Arrival => ({ round, enemyId: "duskmaw" });

function fight(script: Arrival[] = [bossAt(9)], deck: CardInst[] = filler(10)): FightState {
  const def: FightDef = { id: "test", name: "Test", island: 1, scale: 1, goblin: false, script };
  return startFight(deck, def, 7).state;
}
const withHand = (s: FightState, cards: CardInst[], actions = 9): FightState => ({ ...s, hand: cards, actions });
const play = (s: FightState, c: CardInst, target: PlayTarget = { k: "none" }) => playCard(s, c.uid, target).state;
const cast = (s: FightState, c: CardInst, target: PlayTarget = { k: "none" }, actions = 9) => play(withHand(s, [c], actions), c, target);
const on = (u: Unit): PlayTarget => ({ k: "unit", uid: u.uid });
function placeHeroes(s: FightState, ...cards: CardInst[]): FightState {
  s = withHand(s, cards, 9);
  for (const c of cards) s = play(s, c, { k: "gap", index: s.heroes.length });
  return s;
}
/** A fight with one enemy of this kind in front on round 1. */
const versus = (enemyId: string) => fight([{ round: 1, enemyId }, bossAt(9)]);

describe("starter deck cards", () => {
  it("one per spirit, each with text, an element, and Rat's and Ox's the only ones without an upgrade", () => {
    expect(SPIRIT_CARDS).toHaveLength(12);
    for (const c of SPIRIT_CARDS) {
      expect(cardText({ uid: 1, id: c.id, up: false }), c.id).toMatch(/\w/);
      expect(c.element, c.id).toBeDefined();
    }
    expect(SPIRIT_CARDS.filter((c) => !c.up).map((c) => c.spirit)).toEqual(["rat", "ox"]);
  });

  it("Hesitation is an unplayable, temporary nightmare", () => {
    const h = cardDef("hesitation");
    expect(h.category).toBe("nightmare");
    expect(h.up).toBeUndefined();
    expect(cardText({ uid: 1, id: "hesitation", up: false })).toBe("Unplayable. Temporary.");
    const c = card("hesitation");
    expect(validTargets(withHand(fight(), [c]), c)).toEqual([]);
  });

  it("Ox: Dawn +1/+2 to itself, and a Yoke that names the ally to its left", () => {
    expect(cardText({ uid: 1, id: "ox", up: true })).toBe("Shares damage with Left Ally.\nDawn: gain +1/+2");
  });
});

describe("Ward", () => {
  it("applies after Shield: it negates whatever gets past Shield, one stack per hit, and lasts until it breaks", () => {
    let s = placeHeroes(versus("brute"), card("squire"));
    s = { ...s, enemies: [{ ...s.enemies[0], hp: 100 }] };
    s = cast(s, card("rake"), on(s.enemies[0]));
    expect(s.heroes[0].ward).toBe(1);
    s = cast(s, card("rake"), on(s.enemies[0]));
    s = cast(s, card("snort"), on(s.heroes[0]));
    expect(s.heroes[0].ward).toBe(2);
    const hp = s.heroes[0].hp;
    // Round 1: Snort's 5 Shield takes the brute's whole hit of 5, so the Ward never comes into it.
    let { state, steps } = endTurn(s);
    expect(steps.some(({ ev }) => ev.t === "hit" && ev.warded)).toBe(false);
    expect([state.heroes[0].hp, state.heroes[0].ward]).toEqual([hp, 2]);
    // Round 2: the squire's Dawn gives 3 Shield; the 2 that get past it break one Ward.
    expect(state.heroes[0].shield).toBe(3);
    ({ state, steps } = endTurn(state));
    expect(steps.some(({ ev }) => ev.t === "hit" && ev.warded && ev.blocked === 3)).toBe(true);
    expect([state.heroes[0].hp, state.heroes[0].ward]).toEqual([hp, 1]);
  });

  it("Rake gives Ward to the leftmost hero, whatever the target", () => {
    let s = placeHeroes(versus("shell"), card("knight"), card("squire"));
    s = cast(s, card("rake", true), on(s.enemies[0]));
    expect(s.heroes.map((h) => h.ward)).toEqual([1, 0]);
    expect(s.enemies[0].hp).toBe(s.enemies[0].maxHp - 10);
  });
});

describe("Ox's Yoke", () => {
  it("takes half of each hit on the ally to its left (rounded down)", () => {
    let s = placeHeroes(versus("brute"), card("squire"), card("ox", true));
    const [squire, ox] = s.heroes;
    const brute = s.enemies[0].attack;
    s = endTurn(s).state;
    expect(s.heroes[0].hp).toBe(squire.hp - (brute - Math.floor(brute / 2)));
    expect(s.heroes[1].hp).toBe(ox.hp - Math.floor(brute / 2) + 2); // +2 HP from Ox's Dawn next round
  });

  it("doesn't share a hit that Ward negates, or hits on Ox itself", () => {
    let s = placeHeroes(versus("brute"), card("ox", true), card("knight"));
    const oxHp = s.heroes[0].hp;
    const brute = s.enemies[0].attack;
    s = endTurn(s).state;
    expect(s.heroes[0].hp).toBe(oxHp - brute + 2);
    expect(s.heroes[1].hp).toBe(s.heroes[1].maxHp);

    let t = placeHeroes(versus("brute"), card("knight"), card("ox", true));
    t = cast(t, card("rake"), on(t.enemies[0]));
    const oxBefore = t.heroes[1].hp;
    t = endTurn(t).state;
    expect(t.heroes[1].hp).toBe(oxBefore + 2);
  });

  it("only shares what gets past the ally's Shield", () => {
    const brute = placeHeroes(versus("brute"), card("knight"), card("ox", true)).enemies[0].attack;
    for (const shield of [brute, brute - 3]) {
      let s = placeHeroes(versus("brute"), card("knight"), card("ox", true));
      s = { ...s, heroes: [{ ...s.heroes[0], shield }, s.heroes[1]] };
      const [knight, ox] = s.heroes;
      s = endTurn(s).state;
      const through = brute - shield;
      expect(s.heroes[1].hp, `shield ${shield}`).toBe(ox.hp - Math.floor(through / 2) + 2);
      // The Knight gets +1/+1 when it attacks.
      expect(s.heroes[0].hp, `shield ${shield}`).toBe(knight.hp + 1 - (through - Math.floor(through / 2)));
    }
  });

  it("is in the damage preview", () => {
    const s = placeHeroes(versus("brute"), card("knight"), card("ox", true));
    const p = previewBattle(s);
    expect(p.damage[s.heroes[1].uid]).toBe(Math.floor(s.enemies[0].attack / 2));
  });
});

describe("Chill and Poison", () => {
  it("Chill lowers attack and halves at cleanup; Chill at or above attack is Frozen", () => {
    let s = placeHeroes(versus("hound"), card("ox", true));
    const hound = s.enemies[0];
    s = cast(s, card("frozenFangs", true), on(hound));
    expect(s.enemies[0].chill).toBe(3);
    const oxHp = s.heroes[0].hp;
    const { state, steps } = endTurn(s);
    // Hound attack 3, Chill 3: Frozen, no attack.
    expect(steps.some(({ ev }) => ev.t === "attack" && ev.from === hound.uid)).toBe(false);
    expect(state.heroes[0].hp).toBe(oxHp + 2);
    expect(state.enemies[0].chill).toBe(1);
  });

  it("Poison ticks at the end of the enemy phase, past Shield, then drops by 1", () => {
    let s = placeHeroes(versus("shell"), card("squire"));
    s = cast(s, card("frozenFangs"), on(s.enemies[0]));
    const shell = s.enemies[0];
    s = { ...s, enemies: [{ ...s.enemies[0], shield: 50 }] };
    const { state, steps } = endTurn(s);
    const hits = steps.filter(({ ev }) => ev.t === "hit" && ev.uid === shell.uid).map(({ ev }) => ev);
    // The squire's hit is absorbed by the shield; the poison isn't.
    expect(hits.at(-1)).toEqual({ t: "hit", uid: shell.uid, amount: 3, blocked: 0 });
    expect(state.enemies[0].hp).toBe(shell.hp - 3);
    expect(state.enemies[0].poison).toBe(2);
  });

  it("Poison can kill the boss and win the fight", () => {
    let s = fight([bossAt(1)]);
    const boss = s.enemies[0];
    s = { ...s, enemies: [{ ...boss, hp: 2, poison: 5 }] };
    expect(endTurn(s).state.status).toBe("won");
  });
});

describe("Heal and Overgrowth", () => {
  it("heals up to max HP; Overgrowth turns the excess into max HP only", () => {
    let s = placeHeroes(fight(), card("knight"));
    s = { ...s, heroes: [{ ...s.heroes[0], hp: 4 }] };
    s = cast(s, card("moonHerb", true), on(s.heroes[0]));
    // 8 healing, 2 missing: 6 over, so +6 max HP; current HP stops at the old max.
    expect([s.heroes[0].hp, s.heroes[0].maxHp]).toEqual([6, 12]);
    s = cast(s, card("moonHerb"), on(s.heroes[0]));
    expect([s.heroes[0].hp, s.heroes[0].maxHp]).toEqual([11, 12]);
  });
});

describe("other starter effects", () => {
  it("Guard: Shield on a hero, and Starlight restores your own HP up to your max", () => {
    let s = placeHeroes(fight(), card("knight"));
    s.playerHp = 10;
    s = cast(s, card("guard"), on(s.heroes[0]));
    expect(s.heroes[0].shield).toBe(8);
    expect(s.playerHp).toBe(15);
    s.playerHp = s.maxHp - 2;
    expect(cast(s, card("guard", true), on(s.heroes[0])).playerHp).toBe(s.maxHp);
    expect(cardText(card("guard"))).toBe("Target Ally gains 8 Shield. Starlight 5.");
  });

  it("Scurry: the drawn card costs 2 less until played", () => {
    let s = fight();
    const spear = card("rummage");
    s = { ...withHand(s, [card("scurry")], 1), draw: [...s.draw, spear] };
    s = play(s, s.hand[0]);
    const drawn = s.hand.find((c) => c.uid === spear.uid)!;
    expect(cardCost(drawn)).toBe(0);
    expect(canAfford(s, drawn)).toBe(true);
    s = cast(s, drawn, { k: "none" }, 0);
    expect(s.limbo.at(-1)!.discount).toBeUndefined();
  });

  it("Headbutt moves the enemy left", () => {
    let s = fight([{ round: 1, enemyId: "imp" }, { round: 1, enemyId: "hound" }, { round: 1, enemyId: "shell" }, bossAt(9)]);
    const shell = s.enemies[2];
    s = cast(s, card("headbutt", true), on(shell));
    expect(s.enemies.map((e) => e.id)).toEqual(["shell", "imp", "hound"]);
    expect(s.enemies[0].hp).toBe(shell.hp - 5);
  });

  it("Gorge buffs X times (X+1 upgraded)", () => {
    let s = placeHeroes(fight(), card("knight"));
    s = cast(s, card("gorge"), on(s.heroes[0]), 3);
    expect([s.heroes[0].attack, s.heroes[0].maxHp]).toEqual([3 + 6, 6 + 6]);
    s = cast(s, card("gorge", true), on(s.heroes[0]), 0);
    expect([s.heroes[0].attack, s.heroes[0].maxHp]).toEqual([11, 14]);
  });

  it("Monkey See, Monkey Do copies the next card on the same target, at the same X", () => {
    let s = placeHeroes(versus("shell"), card("knight"));
    s = cast(s, card("monkeySee"));
    expect(s.echo).toBe(1);
    const gorge = card("gorge");
    s = play(withHand(s, [gorge], 2), gorge, on(s.heroes[0]));
    expect(s.echo).toBe(0);
    expect(s.heroes[0].attack).toBe(3 + 4 + 4);
    // The copy fizzles if its target died.
    s = cast(s, card("monkeySee"));
    const shell = s.enemies[0];
    s = { ...s, enemies: [{ ...shell, hp: 5 }] };
    s = cast(s, card("javelin"), on(shell));
    expect(s.enemies.find((e) => e.uid === shell.uid)).toBeUndefined();
    expect(s.echo).toBe(0);
  });

  it("Monkey See, Monkey Do doesn't copy a hero", () => {
    let s = cast(fight(), card("monkeySee"));
    s = placeHeroes(s, card("knight"));
    expect(s.heroes).toHaveLength(1);
    expect(s.echo).toBe(0);
  });
});

describe("island rewards", () => {
  it("+1 action after the floor 4 boss, +1 draw after the floor 8 boss", () => {
    let run = debugJump(newRun(3), 4);
    run = openNode(run, run.nodes.findIndex((n) => n.kind === "fight")).run;
    expect(run.fight!.actions).toBe(TUNING.actionsPerTurn);
    run = collectWin(debugWin(run).run);
    expect([run.bonusActions, run.bonusDraw]).toEqual([1, 0]);
    run = debugJump(run, 8);
    run = collectWin(debugWin(openNode(run, run.nodes.findIndex((n) => n.kind === "fight")).run).run);
    expect([run.bonusActions, run.bonusDraw]).toEqual([1, 1]);
    run = debugJump(run, 9);
    run = openNode(run, run.nodes.findIndex((n) => n.kind === "fight")).run;
    expect(run.fight!.actions).toBe(TUNING.actionsPerTurn + 1);
    expect(run.fight!.hand).toHaveLength(TUNING.drawPerTurn + 1);
  });
});

describe("spirit merchants and packages", () => {
  it("Pig never meets Pig's Trough: a plain stall with the same service takes its place", () => {
    expect(eventInfo("trough", "ox")).toMatchObject({ name: "Pig's Trough", spirit: "pig" });
    expect(eventInfo("trough", "pig").spirit).toBeUndefined();
    expect(eventInfo("trough", "pig").name).not.toContain("Pig");
  });

  it("Plunder is Rat's and Pig's; Hoard is Dragon's and Monkey's", () => {
    const owners = (m: string) => Object.entries(SPIRIT_MECHANICS).flatMap(([k, ms]) => ((ms as string[]).includes(m) ? [k] : []));
    expect(owners("plunder")).toEqual(["rat", "pig"]);
    expect(owners("hoard")).toEqual(["dragon", "monkey"]);
  });
});
