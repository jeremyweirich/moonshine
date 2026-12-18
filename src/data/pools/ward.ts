import type { CardDef } from "../../game/types";
import { ability, grant, poolKit } from "./kit";

// The Ward pool (Ox and Tiger). Metal. Ward stacks, and payoffs when a Ward breaks.

const { hero, gear, card } = poolKit("ward");
const ward = (n = 1) => ({ k: "ward", n }) as const;

export const WARD_POOL: CardDef[] = [
  // Heroes
  hero("brassSentry", "Brass Sentry", "common", 1, "low/med", [[ability("onAttack", "self", ward(1))], [ability("onAttack", "self", ward(2))]]),
  hero("gongKeeper", "Gong Keeper", "uncommon", 1, "low/med", [
    [ability("allyWardBreak", "it", { k: "shield", n: 4 })],
    [ability("allyWardBreak", "it", { k: "shield", n: 6 })],
  ]),
  hero("bladeDancer", "Blade Dancer", "uncommon", 1, "med/low", [
    [ability("wardBreak", "self", { k: "attack" })],
    [ability("wardBreak", "self", { k: "attack", times: 2 })],
  ]),
  hero("ironAbbot", "Iron Abbot", "rare", [2, 1], "low/med", [
    [ability("dawn", "left", { k: "ward", n: 1, ifNone: true })],
    [ability("dawn", "adjacent", { k: "ward", n: 1, ifNone: true })],
  ]),

  // Equipment
  gear("brassRoundel", "Brass Roundel", "common", 1, [ward(1)], [ward(2)]),
  gear("spikedVambrace", "Spiked Vambrace", "common", 1, [grant(ability("wardBreak", "self", { k: "buff", atk: 2, hp: 0 }))], [
    grant(ability("wardBreak", "self", { k: "buff", atk: 3, hp: 0 })),
  ]),
  gear("mirrorPlate", "Mirror Plate", "uncommon", [2, 1], [grant(ability("wardBreak", "attacker", { k: "damage", n: 0, pct: 50 }))], [
    grant(ability("wardBreak", "attacker", { k: "damage", n: 0, pct: 75 })),
  ]),
  gear("temperedMail", "Tempered Mail", "uncommon", 1, [grant(ability("dawn", "self", { k: "ward", n: 1, ifNone: true, everyOther: true }))], [
    grant(ability("dawn", "self", { k: "ward", n: 1, ifNone: true })),
  ]),
  gear("discerningAegis", "Discerning Aegis", "rare", [3, 2], [grant(ability("passive", "self", { k: "wardMin", n: 10 }))], [
    grant(ability("passive", "self", { k: "wardMin", n: 8 })),
  ]),
  gear("duelistsSaber", "Duelist's Saber", "rare", 2, [grant(ability("passive", "self", { k: "wardPower", pct: 50 }))], [
    grant(ability("passive", "self", { k: "wardPower", pct: 100 })),
  ]),

  // Actions
  card("raiseGuard", "Raise Guard", "common", { cost: 1, target: "ally", effects: [ward()] }, { effects: [ward(), { k: "draw", n: 1 }] }),
  card("shieldwall", "Shieldwall", "common", { cost: 2, target: "ally", effects: [ward(), { k: "shield", n: 3, to: "adjacent" }] }, {
    effects: [ward(), { k: "shield", n: 5, to: "adjacent" }],
  }),
  card("ringTheAnvil", "Ring the Anvil", "common", { cost: 1, target: "enemy", effects: [{ k: "damage", n: 4, ifWard: 4 }] }, { effects: [{ k: "damage", n: 6, ifWard: 6 }] }),
  // Not "brace": that id belongs to a test fixture.
  card("wardBrace", "Brace", "uncommon", { cost: 1, target: "ally", effects: [ward(2), { k: "skipAttack" }] }, { effects: [ward(3), { k: "skipAttack" }] }),
  card("riposte", "Riposte", "uncommon", { cost: 1, target: "ally", needs: "ward", effects: [{ k: "breakWard" }, { k: "attackNow", times: 2 }] }, {
    effects: [{ k: "breakWard" }, { k: "attackNow", times: 3 }],
  }),
  card("reforge", "Reforge", "uncommon", { cost: 1, target: "ally", effects: [{ k: "reforge", max: 2 }] }, { effects: [{ k: "reforge", max: 3 }] }),
  card("steelResolve", "Steel Resolve", "uncommon", { cost: 1, target: "ally", effects: [ward(), { k: "returnIfBroken" }] }, {
    effects: [ward(), { k: "returnIfBroken", free: true }],
  }),
  card("bastionOfBlades", "Bastion of Blades", "rare", { cost: 3, exhaust: true, effects: [{ ...ward(), to: "all" }] }, { cost: 2 }),
  card("watchfulDiscipline", "Watchful Discipline", "rare", { cost: 2, exhaust: true, effects: [{ k: "watchful", shield: 0 }] }, {
    effects: [{ k: "watchful", shield: 3 }],
  }),
  card("unyielding", "Unyielding", "rare", { cost: 2, target: "ally", needs: "ward", exhaust: true, effects: [{ k: "unyielding" }] }, { cost: 1 }),
];
