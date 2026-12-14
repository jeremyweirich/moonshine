import type { CardDef } from "../../game/types";
import { ability, grant, poolKit } from "./kit";

// The Thick pool (Ox and Pig). Earth. Max HP growth, Heft, and damage that scales with max HP or Shield.

const { hero, gear, card } = poolKit("thick");
const heft = ability("passive", "self", { k: "heft" });
const hp = (n: number) => ({ k: "buff", atk: 0, hp: n }) as const;

export const THICK_POOL: CardDef[] = [
  // Heroes
  hero("clayTotem", "Clay Totem", "common", 1, "low/med", [
    [ability({ k: "everyNCards", n: 1 }, "allAllies", hp(1))],
    [ability({ k: "everyNCards", n: 1 }, "allAllies", hp(2))],
  ]),
  hero("growingBoar", "Growing Boar", "uncommon", 1, "low/high", [
    [ability("gainMaxHp", "self", { k: "attackFromAmount", pct: 50 })],
    [ability("gainMaxHp", "self", { k: "attackFromAmount", pct: 100 })],
  ]),
  hero("boulderBull", "Boulder Bull", "uncommon", 1, "low/high", [heft]),
  hero("earthMother", "Earth Mother", "rare", 2, "low/med", [
    [ability("passive", "self", { k: "maxHpMult", pct: 50 })],
    [ability("passive", "self", { k: "maxHpMult", pct: 100 })],
  ]),

  // Equipment
  gear("loamPouch", "Loam Pouch", "common", 1, [{ k: "equip", atk: 0, hp: 4 }, grant(ability("passive", "self", { k: "cardMaxHp", n: 2 }))], [
    { k: "equip", atk: 0, hp: 6 },
    grant(ability("passive", "self", { k: "cardMaxHp", n: 3 })),
  ]),
  gear("weightedCollar", "Weighted Collar", "common", 1, [{ k: "equip", atk: -2, hp: 10 }], [{ k: "equip", atk: -2, hp: 15 }]),
  gear("rammingHorns", "Ramming Horns", "uncommon", 1, [grant(ability("passive", "self", { k: "maxHpBonus", pct: 25 }))], [
    grant(ability("passive", "self", { k: "maxHpBonus", pct: 50 })),
  ]),
  gear("sedimentMantle", "Sediment Mantle", "uncommon", 1, [grant(ability("cleanup", "self", { k: "shieldToMaxHp", pct: 25 }))], [
    grant(ability("cleanup", "self", { k: "shieldToMaxHp", pct: 50 })),
  ]),
  gear("heartOfTheMountain", "Heart of the Mountain", "rare", [2, 1], [grant(heft)]),
  gear("towerPavise", "Tower Pavise", "rare", 2, [grant(ability("dawn", "self", { k: "shield", n: 4 })), grant(ability("passive", "self", { k: "shieldStrike" }))], [
    grant(ability("dawn", "self", { k: "shield", n: 6 })),
    grant(ability("passive", "self", { k: "shieldStrike" })),
  ]),

  // Actions
  card("heartyMeal", "Hearty Meal", "common", { cost: 1, target: "ally", effects: [hp(6)] }, { effects: [hp(9)] }),
  card("shoulderCheck", "Shoulder Check", "common", { cost: 1, target: "ally", effects: [{ k: "maxHpHit", pct: 25 }] }, { effects: [{ k: "maxHpHit", pct: 40 }] }),
  card("steadyGround", "Steady Ground", "common", { cost: 1, effects: [{ ...hp(2), to: "all" }] }, { cost: 0, effects: [{ ...hp(3), to: "all" }] }),
  card("earthshakerCharge", "Earthshaker Charge", "uncommon", { cost: 2, target: "ally", exhaust: true, effects: [{ k: "attackNow", heft: true }] }, { exhaust: false }),
  card("stoneSkin", "Stone Skin", "uncommon", { cost: 1, target: "ally", effects: [hp(5), { k: "shieldIfBig", n: 5, min: 30 }] }, {
    effects: [hp(8), { k: "shieldIfBig", n: 8, min: 30 }],
  }),
  card("troughFeast", "Trough Feast", "uncommon", { cost: 1, effects: [{ ...hp(3), to: "all" }, { k: "exhaustForMore" }] }, {
    effects: [{ ...hp(4), to: "all" }, { k: "exhaustForMore" }],
  }),
  card("avalanche", "Avalanche", "uncommon", { cost: 1, target: "enemy", effects: [{ k: "gainedHit", pct: 100 }] }, { effects: [{ k: "gainedHit", pct: 150 }] }),
  card("deepRoots", "Deep Roots", "rare", { cost: 0, x: true, effects: [{ ...hp(5), to: "all", times: 0, x: true }] }, {
    effects: [{ ...hp(8), to: "all", times: 0, x: true }],
  }),
  card("tectonicGrowth", "Tectonic Growth", "rare", { cost: 3, target: "ally", exhaust: true, effects: [{ k: "doubleMaxHp" }] }, { cost: 2 }),
  card("weightOfTheMountain", "Weight of the Mountain", "rare", { cost: 1, target: "enemy", exhaust: true, effects: [{ k: "massHit", pct: 25 }] }, {
    effects: [{ k: "massHit", pct: 50 }],
  }),
];
