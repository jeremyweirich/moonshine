import type { EventKind } from "../../game/types";
import { BONE, circle, CRIMSON, ellipse, GOLD, type Art, type Part } from "./paint";

// Painted emblems for the floor tiles, one per event kind (the fight tile shows its boss instead).

const WOOD = "#8A6040";
const STEEL = "#8C96A8";

const recruit: Art = {
  parts: [
    { r: "line", w: 2.6, c: "#5A3A22", d: "M30 10L30 94" },
    { r: "flat", c: GOLD, d: circle(30, 9, 3.4) },
    { r: "body", c: "#3E5A9A", d: "M32 16L78 16L72 34L78 52L32 52Z" },
    { r: "line", c: GOLD, w: 1.4, d: "M46 26L52 34L58 26L55 38L49 38Z" },
    { r: "line", c: GOLD, w: 1, d: "M34 20L74 20M34 48L74 48" },
  ],
};

const cardShop: Art = {
  parts: [
    { r: "body", c: "#E8DCC0", d: "M14 30L44 22L52 74L22 82Z" },
    { r: "body", c: "#E8DCC0", d: "M34 20L64 20L64 74L34 74Z" },
    { r: "line", c: CRIMSON, w: 1, d: "M40 28L58 28M40 34L58 34M40 40L52 40" },
    { r: "flat", c: "#3E5A9A", op: 0.5, w: 0, d: circle(49, 56, 8) },
    ...[
      [70, 80],
      [80, 74],
      [76, 86],
    ].map(([x, y]) => ({ r: "flat", c: GOLD, d: ellipse(x, y, 7, 4) }) as Part),
  ],
};

const equipShop: Art = {
  parts: [
    { r: "body", c: CRIMSON, d: "M22 30L54 30L54 58C54 72 44 80 38 84C32 80 22 72 22 58Z" },
    { r: "line", c: GOLD, w: 1.6, d: "M25 33L51 33L51 58C51 70 43 77 38 80C33 77 25 70 25 58Z" },
    { r: "line", c: "#3A2A22", w: 4, d: "M84 14L44 78" },
    { r: "line", c: STEEL, w: 3, d: "M84 14L50 68" },
    { r: "line", c: "#FFFFFF", w: 0.8, op: 0.6, d: "M82 18L56 60" },
    { r: "flat", c: GOLD, d: "M42 64L56 74L54 77L40 67Z" },
    { r: "line", c: "#5A3A22", w: 3.4, d: "M47 72L40 83" },
  ],
};

const blacksmith: Art = {
  aura: "#FF8A3A",
  parts: [
    { r: "body", c: "#4E5262", d: "M14 46L76 46C80 46 84 50 88 52L70 56L66 64L36 64L34 56L14 54Z" },
    { r: "body", c: "#3E4252", d: "M38 64L64 64L68 82L34 82Z" },
    { r: "body", c: "#4E5262", d: "M28 82L74 82L74 90L28 90Z" },
    { r: "line", c: "#5A3A22", w: 3.6, d: "M58 40L82 14" },
    { r: "body", c: STEEL, d: "M70 10L86 24L80 30L64 16Z" },
    ...[
      [40, 38, 34, 28],
      [50, 36, 52, 24],
      [60, 38, 66, 30],
    ].map(([x, y, tx, ty]) => ({ r: "line", c: "#FFB040", w: 1.6, d: `M${x} ${y}L${tx} ${ty}` }) as Part),
    { r: "glow", c: "#FFD27A", d: circle(50, 42, 2.4) },
  ],
};

/** A wooden trough of slops with a half-eaten card in it. Pig's Trough shows Pig's mask instead (FloorScreen). */
const trough: Art = {
  parts: [
    { r: "line", c: "#5A3A22", w: 4, d: "M28 66L22 86M72 66L78 86" },
    { r: "body", c: "#E8DCC0", d: "M52 18L68 23L61 46L45 41Z" },
    { r: "line", c: CRIMSON, w: 1, d: "M54 26L63 29M52 31L61 34" },
    { r: "body", c: WOOD, d: "M10 42L90 42L80 70L20 70Z" },
    { r: "flat", c: "#9AA05A", d: "M14 43C30 36 70 36 86 43C70 48 30 48 14 43Z" },
    { r: "line", c: "#5A3A22", w: 1.4, op: 0.8, d: "M15 55L85 55" },
    { r: "line", c: "#5A3A22", w: 0.9, op: 0.6, d: "M38 46L40 70M62 46L60 70" },
  ],
};

const chest: Art = {
  aura: "#E8C04A",
  parts: [
    { r: "flat", c: "#FFE6A0", op: 0.6, w: 0, d: "M24 44L76 44L66 20L34 20Z" },
    { r: "body", c: WOOD, d: "M14 46L86 46L86 86L14 86Z" },
    { r: "body", c: "#9A7048", d: "M14 46C14 28 28 22 50 22C72 22 86 28 86 46Z" },
    { r: "line", c: GOLD, w: 3.4, d: "M30 24L30 86M70 24L70 86" },
    { r: "line", c: GOLD, w: 2.4, d: "M14 46L86 46" },
    { r: "flat", c: GOLD, d: "M44 50L56 50L56 64L44 64Z" },
    { r: "dark", d: circle(50, 56, 1.8) },
    { r: "flat", c: GOLD, d: ellipse(40, 44, 5, 2.6) },
    { r: "flat", c: GOLD, d: ellipse(58, 43, 5, 2.6) },
    { r: "flat", c: BONE, w: 0, op: 0.6, d: "M20 50L24 50L24 82L20 82Z" },
  ],
};

/** A star wreathed in light, for blessings. */
const blessing: Art = {
  aura: "#FFE08A",
  parts: [
    { r: "flat", c: "#FFF0C0", op: 0.55, w: 0, d: circle(50, 50, 34) },
    { r: "line", c: GOLD, w: 1.4, op: 0.8, d: "M50 8L50 22M50 78L50 92M8 50L22 50M78 50L92 50M20 20L30 30M70 70L80 80M20 80L30 70M70 30L80 20" },
    { r: "body", c: GOLD, d: "M50 22L57 42L78 43L61 56L67 77L50 65L33 77L39 56L22 43L43 42Z" },
    { r: "glow", c: "#FFF6D8", d: circle(50, 50, 4) },
  ],
};

/** The recruit banner over a little pile of coins: heroes for sale. */
const heroShop: Art = {
  parts: [
    { r: "line", w: 2.6, c: "#5A3A22", d: "M30 10L30 80" },
    { r: "flat", c: GOLD, d: circle(30, 9, 3.4) },
    { r: "body", c: "#3E5A9A", d: "M32 16L78 16L72 34L78 52L32 52Z" },
    { r: "line", c: GOLD, w: 1.4, d: "M46 26L52 34L58 26L55 38L49 38Z" },
    { r: "line", c: GOLD, w: 1, d: "M34 20L74 20M34 48L74 48" },
    ...[
      [22, 88],
      [38, 88],
      [30, 81],
      [58, 86],
      [70, 82],
    ].map(([x, y]) => ({ r: "flat", c: GOLD, d: ellipse(x, y, 8, 4.2) }) as Part),
  ],
};

/** A golden crown in a burst of light: the golden promotion. */
const promotion: Art = {
  aura: "#FFD24A",
  parts: [
    { r: "flat", c: "#FFF0C0", op: 0.5, w: 0, d: circle(50, 54, 32) },
    { r: "line", c: GOLD, w: 1.4, op: 0.8, d: "M50 6L50 18M16 22L24 30M84 22L76 30M8 56L18 56M82 56L92 56" },
    { r: "body", c: GOLD, d: "M18 70L14 30L34 48L50 22L66 48L86 30L82 70Z" },
    { r: "body", c: "#D8962A", d: "M18 70L82 70L80 82L20 82Z" },
    { r: "flat", c: CRIMSON, d: circle(50, 76, 3.6) },
    { r: "flat", c: "#3E5A9A", d: circle(32, 76, 2.8) },
    { r: "flat", c: "#3E5A9A", d: circle(68, 76, 2.8) },
    { r: "glow", c: "#FFF6D8", d: circle(50, 22, 3) },
    { r: "glow", c: "#FFF6D8", d: circle(14, 30, 2.4) },
    { r: "glow", c: "#FFF6D8", d: circle(86, 30, 2.4) },
  ],
};

export const EVENT_ART: Record<EventKind, Art> = { recruit, heroShop, promotion, cardShop, equipShop, blacksmith, trough, chest, blessing };

export const eventArtFor = (kind: EventKind): Art => EVENT_ART[kind];
