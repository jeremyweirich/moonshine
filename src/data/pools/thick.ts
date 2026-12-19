import type { CardDef } from "../../game/types";
import { ability, grant, poolKit } from "./kit";

// The Thick pool (Ox and Pig). Earth. Max HP growth, Heft, and damage that scales with max HP or Shield.

const { hero, gear, card } = poolKit("thick");
const heft = ability("passive", "self", { k: "heft" });
const hp = (n: number) => ({ k: "buff", atk: 0, hp: n }) as const;

export const THICK_POOL: CardDef[] = [
  // Heroes
  hero("clayTotem", "Clay Totem", "common", 1, "low/med", "Cards 1: All allies gain (1 |2) max HP", [
    [ability({ k: "everyNCards", n: 1 }, "allAllies", hp(1))],
    [ability({ k: "everyNCards", n: 1 }, "allAllies", hp(2))],
  ]),
  hero("growingBoar", "Growing Boar", "uncommon", 1, "low/high", "Whenever this gains max HP, it also gains (half | all) that much attack.", [
    [ability("gainMaxHp", "self", { k: "attackFromAmount", pct: 50 })],
    [ability("gainMaxHp", "self", { k: "attackFromAmount", pct: 100 })],
  ]),
  hero("boulderBull", "Boulder Bull", "uncommon", 1, "low/high", "Deals damage equal to max HP when attacking", [ability("passive", "self", { k: "maxHpStrike" })]),
  hero("earthMother", "Earth Mother", "rare", 2, "low/med", "Whenever an ally gains max HP, it gains (50% | 100%) more.", [
    [ability("passive", "self", { k: "maxHpMult", pct: 50 })],
    [ability("passive", "self", { k: "maxHpMult", pct: 100 })],
  ]),

  // Equipment
  gear(
    "loamPouch",
    "Loam Pouch",
    "common",
    1,
    "+(4 | 6) max HP. Whenever this hero gains max HP from a card, it gains (2 | 3) more.",
    [{ k: "equip", atk: 0, hp: 4 }, grant(ability("passive", "self", { k: "cardMaxHp", n: 2 }))],
    [{ k: "equip", atk: 0, hp: 6 }, grant(ability("passive", "self", { k: "cardMaxHp", n: 3 }))],
  ),
  gear("weightedCollar", "Weighted Collar", "common", 1, "+(10 | 15) max HP, -2 attack.", [{ k: "equip", atk: -2, hp: 10 }], [{ k: "equip", atk: -2, hp: 15 }]),
  gear("rammingHorns", "Ramming Horns", "uncommon", 1, "When attacking: deal bonus damage equal to (25% | 50%) of this hero's max HP.", [
    grant(ability("passive", "self", { k: "maxHpBonus", pct: 25 })),
  ], [grant(ability("passive", "self", { k: "maxHpBonus", pct: 50 }))]),
  gear("sedimentMantle", "Sediment Mantle", "uncommon", 1, "At cleanup, this hero gains max HP equal to (25% | 50%) of its unspent Shield.", [
    grant(ability("cleanup", "self", { k: "shieldToMaxHp", pct: 25 })),
  ], [grant(ability("cleanup", "self", { k: "shieldToMaxHp", pct: 50 }))]),
  gear("heartOfTheMountain", "Heart of the Mountain", "rare", [2, 1], "This hero has Heft.", [grant(heft)]),
  gear(
    "towerPavise",
    "Tower Pavise",
    "rare",
    2,
    "Dawn: gain (4 | 6) Shield. When attacking: deal damage equal to this hero's Shield instead of its attack.",
    [grant(ability("dawn", "self", { k: "shield", n: 4 })), grant(ability("passive", "self", { k: "shieldStrike" }))],
    [grant(ability("dawn", "self", { k: "shield", n: 6 })), grant(ability("passive", "self", { k: "shieldStrike" }))],
  ),

  // Actions
  card("heartyMeal", "Hearty Meal", "common", "Target Ally gains +0/+(6 | 9).", { cost: 1, target: "ally", effects: [hp(6)] }, { effects: [hp(9)] }),
  card("shoulderCheck", "Shoulder Check", "common", "Deal damage equal to (25% | 40%) of Target Ally's max HP to the leftmost enemy.", {
    cost: 1,
    target: "ally",
    effects: [{ k: "maxHpHit", pct: 25 }],
  }, { effects: [{ k: "maxHpHit", pct: 40 }] }),
  card("steadyGround", "Steady Ground", "common", "All allies gain +0/+(2 | 3).", { cost: 1, effects: [{ ...hp(2), to: "all" }] }, {
    cost: 0,
    effects: [{ ...hp(3), to: "all" }],
  }),
  card("earthshakerCharge", "Earthshaker Charge", "uncommon", "Target Ally attacks now with Heft. (Exhaust | -)", {
    cost: 2,
    target: "ally",
    exhaust: true,
    effects: [{ k: "attackNow", heft: true }],
  }, { exhaust: false }),
  card("stoneSkin", "Stone Skin", "uncommon", "Target Ally gains +0/+(5 | 8). If it has 30 or more max HP, it also gains that much Shield.", {
    cost: 1,
    target: "ally",
    effects: [hp(5), { k: "shieldIfBig", n: 5, min: 30 }],
  }, { effects: [hp(8), { k: "shieldIfBig", n: 8, min: 30 }] }),
  card("troughFeast", "Trough Feast", "uncommon", "All allies gain +0/+(3 | 4). You may exhaust a card from your hand to do it again.", {
    cost: 1,
    effects: [{ ...hp(3), to: "all" }, { k: "exhaustForMore" }],
  }, { effects: [{ ...hp(4), to: "all" }, { k: "exhaustForMore" }] }),
  card("avalanche", "Avalanche", "uncommon", "Deal damage to Target Enemy equal to (all | 150% of) the max HP your allies gained this turn.", {
    cost: 1,
    target: "enemy",
    effects: [{ k: "gainedHit", pct: 100 }],
  }, { effects: [{ k: "gainedHit", pct: 150 }] }),
  card("deepRoots", "Deep Roots", "rare", "All allies gain (5 | 8) HP X times", { cost: 0, x: true, effects: [{ ...hp(5), to: "all", times: 0, x: true }] }, {
    effects: [{ ...hp(8), to: "all", times: 0, x: true }],
  }),
  card("tectonicGrowth", "Tectonic Growth", "rare", "Double Target Ally's max HP. Exhaust.", { cost: 3, target: "ally", exhaust: true, effects: [{ k: "doubleMaxHp" }] }, {
    cost: 2,
  }),
  card("weightOfTheMountain", "Weight of the Mountain", "rare", "Deal damage equal to (25% | 50%) the sum of all allies' max HP to Target Enemy.  Exhaust.", {
    cost: 1,
    target: "enemy",
    exhaust: true,
    effects: [{ k: "massHit", pct: 25 }],
  }, { effects: [{ k: "massHit", pct: 50 }] }),
];
