import { describe, expect, it } from "vitest";
import { STARTER_DECK } from "../src/data/cards";
import { TUNING } from "../src/data/tuning";
import { smithPrice, tavernPrice } from "../src/game/events";
import {
  closeEvent,
  collectWin,
  debugAddGold,
  debugWin,
  eventRemove,
  eventTake,
  eventUpgrade,
  fightEndTurn,
  fightPlay,
  makeFloor,
  newRun,
  nextFloor,
  openNode,
  retryFight,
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
  it("starts with the Ox deck, Ox promoted", () => {
    const run = newRun(1);
    expect(run.deck.map((c) => c.id)).toEqual(STARTER_DECK);
    expect(run.deck.filter((c) => c.up).map((c) => c.id)).toEqual(["ox"]);
  });

  it("floors have 3 distinct events and a fight, with Recruit on floors 1 and 3 of each island", () => {
    const run = newRun(5);
    for (let floor = 1; floor <= 12; floor++) {
      const nodes = makeFloor(run, floor);
      const events = nodes.filter((n) => n.kind !== "fight").map((n) => n.kind);
      expect(nodes).toHaveLength(4);
      expect(new Set(events).size).toBe(3);
      expect(events.includes("recruit")).toBe([1, 3].includes(((floor - 1) % 4) + 1));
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
  it("recruit gives one unpromoted hero", () => {
    let run = openKind(newRun(2), "recruit");
    expect(run.event!.offers.every((o) => o.card.id !== "ox" && !o.card.up)).toBe(true);
    run = eventTake(run, 0);
    run = eventTake(run, 1);
    expect(run.deck).toHaveLength(13);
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
    const ids = run.deck.filter((c) => c.id !== "ox" && c.id !== "prank").map((c) => c.uid);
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

  it("the starter hero and pranks can't be upgraded", () => {
    const run = openKind(newRun(4), "blacksmith");
    const ox = run.deck.find((c) => c.id === "ox")!;
    expect(eventUpgrade(run, ox.uid)).toBe(run);
  });

  it("tavern: first removal each visit is free, then 70, 100, 130…", () => {
    let run = debugAddGold(openKind(newRun(4), "tavern"), 1000);
    const prices: number[] = [];
    const remove = () => {
      prices.push(tavernPrice(run));
      run = eventRemove(run, run.deck[run.deck.length - 1].uid);
    };
    remove();
    remove();
    remove();
    run = openKind(closeEvent(run), "tavern");
    remove();
    remove();
    expect(prices).toEqual([0, TUNING.tavernBase, TUNING.tavernBase + TUNING.tavernStep, 0, TUNING.tavernBase + 2 * TUNING.tavernStep]);
    expect(run.deck).toHaveLength(12 - 5);
  });
});

describe("losing and retrying", () => {
  it("a loss restores the exact pre-fight snapshot, with the loss counted", () => {
    let run = debugAddGold(newRun(9), 37);
    const before = structuredClone(run);
    const entered = openNode(run, fightIndex(run));
    run = entered.run;
    const firstFight = structuredClone(run.fight);
    // Play nothing, so the enemies hit the player until HP runs out (or the round cap ends it).
    while (run.fight!.status === "player") run = fightEndTurn(run).run;
    expect(run.fight!.status).toBe("lost");
    const retried = retryFight(run);
    expect(retried.run.losses).toBe(1);
    expect(retried.run.gold).toBe(before.gold);
    expect(retried.run.deck).toEqual(before.deck);
    expect(retried.run.rng).toBe(before.rng);
    expect(retried.run.fight).toEqual(firstFight);
    expect(retried.steps).toEqual(entered.steps);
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
          const target = c.id === "ox" ? { k: "gap" as const, index: 0 } : c.id === "javelin" && f.enemies[0] ? { k: "unit" as const, uid: f.enemies[0].uid } : ox && c.id === "snort" ? { k: "unit" as const, uid: ox.uid } : null;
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
