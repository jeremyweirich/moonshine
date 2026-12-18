import type { CardDef } from "../../game/types";
import { ability, grant, poolKit } from "./kit";

// Ox's signature: Yoke, bonuses between heroes standing next to each other.
// Heroes and actions are Earth; the equipment is Wood (a wooden yoke).

const { hero, gear, card } = poolKit("yoke", { hero: "earth", standard: "earth", equipment: "wood" });
const yoke = (trigger: Parameters<typeof ability>[0], scope: Parameters<typeof ability>[1], effect: Parameters<typeof ability>[2]) => ability(trigger, scope, effect, true);

export const YOKE_POOL: CardDef[] = [
  // Heroes
  hero("nurseCow", "Nurse Cow", "common", 1, "low/high", [yoke("passive", "right", { k: "shareHealing" })]),
  hero("twinCalf", "Twin Calf", "uncommon", 1, "med/med", [yoke("passive", "right", { k: "twin" })]),
  hero("ploughmate", "Ploughmate", "uncommon", 1, "med/low", [
    [yoke("passive", "self", { k: "aura", n: 3, whileLeft: true })],
    [yoke("passive", "self", { k: "aura", n: 5, whileLeft: true })],
  ]),
  hero("leadOx", "Lead Ox", "rare", [3, 2], "med/med", [yoke("afterAttack", "left", { k: "attack" })]),

  // Equipment
  gear("leadRope", "Lead Rope", "common", 1, [grant(yoke("dawn", "right", { k: "buff", atk: 1, hp: 0 }))], [grant(yoke("dawn", "right", { k: "buff", atk: 2, hp: 0 }))]),
  gear("oxbow", "Oxbow", "common", 1, [grant(yoke("gainShield", "left", { k: "shield", n: 0, pct: 50 }))], [grant(yoke("gainShield", "left", { k: "shield", n: 0, pct: 100 }))]),
  gear("memorialBell", "Memorial Bell", "uncommon", 1, [grant(yoke("leftLeaves", "self", { k: "inherit", pct: 50 }))], [grant(yoke("leftLeaves", "self", { k: "inherit", pct: 100 }))]),
  gear("droversGoad", "Drover's Goad", "uncommon", 1, [grant(yoke("onAttack", "right", { k: "buff", atk: 1, hp: 1 }))], [
    grant(yoke("onAttack", "right", { k: "buff", atk: 2, hp: 2 })),
  ]),
  gear("starboundYoke", "Starbound Yoke", "rare", [3, 2], [grant(ability("passive", "self", { k: "starbound" }))]),
  gear("furrowPlough", "Furrow Plough", "rare", 2, [grant(yoke("leftAttacks", "secondEnemy", { k: "damage", n: 0, pct: 50, of: "attack" }))], [
    grant(yoke("leftAttacks", "secondEnemy", { k: "damage", n: 0, pct: 100, of: "attack" })),
  ]),

  // Actions
  card("sideBySide", "Side by Side", "common", { cost: 1, target: "ally", effects: [{ k: "buff", atk: 2, hp: 4, to: "withRight" }] }, {
    effects: [{ k: "buff", atk: 4, hp: 6, to: "withRight" }],
  }),
  card("teamPull", "Team Pull", "common", { cost: 1, target: "ally", effects: [{ k: "shield", n: 4, to: "withLeft" }] }, { effects: [{ k: "shield", n: 6, to: "withLeft" }] }),
  card("hitchUp", "Hitch Up", "common", { cost: 1, target: "ally", effects: [grant(yoke("passive", "left", { k: "shareDamage" }))] }, {
    effects: [grant(yoke("passive", "left", { k: "shareDamage" })), { k: "draw", n: 1 }],
  }),
  card("changePlaces", "Change Places", "uncommon", { cost: 1, target: "ally", needs: "left", effects: [{ k: "swapLeft" }] }, { cost: 0 }),
  card("closeRanks", "Close Ranks", "uncommon", { cost: 1, target: "ally", effects: [{ k: "perNeighbor", atk: 2, hp: 2 }] }, { effects: [{ k: "perNeighbor", atk: 3, hp: 3 }] }),
  card("shareTheLoad", "Share the Load", "uncommon", { cost: 1, target: "ally", effects: [{ k: "shareLoad", heal: 0 }] }, { effects: [{ k: "shareLoad", heal: 2 }] }),
  card("borrowedStrength", "Borrowed Strength", "uncommon", { cost: 1, target: "ally", needs: "left", effects: [{ k: "borrowAttack", pct: 50 }] }, {
    effects: [{ k: "borrowAttack", pct: 100 }],
  }),
  card("greatHarness", "Great Harness", "rare", { cost: 2, exhaust: true, effects: [{ k: "harness" }] }, { cost: 1 }),
  card("fieldOfPlenty", "Field of Plenty", "rare", { cost: 2, exhaust: true, effects: [{ k: "perYoke", atk: 1, hp: 1 }] }, { effects: [{ k: "perYoke", atk: 2, hp: 2 }] }),
  card("oneBody", "One Body", "rare", { cost: 3, target: "ally", needs: "right", exhaust: true, effects: [{ k: "absorbRight" }] }, { cost: 2 }),
];
