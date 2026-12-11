import type { EnemyDef } from "../game/types";

// Base stats on island 1. Islands multiply them (tuning.ts), and so does each fight's `scale`.
export const ENEMIES: EnemyDef[] = [
  { id: "imp", name: "Imp", attack: 1, hp: 4, attacks: 2, blurb: "A giggle in the dark that bites twice." }, // small, fast
  { id: "brute", name: "Brute", attack: 5, hp: 14, blurb: "The weight on your chest at 3 a.m." }, // big, slow
  { id: "shell", name: "Shellback", attack: 1, hp: 20, blurb: "A dread that hides and will not leave." }, // tanky
  { id: "wisp", name: "Wisp", attack: 1, hp: 5, attacks: 3, blurb: "A cold flicker that lands three small cuts." }, // multi-attack
  { id: "hound", name: "Hound", attack: 3, hp: 8, blurb: "The thing that chases you in dreams." },

  { id: "duskmaw", name: "Dusk Maw", attack: 5, hp: 45, boss: true, blurb: "It swallowed the sun, and it is still hungry." },
  { id: "stormwyrm", name: "Storm Wyrm", attack: 4, hp: 40, attacks: 2, boss: true, blurb: "A thunderhead with teeth, coiled through the clouds." },
  { id: "voideye", name: "Void Eye", attack: 7, hp: 55, boss: true, blurb: "It watches from between the stars." },
  { id: "calamity", name: "The Calamity", attack: 6, hp: 80, attacks: 2, boss: true, blurb: "The eclipse that tore the spirits from the sky." },

  { id: "goblin", name: "Treasure Goblin", attack: 0, hp: 70, goblin: true, blurb: "Not a nightmare, exactly. Just greedy." },
];

const BY_ID = new Map(ENEMIES.map((e) => [e.id, e]));

export function enemyDef(id: string): EnemyDef {
  const def = BY_ID.get(id);
  if (!def) throw new Error(`Unknown enemy ${id}`);
  return def;
}
