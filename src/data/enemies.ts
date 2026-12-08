import type { EnemyDef } from "../game/types";

// Base stats on island 1. Islands multiply them (tuning.ts), and so does each fight's `scale`.
export const ENEMIES: EnemyDef[] = [
  { id: "imp", name: "Imp", attack: 1, hp: 4, attacks: 2 }, // small, fast
  { id: "brute", name: "Brute", attack: 5, hp: 14 }, // big, slow
  { id: "shell", name: "Shellback", attack: 1, hp: 20 }, // tanky
  { id: "wisp", name: "Wisp", attack: 1, hp: 5, attacks: 3 }, // multi-attack
  { id: "hound", name: "Hound", attack: 3, hp: 8 },

  { id: "duskmaw", name: "Dusk Maw", attack: 5, hp: 45, boss: true },
  { id: "stormwyrm", name: "Storm Wyrm", attack: 4, hp: 40, attacks: 2, boss: true },
  { id: "voideye", name: "Void Eye", attack: 7, hp: 55, boss: true },
  { id: "calamity", name: "The Calamity", attack: 6, hp: 80, attacks: 2, boss: true },

  { id: "goblin", name: "Treasure Goblin", attack: 0, hp: 70, goblin: true },
];

const BY_ID = new Map(ENEMIES.map((e) => [e.id, e]));

export function enemyDef(id: string): EnemyDef {
  const def = BY_ID.get(id);
  if (!def) throw new Error(`Unknown enemy ${id}`);
  return def;
}
