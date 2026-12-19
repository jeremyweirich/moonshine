import type { CardDef } from "../../game/types";
import { ability, grant, poolKit } from "./kit";

// Ox's signature: Yoke, heroes working with their neighbors (Left Ally, Right Ally, Adjacent Allies) and Merging.
// Heroes and actions are Earth; the equipment is Wood (a wooden yoke).

const { hero, gear, card } = poolKit("yoke", { hero: "earth", standard: "earth", equipment: "wood" });

export const YOKE_POOL: CardDef[] = [
  // Heroes
  hero("nurseCow", "Nurse Cow", "common", 1, "low/med", "Actions that target this hero are copied to Right Ally.", [ability("passive", "right", { k: "twin" })]),
  hero("twinCalf", "Twin Calf", "uncommon", 1, "med/med", "Dawn: this hero and Left Ally gain +1/+1", [ability("dawn", "selfAndLeft", { k: "buff", atk: 1, hp: 1 })]),
  hero("ploughmate", "Ploughmate", "uncommon", 1, "med/low", "Dusk: split HP evenly with (Left Ally | Adjacent Allies).", [
    [ability("dusk", "left", { k: "splitHp" })],
    [ability("dusk", "adjacent", { k: "splitHp" })],
  ]),
  hero("leadOx", "Lead Ox", "rare", [3, 2], "med/med", "After this hero attacks, Left Ally attacks.", [ability("afterAttack", "left", { k: "attack" })]),

  // Equipment
  // Lead Rope grows Right Ally at Dawn (a playtest change, kept over the sheet's "Right Ally has +(4 | 8) attack.").
  gear("leadRope", "Lead Rope", "common", 1, "Dawn: Right Ally gains +(1 | 2) attack.", [grant(ability("dawn", "right", { k: "buff", atk: 1, hp: 0 }))], [
    grant(ability("dawn", "right", { k: "buff", atk: 2, hp: 0 })),
  ]),
  gear("oxbow", "Oxbow", "common", 1, "Left Ally has +(10 | 20) max HP.", [grant(ability("passive", "left", { k: "aura", atk: 0, hp: 10 }))], [
    grant(ability("passive", "left", { k: "aura", atk: 0, hp: 20 })),
  ]),
  gear("memorialBell", "Memorial Bell", "uncommon", 1, "When Left Ally Leaves, gain (half | all) its attack and max HP.", [
    grant(ability("leftLeaves", "self", { k: "inherit", pct: 50 })),
  ], [grant(ability("leftLeaves", "self", { k: "inherit", pct: 100 }))]),
  gear("droversGoad", "Drover's Goad", "uncommon", 1, "When this hero attacks, Right Ally gains +(1 | 2)/+(1 | 2).", [
    grant(ability("onAttack", "right", { k: "buff", atk: 1, hp: 1 })),
  ], [grant(ability("onAttack", "right", { k: "buff", atk: 2, hp: 2 }))]),
  gear("doubleHarness", "Double Harness", "rare", [2, 1], "Dusk: Merge with Left Ally.", [grant(ability("dusk", "left", { k: "merge" }))]),
  gear("furrowPlough", "Furrow Plough", "rare", 2, "When Left Ally attacks, deal (50% | 100%) of this hero's attack to the second enemy.", [
    grant(ability("leftAttacks", "secondEnemy", { k: "damage", n: 0, pct: 50, of: "attack" })),
  ], [grant(ability("leftAttacks", "secondEnemy", { k: "damage", n: 0, pct: 100, of: "attack" }))]),

  // Actions
  card("sideBySide", "Side by Side", "common", "Target Ally and Right Ally gain +(1 | 2)/+(2 | 3).", {
    cost: 1,
    target: "ally",
    effects: [{ k: "buff", atk: 1, hp: 2, to: "withRight" }],
  }, { effects: [{ k: "buff", atk: 2, hp: 3, to: "withRight" }] }),
  card("teamPull", "Team Pull", "common", "Target Ally and Left Ally gain (4 | 6) Shield.", { cost: 1, target: "ally", effects: [{ k: "shield", n: 4, to: "withLeft" }] }, {
    effects: [{ k: "shield", n: 6, to: "withLeft" }],
  }),
  card("hitchUp", "Hitch Up", "common", 'Target Ally gains "Shares damage with Left Ally." Exhaust.', {
    cost: 2,
    target: "ally",
    exhaust: true,
    effects: [grant({ ...ability("passive", "left", { k: "shareDamage" }), text: "Shares damage with Left Ally." })],
  }, { cost: 1 }),
  card("sharedFate", "Shared Fate", "uncommon", "This turn, when Target Enemy takes damage, Adjacent Enemies take (50% | 100%) as much.", {
    cost: 1,
    target: "enemy",
    effects: [{ k: "sharedFate", pct: 50 }],
  }, { effects: [{ k: "sharedFate", pct: 100 }] }),
  card("closeRanks", "Close Ranks", "uncommon", "Target Ally gains +(3 | 5)/+(3 | 5) for each Adjacent Ally.", {
    cost: 1,
    target: "ally",
    effects: [{ k: "perNeighbor", atk: 3, hp: 3 }],
  }, { effects: [{ k: "perNeighbor", atk: 5, hp: 5 }] }),
  // The sheet leaves its cost blank; (1 | 0) by the designer's call.
  card("herdInstinct", "Herd Instinct", "uncommon", 'Target Ally gains "Dawn: Adjacent Allies gain +1/+1."', {
    cost: 1,
    target: "ally",
    effects: [grant({ ...ability("dawn", "adjacent", { k: "buff", atk: 1, hp: 1 }), text: "Dawn: Adjacent Allies gain +1/+1." })],
  }, { cost: 0 }),
  card("borrowedStrength", "Borrowed Strength", "uncommon", "Target Ally gains (half | all) of Left Ally's attack.", {
    cost: 1,
    target: "ally",
    needs: "left",
    effects: [{ k: "borrowAttack", pct: 50 }],
  }, { effects: [{ k: "borrowAttack", pct: 100 }] }),
  card("shareTheLoad", "Share the Load", "rare", "Spread Target Ally's missing HP evenly across it and Adjacent Allies. (| Heal each 5.)", {
    cost: 1,
    target: "ally",
    effects: [{ k: "shareLoad", heal: 0 }],
  }, { effects: [{ k: "shareLoad", heal: 5 }] }),
  card("stampede", "Stampede", "rare", "For the rest of the fight, when an enemy takes damage, its Right Enemy takes (25% | 50%) as much. Unique.", {
    cost: 2,
    effects: [{ k: "stampede", pct: 25 }],
  }, { effects: [{ k: "stampede", pct: 50 }] }, { unique: true }),
  card("oneBody", "One Body", "rare", "Target Ally Merges with Left Ally. Exhaust.", { cost: 3, target: "ally", needs: "left", exhaust: true, effects: [{ k: "mergeLeft" }] }, {
    cost: 2,
  }),
];
