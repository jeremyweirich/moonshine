import { describe, expect, it } from "vitest";
import { ALL_CARDS } from "../src/data/cards";
import { MECHANIC_ELEMENT, MECHANICS, type Mechanic } from "../src/data/mechanics";
import { cardElement } from "../src/game/cards";
import type { Element } from "../src/game/types";

const ELEMENTS: Element[] = ["wood", "fire", "earth", "metal", "water"];
const WITH_ASTRAL: Element[] = [...ELEMENTS, "astral"];

describe("card elements", () => {
  it("each elemental mechanic has one of the five elements, and every element has a mechanic", () => {
    for (const m of Object.keys(MECHANIC_ELEMENT)) expect(m in MECHANICS).toBe(true);
    for (const el of ELEMENTS) expect(Object.values(MECHANIC_ELEMENT)).toContain(el);
  });

  it("an elemental pool sets its cards' element", () => {
    const def = { id: "x", name: "X", category: "standard", rarity: "common", base: { cost: 1 } } as const;
    expect(cardElement({ ...def, pool: "burn" })).toBe("fire");
    expect(cardElement({ ...def, pool: "chill" })).toBe("water");
    expect(cardElement({ ...def, pool: "dawn" })).toBeUndefined();
    expect(cardElement({ ...def, pool: "dawn", element: "wood" })).toBe("wood");
  });

  it("every built card has an element except nightmares, and elemental pools agree with their cards", () => {
    for (const c of ALL_CARDS) {
      if (c.category === "nightmare") expect(cardElement(c)).toBeUndefined();
      else expect(WITH_ASTRAL, c.id).toContain(cardElement(c));
      const poolEl = MECHANIC_ELEMENT[c.pool as Mechanic];
      if (poolEl) expect(cardElement(c), c.id).toBe(poolEl);
    }
  });

  it("Astral Blessing is Astral, as the sheet says", () => {
    expect(cardElement(ALL_CARDS.find((c) => c.id === "astralBlessing")!)).toBe("astral");
  });

  it("all five elements are present among built cards", () => {
    const seen = new Set(ALL_CARDS.map(cardElement));
    for (const el of ELEMENTS) expect(seen.has(el)).toBe(true);
  });
});
