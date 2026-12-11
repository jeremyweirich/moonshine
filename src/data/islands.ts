// Islands differ by numbers (tuning.ts) and by look: each has its own painted backdrop (components/art/IslandScene).
export const ISLANDS = [{ name: "Sunset Isle" }, { name: "Cloud Isle" }, { name: "Astral Isle" }];

export const FLOORS_PER_ISLAND = 4;
export const ISLAND_COUNT = 3;
export const LAST_FLOOR = FLOORS_PER_ISLAND * ISLAND_COUNT;
/** The final boss is treated as one more floor with a single fight node. */
export const FINAL_FLOOR = LAST_FLOOR + 1;

export const islandOf = (floor: number) => Math.min(ISLAND_COUNT, Math.ceil(floor / FLOORS_PER_ISLAND));
/** 1–4 within the island. */
export const localFloor = (floor: number) => ((floor - 1) % FLOORS_PER_ISLAND) + 1;
