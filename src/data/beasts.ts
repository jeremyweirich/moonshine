// The twelve spirit masks (art direction round 4, docs/art/round4/Beast4.dc.html).
// Each mask is a list of shapes on a 100×100 viewBox. `mirror()` adds a shape and its left/right reflection.
// Roles say how a shape is painted; see BeastMask.tsx.

export const BEAST_KINDS = ["rat", "ox", "tiger", "rabbit", "dragon", "snake", "horse", "goat", "monkey", "rooster", "dog", "pig"] as const;
export type BeastKind = (typeof BEAST_KINDS)[number];

/** wash: watercolor tint · back: faint tint behind · red/bone/gold/ink: solid paints · line/rline/gline: ink, red and gold strokes. */
export type Role = "wash" | "back" | "red" | "bone" | "gold" | "ink" | "line" | "rline" | "gline";
export type Shape = readonly [role: Role, d: string, transform?: string];

export interface Beast {
  /** Eye line (y) on the 100×100 mask. */
  ey: number;
  eye: string;
  tint: string;
  shapes: readonly Shape[];
}

export const MIRROR = "matrix(-1 0 0 1 100 0)";
export const CRIMSON = "#8E2A26";
export const GOLD = "#E0A93C";
export const BONE = "#EDE2C8";
export const INK = "#2A1E16";

const mirror = (role: Role, d: string): Shape[] => [
  [role, d],
  [role, d, MIRROR],
];

export const BEASTS: Record<BeastKind, Beast> = {
  rat: {
    ey: 52,
    eye: CRIMSON,
    tint: "#6E6A80",
    shapes: [
      ...mirror("wash", "M30 42L12 20L16 7L22 16L20 22L28 18L38 38Z"),
      ["wash", "M50 92L30 52L26 36L40 40L50 34L60 40L74 36L70 52Z"],
      ["red", "M48.5 40L51.5 40L51 70L49 70Z"],
      ...mirror("line", "M36 70L8 64M38 74L10 78"),
      ["ink", "M46 86L54 86L50 92Z"],
    ],
  },
  ox: {
    ey: 54,
    eye: GOLD,
    tint: "#7A5A44",
    shapes: [
      ...mirror("bone", "M30 42C14 40 6 30 4 12C12 24 22 30 36 34Z"),
      ["wash", "M50 90L34 80L28 56L22 44L36 38L50 40L64 38L78 44L72 56L66 80Z"],
      ["red", "M50 44L55 54L50 64L45 54Z"],
      ["gline", "M45 84a5 5 0 1 0 10 0"],
      ...mirror("line", "M40 76L44 78"),
    ],
  },
  tiger: {
    ey: 52,
    eye: GOLD,
    tint: "#B8742E",
    shapes: [
      ...mirror("wash", "M27 50L9 45L18 54L5 59L19 62L9 70L27 68Z"),
      ...mirror("wash", "M31 40L13 29L21 45Z"),
      ...mirror("red", "M28 40L18 33L22 42Z"),
      ["wash", "M50 92L34 87L26 73L24 55L28 41L38 33L50 31L62 33L72 41L76 55L74 73L66 87Z"],
      ["bone", "M37 66C41 61 59 61 63 66C65 72 58 77 50 77C42 77 35 72 37 66Z"],
      ["ink", "M50 31L47 40L50 44L53 40Z"],
      ...mirror("ink", "M36 35L45 39.5L38 41Z"),
      ...mirror("ink", "M24 56L37 58.5L25 61.5Z"),
      ...mirror("ink", "M26 66L35 66.5L27 70.5Z"),
      ...mirror("ink", "M28.5 44.5L46.5 50.5L46 47.5L31 42.5Z"),
      ["ink", "M45 62.5L55 62.5L50 67.5Z"],
      ["line", "M46 57.5Q50 55.5 54 57.5M44.5 60Q50 58 55.5 60"],
      ["red", "M38 77C42 73.5 58 73.5 62 77C60 85 56 90 50 90C44 90 40 85 38 77Z"],
      ["line", "M38 77C42 73.5 58 73.5 62 77C60 85 56 90 50 90C44 90 40 85 38 77Z"],
      ...mirror("bone", "M40.5 76.5L42.8 87.5L45.2 77Z"),
      ...mirror("bone", "M44.5 89L45.6 84.5L47 89Z"),
      ...mirror("line", "M37 70L19 67.5M37 73L21 76.5"),
    ],
  },
  rabbit: {
    ey: 56,
    eye: CRIMSON,
    tint: "#8F93A8",
    shapes: [
      ["wash", "M40 40L30 4L36 1L39 14L36 16L41 20L46 36Z"],
      ["wash", "M60 40L74 6L79 10L62 38Z"],
      ["wash", "M50 92L38 78L32 56L36 40L50 36L64 40L68 56L62 78Z"],
      ["gold", "M45 46A6 6 0 1 0 55 46A4.6 4.6 0 1 1 45 46Z"],
      ...mirror("line", "M38 72L20 70"),
      ["ink", "M47 74L53 74L50 78Z"],
      ...mirror("red", "M34 62L40 74L37 74Z"),
    ],
  },
  dragon: {
    ey: 53,
    eye: GOLD,
    tint: "#3F7A6E",
    shapes: [
      ...mirror("back", "M30 46C16 40 6 46 1 58C7 55 11 57 13 61C6 65 6 73 2 80C10 76 16 76 18 80C18 72 24 68 30 64Z"),
      ...mirror("bone", "M38 39C34 29 30 19 25 7C28 8 30 10 31 13C33 18 36 25 43 35Z"),
      ...mirror("bone", "M32 24C27 22 22 21 16 17C20 22 26 25 33 27Z"),
      ...mirror("bone", "M29.5 15C25 13 22 10 19.5 4.5C23.5 7.5 27 9.5 30.5 11.5Z"),
      ["wash", "M50 97C44 97 38 93 36 87C34 79 32 73 28 65C24 57 26 47 34 41C40 37 46 37 50 39C54 37 60 37 66 41C74 47 76 57 72 65C68 73 66 79 64 87C62 93 56 97 50 97Z"],
      ["red", "M50 39C47 43 47 47 50 51C53 47 53 43 50 39Z"],
      ...mirror("gold", "M27 47C33 42 41 42 46 46.5C40 45.5 34 46.5 28 50.5Z"),
      ["line", "M43 59Q46.5 57 50 59Q53.5 57 57 59M45 65Q50 63 55 65"],
      ...mirror("ink", "M42.5 83C43.5 80.5 46 80.5 46.8 83C45.5 84.2 43.8 84.2 42.5 83Z"),
      ...mirror("gline", "M39 85C30 87 21 83 13 89C7 93 5 98 9 101"),
      ...mirror("gline", "M41.5 89C36 95 29 97 23 101"),
      ...mirror("bone", "M42 90L43.4 95.5L44.8 90.3Z"),
    ],
  },
  snake: {
    ey: 50,
    eye: CRIMSON,
    tint: "#5E7A4A",
    shapes: [
      ["back", "M50 98L14 72L8 40L24 20L50 12L76 20L92 40L86 72Z"],
      ["wash", "M50 90L30 66L26 46L38 30L50 26L62 30L74 46L70 66Z"],
      ["rline", "M36 36L50 43L64 36M40 28L50 34L60 28"],
      ["rline", "M50 80L50 92M50 92L45 98M50 92L55 98"],
    ],
  },
  horse: {
    ey: 46,
    eye: GOLD,
    tint: "#6B4A3A",
    shapes: [
      ["red", "M58 26C70 18 82 26 92 16C88 32 78 36 66 40Z"],
      ["red", "M62 36C76 34 84 44 96 40C88 56 76 54 66 50Z"],
      ...mirror("wash", "M40 32L33 8L47 26Z"),
      ["wash", "M50 96L40 92L36 70L34 46L40 30L50 26L60 30L66 46L64 70L60 92Z"],
      ...mirror("line", "M44 86L45 90"),
      ["bone", "M48 32L50 22L52 32L50 40Z"],
    ],
  },
  goat: {
    ey: 54,
    eye: GOLD,
    tint: "#A89A7E",
    shapes: [
      ...mirror("bone", "M38 38C26 28 12 32 10 46C10 56 20 58 24 50C18 50 16 44 20 40C26 36 32 40 40 44Z"),
      ...mirror("wash", "M34 52L12 57L34 60Z"),
      ["wash", "M42 78L50 99L58 78Z"],
      ["wash", "M50 88L38 76L34 52L38 38L50 34L62 38L66 52L62 76Z"],
      ["red", "M50 41L52.5 47L50 50L47.5 47Z"],
      ["ink", "M47 78L53 78L50 82Z"],
    ],
  },
  monkey: {
    ey: 52,
    eye: GOLD,
    tint: "#7A5638",
    shapes: [
      ...mirror("wash", "M27 50L13 45L15 63L29 60Z"),
      ["wash", "M50 88L32 80L26 60L28 40L40 30L50 28L60 30L72 40L74 60L68 80Z"],
      ["red", "M50 56L40 59L38 73L50 83L62 73L60 59Z"],
      ["line", "M32 46L50 50L68 46"],
      ...mirror("bone", "M42 76L43.5 84L45.5 77Z"),
    ],
  },
  rooster: {
    ey: 48,
    eye: CRIMSON,
    tint: "#8E4A2E",
    shapes: [
      ["back", "M50 98L20 84L14 60L22 66L18 44L32 52L50 40L68 52L82 44L78 66L86 60L80 84Z"],
      ["red", "M38 36L33 17L42 26L46 9L52 24L60 11L61 26L69 19L62 36Z"],
      ["wash", "M50 82L36 70L32 50L38 36L50 32L62 36L68 50L64 70Z"],
      ["red", "M46 72L41 93L51 84Z"],
      ["gold", "M41 56L59 56L50 80L48 70Z"],
    ],
  },
  dog: {
    ey: 50,
    eye: GOLD,
    tint: "#55596E",
    shapes: [
      ...mirror("wash", "M30 42L25 12L43 34Z"),
      ["wash", "M50 94L42 88L36 72L28 58L26 42L36 34L50 34L64 34L74 42L72 58L64 72L58 88Z"],
      ...mirror("red", "M31 38L28.5 21L38 33Z"),
      ["line", "M50 68L50 82"],
      ["ink", "M45 84L55 84L50 89Z"],
      ...mirror("bone", "M44 88L45 94L47 88Z"),
    ],
  },
  pig: {
    ey: 54,
    eye: CRIMSON,
    tint: "#9A6A62",
    shapes: [
      ...mirror("wash", "M30 40L16 24L22 47Z"),
      ["red", "M43 35L50 20L57 35Z"],
      ["wash", "M50 90L30 82L24 60L26 42L38 34L50 34L62 34L74 42L76 60L70 82Z"],
      ["ink", "M42 70L58 70L61 81L39 81Z"],
      ...mirror("bone", "M38 76C30 74 25 65 27 56C31 65 36 69 42 70Z"),
      ["rline", "M60 40L69 60"],
    ],
  },
};

/** The spirit you play as, picked on the select screen. Blurbs follow the identities in docs/MECHANICS.md §2. */
export interface Spirit {
  kind: BeastKind;
  name: string;
  /** 1–3 stars on the select screen. */
  complexity: 1 | 2 | 3;
  blurb: string;
  /** Only spirits with a starting deck can begin a run. */
  playable: boolean;
}

const ABOUT: Record<BeastKind, { complexity: 1 | 2 | 3; blurb: string }> = {
  rat: {
    complexity: 2,
    blurb: "The hoarder. The Rat stashes a card each turn to draw later, and some cards ripen while they wait. Draws deep, poisons and pockets gold.",
  },
  ox: {
    complexity: 1,
    blurb: "Steady and strong. The Ox grows itself and the heroes beside it every round, and wears its gear well. A good first spirit.",
  },
  tiger: {
    complexity: 2,
    blurb: "The barbarian. The Tiger fights beside its heroes, pounces on any enemy, and grows angrier with every wound. Pays for power in blood.",
  },
  rabbit: {
    complexity: 2,
    blurb: "The moon's alchemist. The Rabbit brews potions, heals its heroes and sends out decoys to take the hits. Gather herbs for stronger brews.",
  },
  dragon: {
    complexity: 2,
    blurb: "Bold and direct. The Dragon burns and blasts, and its astral spells hit harder the more elements you play in a turn. Little in the way of defense.",
  },
  snake: {
    complexity: 3,
    blurb: "The venomist. The Snake piles poison, burn, chill and curses on its prey, and its coils strike hardest at enemies suffering from many at once.",
  },
  horse: {
    complexity: 3,
    blurb: "Speed. The Horse starts each turn at a walk and gallops as you play more cards. Cheap cards and big draws, but fragile if it stops running.",
  },
  goat: {
    complexity: 2,
    blurb: "The flock. The Goat gathers a Herd that grows with every call, rallies it to strike, and isn't above a sacrifice to get its way.",
  },
  monkey: {
    complexity: 3,
    blurb: "The shapeshifter. The Monkey copies cards, borrows enemies' bodies and plays tricks, and some of its cards change after a fight.",
  },
  rooster: {
    complexity: 2,
    blurb: "Timing is everything. The Rooster rewards the first card of a turn and the one that spends your last action, and greets every dawn.",
  },
  dog: {
    complexity: 1,
    blurb: "The loyal hunter. The Dog fetches cards back from the discard pile, shields its pack and rallies its heroes to strike. Easy to learn.",
  },
  pig: {
    complexity: 1,
    blurb: "The glutton. The Pig eats cards for max HP, hides behind thick shields, and spends every coin it finds. Bigger is better.",
  },
};

export const SPIRITS: Spirit[] = BEAST_KINDS.map((kind) => ({
  kind,
  name: kind[0].toUpperCase() + kind.slice(1),
  ...ABOUT[kind],
  playable: kind === "ox",
}));

export const DEFAULT_SPIRIT: BeastKind = "ox";
