import type { CardDef } from "../../game/types";
import { ability, grant, poolKit } from "./kit";

// The Healing pool (Ox and Rabbit). Wood. Heal, Regrow, Overgrowth, and Recover and "when healed" payoffs.

const { hero, gear, card } = poolKit("healing");
const heal = (n: number, overgrowth = false) => ({ k: "heal", n, ...(overgrowth ? { overgrowth } : {}) }) as const;

export const HEALING_POOL: CardDef[] = [
  // Heroes
  hero("sproutingCalf", "Sprouting Calf", "common", 1, "low/high", "Recover: permanently gain 1 max HP", [ability("recover", "self", { k: "permanentHp", n: 1 })]),
  hero("thornheartDruid", "Thornheart Druid", "uncommon", 1, "low/high", "Recover: deal (5 | 8) damage to all enemies", [
    [ability("recover", "allEnemies", { k: "damage", n: 5 })],
    [ability("recover", "allEnemies", { k: "damage", n: 8 })],
  ]),
  hero("herbalist", "Herbalist", "uncommon", [2, 1], "med/med", "When an ally is healed, give that ally +1/+1", [ability("allyHealed", "it", { k: "buff", atk: 1, hp: 1 })]),
  hero("willowNurse", "Willow Nurse", "rare", 1, "low/low", "Cards 3: heal Left Ally for (1 | 2)", [
    [ability({ k: "everyNCards", n: 3 }, "left", { k: "heal", n: 1 })],
    [ability({ k: "everyNCards", n: 3 }, "left", { k: "heal", n: 2 })],
  ]),

  // Equipment
  gear("herbSatchel", "Herb Satchel", "common", 1, "Dawn: Heal (2|3)", [grant(ability("dawn", "self", heal(2)))], [grant(ability("dawn", "self", heal(3)))]),
  gear("thornedBandage", "Thorned Bandage", "common", 1, "When healed, gain (1|2) attack", [grant(ability("healed", "self", { k: "buff", atk: 1, hp: 0 }))], [
    grant(ability("healed", "self", { k: "buff", atk: 2, hp: 0 })),
  ]),
  gear(
    "ginsengRoot",
    "Ginseng Root",
    "uncommon",
    2,
    "Gain (10|20) max HP. Heal all allies for 1 when attacking",
    [{ k: "equip", atk: 0, hp: 10 }, grant(ability("onAttack", "allAllies", heal(1)))],
    [{ k: "equip", atk: 0, hp: 20 }, grant(ability("onAttack", "allAllies", heal(1)))],
  ),
  gear("briarCharm", "Briar Charm", "uncommon", 1, "Recover: deal (25% | 50%) of the HP recovered to the leftmost enemy", [
    grant(ability("recover", "frontEnemy", { k: "damage", n: 0, pct: 25 })),
  ], [grant(ability("recover", "frontEnemy", { k: "damage", n: 0, pct: 50 }))]),
  gear("bloodrootTalisman", "Bloodroot Talisman", "rare", 1, "Cards (3|2): Gain 3 max HP and take 2 damage", [
    grant(ability({ k: "everyNCards", n: 3 }, "self", { k: "growAndHurt", hp: 3, dmg: 2 })),
  ], [grant(ability({ k: "everyNCards", n: 2 }, "self", { k: "growAndHurt", hp: 3, dmg: 2 }))]),
  gear("banyanCrown", "Banyan Crown", "rare", 2, "Gain 20 max HP.  All healing received has Overgrowth.", [
    { k: "equip", atk: 0, hp: 20 },
    grant(ability("passive", "self", { k: "overgrowAll" })),
  ]),

  // Actions
  card("poultice", "Poultice", "common", "Heal Target Ally for (5 | 8).  Overgrowth.", { cost: 1, target: "ally", effects: [heal(5, true)] }, { effects: [heal(8, true)] }),
  card("springShower", "Spring Shower", "common", "Heal all allies for (2 | 5)", { cost: 1, effects: [{ k: "heal", n: 2, to: "all" }] }, {
    effects: [{ k: "heal", n: 5, to: "all" }],
  }),
  card("cleansingSmoke", "Cleansing Smoke", "common", "Deal 5 damage to ALL minions.  Heal all allies for 5", {
    cost: 2,
    effects: [{ k: "damageAll", n: 5 }, { k: "heal", n: 5, to: "all" }],
  }, { cost: 1 }),
  card("mend", "Mend", "uncommon", "Heal Target Ally for (12 | 20).  Overgrowth", { cost: 1, target: "ally", effects: [heal(12, true)] }, { effects: [heal(20, true)] }),
  card("strengtheningSalve", "Strengthening Salve", "uncommon", 'Target Ally gains "When healed, gain +1/+1" for this fight.', {
    cost: 1,
    target: "ally",
    effects: [grant({ ...ability("healed", "self", { k: "buff", atk: 1, hp: 1 }), text: "When healed, gain +1/+1" })],
  }),
  card("sapPoultice", "Sap Poultice", "uncommon", "Give Target Ally Regrow (3 | 5).", { cost: 1, target: "ally", effects: [{ k: "regrow", n: 3 }] }, {
    effects: [{ k: "regrow", n: 5 }],
  }),
  card("springRain", "Spring Rain", "uncommon", "Heal Target Ally (4 | 6). Overgrowth. Repeat once for each other Healing card you played this turn.", {
    cost: 1,
    target: "ally",
    effects: [{ ...heal(4, true), perHealing: true }],
  }, { effects: [{ ...heal(6, true), perHealing: true }] }),
  card("miracleBloom", "Miracle Bloom", "rare", "Heal Target Ally for (30 | 50).  Overgrowth.  Exhaust.", { cost: 2, target: "ally", exhaust: true, effects: [heal(30, true)] }, {
    effects: [heal(50, true)],
  }),
  card("evergreen", "Evergreen", "rare", "All allies gain Regrow 2. For the rest of this fight, Regrow healing has Overgrowth. Exhaust.", {
    cost: 2,
    exhaust: true,
    effects: [{ k: "regrow", n: 2, to: "all" }, { k: "regrowOvergrowth" }],
  }, { cost: 1 }),
  card("vengefulBloom", "Vengeful Bloom", "rare", "Fully heals the ally missing the most health.  Deals damage equal to the amount healed to Target Enemy.  Exhaust.", {
    cost: 2,
    target: "enemy",
    exhaust: true,
    effects: [{ k: "healToDamage" }],
  }, { cost: 1 }),
];
