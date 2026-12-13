import { BONE, circle, ellipse, GOLD, INK, onCircle, spike, type Art, type Part } from "./paint";

// Nightmares: the enemies, painted on a 100×100 box, feet near y = 92, facing down toward the heroes.

const EYE_GOLD = "#FFD24A";
const EYE_RED = "#FF5A3A";

/** Almond eye, left of center; mirror it for a pair. */
const eye = (x: number, y: number, w: number, h: number, slant = 0): string =>
  `M${x - w} ${y}Q${x} ${y - 2 * h} ${x + w} ${y - slant}Q${x} ${y + 1.4 * h} ${x - w} ${y}Z`;
const slit = (x: number, y: number, h: number) => `M${x} ${y - h}Q${x + 0.9} ${y} ${x} ${y + h}Q${x - 0.9} ${y} ${x} ${y - h}Z`;

const imp: Art = {
  aura: "#C04A6A",
  anim: "hover",
  parts: [
    // Wings, behind everything.
    { r: "body", c: "#3E1E40", m: true, d: "M42 50C30 36 16 32 6 38C12 42 13 48 10 54C16 52 20 55 21 60C26 56 32 56 40 60Z" },
    { r: "line", m: true, w: 0.8, d: "M40 52L14 42M39 56L22 56" },
    // Tail with an arrow tip.
    { r: "line", w: 2.6, c: "#5A2040", d: "M58 78C72 88 84 82 82 70C81 64 85 60 89 62" },
    { r: "bone", c: "#7A2A48", d: "M86 55L94 62L86 66Z" },
    // Legs and body.
    { r: "flat", c: "#5E2442", m: true, d: "M43 76L40 90L47 90L48 78Z" },
    { r: "body", c: "#8A2E50", d: "M50 46C62 46 66 58 64 68C62 79 56 83 50 83C44 83 38 79 36 68C34 58 38 46 50 46Z" },
    { r: "flat", c: "#8A2E50", m: true, d: "M38 58C31 62 27 68 28 75L32 74C33 69 36 66 40 65Z" },
    { r: "bone", m: true, d: "M28 74L25 79L29 77L30 80L32 75Z" },
    // Head and horns.
    { r: "bone", m: true, d: "M38 29C34 21 31 15 25 10C32 12 40 18 44 26Z" },
    { r: "body", c: "#9A3456", d: "M50 22C64 22 70 32 68 41C66 51 58 55 50 55C42 55 34 51 32 41C30 32 36 22 50 22Z" },
    { r: "flat", c: "#9A3456", m: true, d: "M33 36L22 30L30 42Z" },
    // Grin.
    { r: "dark", d: "M39 45Q50 54 61 45Q50 50 39 45Z" },
    { r: "line", c: BONE, w: 0.9, d: "M41 46.4L43 48.6L45 47.6L47 49.6L50 48.4L53 49.6L55 47.6L57 48.6L59 46.4" },
    { r: "glow", c: EYE_GOLD, m: true, d: "M37 35L46 38.5L44.5 42L38.5 40.5Z" },
  ],
};

const brute: Art = {
  aura: "#6A5A9A",
  anim: "breathe",
  parts: [
    // Legs.
    { r: "flat", c: "#3A3352", m: true, d: "M30 80L28 94L44 94L44 80Z" },
    // Torso: hunched shoulders.
    { r: "body", c: "#4E4670", d: "M50 30C70 27 88 36 90 52C92 66 84 80 76 86L24 86C16 80 8 66 10 52C12 36 30 27 50 30Z" },
    // Chest scars.
    { r: "line", c: "#B0403A", w: 1.4, op: 0.8, d: "M40 56L48 70M46 54L56 72M60 52L58 66" },
    // Arms down to the ground, fists.
    { r: "body", c: "#564C7A", m: true, d: "M20 42C8 52 5 68 9 80C11 85 15 88 20 87C26 86 28 80 26 76C23 66 25 56 30 49Z" },
    { r: "body", c: "#625888", m: true, d: circle(17, 85, 8.5) },
    { r: "line", m: true, w: 0.9, d: "M12 83L16 86M15 80L20 84" },
    // Horns, then the small sunken head.
    { r: "bone", m: true, d: "M41 26C31 23 24 15 26 6C30 14 36 18 45 20Z" },
    { r: "body", c: "#625888", d: "M50 20C58 20 62 26 61 34C60 41 56 45 50 45C44 45 40 41 39 34C38 26 42 20 50 20Z" },
    { r: "dark", d: "M42 39Q50 46 58 39Q50 42 42 39Z" },
    { r: "bone", m: true, d: "M43 40L42 34L46 40Z" },
    { r: "glow", c: EYE_RED, m: true, d: "M43 30L48 32L43.5 34Z" },
  ],
};

const shellSpikes: Part[] = [
  [26, 44, 18, 34],
  [36, 36, 31, 24],
  [50, 32, 50, 19],
  [64, 36, 69, 24],
  [74, 44, 82, 34],
].map(([x, y, tx, ty]) => ({ r: "bone", d: spike(x, y, tx, ty, 4.2) }) as Part);

const shell: Art = {
  aura: "#3A8A80",
  anim: "breathe",
  parts: [
    { r: "flat", c: "#3E4A40", m: true, d: "M20 78L15 92L29 92L31 78Z" },
    ...shellSpikes,
    { r: "body", c: "#2E5650", d: "M8 80C8 48 26 30 50 30C74 30 92 48 92 80Z" },
    // Plates.
    { r: "line", w: 1, op: 0.75, d: "M30 80L35 60L50 52L65 60L70 80M35 60L18 54M65 60L82 54M50 52L50 33M28 44L35 60M72 44L65 60" },
    { r: "flat", c: "#4A7A6E", op: 0.5, d: "M38 62L50 55L62 62L60 76L40 76Z" },
    // Rim.
    { r: "bone", c: "#B8A47A", d: "M5 78C30 86 70 86 95 78L95 83C70 92 30 92 5 83Z" },
    // Head peeking out at the front.
    { r: "body", c: "#6A7A62", d: "M40 78C40 70 60 70 60 78C60 86 55 90 50 90C45 90 40 86 40 78Z" },
    { r: "glow", c: "#C8F06A", m: true, d: circle(45.5, 78, 1.7) },
    { r: "line", w: 0.8, d: "M47 85Q50 86.5 53 85" },
  ],
};

const wisp: Art = {
  aura: "#7FD0FF",
  anim: "flicker",
  parts: [
    { r: "line", c: "#7FC8F0", w: 2, op: 0.7, d: "M42 74C38 82 46 86 41 95" },
    { r: "line", c: "#7FC8F0", w: 2, op: 0.7, d: "M50 77C53 85 47 89 51 97" },
    { r: "line", c: "#7FC8F0", w: 2, op: 0.7, d: "M58 74C62 82 55 86 59 93" },
    { r: "flat", c: "#8FD4FF", op: 0.55, w: 0.8, d: "M50 10C57 24 73 32 73 54C73 68 63 79 50 79C37 79 27 68 27 54C27 40 38 34 41 22C44 29 46 28 50 10Z" },
    { r: "flat", c: "#B8E8FF", op: 0.6, w: 0, d: "M50 24C56 34 68 40 68 56C68 67 60 75 50 75C40 75 32 67 32 56C32 44 42 38 50 24Z" },
    { r: "flat", c: "#F0FCFF", op: 0.85, w: 0, d: "M50 38C57 45 62 51 62 59C62 66 57 71 50 71C43 71 38 66 38 59C38 51 43 45 50 38Z" },
    { r: "dark", c: "#14203C", m: true, d: ellipse(43.5, 56, 3.2, 4.4) },
    { r: "dark", c: "#14203C", d: ellipse(50, 66, 2.2, 2.6) },
  ],
};

const hound: Art = {
  aura: "#7A4A8A",
  anim: "breathe",
  parts: [
    // Shaggy mane behind the head.
    {
      r: "body",
      c: "#2C2442",
      d: "M50 28L62 24L66 32L77 28L77 39L88 40L81 50L90 57L79 60L83 71L70 70L68 86L32 86L30 70L17 71L21 60L10 57L19 50L12 40L23 39L23 28L34 32L38 24Z",
    },
    { r: "flat", c: "#241E38", m: true, d: "M34 70L32 92L42 92L44 72Z" },
    { r: "bone", m: true, d: "M32 91L31 95L34 93L35 95.5L37 93L39 95L40 91Z" },
    // Ears.
    { r: "body", c: "#3A3358", m: true, d: "M35 34L29 12L45 28Z" },
    { r: "flat", c: "#8E2A40", op: 0.7, m: true, d: "M35.5 30L32 18L41 28Z" },
    // Head and muzzle.
    { r: "body", c: "#3E3660", d: "M50 25C62 25 68 33 66 43C64 51 58 57 56 66C54 72 46 72 44 66C42 57 36 51 34 43C32 33 38 25 50 25Z" },
    { r: "flat", c: "#5E5480", op: 0.8, w: 0.7, d: "M44 49C46 45 54 45 56 49L54 63C52 67 48 67 46 63Z" },
    { r: "dark", d: "M46.5 61L53.5 61L50 65Z" },
    { r: "bone", m: true, d: "M45 66L46.2 72L47.6 66.6Z" },
    { r: "line", w: 0.8, d: "M45 66.5Q50 69 55 66.5" },
    { r: "glow", c: EYE_RED, m: true, d: "M37 40L45.5 42.5L44.5 46L38.5 44Z" },
  ],
};

// ---------- bosses ----------

const mawTeethTop: Part[] = [24, 32, 40, 48, 56, 64, 72].map((x) => ({ r: "bone", d: spike(x + 2, 47 + Math.abs(x + 2 - 50) * 0.18, x + 2, 56, 3.4) }) as Part);
const mawTeethBottom: Part[] = [28, 36, 44, 52, 60, 68].map((x) => ({ r: "bone", d: spike(x + 2, 76 - Math.abs(x + 2 - 50) * 0.22, x + 2, 67, 3.2) }) as Part);
const mawSpikes: Part[] = [-60, -36, -12, 12, 36, 60].map((deg) => {
  const [x, y] = onCircle(50, 52, 40, deg);
  const [tx, ty] = onCircle(50, 52, 52, deg);
  return { r: "bone", c: "#C8A070", d: spike(x, y, tx, ty, 5) } as Part;
});

const duskmaw: Art = {
  aura: "#FF8A3A",
  anim: "breathe",
  parts: [
    ...mawSpikes,
    { r: "body", c: "#4A2244", d: "M50 10C76 10 94 28 94 52C94 76 76 94 50 94C24 94 6 76 6 52C6 28 24 10 50 10Z" },
    { r: "flat", c: "#6A2E50", op: 0.6, w: 0.6, d: "M22 30C30 18 44 16 52 18C40 22 30 28 22 30Z" },
    // The mouth, with the setting sun inside.
    { r: "dark", c: "#2A0A14", d: "M16 58C22 40 78 40 84 58C78 82 22 82 16 58Z" },
    { r: "glow", c: "#FF8A2A", op: 0.85, d: "M22 58C28 46 72 46 78 58C72 76 28 76 22 58Z" },
    { r: "glow", c: "#FFE2A0", d: circle(50, 64, 9) },
    ...mawTeethTop,
    ...mawTeethBottom,
    { r: "line", w: 1.2, d: "M16 58C22 40 78 40 84 58C78 82 22 82 16 58Z" },
    // Three eyes.
    { r: "bone", d: eye(50, 28, 8, 5) },
    { r: "bone", m: true, d: eye(31, 36, 5.5, 3.6) },
    { r: "glow", c: "#FFB03A", d: circle(50, 27, 3.6) },
    { r: "glow", c: "#FFB03A", m: true, d: circle(31, 35.4, 2.4) },
    { r: "dark", d: slit(50, 27, 3.2) },
    { r: "dark", m: true, d: slit(31, 35.4, 2.1) },
  ],
};

const wyrm: Art = {
  aura: "#7AA0E0",
  anim: "float",
  parts: [
    // Cloud bank it rises from.
    {
      r: "flat",
      c: "#C8D4E8",
      op: 0.85,
      w: 0.8,
      d: "M8 90C4 82 12 76 20 78C22 70 34 68 40 74C46 66 60 68 62 76C70 70 84 74 84 82C92 82 96 90 90 94L12 94C8 94 6 92 8 90Z",
    },
    // Body coils: a dark under-stroke, the scales, the belly line.
    { r: "line", c: INK, w: 15, d: "M70 32C88 40 90 58 72 64C54 70 30 60 22 72C16 82 26 88 40 86" },
    { r: "line", c: "#3E5A80", w: 12, d: "M70 32C88 40 90 58 72 64C54 70 30 60 22 72C16 82 26 88 40 86" },
    { r: "line", c: "#9AB8D8", w: 3, op: 0.7, d: "M68 37C82 44 84 56 70 60C54 64 32 56 25 69" },
    // Fins along the back.
    ...[
      [84, 44, 94, 40],
      [84, 56, 94, 60],
      [62, 66, 62, 74],
      [36, 64, 34, 56],
    ].map(([x, y, tx, ty]) => ({ r: "bone", c: "#E0C060", d: spike(x, y, tx, ty, 3.6) }) as Part),
    // Head, facing left and down.
    { r: "bone", m: false, d: "M68 16L84 6L76 20Z" },
    { r: "bone", d: "M62 14L70 2L68 16Z" },
    { r: "body", c: "#4A6890", d: "M58 12C68 11 76 18 76 26C76 33 71 37 64 37L48 39C41 39 36 35 38 30L49 27C49 20 52 13 58 12Z" },
    { r: "dark", c: "#1A0A14", d: "M40 33L52 31L48 39C44 39 40 37 40 33Z" },
    { r: "bone", d: "M44 32.5L45 35.5L46.5 32.2Z" },
    { r: "line", c: "#DCE4F0", w: 1, d: "M42 29C32 26 26 32 18 28" },
    { r: "line", c: "#DCE4F0", w: 1, d: "M44 37C34 44 28 41 20 48" },
    { r: "glow", c: "#FFE070", d: eye(62, 22, 4.4, 2.6, 1) },
    { r: "dark", d: slit(62, 22, 2.2) },
    // Lightning.
    { r: "glow", c: "#FFF0A0", d: "M90 8L82 22L87 22L80 34L92 18L86 18L92 8Z" },
  ],
};

const tentacles: Part[] = [-70, -30, 30, 70, 150, 210].map((deg) => {
  const [x, y] = onCircle(50, 52, 26, deg);
  const [mx, my] = onCircle(50, 52, 40, deg + 14);
  const [tx, ty] = onCircle(50, 52, 49, deg - 4);
  return { r: "line", c: "#3A2458", w: 5, d: `M${x} ${y}Q${mx} ${my} ${tx} ${ty}` } as Part;
});

const voideye: Art = {
  aura: "#9A6AFF",
  anim: "float",
  parts: [
    ...tentacles,
    // Lashes.
    ...[-60, -40, -20, 0, 20, 40, 60].map((deg) => {
      const [x, y] = onCircle(50, 66, 38, deg);
      const [tx, ty] = onCircle(50, 66, 48, deg);
      return { r: "bone", c: "#2A1A3A", d: spike(x, y, tx, ty, 2.4) } as Part;
    }),
    // Lid, white, iris, pupil.
    { r: "body", c: "#2A1C44", d: "M4 52C24 20 76 20 96 52C76 84 24 84 4 52Z" },
    { r: "bone", c: "#E6DCC6", d: "M15 52C31 33 69 33 85 52C69 71 31 71 15 52Z" },
    { r: "line", c: "#B0403A", w: 0.7, op: 0.7, d: "M18 52L28 50L32 46M20 55L30 57M82 52L72 49L68 45M80 56L70 58L66 62" },
    { r: "flat", c: "#5A3AA8", d: circle(50, 52, 15) },
    { r: "glow", c: "#B898FF", op: 0.55, d: "M37 52C37 44 44 39 50 39C44 42 40 47 40 52Z" },
    { r: "glow", c: "#FFFFFF", d: circle(43, 47, 0.9) },
    { r: "glow", c: "#FFFFFF", d: circle(57, 57, 0.7) },
    { r: "glow", c: "#FFFFFF", d: circle(55, 45, 0.6) },
    { r: "dark", c: "#08040E", d: "M50 39Q55 52 50 65Q45 52 50 39Z" },
    { r: "line", w: 1.4, d: "M15 52C31 33 69 33 85 52C69 71 31 71 15 52Z" },
  ],
};

const corona: Part[] = Array.from({ length: 14 }, (_, i) => {
  const deg = i * (360 / 14);
  const [x, y] = onCircle(50, 50, 30, deg);
  const [tx, ty] = onCircle(50, 50, i % 2 ? 44 : 50, deg + 6);
  return { r: "flat", c: i % 2 ? "#E8B04A" : "#B8302A", op: 0.85, w: 0.7, d: spike(x, y, tx, ty, 7) } as Part;
});

const calamity: Art = {
  aura: "#FF4A2A",
  anim: "breathe",
  parts: [
    ...corona,
    // Claws reaching from behind the disc.
    ...[false, true].map((m) => ({ r: "bone", c: "#C8B8A0", m, d: "M24 66L8 80L12 82L6 90L14 86L14 94L20 84L24 88L26 78L32 72Z" }) as Part),
    { r: "body", c: "#160C1C", d: circle(50, 50, 31) },
    { r: "line", c: "#FFD27A", w: 1.6, op: 0.9, d: "M22 38C30 22 52 16 66 22" },
    // Crown.
    { r: "flat", c: GOLD, d: "M34 22L38 10L43 18L50 6L57 18L62 10L66 22C56 18 44 18 34 22Z" },
    // Five eyes and a crescent grin.
    { r: "glow", c: "#FF3A2A", d: eye(50, 44, 7.5, 4.5) },
    { r: "dark", d: slit(50, 43, 4) },
    { r: "glow", c: "#FF8A3A", m: true, d: eye(33, 36, 5, 3) },
    { r: "glow", c: "#FF6A3A", m: true, d: eye(34, 54, 3.6, 2.2) },
    { r: "dark", m: true, d: slit(33, 35.4, 2.4) },
    { r: "dark", c: "#3A0A10", d: "M32 64Q50 80 68 64Q50 72 32 64Z" },
    { r: "line", c: BONE, w: 1, d: "M35 66L37 69L40 67.5L42 71L45 69L47 72L50 70L53 72L55 69L58 71L60 67.5L63 69L65 66" },
  ],
};

const goblin: Art = {
  aura: "#E8C04A",
  anim: "bob",
  parts: [
    // The sack, coins spilling.
    { r: "body", c: "#A07A48", d: "M48 30C72 24 92 40 90 62C88 80 70 88 56 84C44 80 40 62 42 48C43 40 44 34 48 30Z" },
    { r: "line", c: "#5A3A1A", w: 1.4, d: "M50 32C56 28 63 28 68 30" },
    { r: "line", w: 0.8, op: 0.6, d: "M58 48L66 52M70 60L78 58M60 70L68 72" },
    { r: "flat", c: GOLD, d: ellipse(60, 27, 4.4, 3) },
    { r: "flat", c: GOLD, d: ellipse(67, 24, 4, 2.8) },
    { r: "flat", c: GOLD, d: ellipse(55, 22, 3.6, 2.6) },
    { r: "flat", c: GOLD, d: ellipse(74, 90, 4.4, 2.2) },
    { r: "flat", c: GOLD, d: ellipse(84, 88, 3.6, 1.9) },
    // Goblin: legs, body, arm up to the sack.
    { r: "flat", c: "#4A6E3A", d: "M20 82L18 92L26 92L26 84Z" },
    { r: "flat", c: "#4A6E3A", d: "M30 82L32 92L39 92L36 82Z" },
    { r: "body", c: "#5E8A4A", d: "M27 56C37 54 42 62 42 72C42 82 36 87 29 87C21 87 15 82 15 72C15 62 19 56 27 56Z" },
    { r: "flat", c: "#8A5A3A", op: 0.8, d: "M17 70C24 74 34 74 41 70L42 76C34 80 24 80 16 76Z" },
    { r: "line", c: INK, w: 6, d: "M36 62C42 56 45 50 47 44" },
    { r: "line", c: "#5E8A4A", w: 4.4, d: "M36 62C42 56 45 50 47 44" },
    // Head, ears, nose.
    { r: "body", c: "#6E9A52", d: "M27 28C37 28 41 36 39 44C37 52 31 56 27 56C19 56 13 52 13 44C13 36 18 28 27 28Z" },
    { r: "body", c: "#6E9A52", d: "M15 40L1 32L12 46Z" },
    { r: "body", c: "#6E9A52", d: "M37 37L50 28L42 44Z" },
    { r: "flat", c: "#7EAA5E", d: "M26 42C30 44 31 48 28 50C26 50 24 47 26 42Z" },
    { r: "dark", d: "M20 50Q27 54 34 49Q27 52 20 50Z" },
    { r: "bone", d: "M24 51L25 54L26.5 51.6Z" },
    { r: "glow", c: EYE_GOLD, d: circle(21.5, 41, 2.1) },
    { r: "glow", c: EYE_GOLD, d: circle(32, 40, 2.1) },
    { r: "dark", d: circle(21.8, 41.2, 0.9) },
    { r: "dark", d: circle(32.2, 40.2, 0.9) },
  ],
};

export const ENEMY_ART: Record<string, Art> = {
  imp,
  brute,
  shell,
  wisp,
  hound,
  // Old island bosses' art, standing in until the new bosses get theirs.
  pickpocket: imp,
  hungryGhost: duskmaw,
  turningWyrm: wyrm,
  insomnia: voideye,
  calamity,
  goblin,
};

/** Unknown enemies (new data before its art) get a plain shadow. */
export const FALLBACK_ENEMY: Art = {
  aura: "#8A6AAA",
  anim: "breathe",
  parts: [
    { r: "body", c: "#3A2E50", d: "M50 20C68 20 78 36 78 56C78 76 70 90 50 90C30 90 22 76 22 56C22 36 32 20 50 20Z" },
    { r: "glow", c: EYE_GOLD, m: true, d: eye(40, 46, 5, 3) },
  ],
};

export const enemyArt = (id: string): Art => ENEMY_ART[id] ?? FALLBACK_ENEMY;
