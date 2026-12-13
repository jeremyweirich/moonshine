import type { Arrival, FightDef } from "../game/types";
import { BOSS_POOLS } from "./enemies";

// Fight scripts. Each wave is [round, ...enemy ids]; the boss's wave ends the script.
// Goblins aren't listed: fights with `goblin: true` get one added at 3/4 of the way to the boss (tuning.ts).
// Floor fights name their boss BOSS: the floor draws one from its island's pool (data/enemies.ts BOSS_POOLS).

type Wave = [number, ...string[]];

/** Stands in for the floor's boss, drawn from the island's pool when the floor is made. */
export const BOSS = "boss";

/** The fight with its BOSS slot filled in (runs saved before boss pools get the pool's first boss). */
export function withBoss(def: FightDef, bossId = BOSS_POOLS[def.island - 1][0]): FightDef {
  return { ...def, script: def.script.map((a) => (a.enemyId === BOSS ? { ...a, enemyId: bossId } : a)) };
}

function fight(id: string, name: string, island: number, scale: number, goblin: boolean, ...waves: Wave[]): FightDef {
  const script: Arrival[] = waves.flatMap(([round, ...ids]) => ids.map((enemyId) => ({ round, enemyId })));
  return { id, name, island, scale, goblin, script };
}

/** Indexed by floor - 1. */
export const FLOOR_FIGHTS: FightDef[] = [
  // Island 1: sunset
  fight("f1", "Ambush at dusk", 1, 1, false, [1, "imp"], [2, "hound"], [3, "imp", "imp"], [4, BOSS]),
  fight("f2", "Long shadows", 1, 1.1, true, [1, "hound"], [2, "imp"], [3, "shell"], [4, "wisp"], [5, BOSS]),
  fight("f3", "Red horizon", 1, 1.2, false, [1, "imp", "imp"], [2, "brute"], [4, "hound"], [5, BOSS]),
  fight("f4", "Last light", 1, 1.35, true, [1, "hound"], [2, "wisp"], [3, "brute"], [5, "imp", "imp"], [6, BOSS]),
  // Island 2: clouds
  fight("f5", "Cloudbank", 2, 1, false, [1, "imp", "imp"], [2, "hound"], [3, "wisp"], [5, BOSS]),
  fight("f6", "Thunderhead", 2, 1.1, true, [1, "hound"], [2, "shell"], [3, "imp"], [4, "brute"], [6, BOSS]),
  fight("f7", "Hailstorm", 2, 1.2, false, [1, "wisp"], [2, "wisp"], [3, "brute"], [5, "hound", "imp"], [6, BOSS]),
  fight("f8", "Eye of the storm", 2, 1.35, true, [1, "hound", "imp"], [2, "shell"], [3, "brute"], [5, "wisp", "wisp"], [7, BOSS]),
  // Island 3: astral
  fight("f9", "Starfall", 3, 1, false, [1, "hound"], [2, "imp", "imp"], [3, "brute"], [5, "wisp"], [6, BOSS]),
  fight("f10", "Dark between stars", 3, 1.1, true, [1, "shell"], [2, "hound"], [3, "wisp"], [4, "brute"], [6, "imp", "imp"], [7, BOSS]),
  fight("f11", "Constellation", 3, 1.2, false, [1, "imp", "hound"], [2, "brute"], [4, "wisp", "wisp"], [5, "shell"], [7, BOSS]),
  fight("f12", "The edge of the sky", 3, 1.35, true, [1, "hound", "hound"], [2, "brute"], [3, "wisp"], [5, "brute"], [6, "imp", "imp"], [8, BOSS]),
];

export const FINAL_FIGHT: FightDef = fight(
  "final",
  "The Calamity",
  3,
  1.4,
  false,
  [1, "hound", "imp"],
  [2, "brute"],
  [3, "wisp", "wisp"],
  [4, "shell"],
  [5, "brute", "hound"],
  [6, "imp", "imp"],
  [8, "calamity"],
);

const BY_ID = new Map([...FLOOR_FIGHTS, FINAL_FIGHT].map((f) => [f.id, f]));

export function fightDef(id: string): FightDef {
  const def = BY_ID.get(id);
  if (!def) throw new Error(`Unknown fight ${id}`);
  return def;
}
