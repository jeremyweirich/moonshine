import type { CardDef } from "../../game/types";
import { ability, grant, poolKit } from "./kit";

// The Ward pool (Ox and Tiger). Metal. Ward stacks, and payoffs when a Ward breaks.

const { hero, gear, card } = poolKit("ward");
const ward = (n = 1) => ({ k: "ward", n }) as const;

export const WARD_POOL: CardDef[] = [
  // Heroes
  // Brass Sentry gains Ward each time it attacks (a playtest change, kept over the sheet's "Enters with (1 | 2) Ward.").
  hero("brassSentry", "Brass Sentry", "common", 1, "low/med", "When this hero attacks, it gains (1 | 2) Ward.", [
    [ability("onAttack", "self", ward(1))],
    [ability("onAttack", "self", ward(2))],
  ]),
  hero("gongKeeper", "Gong Keeper", "uncommon", 1, "low/med", "When an ally's Ward breaks, that ally gains (4 | 6) Shield.", [
    [ability("allyWardBreak", "it", { k: "shield", n: 4 })],
    [ability("allyWardBreak", "it", { k: "shield", n: 6 })],
  ]),
  hero("bladeDancer", "Blade Dancer", "uncommon", 1, "med/low", "When this hero's Ward breaks, it attacks (once | twice).", [
    [ability("wardBreak", "self", { k: "attack" })],
    [ability("wardBreak", "self", { k: "attack", times: 2 })],
  ]),
  hero("ironAbbot", "Iron Abbot", "rare", [2, 1], "low/med", "Dawn: give (Left Ally | Adjacent Allies) Ward if they have none.", [
    [ability("dawn", "left", { k: "ward", n: 1, ifNone: true })],
    [ability("dawn", "adjacent", { k: "ward", n: 1, ifNone: true })],
  ]),

  // Equipment
  gear("brassRoundel", "Brass Roundel", "common", 1, "When attached: this hero gains (1 | 2) Ward.", [ward(1)], [ward(2)]),
  gear("spikedVambrace", "Spiked Vambrace", "common", 1, "When this hero's Ward breaks, it gains +(2 | 3) attack.", [
    grant(ability("wardBreak", "self", { k: "buff", atk: 2, hp: 0 })),
  ], [grant(ability("wardBreak", "self", { k: "buff", atk: 3, hp: 0 }))]),
  gear("mirrorPlate", "Mirror Plate", "uncommon", [2, 1], "When this hero's Ward breaks, deal (50% | 75%) of the negated damage to the attacker.", [
    grant(ability("wardBreak", "attacker", { k: "damage", n: 0, pct: 50 })),
  ], [grant(ability("wardBreak", "attacker", { k: "damage", n: 0, pct: 75 }))]),
  gear("temperedMail", "Tempered Mail", "uncommon", 1, "Dawn: if this hero has no Ward, it gains Ward. (Every other turn | Every turn)", [
    grant(ability("dawn", "self", { k: "ward", n: 1, ifNone: true, everyOther: true })),
  ], [grant(ability("dawn", "self", { k: "ward", n: 1, ifNone: true }))]),
  gear("discerningAegis", "Discerning Aegis", "rare", [3, 2], "This hero's Ward ignores hits under (10 | 8) damage. Those hits land on Shield and HP as normal.", [
    grant(ability("passive", "self", { k: "wardMin", n: 10 })),
  ], [grant(ability("passive", "self", { k: "wardMin", n: 8 }))]),
  gear("duelistsSaber", "Duelist's Saber", "rare", 2, "While this hero has Ward, its attacks deal (+50% | +100%) damage.", [
    grant(ability("passive", "self", { k: "wardPower", pct: 50 })),
  ], [grant(ability("passive", "self", { k: "wardPower", pct: 100 }))]),

  // Actions
  card("raiseGuard", "Raise Guard", "common", "Give Target Ally Ward. (- | Draw a card.)", { cost: 1, target: "ally", effects: [ward()] }, {
    effects: [ward(), { k: "draw", n: 1 }],
  }),
  card("shieldwall", "Shieldwall", "common", "Give Target Ally Ward, and Adjacent Allies (3 | 5) Shield.", {
    cost: 2,
    target: "ally",
    effects: [ward(), { k: "shield", n: 3, to: "adjacent" }],
  }, { effects: [ward(), { k: "shield", n: 5, to: "adjacent" }] }),
  card("ringTheAnvil", "Ring the Anvil", "common", "Deal (4 | 6) damage to Target Enemy. If any ally has Ward, deal (4 | 6) more.", {
    cost: 1,
    target: "enemy",
    effects: [{ k: "damage", n: 4, ifWard: 4 }],
  }, { effects: [{ k: "damage", n: 6, ifWard: 6 }] }),
  // Not "brace": that id belongs to a test fixture.
  card("wardBrace", "Brace", "uncommon", "Give Target Ally (2 | 3) Ward. It doesn't attack this round.", {
    cost: 1,
    target: "ally",
    effects: [ward(2), { k: "skipAttack" }],
  }, { effects: [ward(3), { k: "skipAttack" }] }),
  card("riposte", "Riposte", "uncommon", "Break Target Ally's Ward. It attacks (twice | three times).", {
    cost: 1,
    target: "ally",
    needs: "ward",
    effects: [{ k: "breakWard" }, { k: "attackNow", times: 2 }],
  }, { effects: [{ k: "breakWard" }, { k: "attackNow", times: 3 }] }),
  card("reforge", "Reforge", "uncommon", "Target Ally gains Ward for each Ward that broke last round (at least 1, at most (2 | 3)).", {
    cost: 1,
    target: "ally",
    effects: [{ k: "reforge", max: 2 }],
  }, { effects: [{ k: "reforge", max: 3 }] }),
  card("steelResolve", "Steel Resolve", "uncommon", "Give Target Ally Ward. If that Ward breaks this round, return this card to your hand (| and it costs 0 this turn).", {
    cost: 1,
    target: "ally",
    effects: [ward(), { k: "returnIfBroken" }],
  }, { effects: [ward(), { k: "returnIfBroken", free: true }] }),
  card("bastionOfBlades", "Bastion of Blades", "rare", "Give all allies Ward. Exhaust.", { cost: 3, exhaust: true, effects: [{ ...ward(), to: "all" }] }, { cost: 2 }),
  card(
    "watchfulDiscipline",
    "Watchful Discipline",
    "rare",
    "For the rest of this fight, the first time each round an ally's Ward breaks, draw a card at the start of your next turn. (| Also gain 3 Shield.) Exhaust.",
    { cost: 2, exhaust: true, effects: [{ k: "watchful", shield: 0 }] },
    { effects: [{ k: "watchful", shield: 3 }] },
  ),
  card("unyielding", "Unyielding", "rare", "Target Ally's Ward doesn't break this round: it negates every hit. Exhaust.", {
    cost: 2,
    target: "ally",
    needs: "ward",
    exhaust: true,
    effects: [{ k: "unyielding" }],
  }, { cost: 1 }),
];
