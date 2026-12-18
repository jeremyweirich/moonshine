import { BONE, circle, CRIMSON, ellipse, GOLD, INK, onCircle, spike, type Art, type Part } from "./paint";

// The bosses (docs/ENEMIES.md) and the minions they bring, painted on a 100×100 box like the other enemies.
// Each one has its own silhouette and color, so a boss can be told apart at a glance.

const EYE_GOLD = "#FFD24A";
const EYE_RED = "#FF5A3A";

/** Almond eye centered on (x, y); mirror it for a pair. */
const eye = (x: number, y: number, w: number, h: number): string => `M${x - w} ${y}Q${x} ${y - 2 * h} ${x + w} ${y}Q${x} ${y + 1.4 * h} ${x - w} ${y}Z`;
const slit = (x: number, y: number, h: number) => `M${x} ${y - h}Q${x + 0.9} ${y} ${x} ${y + h}Q${x - 0.9} ${y} ${x} ${y - h}Z`;
/** A lightning bolt from (x, y), about 30 tall. */
const bolt = (x: number, y: number) => `M${x} ${y}L${x - 8} ${y + 14}L${x - 3} ${y + 14}L${x - 10} ${y + 28}L${x + 4} ${y + 10}L${x - 1} ${y + 10}L${x + 4} ${y}Z`;

// ---------- island 1 ----------

const echoBat: Art = {
  aura: "#8A6AC8",
  anim: "hover",
  parts: [
    { r: "line", c: "#C8B8FF", w: 1.4, op: 0.6, m: true, d: "M84 40Q90 50 84 60M91 33Q99 50 91 67" },
    { r: "body", c: "#3A2A52", m: true, d: "M44 48C34 34 20 26 6 30C12 36 12 42 8 48C14 47 18 50 18 56C24 53 28 56 30 62C34 58 38 58 44 62Z" },
    { r: "line", m: true, w: 0.8, d: "M42 50L12 34M40 54L18 50M40 58L28 60" },
    { r: "line", w: 1.6, d: "M45 74L42 82M55 74L58 82" },
    { r: "body", c: "#4E3A6E", d: ellipse(50, 60, 13, 16) },
    { r: "body", c: "#5A4680", m: true, d: "M42 44L33 12L50 38Z" },
    { r: "flat", c: "#B04A6A", op: 0.6, m: true, d: "M41 40L36.5 21L46 37Z" },
    { r: "body", c: "#5A4680", d: circle(50, 46, 11) },
    { r: "glow", c: EYE_RED, m: true, d: eye(45, 45, 3, 2) },
    { r: "bone", m: true, d: "M46 52L47.5 57L49 52Z" },
  ],
};

const goatHorn = "M40 30C30 16 12 18 11 33C10 46 23 50 28 42C31 36 26 31 22 34";
const mischief: Art = {
  aura: "#C08A4A",
  anim: "breathe",
  parts: [
    { r: "line", c: INK, w: 8, m: true, d: goatHorn },
    { r: "line", c: "#D8C69A", w: 5.4, m: true, d: goatHorn },
    { r: "body", c: "#6A4A3A", m: true, d: "M36 40L16 44L20 51L36 48Z" },
    { r: "body", c: "#7A5A4A", d: "M50 26C62 26 68 36 66 48C64 58 58 70 50 76C42 70 36 58 34 48C32 36 38 26 50 26Z" },
    { r: "flat", c: "#D8C8A8", d: "M45 74L50 92L55 74Z" },
    { r: "flat", c: "#A08070", d: ellipse(50, 64, 8, 7) },
    { r: "dark", m: true, d: ellipse(46.6, 62, 1.2, 1.7) },
    { r: "dark", d: "M41 69Q50 77 59 69Q50 73 41 69Z" },
    { r: "glow", c: EYE_GOLD, m: true, d: eye(41, 45, 4.6, 2.6) },
    { r: "dark", m: true, d: "M38 44.4L44 44.4L44 46L38 46Z" },
  ],
};

const prankster: Art = {
  aura: "#E08A3A",
  anim: "bob",
  parts: [
    { r: "line", c: "#6A3A2A", w: 4, d: "M62 82C80 86 90 70 82 60C78 54 83 50 87 54" },
    { r: "body", c: "#7A4A32", d: "M50 56C62 56 66 66 66 76C66 86 58 91 50 91C42 91 34 86 34 76C34 66 38 56 50 56Z" },
    { r: "flat", c: "#C89870", d: ellipse(50, 76, 9, 10) },
    { r: "line", c: INK, w: 6, d: "M62 66C66 63 70 61 73 61" },
    { r: "line", c: "#7A4A32", w: 4, d: "M62 66C66 63 70 61 73 61" },
    { r: "body", c: "#E8DCC0", d: "M68 56L81 52L85 67L72 71Z" },
    { r: "line", c: CRIMSON, w: 1, d: "M72 58L80 56M73 62L81 60" },
    { r: "body", c: "#7A4A32", m: true, d: circle(31, 39, 8) },
    { r: "flat", c: "#C89870", m: true, d: circle(31, 39, 4.5) },
    { r: "body", c: "#8A5438", d: circle(50, 40, 17) },
    { r: "flat", c: "#D8A880", d: "M50 30C58 30 62 36 62 42C62 50 56 54 50 54C44 54 38 50 38 42C38 36 42 30 50 30Z" },
    { r: "dark", d: "M41 46Q50 57 59 46Q50 51 41 46Z" },
    { r: "line", c: BONE, w: 0.9, d: "M43 47.6L45 49.4L47 48.6L50 50L53 48.6L55 49.4L57 47.6" },
    { r: "glow", c: EYE_GOLD, m: true, d: circle(44, 39.5, 2.5) },
    { r: "dark", m: true, d: circle(44.6, 39.8, 1) },
  ],
};

const millstone: Art = {
  aura: "#9A9AB0",
  anim: "breathe",
  parts: [
    { r: "bone", m: true, d: "M30 34C20 30 12 20 14 7C18 17 26 23 36 25Z" },
    { r: "body", c: "#6E6A72", d: circle(50, 56, 35) },
    { r: "line", w: 1, op: 0.5, d: circle(50, 56, 25) },
    { r: "line", w: 1.2, op: 0.55, d: "M50 21L50 35M50 77L50 91M15 56L29 56M71 56L85 56M26 32L36 42M64 70L74 80M26 80L36 70M64 42L74 32" },
    { r: "dark", d: circle(50, 56, 7) },
    { r: "glow", c: EYE_RED, m: true, d: eye(37, 47, 4.4, 2.4) },
    { r: "line", c: GOLD, w: 1.8, d: "M45 64Q50 73 55 64" },
  ],
};

const pilferer: Art = {
  aura: "#8A7A5A",
  anim: "hover",
  parts: [
    { r: "line", c: "#B07A7A", w: 2.4, d: "M58 84C74 92 90 86 93 72" },
    { r: "body", c: "#8A6A40", d: "M58 38C74 34 86 46 84 62C82 74 72 78 64 74C58 70 56 54 58 38Z" },
    { r: "line", c: "#5A3A1A", w: 1.4, d: "M59 40C63 36 67 35 71 37" },
    { r: "flat", c: GOLD, d: ellipse(72, 38, 3.4, 2.2) },
    { r: "flat", c: "#4A4250", d: "M38 84L36 92L44 92L44 84Z" },
    { r: "body", c: "#5A5260", d: "M46 50C56 50 60 60 60 70C60 82 54 88 46 88C38 88 32 82 32 70C32 60 36 50 46 50Z" },
    { r: "body", c: "#7A7280", d: circle(46, 27, 7) },
    { r: "flat", c: "#C88A8A", op: 0.7, d: circle(46, 27, 3.6) },
    { r: "body", c: "#6A6270", d: "M40 31C48 28 58 32 58 40C58 48 50 52 44 50L24 48L38 40Z" },
    { r: "body", c: "#7A7280", d: circle(57, 30, 6) },
    { r: "dark", op: 0.85, d: "M34 37L56 35L56 41L36 43Z" },
    { r: "dark", d: circle(24.6, 48, 1.8) },
    { r: "line", w: 0.6, d: "M30 46L19 41M30 48L18 51" },
    { r: "glow", c: EYE_RED, d: circle(45, 39, 2) },
  ],
};

const jadePestle: Art = {
  aura: "#5AC89A",
  anim: "breathe",
  parts: [
    { r: "line", c: "#E0FFF0", w: 1.2, op: 0.5, d: "M28 38C24 32 32 28 28 22M72 38C76 32 68 28 72 22" },
    { r: "body", c: "#CFE8DA", m: true, d: "M42 38C38 24 36 12 40 5C46 11 46 25 46 38Z" },
    { r: "flat", c: "#E8A0B0", op: 0.7, m: true, d: "M42.4 33C40.6 23 40.4 15 41.4 11C43.6 17 44 25 44.6 33Z" },
    { r: "body", c: "#8FC8A8", d: "M58 4L66 6L58 50L52 48Z" },
    { r: "body", c: "#8FC8A8", d: circle(62, 6, 4.4) },
    { r: "body", c: "#3E9A72", d: "M32 82L68 82L72 93L28 93Z" },
    { r: "body", c: "#3E9A72", d: "M14 46L86 46C86 70 70 84 50 84C30 84 14 70 14 46Z" },
    { r: "flat", c: "#5AB88A", d: ellipse(50, 46, 36, 6) },
    { r: "dark", c: "#1E3A2E", d: ellipse(50, 46, 30, 4) },
    { r: "line", c: "#CFF0D8", w: 1.2, op: 0.6, d: "M20 58Q50 68 80 58M24 70Q50 78 76 70" },
    { r: "glow", c: "#E8FFB0", m: true, d: eye(39, 62, 5, 2.6) },
    { r: "dark", m: true, d: slit(39, 61.6, 2.2) },
  ],
};

const dozingGiant: Art = {
  aura: "#6A7AB0",
  anim: "breathe",
  parts: [
    { r: "line", c: "#DCE4FF", w: 1.6, d: "M12 14L20 14L12 22L20 22M3 2L9 2L3 8L9 8" },
    { r: "flat", c: "#3A4668", m: true, d: "M22 86L18 94L36 94L36 86Z" },
    { r: "body", c: "#4A5A80", d: "M50 16C78 16 94 40 94 64C94 84 80 92 50 92C20 92 6 84 6 64C6 40 22 16 50 16Z" },
    { r: "flat", c: "#6A7AA0", op: 0.6, w: 0, d: ellipse(50, 70, 26, 17) },
    { r: "body", c: "#8E2A26", d: "M30 24C36 10 58 4 74 12C82 16 88 24 90 34C84 28 76 26 70 26C60 20 44 20 30 24Z" },
    { r: "bone", d: circle(90, 36, 4.2) },
    { r: "line", w: 1.8, d: "M27 48Q34 53 41 48M59 48Q66 53 73 48" },
    { r: "dark", d: ellipse(50, 63, 5, 3.6) },
    { r: "flat", c: "#B0C0E8", op: 0.6, w: 0, d: circle(57, 58, 2.6) },
  ],
};

const stillWater: Art = {
  aura: "#4AA8C8",
  anim: "float",
  parts: [
    { r: "flat", c: "#2E5A80", op: 0.85, d: ellipse(50, 82, 44, 11) },
    { r: "line", c: "#A8E0F8", w: 1, op: 0.7, d: ellipse(50, 82, 30, 7) },
    { r: "line", c: "#A8E0F8", w: 1, op: 0.55, d: ellipse(50, 82, 15, 3.4) },
    { r: "flat", c: "#5AB0D8", op: 0.35, w: 0, d: "M50 98C57 93 64 89 64 84L36 84C36 89 43 93 50 98Z" },
    { r: "flat", c: "#5AB0D8", op: 0.75, d: "M50 8C58 24 72 34 72 52C72 66 62 76 50 76C38 76 28 66 28 52C28 34 42 24 50 8Z" },
    { r: "flat", c: "#B8E8FF", op: 0.5, w: 0, d: "M50 26C56 36 64 42 64 54C64 62 58 68 50 68C42 68 36 62 36 54C36 42 44 36 50 26Z" },
    { r: "glow", c: "#E8FFFF", m: true, d: eye(42, 50, 4, 2.2) },
    { r: "dark", c: "#14203C", m: true, d: slit(42, 49.6, 2) },
    { r: "line", c: "#14203C", w: 1, d: "M44 60Q50 62 56 60" },
  ],
};

// ---------- island 2 ----------

const fusewick: Art = {
  aura: "#FF8A3A",
  anim: "bob",
  parts: [
    { r: "line", c: GOLD, w: 1.6, d: "M50 86L50 95M47 88L45 95M53 88L55 95" },
    { r: "line", c: "#5A3A22", w: 2, d: "M50 22C50 14 56 12 58 6" },
    { r: "body", c: "#C83A2A", d: ellipse(50, 54, 25, 27) },
    { r: "line", c: "#7A1A14", w: 1, op: 0.6, d: "M50 28L50 80M37 30C32 44 32 64 37 78M63 30C68 44 68 64 63 78" },
    { r: "flat", c: GOLD, d: "M38 27L62 27L60 22L40 22Z" },
    { r: "flat", c: GOLD, d: "M38 80L62 80L60 86L40 86Z" },
    { r: "dark", d: "M37 59Q50 72 63 59Q50 66 37 59Z" },
    { r: "glow", c: "#FFE070", m: true, d: "M37 46L45 48L44 51.4L38 50.2Z" },
    { r: "glow", c: "#FFE070", d: circle(58, 5, 3.6) },
    { r: "line", c: "#FFD040", w: 1, d: "M62 2L66 0M62 6L67 7M55 1L54 -3" },
  ],
};

const midnightBell: Art = {
  aura: "#C8A04A",
  anim: "breathe",
  parts: [
    { r: "line", c: "#FFE6A0", w: 1.4, op: 0.6, m: true, d: "M90 56Q97 66 90 76" },
    { r: "line", c: "#5A3A22", w: 3, d: "M50 -2L50 10" },
    { r: "flat", c: "#8A6A2A", d: "M42 10C42 4 58 4 58 10L58 14L42 14Z" },
    { r: "body", c: "#5A4A3A", d: circle(50, 86, 6) },
    { r: "body", c: "#A0782E", d: "M50 12C66 12 74 24 74 40L76 70L84 80L16 80L24 70L26 40C26 24 34 12 50 12Z" },
    { r: "line", c: "#6A4A1A", w: 1.2, d: "M26 46L74 46M25 66L75 66" },
    { r: "flat", c: "#C8A050", m: true, d: circle(35, 56, 2.2) },
    { r: "flat", c: "#C8A050", m: true, d: circle(43, 56, 2.2) },
    { r: "bone", d: eye(50, 31, 9, 5) },
    { r: "glow", c: EYE_RED, d: circle(50, 30.4, 3.4) },
    { r: "dark", d: slit(50, 30.4, 3) },
  ],
};

const wallow: Art = {
  aura: "#B88A6A",
  anim: "breathe",
  parts: [
    { r: "flat", c: "#5A3E26", op: 0.9, d: ellipse(50, 85, 45, 10) },
    { r: "line", c: "#C8908A", w: 2, d: "M85 64C94 60 92 51 88 55C86 57 90 59 92 57" },
    { r: "body", c: "#C8908A", d: "M14 76C10 58 26 44 50 44C74 44 90 58 86 76C84 86 16 86 14 76Z" },
    { r: "flat", c: "#6A4A30", op: 0.7, w: 0, d: ellipse(64, 70, 8, 4) },
    { r: "flat", c: "#6A4A30", op: 0.7, w: 0, d: ellipse(76, 62, 5, 3) },
    { r: "flat", c: "#8A5A50", d: "M60 80L58 88L66 88L66 80Z" },
    { r: "body", c: "#C8908A", d: "M24 44L19 30L32 41Z" },
    { r: "body", c: "#C8908A", d: "M38 41L41 28L47 42Z" },
    { r: "body", c: "#D8A098", d: circle(34, 57, 16) },
    { r: "flat", c: "#E8B0A8", d: ellipse(25, 63, 7.5, 5.6) },
    { r: "dark", d: ellipse(22.4, 63, 1.1, 1.7) },
    { r: "dark", d: ellipse(27.6, 63, 1.1, 1.7) },
    { r: "glow", c: EYE_RED, d: ellipse(31, 54, 1.8, 1) },
    { r: "glow", c: EYE_RED, d: ellipse(42, 54, 1.8, 1) },
    { r: "line", w: 1.4, d: "M28 52Q31 54.6 34 52M39 52Q42 54.6 45 52" },
    { r: "dark", c: "#3A2A1A", op: 0.8, d: "M18 72Q26 76 34 71" },
  ],
};

const blackTortoise: Art = {
  aura: "#3A5A8A",
  anim: "breathe",
  parts: [
    { r: "line", c: "#DCEBFF", w: 1.2, op: 0.5, d: "M58 18Q64 12 70 16M42 16Q46 10 52 12" },
    { r: "flat", c: "#2A3A4A", d: "M24 70L16 86L30 86L32 72Z" },
    { r: "flat", c: "#2A3A4A", d: "M70 70L72 86L84 86L80 70Z" },
    { r: "line", c: INK, w: 5, d: "M88 70C97 64 97 50 89 48C83 47 81 54 86 57" },
    { r: "line", c: "#3E6A5A", w: 3, d: "M88 70C97 64 97 50 89 48C83 47 81 54 86 57" },
    { r: "body", c: "#1E2A3E", d: "M12 72C12 44 30 28 54 28C78 28 92 46 90 72Z" },
    { r: "line", c: "#6A8AB0", w: 1.1, op: 0.75, d: "M36 70L38 52L54 44L70 52L72 70M38 52L20 50M70 52L87 52M54 44L54 30M30 36L38 52M78 38L70 52" },
    { r: "flat", c: "#2E3E56", d: "M10 72L92 72L90 79L12 79Z" },
    { r: "body", c: "#3A4A5A", d: ellipse(9, 68, 8, 6) },
    { r: "glow", c: "#7FD0FF", d: circle(6.4, 66, 1.7) },
  ],
};

const thunderDrums: Art = {
  aura: "#7A8AE0",
  anim: "breathe",
  parts: [
    ...[-70, -35, 35, 70].map((deg) => {
      const [x, y] = onCircle(50, 56, 42, deg);
      return { r: "body", c: "#B8402A", d: circle(x, y, 6) } as Part;
    }),
    { r: "line", c: "#5A3A22", w: 3, m: true, d: "M12 18L32 36" },
    { r: "bone", m: true, d: circle(12, 18, 3) },
    { r: "bone", m: true, d: spike(33, 34, 25, 18, 4) },
    { r: "body", c: "#8E3A2A", d: "M24 40C24 30 76 30 76 40L76 72C76 82 24 82 24 72Z" },
    { r: "flat", c: "#E8D8B0", d: ellipse(50, 40, 26, 8) },
    { r: "line", c: GOLD, w: 1.6, d: "M24 50L76 50M24 70L76 70" },
    { r: "glow", c: "#FFE070", m: true, d: "M34 56L44 58L43 62L35 60Z" },
    { r: "dark", d: "M39 64Q50 72 61 64Q50 68 39 64Z" },
    { r: "glow", c: "#FFF0A0", d: bolt(90, 70) },
  ],
};

const falseDawn: Art = {
  aura: "#FFB84A",
  anim: "breathe",
  parts: [
    { r: "flat", c: "#E8C060", op: 0.45, w: 0, d: circle(66, 30, 22) },
    { r: "line", c: GOLD, w: 1.2, op: 0.5, d: "M66 2L66 6M90 30L94 30M83 13L86 10M49 13L46 10" },
    { r: "body", c: "#2A2A3A", d: "M60 58C70 40 84 32 92 36C86 42 84 50 86 58C80 54 72 58 68 66Z" },
    { r: "line", c: "#3A6A5A", w: 3, d: "M64 56C74 40 86 36 94 42" },
    { r: "line", c: "#C8A040", w: 2, d: "M44 84L42 94L38 95M54 84L56 94L60 95" },
    { r: "body", c: "#3A3442", d: "M38 50C54 46 70 54 70 68C70 80 58 86 46 86C34 86 28 78 30 68C31 60 32 54 38 50Z" },
    { r: "body", c: "#4A4252", d: "M34 54C30 44 30 32 38 26C44 22 52 26 52 34C52 42 46 48 44 56Z" },
    { r: "flat", c: "#C82A2A", d: "M36 26C34 20 38 16 40 20C40 14 46 14 46 20C48 16 52 18 50 24Z" },
    { r: "flat", c: "#C82A2A", d: ellipse(35, 43, 2.4, 4) },
    { r: "bone", c: "#E8B040", d: "M34 31L21 29L33 34Z" },
    { r: "bone", c: "#E8B040", d: "M34 36L24 39L34 38.4Z" },
    { r: "glow", c: EYE_RED, d: circle(42, 31, 2) },
  ],
};

const packLeader: Art = {
  aura: "#8A9AC8",
  anim: "breathe",
  parts: [
    { r: "flat", c: "#E8E0C0", op: 0.5, w: 0, d: circle(80, 16, 11) },
    { r: "line", c: "#DCE4FF", w: 1.4, op: 0.7, d: "M14 4C10 8 10 12 12 16M8 0C2 6 2 14 6 20" },
    { r: "line", c: INK, w: 7, d: "M80 88C94 86 97 74 91 66" },
    { r: "line", c: "#5A5A6E", w: 4.6, d: "M80 88C94 86 97 74 91 66" },
    { r: "body", c: "#5A5A6E", d: "M28 93C24 74 32 58 44 50L62 46C76 50 86 66 84 93Z" },
    { r: "flat", c: "#4A4A5E", d: "M34 70L31 93L41 93L43 72Z" },
    { r: "body", c: "#6E6E84", d: "M46 56C42 46 40 38 36 31L20 19L29 22L22 7C34 9 44 14 51 20L56 8L60 24C66 32 66 42 62 50Z" },
    { r: "dark", d: "M23 10L28.6 21L21 18Z" },
    { r: "flat", c: "#A8A8BC", d: "M40 52L45 64L46 56L52 67L53 57L60 64L60 50Z" },
    { r: "glow", c: EYE_RED, d: "M38 22L45 21L44 24.4Z" },
  ],
};

const shedding: Art = {
  aura: "#6AC87A",
  anim: "breathe",
  parts: [
    { r: "line", c: "#E0EED0", w: 7, op: 0.45, d: "M6 90C2 76 14 66 28 70C40 74 36 86 24 86" },
    { r: "body", c: "#3E7A4A", d: ellipse(56, 85, 31, 8) },
    { r: "body", c: "#4E8A5A", d: ellipse(56, 74, 24, 7) },
    { r: "body", c: "#3E7A4A", d: ellipse(56, 64, 17, 6) },
    { r: "line", c: "#A8E0A8", w: 1, op: 0.5, d: "M36 86Q56 80 76 86M40 74Q56 69 72 74" },
    { r: "line", c: INK, w: 10, d: "M58 60C62 48 52 38 46 30" },
    { r: "line", c: "#4E8A5A", w: 7, d: "M58 60C62 48 52 38 46 30" },
    { r: "body", c: "#5E9A6A", d: "M36 18C44 12 56 16 56 24C56 30 48 34 40 32C34 30 32 22 36 18Z" },
    { r: "line", c: "#C82A2A", w: 1, d: "M36 28L28 30L26 28M28 30L26 33" },
    { r: "glow", c: "#FFE070", d: eye(45, 22, 3.2, 2) },
    { r: "dark", d: slit(45, 21.8, 1.8) },
  ],
};

const nightMare: Art = {
  aura: "#8A5AE0",
  anim: "hover",
  parts: [
    { r: "flat", c: "#9A6AFF", op: 0.85, d: "M58 10C70 6 76 14 73 20C82 18 87 27 80 32C89 35 88 45 81 47C90 51 87 61 79 63C86 69 82 78 75 79L68 40Z" },
    { r: "line", c: "#C8A8FF", w: 1.2, op: 0.7, d: "M84 22C90 18 90 12 95 9M88 52C94 50 95 44 99 42" },
    { r: "body", c: "#2E2640", d: "M58 12C48 14 36 24 26 36C20 42 13 46 13 52C13 58 20 62 26 60C32 58 38 56 44 56C42 66 40 80 38 93L75 93C72 76 70 60 70 44C70 30 66 18 58 12Z" },
    { r: "body", c: "#2E2640", d: "M55 15L59 1L66 17Z" },
    { r: "flat", c: "#463A60", w: 0, d: "M52 22C60 26 64 38 60 50C56 44 52 36 52 22Z" },
    { r: "line", w: 1.2, d: "M24 58C32 54 40 50 46 52" },
    { r: "dark", d: ellipse(18.6, 51, 2.2, 1.6) },
    { r: "glow", c: "#C8A8FF", d: "M36 30L46 27L45 32L37 33Z" },
  ],
};

const fickleSky: Art = {
  aura: "#9AB8E0",
  anim: "float",
  parts: [
    { r: "line", c: GOLD, w: 1.4, d: "M68 6L68 11M86 14L82 18M91 31L86 31" },
    { r: "body", c: "#F0B840", d: circle(68, 31, 14) },
    { r: "glow", c: "#FFF0A0", d: bolt(68, 62) },
    ...[26, 40, 54].map((x) => ({ r: "flat", c: "#5A8AD0", w: 0.6, d: `M${x} 68C${x + 2} 72 ${x + 2} 75 ${x} 76C${x - 2} 75 ${x - 2} 72 ${x} 68Z` }) as Part),
    { r: "body", c: "#C8D0E0", d: "M16 56C10 48 18 38 28 42C30 30 46 26 54 36C60 28 76 32 76 44C86 44 90 56 82 62L22 62C16 62 12 60 16 56Z" },
    { r: "dark", c: "#2A3A6A", d: ellipse(40, 50, 2.2, 3) },
    { r: "dark", c: "#2A3A6A", d: ellipse(55, 50, 2.2, 3) },
    { r: "line", c: "#2A3A6A", w: 1.2, d: "M42 56Q47.5 59 53 56" },
  ],
};

const magpie: Art = {
  aura: "#6A8AC8",
  anim: "bob",
  parts: [
    { r: "body", c: "#1E2A3A", d: "M60 62L92 84L88 90L56 70Z" },
    { r: "line", c: "#3A6AA0", w: 1.4, d: "M62 66L88 86" },
    { r: "line", c: "#4A4A5A", w: 1.6, d: "M44 78L42 90M50 78L52 90" },
    { r: "flat", c: GOLD, d: ellipse(40, 92, 5, 2.4) },
    { r: "flat", c: GOLD, d: ellipse(55, 93, 5, 2.4) },
    { r: "body", c: "#1E1E2A", d: "M30 50C40 40 62 44 66 58C68 70 58 78 46 78C34 78 26 68 30 50Z" },
    { r: "flat", c: "#E8E8F0", d: "M36 62C40 72 52 76 60 70C58 76 50 80 42 78C34 76 32 68 36 62Z" },
    { r: "flat", c: "#E8E8F0", d: "M46 52C54 50 62 54 64 60C58 60 50 58 46 52Z" },
    { r: "line", c: "#3A6AA0", w: 1.2, d: "M44 56C52 54 58 58 60 64" },
    { r: "body", c: "#1E1E2A", d: circle(30, 40, 11) },
    { r: "flat", c: "#2A2A2A", d: "M20 38L8 43L20 44Z" },
    { r: "flat", c: GOLD, d: circle(8, 47, 5) },
    { r: "line", c: "#8A6A1A", w: 1, d: "M6 47L10 47" },
    { r: "glow", c: "#FFE070", d: circle(28, 37, 2) },
  ],
};

const stalker: Art = {
  aura: "#E08A2A",
  anim: "breathe",
  parts: [
    { r: "line", c: "#C8702A", w: 3, d: "M90 74C98 66 94 56 98 50" },
    { r: "body", c: "#C8702A", d: "M8 86C8 72 20 62 36 64L70 62C84 62 92 72 92 86Z" },
    ...["M30 66L34 77L28 72Z", "M50 63L52 76L46 70Z", "M70 63L70 76L65 70Z", "M84 68L82 78L79 72Z"].map((d) => ({ r: "dark", op: 0.8, d }) as Part),
    { r: "body", c: "#D8802E", d: "M14 41L12 28L23 36Z" },
    { r: "body", c: "#D8802E", d: "M37 36L44 26L46 41Z" },
    { r: "body", c: "#D8802E", d: "M10 52C10 40 20 34 30 34C42 34 50 42 50 54C50 64 42 70 30 70C18 70 10 64 10 52Z" },
    ...["M30 35L28 43L32 41Z", "M12 47L19 49L12 51Z", "M49 48L42 50L49 52Z"].map((d) => ({ r: "dark", op: 0.85, d }) as Part),
    { r: "flat", c: "#F0E0C0", d: ellipse(30, 61, 9, 6) },
    { r: "dark", d: "M27 56L33 56L30 59Z" },
    { r: "bone", d: "M26 65L27 70L28.6 65.4Z" },
    { r: "bone", d: "M31.4 65.4L33 70L34 65Z" },
    { r: "glow", c: "#D8F040", d: eye(22, 48, 4, 2.4) },
    { r: "glow", c: "#D8F040", d: eye(38, 48, 4, 2.4) },
    { r: "dark", d: slit(22, 47.8, 2) },
    { r: "dark", d: slit(38, 47.8, 2) },
  ],
};

// ---------- island 3 ----------

const hungryGhost: Art = {
  aura: "#B8C8FF",
  anim: "float",
  parts: [
    { r: "line", c: "#D8E0F8", w: 2, op: 0.8, d: "M28 48C20 52 17 60 24 70M72 48C80 52 83 60 76 70" },
    {
      r: "flat",
      c: "#D8E0F8",
      op: 0.78,
      w: 0.8,
      d: "M50 12C66 12 74 24 74 38C74 52 86 60 82 76C78 72 74 76 72 82C68 78 64 82 60 88C56 82 52 84 48 90C44 84 40 84 36 88C34 82 30 78 26 82C24 74 18 70 18 62C22 56 26 50 26 38C26 24 34 12 50 12Z",
    },
    { r: "flat", c: "#B8C4E8", op: 0.6, w: 0, d: ellipse(50, 60, 19, 15) },
    { r: "flat", c: "#6A5A4A", d: "M34 70L66 70C64 80 36 80 34 70Z" },
    { r: "dark", c: "#2A2040", d: ellipse(50, 70, 16, 2.2) },
    { r: "dark", c: "#2A2040", m: true, d: ellipse(42, 32, 4, 5.6) },
    { r: "glow", c: "#9AF0FF", m: true, d: circle(42, 33, 1.4) },
    { r: "dark", c: "#2A2040", d: ellipse(50, 45, 2.2, 3) },
  ],
};

const needles: Part[] = Array.from({ length: 18 }, (_, i) => {
  const deg = i * 20 + 5;
  const [x, y] = onCircle(50, 54, 14, deg);
  const [tx, ty] = onCircle(50, 54, 44, deg);
  return { r: "line", c: "#C8D0E0", w: 1.3, d: `M${x} ${y}L${tx} ${ty}` } as Part;
});
const thousandNeedles: Art = {
  aura: "#C8C8E0",
  anim: "breathe",
  parts: [
    ...needles,
    { r: "line", c: CRIMSON, w: 1, op: 0.85, d: "M10 92C28 80 40 88 50 74C60 62 76 70 90 58" },
    { r: "body", c: "#4A3A5A", d: circle(50, 54, 20) },
    { r: "bone", d: eye(50, 52, 10, 5.4) },
    { r: "glow", c: EYE_RED, d: circle(50, 51.4, 3.6) },
    { r: "dark", d: slit(50, 51.4, 3.2) },
  ],
};

const mirrorDots: Part[] = Array.from({ length: 12 }, (_, i) => {
  const [x, y] = onCircle(50, 50, 31, i * 30);
  return { r: "flat", c: "#5A3A14", w: 0, d: circle(x, y, 1.6) } as Part;
});
const bronzeMirror: Art = {
  aura: "#E0A84A",
  anim: "float",
  parts: [
    { r: "line", c: CRIMSON, w: 1.8, d: "M50 84L50 97M46 86L43 96M54 86L57 96" },
    { r: "body", c: "#9A6A2A", d: circle(50, 50, 36) },
    ...mirrorDots,
    { r: "flat", c: "#E8D0A0", op: 0.9, d: circle(50, 50, 26) },
    { r: "flat", c: "#FFF6E0", op: 0.6, w: 0, d: "M30 40C34 30 42 26 50 26C42 30 36 34 34 42Z" },
    { r: "flat", c: "#6A4A1A", d: circle(50, 14, 4) },
    { r: "dark", c: "#2A1A0A", op: 0.9, d: eye(50, 52, 12, 6) },
    { r: "glow", c: "#3AE0FF", d: circle(50, 51.4, 4.2) },
    { r: "dark", d: slit(50, 51.4, 3.6) },
  ],
};

const nightParade: Art = {
  aura: "#C84AE0",
  anim: "bob",
  parts: [
    { r: "flat", c: "#E8A040", op: 0.75, d: circle(12, 70, 4) },
    { r: "flat", c: "#E8A040", op: 0.75, d: circle(88, 72, 4) },
    { r: "line", c: "#5A3A22", w: 3, d: "M50 50L50 84" },
    { r: "flat", c: "#6A4A2A", d: "M42 84L58 84L58 88L42 88Z" },
    { r: "line", c: "#6A4A2A", w: 1.6, d: "M45 88L45 93M55 88L55 93" },
    { r: "line", c: "#5A3A22", w: 2, d: "M50 12L50 3" },
    { r: "body", c: "#C8402A", d: "M10 50C14 28 30 14 50 12C70 14 86 28 90 50L80 46L70 52L60 46L50 52L40 46L30 52L20 46Z" },
    { r: "line", c: "#5A1A14", w: 0.9, op: 0.7, d: "M50 12L50 52M50 12L30 52M50 12L70 52M50 12L20 46M50 12L80 46" },
    { r: "flat", c: "#E05A7A", d: "M45 42C45 52 50 58 55 52C57 47 55 44 55 42Z" },
    { r: "bone", d: eye(50, 30, 9, 5.4) },
    { r: "glow", c: "#FFE070", d: circle(50, 29.4, 3.4) },
    { r: "dark", d: slit(50, 29.4, 3) },
  ],
};

const cowherd: Art = {
  aura: "#6A9AC8",
  anim: "breathe",
  parts: [
    { r: "glow", c: "#FFF6D8", d: circle(86, 8, 2.2) },
    { r: "line", c: "#6A4A2A", w: 3, d: "M4 58L96 58" },
    { r: "line", w: 0.8, m: true, d: "M10 58L5 74M10 58L15 74" },
    { r: "flat", c: "#A07A40", m: true, d: "M2 74L18 74L16 84L4 84Z" },
    { r: "body", c: "#4A5A7A", d: "M34 54L66 54L76 93L24 93Z" },
    { r: "line", c: "#C83A2A", w: 2, d: "M34 66L66 62" },
    { r: "dark", c: "#2A2234", op: 0.95, d: "M36 36C36 48 42 55 50 55C58 55 64 48 64 36Z" },
    { r: "body", c: "#C8A060", d: "M10 37L50 14L90 37C76 42 24 42 10 37Z" },
    { r: "line", c: "#8A6A30", w: 0.8, op: 0.7, d: "M50 14L30 40M50 14L70 40M50 14L50 41" },
    { r: "glow", c: "#FFE070", m: true, d: "M40 44L46 45L45.4 47.2L40.6 46.6Z" },
  ],
};

const weaver: Art = {
  aura: "#E08AC8",
  anim: "float",
  parts: [
    { r: "glow", c: "#FFF6D8", d: circle(68, 8, 2.4) },
    { r: "line", c: "#F8D8F0", w: 1.4, op: 0.65, d: "M6 82C30 88 70 88 94 82M10 88C34 94 66 94 90 88" },
    { r: "body", c: "#C85A8A", d: "M40 44L60 44L78 93L22 93Z" },
    { r: "flat", c: "#E8A0C8", op: 0.88, m: true, d: "M42 48C30 54 16 64 6 80C18 78 28 72 40 62Z" },
    { r: "line", c: GOLD, w: 1.6, d: "M40 58L60 58" },
    { r: "body", c: "#2A1E2E", d: circle(50, 17, 8) },
    { r: "body", c: "#2A1E2E", m: true, d: "M41 24C38 34 40 44 45 49L44 28Z" },
    { r: "flat", c: "#F0E0D8", d: ellipse(50, 32, 7.6, 10) },
    { r: "line", c: GOLD, w: 1.4, d: "M38 12L62 22" },
    { r: "line", c: "#6A2A4A", w: 1, d: "M45 31Q47 32.6 49 31M51 31Q53 32.6 55 31" },
    { r: "glow", c: "#C84AE0", d: circle(50, 25, 1.2) },
    { r: "flat", c: "#8A5A3A", d: "M78 72L94 67L92 74Z" },
  ],
};

// ---------- minions ----------

const firecracker: Art = {
  aura: "#FF5A3A",
  anim: "bob",
  parts: [
    { r: "line", c: "#5A3A22", w: 1.8, d: "M50 30C50 20 56 18 58 12" },
    { r: "body", c: "#C82A2A", d: "M37 30L63 30L63 86L37 86Z" },
    { r: "flat", c: GOLD, w: 0, d: "M37 40L63 40L63 44L37 44Z" },
    { r: "flat", c: GOLD, w: 0, d: "M37 74L63 74L63 78L37 78Z" },
    { r: "flat", c: "#E8D8B0", d: ellipse(50, 30, 13, 4) },
    { r: "line", w: 1.4, m: true, d: "M41 51L47 53.4" },
    { r: "glow", c: "#FFE070", m: true, d: circle(45, 57, 2.2) },
    { r: "dark", d: "M44 66Q50 61 56 66Q50 63.6 44 66Z" },
    { r: "glow", c: "#FFE070", d: circle(58, 10, 3.6) },
  ],
};

const drummer: Art = {
  aura: "#7A8AE0",
  anim: "bob",
  parts: [
    { r: "line", c: INK, w: 3, d: "M40 76L38 91M60 76L62 91" },
    { r: "line", c: "#5A3A22", w: 2.4, m: true, d: "M35 42L21 20" },
    { r: "bone", m: true, d: circle(21, 20, 2.8) },
    { r: "body", c: "#8E3A2A", d: "M30 44C30 38 70 38 70 44L70 70C70 77 30 77 30 70Z" },
    { r: "flat", c: "#E8D8B0", d: ellipse(50, 44, 20, 6) },
    { r: "line", c: GOLD, w: 1.4, d: "M30 52L70 52" },
    { r: "glow", c: "#FFE070", m: true, d: circle(43, 60, 2) },
    { r: "dark", d: ellipse(50, 66, 3, 2) },
  ],
};

const husk: Art = {
  aura: "#C8D0A0",
  anim: "breathe",
  parts: [
    { r: "line", c: "#9A9A80", w: 11, op: 0.5, d: "M20 86C10 76 20 62 40 64C60 66 76 60 74 48C72 38 58 36 52 44" },
    { r: "line", c: "#E8E8D0", w: 9, op: 0.75, d: "M20 86C10 76 20 62 40 64C60 66 76 60 74 48C72 38 58 36 52 44" },
    { r: "line", c: "#9A9A80", w: 0.8, op: 0.7, d: "M18 78L24 74M30 66L34 70M48 64L50 68M64 62L66 58M72 50L76 52" },
    { r: "flat", c: "#E8E8D0", op: 0.75, d: "M43 37C50 30 61 34 58 42C56 47 50 48 46 45Z" },
    { r: "dark", op: 0.55, d: circle(52, 38.4, 1.8) },
  ],
};

const pickpocket: Art = {
  aura: "#8A7A5A",
  anim: "hover",
  parts: [
    { r: "body", c: "#8A6A40", d: "M64 60C74 58 82 66 80 76C78 84 68 86 62 82C58 78 58 66 64 60Z" },
    { r: "line", c: "#5A3A1A", w: 1.2, d: "M63 62C67 59 71 59 74 61" },
    { r: "flat", c: GOLD, d: ellipse(73, 58, 3, 2) },
    { r: "body", c: "#3A3A4A", d: "M50 26C62 26 70 38 70 54L74 87L26 87L30 54C30 38 38 26 50 26Z" },
    { r: "dark", d: ellipse(50, 44, 11, 9) },
    { r: "glow", c: "#FFE070", m: true, d: "M43.6 42L48 43.6L47.4 45.8L44.4 45Z" },
  ],
};

const nightFoal: Art = {
  aura: "#8A5AE0",
  anim: "bob",
  parts: [
    { r: "flat", c: "#9A6AFF", op: 0.8, d: "M78 56C90 50 92 42 97 40C95 50 91 62 80 66Z" },
    { r: "line", c: INK, w: 6.4, d: "M38 68L35 92M46 70L46 92M64 70L66 92M72 68L76 92" },
    { r: "line", c: "#2E2640", w: 4, d: "M38 68L35 92M46 70L46 92M64 70L66 92M72 68L76 92" },
    { r: "body", c: "#2E2640", d: ellipse(56, 62, 24, 13) },
    { r: "flat", c: "#9A6AFF", op: 0.85, d: "M40 22C48 26 46 32 50 36C48 40 54 44 52 52L44 56L38 34Z" },
    { r: "body", c: "#3A3050", d: "M46 58L38 36L40 26L42 17L36 26C28 26 18 32 12 40C10 44 12 48 16 48C22 48 28 44 30 44L34 64Z" },
    { r: "dark", d: ellipse(15, 44, 1.5, 1.1) },
    { r: "glow", c: "#C8A8FF", d: "M25 32L31 30L30.6 33.4Z" },
  ],
};

export const BOSS_ART: Record<string, Art> = {
  echoBat,
  mischief,
  prankster,
  millstone,
  pilferer,
  jadePestle,
  dozingGiant,
  stillWater,
  fusewick,
  midnightBell,
  wallow,
  blackTortoise,
  thunderDrums,
  falseDawn,
  packLeader,
  shedding,
  nightMare,
  fickleSky,
  magpie,
  stalker,
  hungryGhost,
  thousandNeedles,
  bronzeMirror,
  nightParade,
  cowherd,
  weaver,
  firecracker,
  drummer,
  husk,
  pickpocket,
  nightFoal,
};
