import { BONE, circle, CRIMSON, ellipse, GOLD, INK, type Art, type Part } from "./paint";

// Hero portraits, painted on a 100×100 box and shown inside a parchment frame.
// A hero whose card id is a spirit (the starting heroes) uses its BeastMask instead; see HeroPortrait.

const STEEL = "#8C96A8";

const earlyBird: Art = {
  aura: "#F0A050",
  parts: [
    { r: "flat", c: "#FFD27A", op: 0.55, w: 0, d: "M14 92C14 70 30 56 50 56C70 56 86 70 86 92Z" },
    { r: "line", w: 1.6, d: "M44 80L42 92M54 80L54 92M38 92L48 92M50 92L60 92" },
    { r: "body", c: "#8A5A32", d: "M74 64L94 56L86 74Z" },
    { r: "body", c: "#B07A48", d: ellipse(52, 60, 26, 22) },
    { r: "flat", c: "#F0DEB8", w: 0, d: ellipse(46, 66, 15, 13) },
    { r: "body", c: "#8A5A32", d: "M56 48C70 48 80 58 76 72C68 68 60 62 56 48Z" },
    { r: "body", c: "#B07A48", d: circle(44, 36, 16) },
    { r: "bone", c: GOLD, d: "M30 34L18 38L30 42Z" },
    { r: "dark", d: circle(38, 33, 2.6) },
    { r: "glow", c: "#FFFFFF", d: circle(37.2, 32.2, 0.8) },
    { r: "body", c: "#C84A3A", d: "M44 20C46 14 52 12 54 16C50 16 48 18 48 22Z" },
  ],
};

const ironhoof: Art = {
  parts: [
    { r: "body", c: "#7E6650", d: "M14 98C16 86 26 80 36 80L64 80C74 80 84 86 86 98Z" },
    { r: "body", c: STEEL, d: "M26 74C24 40 34 18 50 18C66 18 76 40 74 74L60 74C62 48 58 32 50 32C42 32 38 48 40 74Z" },
    ...[
      [33, 60],
      [33, 46],
      [38, 32],
      [67, 60],
      [67, 46],
      [62, 32],
    ].map(([x, y]) => ({ r: "dark", d: ellipse(x, y, 1.6, 2.2) }) as Part),
    { r: "glow", c: "#FFFFFF", op: 0.7, d: "M30 50C30 38 34 28 40 24C36 32 34 40 33 50Z" },
  ],
};

const harvestCaller: Art = {
  aura: "#E8B04A",
  parts: [
    // Wheat stalks.
    ...[22, 78].map(
      (x) =>
        ({
          r: "line",
          c: "#C8A050",
          w: 1.6,
          d: `M${x} 98L${x + (x < 50 ? -4 : 4)} 40`,
        }) as Part,
    ),
    ...[44, 50, 56, 62].flatMap((y) => [
      { r: "flat", c: GOLD, w: 0.6, d: ellipse(19 + (62 - y) * 0.1, y, 2.2, 4) } as Part,
      { r: "flat", c: GOLD, w: 0.6, d: ellipse(81 - (62 - y) * 0.1, y, 2.2, 4) } as Part,
    ]),
    { r: "body", c: "#5A6E3A", d: "M18 98C20 84 30 78 40 78L60 78C70 78 80 84 82 98Z" },
    { r: "body", c: "#C8A878", d: circle(50, 58, 19) },
    { r: "line", c: "#6A4A2A", w: 1, d: "M38 66L42 68L46 66L50 68L54 66L58 68L62 66" },
    { r: "line", c: "#6A4A2A", w: 0.8, op: 0.7, d: "M50 40L50 76" },
    { r: "glow", c: "#FFB03A", m: true, d: circle(43, 56, 2.6) },
    // Straw hat.
    { r: "body", c: "#D8B060", d: "M34 42C34 24 66 24 66 42Z" },
    { r: "flat", c: CRIMSON, d: "M34 38C44 35 56 35 66 38L66 42L34 42Z" },
    { r: "body", c: "#E0BC6A", d: "M12 43C28 37 72 37 88 43C72 49 28 49 12 43Z" },
  ],
};

const crowConductor: Art = {
  aura: "#8A7AC8",
  parts: [
    { r: "line", c: GOLD, w: 1.4, d: "M78 22L78 34M78 22L86 24" },
    { r: "flat", c: GOLD, d: ellipse(76, 35, 3, 2.2) },
    { r: "line", c: GOLD, w: 1.4, d: "M86 40L86 50" },
    { r: "flat", c: GOLD, d: ellipse(84, 51, 3, 2.2) },
    { r: "line", w: 1.8, d: "M42 82L40 94M52 82L52 94" },
    { r: "body", c: "#28263A", d: "M68 70L92 80L74 84Z" },
    { r: "body", c: "#2E2C42", d: ellipse(52, 64, 24, 21) },
    { r: "body", c: "#3A3854", d: "M54 50C70 52 78 62 72 78C64 72 56 64 54 50Z" },
    // The baton, raised.
    { r: "line", c: INK, w: 2.4, d: "M60 56L84 30" },
    { r: "line", c: BONE, w: 1.6, d: "M80 34.5L84 30" },
    { r: "body", c: "#2E2C42", d: circle(42, 38, 15) },
    { r: "bone", c: "#8A8A98", d: "M30 36L14 42L30 44Z" },
    { r: "glow", c: "#E8E0FF", d: circle(37, 34, 2.4) },
    { r: "dark", d: circle(36.6, 34.2, 1.1) },
    { r: "flat", c: CRIMSON, d: "M44 50L52 50L48 58Z" },
  ],
};

/** Heroes without a portrait yet: a hooded figure. */
export const FALLBACK_HERO: Art = {
  parts: [
    { r: "body", c: "#4A5A86", d: "M50 16C66 16 74 30 74 48L78 98L22 98L26 48C26 30 34 16 50 16Z" },
    { r: "dark", c: "#1E1A2C", d: "M50 30C58 30 63 38 63 47C63 56 57 61 50 61C43 61 37 56 37 47C37 38 42 30 50 30Z" },
    { r: "glow", c: "#E8E0FF", m: true, d: ellipse(44.5, 46, 2.2, 1.3) },
  ],
};

export const HERO_ART: Record<string, Art> = { earlyBird, ironhoof, harvestCaller, crowConductor };
