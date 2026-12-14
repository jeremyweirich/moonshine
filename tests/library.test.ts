import { describe, expect, it } from "vitest";
import { BEAST_KINDS } from "../src/data/beasts";
import { ALL_CARDS } from "../src/data/cards";
import { ALL_FILTER, allSections, librarySections, poolOptions, type Entry, type LibraryFilter } from "../src/game/library";

const cardsOf = (entries: Entry[]) => entries.flatMap((e) => ("card" in e ? [e.card.id] : []));
const slotsOf = (entries: Entry[]) => entries.filter((e) => "slot" in e).length;
const view = (f: Partial<LibraryFilter>) => librarySections({ ...ALL_FILTER, ...f });

describe("card library", () => {
  it("lists every card in the game exactly once", () => {
    const ids = allSections().flatMap((s) => cardsOf(s.entries));
    expect(ids.sort()).toEqual(ALL_CARDS.map((c) => c.id).sort());
  });

  it("sizes the whole design: 12 spirits × (2 base + 20 signature) + 24 mechanics × 20, plus the nightmares", () => {
    const sized = allSections().filter((s) => s.total !== null);
    expect(sized.reduce((n, s) => n + s.total!, 0)).toBe(12 * 22 + 24 * 20);
    const base = allSections().filter((s) => s.pool === "base");
    expect(base.map((s) => s.built)).toEqual([1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]);
  });

  it("shows Dawn as built and Poison as all slots", () => {
    const dawn = allSections().find((s) => s.key === "dawn")!;
    expect([dawn.built, dawn.total, slotsOf(dawn.entries), dawn.live]).toEqual([20, 20, 0, true]);
    expect(dawn.spirits).toEqual(["ox", "rooster"]);
    const poison = allSections().find((s) => s.key === "poison")!;
    expect([poison.built, poison.total, slotsOf(poison.entries), poison.live]).toEqual([0, 20, 20, false]);
  });

  it("a finished pool has no empty slots, even with a rarity split unlike the shape", () => {
    for (const key of ["healing", "thick", "ward", "signature:ox"]) {
      const sec = allSections().find((x) => x.key === key)!;
      expect([sec.built, sec.total, sec.entries.filter((e) => "slot" in e).length], key).toEqual([20, 20, 0]);
    }
  });

  it("orders entries by category, then rarity", () => {
    const dawn = allSections().find((s) => s.key === "dawn")!;
    const cats = dawn.entries.map((e) => ("card" in e ? e.card.category : e.slot.category));
    expect(cats.slice(0, 4).every((c) => c === "hero")).toBe(true);
    expect(cats.slice(4, 10).every((c) => c === "equipment")).toBe(true);
  });

  it("narrows to one spirit's pools", () => {
    expect(view({ spirit: "ox" }).map((s) => s.key)).toEqual(["base:ox", "signature:ox", "healing", "thick", "ward", "dawn", "nightmare"]);
    expect(poolOptions("ox")).toEqual(["base", "signature", "thick", "healing", "ward", "dawn", "nightmare"]);
  });

  it("narrows to one mechanic", () => {
    expect(view({ pool: "dawn" }).map((s) => s.key)).toEqual(["dawn"]);
    expect(view({ pool: "signature" })).toHaveLength(12);
  });

  it("filters by category, rarity and status", () => {
    const heroes = view({ pool: "dawn", category: "hero", rarity: "rare" });
    expect(cardsOf(heroes[0].entries)).toEqual(["harvestCaller", "crowConductor"]);
    const built = view({ status: "built" });
    expect(built.every((s) => s.entries.every((e) => "card" in e))).toBe(true);
    expect(built.map((s) => s.key)).toEqual([
      ...BEAST_KINDS.flatMap((k) => (k === "ox" ? ["base:ox", "signature:ox"] : [`base:${k}`])),
      "healing",
      "thick",
      "ward",
      "dawn",
      "nightmare",
    ]);
    expect(view({ status: "wip", pool: "dawn" })).toEqual([]);
  });
});
