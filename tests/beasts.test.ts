import { describe, expect, it } from "vitest";
import { BEAST_KINDS, BEASTS, SPIRITS } from "../src/data/beasts";
import { beastLayers, smooth } from "../src/components/beastPaint";

describe("beast masks", () => {
  it("smooth turns a closed straight-line polygon into one curve per corner, and leaves anything else alone", () => {
    const d = smooth("M0 0L10 0L10 10L0 10Z", 0.13);
    expect(d.startsWith("M0 0C")).toBe(true);
    expect(d.match(/C/g)).toHaveLength(4);
    expect(d.endsWith("0 0Z")).toBe(true);
    for (const kept of ["M0 0L10 0", "M0 0C1 1 2 2 3 3Z", "M0 0L1 1Z", "M0 0L1 1L2 0ZM5 5L6 6L7 5Z"]) expect(smooth(kept, 0.13)).toBe(kept);
  });

  it("every mask paints in both looks, with two eyes, and no broken numbers", () => {
    for (const kind of BEAST_KINDS) {
      for (const look of ["ink", "astral"] as const) {
        const l = beastLayers(kind, look);
        expect(l.fills.length).toBeGreaterThan(BEASTS[kind].shapes.length / 2);
        expect(l.eyes).toHaveLength(look === "ink" ? 4 : 2);
        const text = JSON.stringify(l);
        expect(text).not.toMatch(/NaN|undefined|Infinity/);
      }
    }
  });

  it("there are twelve spirits, Ox playable", () => {
    expect(SPIRITS.map((s) => s.kind)).toEqual([...BEAST_KINDS]);
    expect(SPIRITS.filter((s) => s.playable).map((s) => s.kind)).toEqual(["ox"]);
  });
});
