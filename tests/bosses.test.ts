import { describe, expect, it } from "vitest";
import "./fixtures";
import { cardDef, registerCards } from "../src/data/cards";
import { BOSS_POOLS, enemyDef } from "../src/data/enemies";
import { TUNING } from "../src/data/tuning";
import { levelText } from "../src/game/cards";
import { discardHand, drawCards } from "../src/game/deck";
import { countdown } from "../src/game/bosses";
import { endTurn, playCard, power, startFight, type FightOptions } from "../src/game/fight";
import { makeFloor, newRun } from "../src/game/run";
import type { Arrival, CardInst, FightState, PlayTarget, Step } from "../src/game/types";

registerCards([
  { id: "woodDart", name: "Wood Dart", category: "standard", rarity: "common", element: "wood", base: { cost: 0, target: "enemy", effects: [{ k: "damage", n: 10 }] } },
  { id: "metalDart", name: "Metal Dart", category: "standard", rarity: "common", element: "metal", base: { cost: 0, target: "enemy", effects: [{ k: "damage", n: 10 }] } },
]);

let nextUid = 5000;
const card = (id: string): CardInst => ({ uid: nextUid++, id, up: false });
const filler = (n: number) => Array.from({ length: n }, () => card("rummage"));

/** A fight on island 1 at scale 1, so enemy stats are the data's. */
function fight(script: Arrival[] | string, opts: FightOptions = {}): FightState {
  const s = typeof script === "string" ? [{ round: 1, enemyId: script }] : script;
  return startFight(filler(10), { id: "test", name: "Test", island: 1, scale: 1, goblin: false, script: s }, 7, opts).state;
}

/** A fight on another island, at scale 1. */
function islandFight(island: number, id: string): FightState {
  return startFight(filler(10), { id: "test", name: "Test", island, scale: 1, goblin: false, script: [{ round: 1, enemyId: id }] }, 7).state;
}

function play(s: FightState, c: CardInst, target: PlayTarget = { k: "none" }): FightState {
  return playCard({ ...s, hand: [...s.hand, c], actions: 9 }, c.uid, target).state;
}
const hit = (s: FightState, id: string, i = 0) => play(s, card(id), { k: "unit", uid: s.enemies[i].uid });

/** Places heroes (left to right) and gives them this much HP, so the enemies don't end the test early. */
function heroes(s: FightState, hp: number, ...ids: string[]): FightState {
  for (const id of ids) s = play(s, card(id), { k: "gap", index: s.heroes.length });
  for (const h of s.heroes) h.hp = h.maxHp = hp;
  return s;
}

function turn(s: FightState): { s: FightState; steps: Step[] } {
  const r = endTurn(s);
  return { s: r.state, steps: r.steps };
}
const ids = (s: FightState) => s.enemies.map((e) => e.id);
const allCards = (s: FightState) => [...s.draw, ...s.hand, ...s.discard];
const count = (s: FightState, id: string) => allCards(s).filter((c) => c.id === id).length;
const attacksFrom = (steps: Step[], uid: number) => steps.flatMap(({ ev }) => (ev.t === "attack" && ev.from === uid ? [ev.to] : []));

describe("enemy HP", () => {
  it("Imps hit for 1 on island 1 and 2 from island 2; island 3 bosses get double HP", () => {
    expect(islandFight(1, "imp").enemies[0].attack).toBe(1);
    expect(islandFight(2, "imp").enemies[0].attack).toBe(2);
    expect(islandFight(3, "imp").enemies[0].attack).toBe(2);
    const hp = (island: number, id: string) => islandFight(island, id).enemies[0].maxHp;
    expect(hp(3, "insomnia")).toBe(Math.round(enemyDef("insomnia").hp * TUNING.islandHp[2] * TUNING.enemyHp * 2));
    expect(hp(3, "brute")).toBe(Math.round(enemyDef("brute").hp * TUNING.islandHp[2] * TUNING.enemyHp));
    expect(hp(2, "fusewick")).toBe(Math.round(enemyDef("fusewick").hp * TUNING.islandHp[1] * TUNING.enemyHp));
  });

  it("every enemy but the goblin gets TUNING.enemyHp times its HP", () => {
    const s = fight([
      { round: 1, enemyId: "brute" },
      { round: 1, enemyId: "goblin" },
    ]);
    expect(s.enemies.map((e) => e.maxHp)).toEqual([enemyDef("brute").hp * TUNING.enemyHp, enemyDef("goblin").hp]);
  });
});

describe("boss pools", () => {
  it("every pool entry is a boss with rules text, and each island draws a different boss per floor", () => {
    for (const pool of BOSS_POOLS) for (const id of pool) expect(enemyDef(id).boss && enemyDef(id).ability).toBeTruthy();
    const run = newRun(3);
    const met = [run.nodes.find((n) => n.kind === "fight")!.bossId!];
    for (let f = 2; f <= 4; f++) met.push(makeFloor(run, f).find((n) => n.kind === "fight")!.bossId!);
    expect(new Set(met).size).toBe(4);
    for (const id of met) expect(BOSS_POOLS[0]).toContain(id);
    expect(BOSS_POOLS[1]).toContain(makeFloor(run, 5).find((n) => n.kind === "fight")!.bossId);
  });

  it("Lethargy costs 1, draws a card and exhausts", () => {
    const def = cardDef("lethargy");
    expect(def.base.cost).toBe(1);
    expect(levelText(def, def.base)).toMatch(/^Exhaust\. Draw/);
  });
});

describe("island 1 bosses", () => {
  it("Echo Bat hits the second hero every other round", () => {
    let s = heroes(fight("echoBat"), 50, "squire", "squire");
    const bat = s.enemies[0].uid;
    let r = turn(s);
    expect(attacksFrom(r.steps, bat)).toEqual([s.heroes[0].uid]);
    s = r.s;
    r = turn(s);
    expect(attacksFrom(r.steps, bat)).toEqual([s.heroes[1].uid]);
  });

  it("Mischief's headbutt charges the hero and sends it tumbling", () => {
    const s = heroes(fight("mischief"), 50, "squire", "priest");
    const front = s.heroes[0].uid;
    const r = turn(s);
    expect(r.steps.some(({ ev }) => ev.t === "move" && ev.uid === front && ev.tumble)).toBe(true);
    expect(r.s.heroes.at(-1)!.uid).toBe(front);
  });

  it("Mischief headbutts the leftmost hero to the right end after the enemy phase", () => {
    const s = heroes(fight("mischief"), 50, "squire", "priest");
    expect(turn(s).s.heroes.map((h) => h.id)).toEqual(["priest", "squire"]);
  });

  it("The Prankster shuffles in Hesitation at the start and at each reshuffle, and hands out Temporary cards", () => {
    let s = fight("prankster", { pool: ["javelin"] });
    expect(count(s, "hesitation")).toBe(2);
    const gift = s.hand.find((c) => c.temp)!;
    expect(gift.id).toBe("javelin");
    discardHand(s);
    expect(s.exhaust).toContain(gift);
    s.discard.push(...s.draw);
    s.draw = [];
    const before = count(s, "hesitation");
    drawCards(s, 1);
    expect(count(s, "hesitation")).toBe(before + 2);
  });


  it("The Pilferer sends a Pickpocket ahead and summons more; each steals a card, and killing it gives them back", () => {
    let s = fight([
      { round: 1, enemyId: "shell" },
      { round: 3, enemyId: "pilferer" },
    ]);
    expect(ids(s)).toEqual(["shell", "pickpocket"]);
    const loot = card("snort");
    s.hand = [loot];
    s = turn(s).s;
    expect(allCards(s).map((c) => c.uid)).not.toContain(loot.uid);
    expect(s.enemies[1].bs?.stolen?.map((c) => c.uid)).toEqual([loot.uid]);
    s = turn(s).s; // round 3: the Pilferer arrives
    s = turn(s).s; // round 4: its second round, another Pickpocket
    expect(ids(s)).toEqual(["shell", "pickpocket", "pilferer", "pickpocket"]);
    s.enemies[1].hp = 1;
    s = hit(s, "spark", 1);
    expect(s.status).toBe("player");
    expect(s.discard.map((c) => c.uid)).toContain(loot.uid);
  });

  it("The Jade Pestle heals at cleanup unless it has Poison", () => {
    let s = fight("jadePestle");
    s.enemies[0].hp = 30;
    s = turn(s).s;
    expect(s.enemies[0].hp).toBe(35);
    s.enemies[0].poison = 2;
    s = turn(s).s;
    expect(s.enemies[0].hp).toBe(33);
  });

  it("The Dozing Giant sleeps until its fourth round, or until it's been hit 5 times, then grows each round", () => {
    let s = fight("dozingGiant");
    const hp = s.playerHp;
    expect(countdown(s.enemies[0])).toEqual({ n: 3, what: "Wakes" });
    s = turn(turn(turn(s).s).s).s;
    expect(s.playerHp).toBe(hp);
    expect(s.enemies[0].bs?.asleep).toBe(false);
    s = turn(s).s;
    expect(s.playerHp).toBe(hp - 5);
    expect(s.enemies[0].attack).toBe(5 + TUNING.bosses.giantGrowth);

    let t = fight("dozingGiant");
    for (let i = 0; i < 4; i++) t = hit(t, "spark");
    expect(t.enemies[0].bs?.asleep).toBe(true);
    t = hit(t, "spark");
    expect(t.enemies[0].bs?.asleep).toBe(false);
  });

  it("Still Water's attack is your strongest hero's", () => {
    const s = turn(heroes(fight("stillWater"), 50, "priest", "squire")).s;
    expect(s.enemies[0].attack).toBe(Math.max(...s.heroes.map((h) => h.attack)));
  });
});

describe("island 2 bosses", () => {
  it("The Fusewick summons Firecrackers that explode on every hero when their fuse runs out", () => {
    let s = turn(fight("fusewick")).s;
    expect(ids(s)).toEqual(["fusewick", "firecracker"]);
    s = heroes(s, 50, "squire", "priest");
    s = turn(s).s;
    expect(s.enemies[1].bs?.fuse).toBe(1);
    const cracker = s.enemies[1].uid;
    const r = turn(s);
    expect(r.steps.some(({ ev }) => ev.t === "death" && ev.uid === cracker)).toBe(true);
    for (const h of s.heroes) {
      const hits = r.steps.filter(({ ev }) => ev.t === "hit" && ev.uid === h.uid && ev.amount === 6);
      expect(hits.length).toBeGreaterThan(0);
    }
  });

  it("The Midnight Bell counts down and tolls for 4× its attack", () => {
    let s = fight("midnightBell");
    const hp = s.playerHp;
    s = turn(turn(s).s).s;
    expect(s.playerHp).toBe(hp);
    s = turn(s).s;
    expect(s.playerHp).toBe(hp - 16);
    expect(s.enemies[0].bs?.count).toBe(3);
    expect(countdown(s.enemies[0])).toEqual({ n: 3, what: "Toll" });
  });

  it("The Wallow shuffles in 2 Lethargy at the start and after each enemy phase", () => {
    let s = fight("wallow");
    expect(count(s, "lethargy")).toBe(2);
    s = turn(s).s;
    expect(count(s, "lethargy")).toBe(4);
  });

  it("The Black Tortoise gains Ward equal to its rounds at each Dawn, and every 3 rounds turns it all into attack", () => {
    let s = fight("blackTortoise");
    expect(s.enemies[0].ward).toBe(3);
    expect(countdown(s.enemies[0])?.n).toBe(2);
    s = turn(s).s;
    expect(s.enemies[0].ward).toBe(5);
    s = turn(s).s;
    expect(s.enemies[0]).toMatchObject({ ward: 0, attack: 4 + 8 });
    expect(countdown(s.enemies[0])?.n).toBe(3);
  });

  it("The Thunder Drums arrive behind two Drummers, which give Haste and +1 attack each round", () => {
    const s = heroes(fight("thunderDrums"), 50, "squire");
    expect(ids(s)).toEqual(["drummer", "drummer", "thunderDrums"]);
    const r = turn(s);
    const phases = r.steps.flatMap(({ ev }) => (ev.t === "phase" ? [ev.phase] : []));
    expect(phases.indexOf("enemy")).toBeLessThan(phases.indexOf("hero"));
    expect(r.s.enemies.find((e) => e.id === "thunderDrums")!.attack).toBe(4 + 2);
  });

  it("The Night Mare summons a 5/5 Night Foal to its left every 3 cards you play", () => {
    let s = fight([
      { round: 1, enemyId: "shell" },
      { round: 1, enemyId: "nightMare" },
    ]);
    s = hit(hit(s, "spark"), "spark");
    expect(ids(s)).toEqual(["shell", "nightMare"]);
    expect(countdown(s.enemies[1])).toEqual({ n: 1, what: "Stride", cards: true });
    s = hit(s, "spark");
    expect(ids(s)).toEqual(["shell", "nightFoal", "nightMare"]);
    expect(s.enemies[1]).toMatchObject({ attack: 5, hp: 5 });
  });

  it("The False Dawn stops Dawn at the start of the turn and crows at Dusk for +1 attack", () => {
    const r = turn(heroes(fight("falseDawn"), 50, "squire"));
    expect(r.steps.some(({ ev }) => ev.t === "phase" && ev.phase === "dusk")).toBe(true);
    expect(r.s.enemies[0].attack).toBe(5);
    expect(r.s.heroes[0].shield).toBe(0);
  });

  it("The Pack Leader brings 2 Hounds and gains the attack of each enemy that dies", () => {
    let s = fight("packLeader");
    expect(ids(s)).toEqual(["packLeader", "hound", "hound"]);
    s.enemies[1].hp = 1;
    s = hit(s, "spark", 1);
    expect(s.enemies[0].attack).toBe(4 + 3);
  });

  it("The Shedding drops below half once and leaves its debuffs on a Husk in front", () => {
    let s = fight("shedding");
    const max = s.enemies[0].maxHp;
    Object.assign(s.enemies[0], { hp: Math.floor(max / 2) + 5, chill: 2, poison: 3 });
    s = hit(s, "spear");
    expect(ids(s)).toEqual(["husk", "shedding"]);
    expect(s.enemies[0]).toMatchObject({ hp: Math.floor(max / 2), chill: 2, poison: 3 });
    expect(s.enemies[1]).toMatchObject({ chill: 0, poison: 0 });
  });

  it("The Millstone takes at most 5 from a hit and gains +1 attack each round", () => {
    let s = hit(fight("millstone"), "spear");
    expect(s.enemies[0].hp).toBe(s.enemies[0].maxHp - 5);
    s = turn(s).s;
    expect(s.enemies[0].attack).toBe(3);
  });

  it("The Fickle Sky shows a weather each round; Rain doubles Chill", () => {
    const s = fight("fickleSky");
    expect(["rain", "wind", "lightning", "sun", "fog"]).toContain(s.enemies[0].bs?.weather);
    s.enemies[0].bs!.weather = "rain";
    s.enemies[0].chill = 1;
    expect(power(s.enemies[0], s)).toBe(2);
  });

  it("The Magpie steals gold with each hit, grows with it, and drops it all plus a bonus", () => {
    let s = fight("magpie", { purse: 100 });
    s = turn(s).s;
    expect(s.gold).toBe(-20);
    expect(s.enemies[0]).toMatchObject({ attack: 4, bs: { gold: 20 } });
    s.enemies[0].hp = 1;
    const spark = card("spark");
    const r = playCard({ ...s, hand: [spark], actions: 9 }, spark.uid, { k: "unit", uid: s.enemies[0].uid });
    expect(r.steps.some(({ ev }) => ev.t === "gold" && ev.label === "Magpie" && ev.amount === 50)).toBe(true);
    expect(r.state.status).toBe("won");
  });

  it("The Stalker hunts the lowest-HP hero and has Rage", () => {
    let s = heroes(fight("stalker"), 50, "squire", "priest");
    s.heroes[1].hp = 20;
    const r = turn(s);
    expect(attacksFrom(r.steps, s.enemies[0].uid)[0]).toBe(s.heroes[1].uid);
    s = hit(r.s, "spear");
    expect(s.enemies[0].attack).toBe(5 + Math.floor((s.enemies[0].bs!.taken ?? 0) / 5));
    expect(s.enemies[0].attack).toBeGreaterThan(5);
  });
});

describe("island 3 bosses", () => {
  it("The Hungry Ghost drains a tenth of the strongest hero's attack and HP each round", () => {
    const s = heroes(fight("hungryGhost"), 200, "squire");
    s.heroes[0].attack = 8;
    const r = turn(s);
    expect(r.steps.some(({ ev }) => ev.t === "drain" && ev.from === s.heroes[0].uid && ev.to === s.enemies[0].uid)).toBe(true);
    expect(r.s.heroes[0].attack).toBe(7);
    expect(r.s.enemies[0].attack).toBe(6 + 1);
    // It took 6 from the ghost's attack first, then lost a tenth of the 194 left (rounded up).
    expect(r.s.heroes[0].hp).toBe(194 - 20);
  });

  it("The Thousand Needles pricks a random hero for each card played, harder each round", () => {
    let s = heroes(fight("thousandNeedles"), 50, "squire");
    s = hit(s, "spark");
    expect(s.heroes[0].hp).toBe(49);
    s = turn(s).s;
    s.heroes[0].shield = 0;
    const hp = s.heroes[0].hp;
    s = hit(s, "spark");
    expect(s.heroes[0].hp).toBe(hp - 2);
  });

  it("The Bronze Mirror reflects 30% of card damage onto you", () => {
    const s = fight("bronzeMirror");
    expect(hit(s, "spear").playerHp).toBe(s.playerHp - 4);
  });

  it("The Turning Wyrm is immune to its element and takes double from the one that overcomes it", () => {
    const s = fight("turningWyrm");
    expect(s.enemies[0].bs?.element).toBe("wood");
    const hp = s.enemies[0].hp;
    expect(hit(s, "woodDart").enemies[0].hp).toBe(hp);
    expect(hit(s, "metalDart").enemies[0].hp).toBe(hp - 20);
  });

  it("The Night Parade marches behind escorts that come back at the right end at half HP", () => {
    let s = fight("nightParade");
    expect(ids(s)).toEqual(["shell", "brute", "hound", "imp", "nightParade"]);
    const max = s.enemies[3].maxHp;
    s.enemies[3].hp = 1;
    s = hit(s, "spark", 3);
    expect(ids(s)).toEqual(["shell", "brute", "hound", "nightParade", "imp"]);
    expect(s.enemies[4].maxHp).toBe(Math.floor(max / 2));
  });

  it("Insomnia shuffles in Hesitation and grows with each nightmare left in your hand", () => {
    const s = fight("insomnia");
    expect(count(s, "hesitation")).toBe(2);
    s.hand = [card("hesitation"), card("hesitation"), card("javelin")];
    expect(turn(s).s.enemies[0].attack).toBe(6 + 2 * 3);
  });

  it("The Calamity attacks once on arrival and once more each round", () => {
    let s = fight("calamity");
    expect(s.enemies[0].attacks).toBe(1);
    s = turn(s).s;
    expect(s.enemies[0].attacks).toBe(2);
    s = turn(s).s;
    expect(s.enemies[0].attacks).toBe(3);
  });

  it("The Parted Lovers bring each other back unless both die in the same round", () => {
    let s = fight("cowherd");
    expect(ids(s)).toEqual(["cowherd", "weaver"]);
    s.enemies[0].hp = 1;
    s = hit(s, "spark");
    expect(s.status).toBe("player");
    expect(ids(s)).toEqual(["weaver"]);
    s = turn(s).s;
    expect(ids(s)).toEqual(["cowherd", "weaver"]);
    expect(s.enemies[0].hp).toBe(s.enemies[0].maxHp);
    s.enemies[0].hp = s.enemies[1].hp = 1;
    s = hit(s, "spark");
    s = hit(s, "spark");
    expect(s.status).toBe("won");
  });
});
