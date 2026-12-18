import { describe, expect, it } from "vitest";
import "./fixtures";
import { cardDef, SPIRIT_CARDS, starterDeck } from "../src/data/cards";
import { TUNING } from "../src/data/tuning";
import { canSmith, smithPrice, troughPrice } from "../src/game/events";
import {
  closeEvent,
  collectWin,
  canWear,
  debugAddCard,
  debugAddGold,
  pointsUsed,
  takeOffGear,
  wearGear,
  debugWin,
  eventBless,
  eventRemove,
  eventTake,
  eventUpgrade,
  fightEndTurn,
  fightPlay,
  makeFloor,
  newRun,
  nextFloor,
  openNode,
  leaveLostFight,
  eventRefresh,
  eventPromote,
  heroSlots,
} from "../src/game/run";
import type { EventKind, RunState } from "../src/game/types";

/** Puts a specific event on node 0 of the current floor and opens it. */
function openKind(run: RunState, kind: EventKind): RunState {
  run = structuredClone(run);
  run.nodes[0] = { kind, done: false };
  return openNode(run, 0).run;
}

const fightIndex = (run: RunState) => run.nodes.findIndex((n) => n.kind === "fight");

describe("run setup", () => {
  it("starts with the spirit's hero (promoted), one starter card per spirit and 2 Hesitation", () => {
    const run = newRun(1);
    expect(run.deck.map((c) => c.id)).toEqual(starterDeck("ox"));
    expect(run.deck).toHaveLength(15);
    expect(run.deck.filter((c) => c.up).map((c) => c.id)).toEqual(["ox"]);
    expect(run.deck.filter((c) => c.id === "hesitation")).toHaveLength(2);
    expect(new Set(SPIRIT_CARDS.map((c) => c.spirit)).size).toBe(12);
    expect(SPIRIT_CARDS.every((c) => run.deck.some((d) => d.id === c.id))).toBe(true);
  });

  it("floors have 3 distinct events and a fight, with a hero event on floors 1 and 3 of each island", () => {
    const run = newRun(5);
    // Island 1 recruits, island 2 has hero shops, island 3 a hero shop and then the golden promotion.
    const heroEvents: Record<number, string> = { 1: "recruit", 3: "recruit", 5: "heroShop", 7: "heroShop", 9: "heroShop", 11: "promotion" };
    for (let floor = 1; floor <= 12; floor++) {
      const nodes = makeFloor(run, floor);
      const events = nodes.filter((n) => n.kind !== "fight").map((n) => n.kind);
      expect(nodes).toHaveLength(4);
      expect(new Set(events).size).toBe(3);
      for (const kind of ["recruit", "heroShop", "promotion"]) expect(events.includes(kind as EventKind), `floor ${floor} ${kind}`).toBe(heroEvents[floor] === kind);
    }
    expect(makeFloor(run, 13)).toEqual([{ kind: "fight", fightId: "final", done: false }]);
  });

  it("the floor is cleared once the fight is won and every event opened", () => {
    let run = newRun(3);
    for (let i = 0; i < 4; i++) {
      if (run.nodes[i].kind === "fight") continue;
      run = closeEvent(openNode(run, i).run);
    }
    expect(nextFloor(run).floor).toBe(1);
    run = openNode(run, fightIndex(run)).run;
    run = collectWin(debugWin(run).run);
    expect(run.gold).toBeGreaterThan(0);
    expect(run.goldEarned).toBe(run.gold);
    expect(nextFloor(run).floor).toBe(2);
  });
});

describe("events", () => {
  it("a second copy of a hero promotes it; promoted heroes aren't offered again", () => {
    let run = openKind(newRun(2), "recruit");
    const id = run.event!.offers[0].card.id;
    run = eventTake(run, 0);
    // Recruit offers are random; reopen until the same hero comes up again.
    let again = -1;
    for (let i = 0; i < 50 && again < 0; i++) {
      run = openKind(closeEvent(run), "recruit");
      again = run.event!.offers.findIndex((o) => o.card.id === id);
    }
    expect(again).toBeGreaterThanOrEqual(0);
    run = eventTake(run, again);
    expect(run.deck.filter((c) => c.id === id)).toEqual([expect.objectContaining({ up: true })]);
    for (let i = 0; i < 20; i++) {
      run = openKind(closeEvent(run), "recruit");
      expect(run.event!.offers.map((o) => o.card.id)).not.toContain(id);
    }
    expect(run.event!.offers.map((o) => o.card.id)).not.toContain("ox");
  });

  it("gear: worn points can't exceed slots, and only out of combat", () => {
    let run = openKind(newRun(2), "recruit");
    run = closeEvent(run);
    run = debugAddCard(debugAddCard(debugAddCard(run, "knight", false), "sword", false), "shieldEq", false);
    const ox = run.deck.find((c) => c.id === "ox")!;
    const knight = run.deck.find((c) => c.id === "knight")!;
    const sword = run.deck.find((c) => c.id === "sword")!;
    const shield = run.deck.find((c) => c.id === "shieldEq")!;
    // Unpromoted knight: 1 point.
    run = wearGear(run, sword.uid, knight.uid);
    expect(canWear(run, shield.uid, knight.uid)).toBe(false);
    // Promoted Ox: 2 points, so it can take both (the sword moves over).
    run = wearGear(wearGear(run, sword.uid, ox.uid), shield.uid, ox.uid);
    expect(pointsUsed(run, ox.uid)).toBe(2);
    expect(pointsUsed(run, knight.uid)).toBe(0);
    run = takeOffGear(run, shield.uid);
    expect(pointsUsed(run, ox.uid)).toBe(1);
    const inFight = openNode(run, fightIndex(run)).run;
    expect(canWear(inFight, shield.uid, ox.uid)).toBe(false);
  });

  it("removing a hero at Pig's Trough frees its gear", () => {
    let run = debugAddCard(newRun(2), "sword", false);
    const ox = run.deck.find((c) => c.id === "ox")!;
    const sword = run.deck.find((c) => c.id === "sword")!;
    run = wearGear(run, sword.uid, ox.uid);
    run = eventRemove(openKind(run, "trough"), ox.uid);
    expect(run.deck.find((c) => c.uid === sword.uid)!.on).toBeUndefined();
  });

  it("recruit gives one unpromoted hero", () => {
    let run = openKind(newRun(2), "recruit");
    expect(run.event!.offers.every((o) => o.card.id !== "ox" && !o.card.up)).toBe(true);
    run = eventTake(run, 0);
    run = eventTake(run, 1);
    expect(run.deck).toHaveLength(16);
  });

  it("the floor 1 recruit can't refresh; later ones swap their 3 heroes for 3 new ones, once", () => {
    let run = openKind(newRun(2), "recruit");
    expect(run.event!.refresh).toBeUndefined();
    expect(eventRefresh(run)).toBe(run);
    run = { ...newRun(2), floor: 3 };
    run = openKind(run, "recruit");
    const first = run.event!.offers.map((o) => o.card.id);
    run = eventRefresh(run);
    const second = run.event!.offers.map((o) => o.card.id);
    expect(second.length).toBeGreaterThan(0);
    for (const id of second) expect(first).not.toContain(id);
    expect(eventRefresh(run)).toBe(run);
    run = eventTake(run, 0);
    expect(run.deck.some((c) => c.id === second[0])).toBe(true);
  });

  it("hero shops sell heroes at card prices, any number of them, with one free refresh", () => {
    let run = debugAddGold(openKind({ ...newRun(2), floor: 5 }, "heroShop"), 1000);
    expect(run.event!.offers.length).toBe(3);
    for (const o of run.event!.offers) expect(o.price).toBeGreaterThanOrEqual(25);
    const price = run.event!.offers[0].price + run.event!.offers[1].price;
    run = eventTake(eventTake(run, 0), 1);
    expect(run.gold).toBe(1000 - price);
    run = eventRefresh(run);
    expect(run.event!.offers.every((o) => !o.sold)).toBe(true);
    expect(run.event!.refresh).toBe(false);
  });

  it("the golden promotion promotes a hero, or gives a promoted one another slot, once", () => {
    let run = debugAddCard(newRun(2), "nurseCow", false);
    const ox = run.deck.find((c) => c.id === "ox")!;
    const cow = run.deck.find((c) => c.id === "nurseCow")!;
    run = openKind(run, "promotion");
    expect(heroSlots(ox)).toBe(2);
    run = eventPromote(run, ox.uid);
    expect(heroSlots(run.deck.find((c) => c.uid === ox.uid)!)).toBe(3);
    expect(eventPromote(run, cow.uid)).toBe(run);
    run = eventPromote(openKind(run, "promotion"), cow.uid);
    expect(run.deck.find((c) => c.uid === cow.uid)!.up).toBe(true);
  });

  it("shops charge their price and refuse what you can't afford", () => {
    let run = openKind(newRun(2), "cardShop");
    expect(eventTake(run, 0)).toBe(run);
    run = debugAddGold(run, 1000);
    run = eventTake(run, 0);
    expect(run.gold).toBe(1000 - run.event!.offers[0].price);
    for (const o of run.event!.offers) expect(o.price).toBeGreaterThanOrEqual(25);
  });

  it("blacksmith: first upgrade each visit is free, paid ones climb by 20 across the run", () => {
    let run = debugAddGold(openKind(newRun(4), "blacksmith"), 1000);
    const ids = run.deck.filter(canSmith).map((c) => c.uid);
    const prices: number[] = [];
    const upgrade = (uid: number) => {
      prices.push(smithPrice(run));
      run = eventUpgrade(run, uid);
    };
    upgrade(ids[0]);
    upgrade(ids[1]);
    run = openKind(closeEvent(run), "blacksmith");
    upgrade(ids[2]);
    upgrade(ids[3]);
    upgrade(ids[4]);
    run = openKind(closeEvent(run), "blacksmith");
    upgrade(ids[5]);
    upgrade(ids[6]);
    expect(prices).toEqual([0, 20, 0, 40, 60, 0, 80]);
    expect(run.gold).toBe(1000 - 200);
    expect(run.deck.filter((c) => c.up)).toHaveLength(8);
  });

  it("the blacksmith doesn't upgrade heroes, nightmares, or cards with no upgrade", () => {
    let run = openKind(newRun(4), "recruit");
    run = eventTake(run, 0);
    run = openKind(closeEvent(run), "blacksmith");
    const hero = run.deck.find((c) => c.id !== "ox" && cardDef(c.id).category === "hero")!;
    expect(eventUpgrade(run, hero.uid)).toBe(run);
    expect(eventUpgrade(run, run.deck.find((c) => c.id === "hesitation")!.uid)).toBe(run);
    expect(eventUpgrade(run, run.deck.find((c) => c.id === "scurry")!.uid)).toBe(run);
  });

  it("events can be left and reopened as they were, and the free upgrade isn't renewed", () => {
    let run = debugAddGold(openKind(newRun(4), "blacksmith"), 1000);
    const cards = run.deck.filter(canSmith).map((c) => c.uid);
    run = eventUpgrade(run, cards[0]);
    run = closeEvent(run);
    expect(run.nodes[0].done).toBe(true);
    run = openNode(run, 0).run;
    expect(run.screen).toBe("event");
    expect(smithPrice(run)).toBe(TUNING.smithStep);
    // A shop keeps its offers and what was sold.
    run = openKind(closeEvent(run), "cardShop");
    const offers = run.event!.offers.map((o) => o.card.id);
    run = closeEvent(eventTake(run, 0));
    run = openNode(run, 0).run;
    expect(run.event!.offers.map((o) => o.card.id)).toEqual(offers);
    expect(run.event!.offers[0].sold).toBe(true);
  });

  it("Pig's Trough: first removal each visit is free, then 70, 100, 130…", () => {
    let run = debugAddGold(openKind(newRun(4), "trough"), 1000);
    const prices: number[] = [];
    const remove = () => {
      prices.push(troughPrice(run));
      run = eventRemove(run, run.deck[run.deck.length - 1].uid);
    };
    remove();
    remove();
    remove();
    run = openKind(closeEvent(run), "trough");
    remove();
    remove();
    expect(prices).toEqual([0, TUNING.troughBase, TUNING.troughBase + TUNING.troughStep, 0, TUNING.troughBase + 2 * TUNING.troughStep]);
    expect(run.deck).toHaveLength(15 - 5);
  });
});

describe("losing and retrying", () => {
  it("a loss restores the exact pre-fight snapshot, with the loss counted, and goes back to the floor", () => {
    let run = debugAddGold(newRun(9), 37);
    const before = structuredClone(run);
    const entered = openNode(run, fightIndex(run));
    run = entered.run;
    const firstFight = structuredClone(run.fight);
    // Play nothing, so the enemies hit the player until HP runs out (or the round cap ends it).
    while (run.fight!.status === "player") run = fightEndTurn(run).run;
    expect(run.fight!.status).toBe("lost");
    const back = leaveLostFight(run);
    expect(back.screen).toBe("floor");
    expect(back.fight).toBeUndefined();
    expect(back.losses).toBe(1);
    expect(back.gold).toBe(before.gold);
    expect(back.deck).toEqual(before.deck);
    expect(back.rng).toBe(before.rng);
    expect(back.nodes[fightIndex(back)].done).toBe(false);
    const again = openNode(back, fightIndex(back));
    expect(again.run.fight).toEqual(firstFight);
    expect(again.steps).toEqual(entered.steps);
  });

  it("abandoning a fight in progress counts as a loss too", () => {
    const run = openNode(newRun(9), fightIndex(newRun(9))).run;
    const back = leaveLostFight(fightEndTurn(run).run);
    expect(back.losses).toBe(1);
    expect(back.screen).toBe("floor");
  });
});

describe("seeded runs", () => {
  /** A fixed script of actions: open every event, take what's free, play whatever is playable. */
  function script(seed: number): RunState {
    let run = newRun(seed);
    for (let i = 0; i < 4; i++) {
      run = openNode(run, i).run;
      if (run.screen === "event") {
        run = eventTake(run, 0);
        run = closeEvent(run);
        continue;
      }
      for (let turn = 0; turn < 8 && run.fight!.status === "player"; turn++) {
        for (const c of [...run.fight!.hand]) {
          const f = run.fight!;
          const ox = f.heroes[0];
          const target = c.id === "ox" ? { k: "gap" as const, index: 0 } : c.id === "dragonBreath" && f.enemies[0] ? { k: "unit" as const, uid: f.enemies[0].uid } : ox && c.id === "guard" ? { k: "unit" as const, uid: ox.uid } : null;
          if (!target) continue;
          try {
            run = fightPlay(run, c.uid, target).run;
          } catch {
            // not affordable
          }
        }
        run = fightEndTurn(run).run;
      }
    }
    return run;
  }

  it("the same seed and the same actions reproduce exactly", () => {
    expect(script(123)).toEqual(script(123));
    expect(script(123)).not.toEqual(script(124));
  });
});

describe("offer rarity", () => {
  const rarities = (run: RunState) => run.event!.offers.map((o) => cardDef(o.card.id).rarity);

  it("the floor 1 Recruit offers only common heroes", () => {
    for (let seed = 1; seed < 30; seed++) {
      const got = rarities(openKind(newRun(seed), "recruit"));
      expect(got.length).toBeGreaterThan(0);
      expect(new Set(got)).toEqual(new Set(["common"]));
    }
  });

  it("island 1 never offers rares; island 3 does", () => {
    const seen = (floor: number) => {
      const out = new Set<string>();
      for (let seed = 1; seed < 40; seed++)
        for (const kind of ["recruit", "cardShop", "chest", "equipShop"] as EventKind[]) {
          const run = { ...newRun(seed), floor };
          for (const r of rarities(openKind(run, kind))) out.add(r);
        }
      return out;
    };
    for (const floor of [2, 3, 4]) expect(seen(floor).has("rare")).toBe(false);
    expect(seen(9).has("rare")).toBe(true);
  });
});

describe("floor 1 and blessings", () => {
  it("floor 1 is always Recruit, Chest and a Blessing", () => {
    for (let seed = 1; seed < 20; seed++) {
      const kinds = newRun(seed).nodes.filter((n) => n.kind !== "fight").map((n) => n.kind);
      expect([...kinds].sort()).toEqual(["blessing", "chest", "recruit"]);
    }
  });

  it("a blessing (placeholder) gives 50 gold, once", () => {
    let run = openKind(newRun(2), "blessing");
    run = eventBless(run, 1);
    expect(run.gold).toBe(TUNING.blessingGold);
    expect(run.event!.chosen).toBe(1);
    expect(eventBless(run, 0)).toBe(run);
    run = openNode(closeEvent(run), 0).run;
    expect(eventBless(run, 2)).toBe(run);
  });
});
