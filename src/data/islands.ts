// Islands differ only by numbers (tuning.ts) in the skeleton; this is just the label and colors.
export const ISLANDS = [
  { name: "Sunset", bg1: "#5a3550", bg2: "#1a1220" },
  { name: "Clouds", bg1: "#3b4f6e", bg2: "#121824" },
  { name: "Astral", bg1: "#33295c", bg2: "#0b0918" },
];

export const FLOORS_PER_ISLAND = 4;
export const ISLAND_COUNT = 3;
export const LAST_FLOOR = FLOORS_PER_ISLAND * ISLAND_COUNT;
/** The final boss is treated as one more floor with a single fight node. */
export const FINAL_FLOOR = LAST_FLOOR + 1;

export const islandOf = (floor: number) => Math.min(ISLAND_COUNT, Math.ceil(floor / FLOORS_PER_ISLAND));
/** 1–4 within the island. */
export const localFloor = (floor: number) => ((floor - 1) % FLOORS_PER_ISLAND) + 1;
