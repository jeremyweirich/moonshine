import type { Arrival, FightDef } from "../game/types";

// Fight scripts. Each wave is [round, ...enemy ids]; the boss's wave ends the script.
// Goblins aren't listed: fights with `goblin: true` get one added at 3/4 of the way to the boss (tuning.ts).

type Wave = [number, ...string[]];

function fight(id: string, name: string, island: number, scale: number, goblin: boolean, ...waves: Wave[]): FightDef {
  const script: Arrival[] = waves.flatMap(([round, ...ids]) => ids.map((enemyId) => ({ round, enemyId })));
  return { id, name, island, scale, goblin, script };
}

/** Indexed by floor - 1. */
export const FLOOR_FIGHTS: FightDef[] = [
  // Island 1: sunset
  fight("f1", "Ambush at dusk", 1, 1, false, [1, "imp"], [2, "hound"], [3, "imp", "imp"], [4, "duskmaw"]),
  fight("f2", "Long shadows", 1, 1.1, true, [1, "hound"], [2, "imp"], [3, "shell"], [4, "wisp"], [5, "duskmaw"]),
  fight("f3", "Red horizon", 1, 1.2, false, [1, "imp", "imp"], [2, "brute"], [4, "hound"], [5, "duskmaw"]),
  fight("f4", "The Maw", 1, 1.35, true, [1, "hound"], [2, "wisp"], [3, "brute"], [5, "imp", "imp"], [6, "duskmaw"]),
  // Island 2: clouds
  fight("f5", "Cloudbank", 2, 1, false, [1, "imp", "imp"], [2, "hound"], [3, "wisp"], [5, "stormwyrm"]),
  fight("f6", "Thunderhead", 2, 1.1, true, [1, "hound"], [2, "shell"], [3, "imp"], [4, "brute"], [6, "stormwyrm"]),
  fight("f7", "Hailstorm", 2, 1.2, false, [1, "wisp"], [2, "wisp"], [3, "brute"], [5, "hound", "imp"], [6, "stormwyrm"]),
  fight("f8", "Eye of the storm", 2, 1.35, true, [1, "hound", "imp"], [2, "shell"], [3, "brute"], [5, "wisp", "wisp"], [7, "stormwyrm"]),
  // Island 3: astral
  fight("f9", "Starfall", 3, 1, false, [1, "hound"], [2, "imp", "imp"], [3, "brute"], [5, "wisp"], [6, "voideye"]),
  fight("f10", "Dark between stars", 3, 1.1, true, [1, "shell"], [2, "hound"], [3, "wisp"], [4, "brute"], [6, "imp", "imp"], [7, "voideye"]),
  fight("f11", "Constellation", 3, 1.2, false, [1, "imp", "hound"], [2, "brute"], [4, "wisp", "wisp"], [5, "shell"], [7, "voideye"]),
  fight("f12", "The Void Eye", 3, 1.35, true, [1, "hound", "hound"], [2, "brute"], [3, "wisp"], [5, "brute"], [6, "imp", "imp"], [8, "voideye"]),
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
