import type { CardDef } from "../../game/types";
import { ability, grant, poolKit } from "./kit";

// The Healing pool (Ox and Rabbit). Wood. Heal, Regrow, Overgrowth, and "when healed" payoffs.

const { hero, gear, card } = poolKit("healing");
const heal = (n: number, overgrowth = false) => ({ k: "heal", n, ...(overgrowth ? { overgrowth } : {}) }) as const;

export const HEALING_POOL: CardDef[] = [
  // Heroes
  hero("sproutingCalf", "Sprouting Calf", "common", 1, "low/high", [ability({ k: "healed", hurt: true }, "self", { k: "buff", atk: 1, hp: 1 })]),
  hero("thornheartDruid", "Thornheart Druid", "uncommon", 1, "low/high", [
    [ability({ k: "healed", hurt: true }, "allEnemies", { k: "damage", n: 5 })],
    [ability({ k: "healed", hurt: true }, "allEnemies", { k: "damage", n: 8 })],
  ]),
  hero("herbalist", "Herbalist", "uncommon", [2, 1], "med/med", [ability("allyHealed", "it", { k: "buff", atk: 1, hp: 1 })]),
  hero("willowNurse", "Willow Nurse", "rare", 1, "low/low", [[ability("allyHealed", "left", { k: "heal", n: 1 })], [ability("allyHealed", "left", { k: "heal", n: 2 })]]),

  // Equipment
  gear("herbSatchel", "Herb Satchel", "common", 1, [grant(ability("dawn", "self", heal(2)))], [grant(ability("dawn", "self", heal(3)))]),
  gear("thornedBandage", "Thorned Bandage", "common", 1, [grant(ability("healed", "self", { k: "buff", atk: 1, hp: 0 }))], [
    grant(ability("healed", "self", { k: "buff", atk: 2, hp: 0 })),
  ]),
  gear("ginsengRoot", "Ginseng Root", "uncommon", 2, [{ k: "equip", atk: 0, hp: 10 }, grant(ability("onAttack", "allAllies", heal(1)))], [
    { k: "equip", atk: 0, hp: 20 },
    grant(ability("onAttack", "allAllies", heal(1))),
  ]),
  gear("briarCharm", "Briar Charm", "uncommon", 1, [grant(ability("healed", "frontEnemy", { k: "damage", n: 0, pct: 25 }))], [
    grant(ability("healed", "frontEnemy", { k: "damage", n: 0, pct: 50 })),
  ]),
  gear("bloodrootTalisman", "Bloodroot Talisman", "rare", 1, [grant(ability({ k: "everyNCards", n: 3 }, "self", { k: "growAndHurt", hp: 3, dmg: 2 }))], [
    grant(ability({ k: "everyNCards", n: 2 }, "self", { k: "growAndHurt", hp: 3, dmg: 2 })),
  ]),
  gear("banyanCrown", "Banyan Crown", "rare", 2, [{ k: "equip", atk: 0, hp: 20 }, grant(ability("passive", "self", { k: "overgrowAll" }))]),

  // Actions
  card("poultice", "Poultice", "common", { cost: 1, target: "ally", effects: [heal(5, true)] }, { effects: [heal(8, true)] }),
  card("springShower", "Spring Shower", "common", { cost: 1, effects: [{ k: "heal", n: 2, to: "all" }] }, { effects: [{ k: "heal", n: 5, to: "all" }] }),
  card("cleansingSmoke", "Cleansing Smoke", "common", { cost: 2, effects: [{ k: "damageAll", n: 5 }, { k: "heal", n: 5, to: "all" }] }, { cost: 1 }),
  card("mend", "Mend", "uncommon", { cost: 1, target: "ally", effects: [heal(12, true)] }, { effects: [heal(20, true)] }),
  card("strengtheningSalve", "Strengthening Salve", "uncommon", { cost: 1, target: "ally", effects: [grant(ability("healed", "self", { k: "buff", atk: 1, hp: 1 }))] }),
  card("sapPoultice", "Sap Poultice", "uncommon", { cost: 1, target: "ally", effects: [{ k: "regrow", n: 3 }] }, { effects: [{ k: "regrow", n: 5 }] }),
  card("springRain", "Spring Rain", "uncommon", { cost: 1, target: "ally", effects: [{ ...heal(4, true), perHealing: true }] }, {
    effects: [{ ...heal(6, true), perHealing: true }],
  }),
  card("miracleBloom", "Miracle Bloom", "rare", { cost: 2, target: "ally", exhaust: true, effects: [heal(30, true)] }, { effects: [heal(50, true)] }),
  card("evergreen", "Evergreen", "rare", { cost: 2, exhaust: true, effects: [{ k: "regrow", n: 2, to: "all" }, { k: "regrowOvergrowth" }] }, { cost: 1 }),
  card("vengefulBloom", "Vengeful Bloom", "rare", { cost: 2, target: "enemy", exhaust: true, effects: [{ k: "healToDamage" }] }, { cost: 1 }),
];
