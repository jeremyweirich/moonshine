import { describe, expect, it } from "vitest";
import "./fixtures";
import { ALL_CARDS } from "../src/data/cards";
import { registerEnemies } from "../src/data/enemies";
import { cardCost, cardText } from "../src/game/cards";
import { endTurn, playCard, power, resolveChoice, startFight, validTargets, view } from "../src/game/fight";
import type { Arrival, CardInst, FightDef, FightState, PlayTarget } from "../src/game/types";

// Ox's Healing, Thick and Ward pools and its Yoke signature.

registerEnemies([{ id: "dummy", name: "Dummy", attack: 0, hp: 100 }]);

let nextUid = 9000;
/** A card by id; "id+" is the upgraded (or promoted) card. */
const c = (id: string): CardInst => ({ uid: nextUid++, id: id.replace("+", ""), up: id.endsWith("+") });
const filler = (n: number) => Array.from({ length: n }, () => c("rummage"));

/** A fight on round 1 against a boss with no attack (set it per test), with these heroes placed left to right. */
function setup(heroes: string[], script: Arrival[] = [{ round: 1, enemyId: "duskmaw" }]): FightState {
  const def: FightDef = { id: "test", name: "Test", island: 1, scale: 1, goblin: false, script };
  let s = startFight(filler(20), def, 7).state;
  s.enemies[0].attack = 0;
  for (const h of heroes) {
    const card = c(h);
    s = playCard({ ...s, hand: [card], actions: 9 }, card.uid, { k: "gap", index: s.heroes.length }).state;
  }
  return { ...s, hand: [], actions: 9 };
}
const on = (s: FightState, i: number): PlayTarget => ({ k: "unit", uid: s.heroes[i].uid });
const enemy = (s: FightState, i = 0): PlayTarget => ({ k: "unit", uid: s.enemies[i].uid });
/** Plays a card from a fresh hand (keeping the rest of the hand). */
function cast(s: FightState, id: string | CardInst, target: PlayTarget = { k: "none" }, actions = 9): FightState {
  const card = typeof id === "string" ? c(id) : id;
  return playCard({ ...s, hand: [...s.hand, card], actions }, card.uid, target).state;
}
const turn = (s: FightState) => endTurn(s).state;
const hp = (s: FightState, i: number) => [s.heroes[i].hp, s.heroes[i].maxHp];

describe("Healing", () => {
  it("Sprouting Calf: Recover gains 1 max HP for the rest of the run; Thornheart Druid's Recover hits every enemy", () => {
    let s = setup(["sproutingCalf", "thornheartDruid"]);
    const calf = s.heroes[0].card!.uid;
    s.heroes[0].hp = 5;
    s = cast(s, "poultice", on(s, 0));
    expect(hp(s, 0)).toEqual([11, 11]);
    expect(s.permanent[calf]).toBe(1);
    // At full HP: Overgrowth turns all 5 into max HP, but nothing was recovered, so no gain.
    s = cast(s, "poultice", on(s, 0));
    expect(hp(s, 0)).toEqual([11, 16]);
    expect(s.permanent[calf]).toBe(1);
    const before = s.enemies[0].hp;
    s.heroes[1].hp = 1;
    s = cast(s, "mend", on(s, 1));
    expect(s.enemies[0].hp).toBe(before - 5);
  });

  it("Willow Nurse heals Left Ally every 3 cards; Herbalist buffs whoever was healed", () => {
    let s = setup(["knight", "willowNurse", "herbalist"]);
    s.heroes[0].hp = 1;
    s.heroes[2].hp = 1;
    s = cast(s, "poultice", on(s, 2));
    // Herbalist healed (+1/+1). Willow Nurse has seen 2 cards (Herbalist, Poultice): nothing yet.
    expect([s.heroes[0].attack, s.heroes[0].hp]).toEqual([3, 1]);
    expect([s.heroes[2].attack, s.heroes[2].hp, s.heroes[2].maxHp]).toEqual([6, 6, 7]);
    s = cast(s, "focus");
    // The third card: Willow heals the Knight for 1, and Herbalist gives it +1/+1.
    expect([s.heroes[0].attack, s.heroes[0].hp]).toEqual([4, 3]);
  });

  it("Regrow stacks into one Dawn heal, and Evergreen gives it Overgrowth", () => {
    let s = setup(["squire"]);
    s.heroes[0].hp = 1;
    s = cast(s, "sapPoultice", on(s, 0));
    s = cast(s, "sapPoultice", on(s, 0));
    expect(s.heroes[0].abilities.filter((a) => a.effect.k === "heal")).toHaveLength(1);
    s = turn(s);
    expect(hp(s, 0)).toEqual([6, 6]);
    s = cast(s, "evergreen");
    s = turn(s);
    // Regrow 8 at full HP: all of it goes to max HP.
    expect(hp(s, 0)).toEqual([6, 14]);
  });

  it("Spring Rain repeats for each other Healing card played this turn", () => {
    let s = setup(["squire"]);
    s.heroes[0].maxHp = 40;
    s.heroes[0].hp = 1;
    s = cast(s, "poultice", on(s, 0));
    s = cast(s, "springRain", on(s, 0));
    expect(s.heroes[0].hp).toBe(1 + 5 + 4 + 4);
  });

  it("Cleansing Smoke hits every unit, then heals the heroes", () => {
    let s = setup(["squire"]);
    const before = s.enemies[0].hp;
    s = cast(s, "cleansingSmoke");
    expect(s.enemies[0].hp).toBe(before - 5);
    expect(hp(s, 0)).toEqual([6, 6]);
  });

  it("Vengeful Bloom fully heals the ally missing the most HP and deals that much", () => {
    let s = setup(["squire", "knight"]);
    s.heroes[0].hp = 2;
    s.heroes[1].hp = 1;
    const before = s.enemies[0].hp;
    s = cast(s, "vengefulBloom", enemy(s));
    expect(s.heroes[1].hp).toBe(6);
    expect(s.enemies[0].hp).toBe(before - 5);
  });

  it("Banyan Crown gives every heal Overgrowth; Briar Charm hits back with a share of the healing", () => {
    let s = setup(["squire"]);
    s = cast(s, "banyanCrown", on(s, 0));
    s = cast(s, "briarCharm+", on(s, 0));
    expect(hp(s, 0)).toEqual([26, 26]);
    s.heroes[0].hp = 25;
    const before = s.enemies[0].hp;
    s = cast(s, "springShower+");
    // 1 healed, 4 past max HP: +4 max HP. Briar Charm: half of 1, rounded down.
    expect(hp(s, 0)).toEqual([26, 30]);
    expect(s.enemies[0].hp).toBe(before);
    s.heroes[0].hp = 10;
    s = cast(s, "springShower+");
    expect(s.enemies[0].hp).toBe(before - 2);
  });

  it("Bloodroot Talisman grows and hurts its wearer every 3 cards", () => {
    let s = setup(["squire"]);
    s = cast(s, "bloodrootTalisman", on(s, 0));
    s = cast(s, "focus");
    expect(hp(s, 0)).toEqual([6, 6]);
    s = cast(s, "focus");
    expect(hp(s, 0)).toEqual([7, 9]);
  });

  it("Ginseng Root heals allies when attacking, which sets off Thorned Bandage", () => {
    let s = setup(["squire"]);
    s = cast(s, "ginsengRoot", on(s, 0));
    s = cast(s, "thornedBandage", on(s, 0));
    s.heroes[0].hp = 10;
    s = turn(s);
    expect([s.heroes[0].attack, s.heroes[0].hp]).toEqual([3, 11]);
  });
});

describe("Thick", () => {
  it("Earth Mother, Loam Pouch and Growing Boar stack on max HP gains", () => {
    let s = setup(["earthMother", "growingBoar"]);
    s = cast(s, "loamPouch", on(s, 1));
    // +4, and half again from Earth Mother: 6. Growing Boar gains half that as attack.
    expect([s.heroes[1].attack, s.heroes[1].maxHp]).toEqual([5, 16]);
    s = cast(s, "heartyMeal", on(s, 1));
    // 6, +3 from Earth Mother, +2 from Loam Pouch.
    expect([s.heroes[1].attack, s.heroes[1].maxHp]).toEqual([10, 27]);
  });

  it("Clay Totem raises every ally's max HP with each card played", () => {
    let s = setup(["squire", "clayTotem"]);
    s = cast(s, "focus");
    expect([s.heroes[0].maxHp, s.heroes[1].maxHp]).toEqual([7, 6]);
  });

  it("Boulder Bull hits for max HP; Heft hits for current HP; Ramming Horns adds a share of max HP; Tower Pavise deals Shield", () => {
    let s = setup(["boulderBull"]);
    s.heroes[0].hp = 4;
    let before = s.enemies[0].hp;
    s = turn(s);
    expect(s.enemies[0].hp).toBe(before - 10);

    s = setup(["squire"]);
    s.heroes[0].hp = 4;
    before = s.enemies[0].hp;
    s = cast(s, "earthshakerCharge", on(s, 0));
    expect(s.enemies[0].hp).toBe(before - 4);
    s = cast(s, "heartOfTheMountain", on(s, 0));
    expect(power(s.heroes[0], s)).toBe(4);
    s = setup(["squire"]);
    s = cast(s, "rammingHorns+", on(s, 0));
    expect(power(s.heroes[0], s)).toBe(2 + 3);

    s = setup(["squire"]);
    s = cast(s, "towerPavise", on(s, 0));
    s = cast(s, "snort", on(s, 0));
    expect(power(s.heroes[0], s)).toBe(5);
    expect(view(s).heroes[0].strike).toBe(5);
  });

  it("Weighted Collar trades attack for max HP; Sediment Mantle banks unspent Shield", () => {
    let s = setup(["squire"]);
    s = cast(s, "weightedCollar", on(s, 0));
    expect([s.heroes[0].attack, s.heroes[0].maxHp]).toEqual([0, 16]);
    s = setup(["squire"]);
    s = cast(s, "sedimentMantle+", on(s, 0));
    s = cast(s, "snort", on(s, 0));
    s = turn(s);
    expect(s.heroes[0].maxHp).toBe(8);
  });

  it("Shoulder Check, Avalanche and Weight of the Mountain hit with max HP", () => {
    let s = setup(["boulderBull", "squire"]);
    let before = s.enemies[0].hp;
    s = cast(s, "shoulderCheck+", on(s, 0));
    expect(s.enemies[0].hp).toBe(before - 4);
    s = cast(s, "steadyGround");
    before = s.enemies[0].hp;
    s = cast(s, "avalanche+", enemy(s));
    expect(s.enemies[0].hp).toBe(before - 6);
    before = s.enemies[0].hp;
    s = cast(s, "weightOfTheMountain", enemy(s));
    expect(s.enemies[0].hp).toBe(before - Math.floor((12 + 8) / 4));
  });

  it("Tectonic Growth doubles max HP; Stone Skin only shields a big hero; Deep Roots goes X times", () => {
    let s = setup(["squire", "boulderBull"]);
    s = cast(s, "tectonicGrowth", on(s, 0));
    expect(hp(s, 0)).toEqual([12, 12]);
    s = cast(s, "stoneSkin", on(s, 0));
    expect(s.heroes[0].shield).toBe(0);
    s.heroes[1].maxHp = s.heroes[1].hp = 30;
    s = cast(s, "stoneSkin", on(s, 1));
    expect(s.heroes[1].shield).toBe(5);
    s = cast(s, "deepRoots", { k: "none" }, 3);
    expect(hp(s, 0)).toEqual([32, 32]);
  });

  it("Trough Feast lets you exhaust a card from hand to do it again", () => {
    let s = setup(["squire"]);
    const extra = c("focus");
    s = { ...s, hand: [extra] };
    s = cast(s, "troughFeast");
    expect(s.choice?.name).toBe("Trough Feast");
    expect(validTargets(s, extra)).toEqual([]);
    const again = resolveChoice(s, extra.uid).state;
    expect(hp(again, 0)).toEqual([12, 12]);
    expect(again.exhaust.map((x) => x.uid)).toContain(extra.uid);
    const skip = resolveChoice(s, null).state;
    expect(hp(skip, 0)).toEqual([9, 9]);
    expect(skip.choice).toBeUndefined();
  });
});

describe("Ward", () => {
  it("Brass Sentry gains Ward when it attacks; Brass Roundel gives Ward when attached", () => {
    let s = setup(["brassSentry+", "squire"]);
    expect(s.heroes[0].ward).toBe(0);
    s = turn(s);
    expect(s.heroes[0].ward).toBe(2);
    s = cast(s, "brassRoundel", on(s, 1));
    expect(s.heroes[1].ward).toBe(1);
  });

  it("Riposte breaks a Ward: Blade Dancer, Spiked Vambrace and Gong Keeper all pay off", () => {
    let s = setup(["bladeDancer", "gongKeeper"]);
    s = cast(s, "spikedVambrace+", on(s, 0));
    expect(validTargets(s, c("riposte"))).toEqual([]);
    s = cast(s, "raiseGuard", on(s, 0));
    expect(validTargets(s, c("riposte"))).toEqual([on(s, 0)]);
    const before = s.enemies[0].hp;
    s = cast(s, "riposte", on(s, 0));
    // Blade Dancer attacks for 5, Vambrace makes it 8, then Riposte's two attacks.
    expect(s.enemies[0].hp).toBe(before - 5 - 8 - 8);
    expect([s.heroes[0].ward, s.heroes[0].attack, s.heroes[0].shield]).toEqual([0, 8, 4]);
  });

  it("Mirror Plate reflects part of the hit its Ward negated", () => {
    let s = setup(["squire"]);
    s.enemies[0].attack = 7;
    s = cast(s, "mirrorPlate", on(s, 0));
    s = cast(s, "raiseGuard", on(s, 0));
    const before = s.enemies[0].hp;
    s = turn(s);
    expect(s.enemies[0].hp).toBe(before - 2 - 3);
    expect(s.heroes[0].hp).toBe(6);
  });

  it("Discerning Aegis keeps Ward for big hits; Duelist's Saber hits harder while warded", () => {
    let s = setup(["boulderBull"]);
    s.enemies[0].attack = 7;
    s = cast(s, "discerningAegis+", on(s, 0));
    s = cast(s, "raiseGuard", on(s, 0));
    s.heroes[0].attack = 0;
    s.heroes[0].abilities = s.heroes[0].abilities.filter((a) => a.effect.k !== "heft");
    s = turn(s);
    expect([s.heroes[0].ward, s.heroes[0].hp]).toEqual([1, 3]);

    s = setup(["squire"]);
    s = cast(s, "duelistsSaber+", on(s, 0));
    expect(power(s.heroes[0], s)).toBe(2);
    s = cast(s, "raiseGuard", on(s, 0));
    expect(power(s.heroes[0], s)).toBe(4);
  });

  it("Tempered Mail gives Ward on even rounds only, until upgraded; Iron Abbot wards the ally to its left", () => {
    let s = setup(["squire", "ironAbbot"]);
    s = cast(s, "temperedMail", on(s, 1));
    s = turn(s);
    expect(s.round).toBe(2);
    expect([s.heroes[0].ward, s.heroes[1].ward]).toEqual([1, 1]);
    s.heroes[1].ward = 0;
    s = turn(s);
    expect(s.heroes[1].ward).toBe(0);
    // Iron Abbot only tops up a Ward that's gone.
    expect(s.heroes[0].ward).toBe(1);
  });

  it("Shieldwall, Ring the Anvil, Bastion of Blades", () => {
    let s = setup(["squire", "knight", "priest"]);
    let before = s.enemies[0].hp;
    s = cast(s, "ringTheAnvil", enemy(s));
    expect(s.enemies[0].hp).toBe(before - 4);
    s = cast(s, "shieldwall", on(s, 1));
    expect(s.heroes.map((h) => [h.ward, h.shield])).toEqual([
      [0, 3],
      [1, 0],
      [0, 3],
    ]);
    before = s.enemies[0].hp;
    s = cast(s, "ringTheAnvil", enemy(s));
    expect(s.enemies[0].hp).toBe(before - 8);
    s = cast(s, "bastionOfBlades");
    expect(s.heroes.map((h) => h.ward)).toEqual([1, 2, 1]);
  });

  it("Brace: Ward, and the hero sits out this round's attack", () => {
    let s = setup(["squire"]);
    s = cast(s, "wardBrace", on(s, 0));
    const before = s.enemies[0].hp;
    s = turn(s);
    expect(s.enemies[0].hp).toBe(before);
    expect(s.heroes[0].ward).toBe(2);
    s = turn(s);
    expect(s.enemies[0].hp).toBe(before - 2);
  });

  it("Reforge gives Ward for each Ward broken last round, within its limits", () => {
    let s = setup(["squire"]);
    s = cast(s, "reforge", on(s, 0));
    expect(s.heroes[0].ward).toBe(1);
    s.heroes[0].ward = 3;
    s.enemies[0].attack = 3;
    s.enemies[0].attacks = 3;
    s = turn(s);
    expect(s.wardBreaksLast).toBe(3);
    s = cast(s, "reforge", on(s, 0));
    expect(s.heroes[0].ward).toBe(2);
    s = cast(s, "reforge+", on(s, 0));
    expect(s.heroes[0].ward).toBe(5);
  });

  it("Steel Resolve comes back to hand when its Ward breaks (free when upgraded)", () => {
    let s = setup(["squire"]);
    s.enemies[0].attack = 3;
    const card = c("steelResolve+");
    s = cast(s, card, on(s, 0));
    s = turn(s);
    const back = s.hand.find((x) => x.uid === card.uid);
    expect(back).toBeDefined();
    expect(cardCost(back!)).toBe(0);
  });

  it("Watchful Discipline draws a card next turn for the first Ward that breaks each round", () => {
    let s = setup(["squire"]);
    s.enemies[0].attack = 3;
    s.enemies[0].attacks = 2;
    s = cast(s, "watchfulDiscipline+");
    s = cast(s, "bastionOfBlades");
    s.heroes[0].ward = 2;
    const normal = turn({ ...setup(["squire"]) }).hand.length;
    s = turn(s);
    expect(s.hand.length).toBe(normal + 1);
  });

  it("Unyielding: the Ward negates every hit this round without breaking", () => {
    let s = setup(["squire"]);
    s.enemies[0].attack = 3;
    s.enemies[0].attacks = 3;
    s = cast(s, "raiseGuard", on(s, 0));
    s = cast(s, "unyielding", on(s, 0));
    s = turn(s);
    expect([s.heroes[0].ward, s.heroes[0].hp, s.heroes[0].unyielding]).toEqual([1, 6, undefined]);
    expect(s.wardBreaksLast).toBe(0);
  });
});

describe("Yoke", () => {
  it("Nurse Cow copies actions played on it to Right Ally", () => {
    let s = setup(["nurseCow", "squire"]);
    s = cast(s, "heartyMeal", on(s, 0));
    expect([s.heroes[0].maxHp, s.heroes[1].maxHp]).toEqual([11, 12]);
  });

  it("Twin Calf: Dawn gives it and Left Ally +1/+1", () => {
    let s = setup(["squire", "twinCalf"]);
    s = turn(s);
    expect(s.heroes.map((h) => h.attack)).toEqual([3, 6]);
  });

  it("Ploughmate splits HP evenly at Dusk; nobody goes past max HP, and the overflow goes to the others", () => {
    let s = setup(["squire", "ploughmate"]);
    s.heroes[0].hp = 1;
    s = turn(s);
    // 3 HP between them: 2 for the Squire, 1 for Ploughmate (odd points go left to right).
    expect(s.heroes.map((h) => h.hp)).toEqual([2, 1]);

    s = setup(["squire", "ploughmate+", "squire"]);
    s.heroes[0].hp = 1;
    s.heroes[2].maxHp = 20;
    s.heroes[2].hp = 19;
    s = turn(s);
    // 24 HP: Ploughmate is capped at 4 and the left Squire at 6, so the right Squire keeps the rest.
    expect(s.heroes.map((h) => h.hp)).toEqual([6, 4, 14]);
  });

  it("Lead Rope grows Right Ally at Dawn", () => {
    let s = setup(["squire", "squire"]);
    s = cast(s, "leadRope+", on(s, 0));
    s = turn(s);
    expect(s.heroes.map((h) => h.attack)).toEqual([2, 4]);
  });

  it("Lead Ox: after it attacks, Left Ally attacks again", () => {
    let s = setup(["squire", "leadOx"]);
    const before = s.enemies[0].hp;
    s = turn(s);
    expect(s.enemies[0].hp).toBe(before - 2 - 5 - 2);
  });

  it("Oxbow: Left Ally has more max HP while the Oxbow's wearer stands to its right", () => {
    let s = setup(["squire", "squire"]);
    s = cast(s, "oxbow+", on(s, 1));
    expect(hp(s, 0)).toEqual([26, 26]);
    s.heroes[0].hp = 20;
    // The wearer dies: the aura goes, and HP is capped at the max HP left.
    s.heroes[1].hp = 1;
    s = cast(s, "cleansingSmoke");
    expect(s.heroes).toHaveLength(1);
    expect(hp(s, 0)).toEqual([6, 6]);
  });

  it("Drover's Goad buffs Right Ally when its wearer attacks", () => {
    let s = setup(["squire", "squire"]);
    s = cast(s, "droversGoad", on(s, 0));
    s = turn(s);
    expect(s.heroes[1].attack).toBe(3);
  });

  it("Memorial Bell: when Left Ally Leaves, the wearer takes half its stats", () => {
    let s = setup(["squire", "priest"]);
    s = cast(s, "memorialBell", on(s, 1));
    s.enemies[0].attack = 50;
    s = turn(s);
    expect(s.heroes.map((h) => h.id)).toEqual(["priest"]);
    expect([s.heroes[0].attack, s.heroes[0].maxHp]).toEqual([2, 9]);
  });

  it("Furrow Plough hits the second enemy when Left Ally attacks", () => {
    let s = setup(
      ["squire", "priest"],
      [
        { round: 1, enemyId: "duskmaw" },
        { round: 1, enemyId: "dummy" },
      ],
    );
    s = cast(s, "furrowPlough+", on(s, 1));
    const before = s.enemies[1].hp;
    s = turn(s);
    expect(s.enemies[1].hp).toBe(before - 1);
  });

  it("Side by Side, Team Pull, Close Ranks, Borrowed Strength", () => {
    let s = setup(["squire", "knight", "squire"]);
    s = cast(s, "sideBySide", on(s, 0));
    expect(s.heroes.map((h) => h.attack)).toEqual([3, 4, 2]);
    expect(s.heroes.map((h) => h.maxHp)).toEqual([8, 8, 6]);
    s = cast(s, "teamPull", on(s, 1));
    expect(s.heroes.map((h) => h.shield)).toEqual([4, 4, 0]);
    s = cast(s, "closeRanks", on(s, 1));
    expect(s.heroes[1].attack).toBe(10);
    expect(validTargets(s, c("borrowedStrength")).length).toBe(2);
    s = cast(s, "borrowedStrength+", on(s, 2));
    expect(s.heroes[2].attack).toBe(12);
  });

  it("Hitch Up: Target Ally shares Left Ally's damage; it costs (2 | 1) and exhausts", () => {
    let s = setup(["squire", "knight"]);
    expect([cardCost(c("hitchUp")), cardCost(c("hitchUp+"))]).toEqual([2, 1]);
    const card = c("hitchUp");
    s = cast(s, card, on(s, 1));
    expect(s.exhaust.map((x) => x.uid)).toContain(card.uid);
    s.enemies[0].attack = 4;
    s = turn(s);
    expect([s.heroes[0].hp, s.heroes[1].hp]).toEqual([4, 5]);
  });

  it("Share the Load spreads a wound over the hero and Adjacent Allies, and heals each 5 when upgraded", () => {
    let s = setup(["squire", "knight", "priest"]);
    s.heroes[1].hp = 1;
    // 5 missing: 1 each to the neighbors, so the Knight gets 2 back.
    expect(cast(s, "shareTheLoad", on(s, 1)).heroes.map((h) => h.hp)).toEqual([5, 3, 5]);
    expect(cast(s, "shareTheLoad+", on(s, 1)).heroes.map((h) => h.hp)).toEqual([6, 6, 6]);
  });

  it("Herd Instinct: Target Ally gains a Dawn that grows Adjacent Allies", () => {
    let s = setup(["squire", "priest", "squire"]);
    expect(cardCost(c("herdInstinct+"))).toBe(0);
    s = cast(s, "herdInstinct", on(s, 1));
    s = turn(s);
    expect(s.heroes.map((h) => h.attack)).toEqual([3, 1, 3]);
  });

  const three: Arrival[] = [
    { round: 1, enemyId: "duskmaw" },
    { round: 1, enemyId: "dummy" },
    { round: 1, enemyId: "dummy" },
  ];

  it("Shared Fate: this round, Adjacent Enemies take a share of the damage Target Enemy takes", () => {
    let s = setup(["squire"], three);
    s = cast(s, "sharedFate", enemy(s, 1));
    const before = s.enemies.map((e) => e.hp);
    s = cast(s, "javelin", enemy(s, 1));
    expect(s.enemies.map((e, i) => before[i] - e.hp)).toEqual([2, 5, 2]);
    // It lasts through the battle: the Squire's attack on the front enemy doesn't splash, but ends at cleanup.
    s = turn(s);
    expect(s.enemies[1].fate).toBeUndefined();
  });

  it("Stampede: for the rest of the fight, an enemy's Right Enemy takes a share; it's Unique", () => {
    let s = setup(["squire"], three);
    const card = c("stampede+");
    s = cast(s, card, { k: "none" });
    expect(s.exhaust.map((x) => x.uid)).toContain(card.uid);
    const before = s.enemies.map((e) => e.hp);
    s = cast(s, "javelin", enemy(s, 0));
    // Passed-on damage isn't passed on again.
    expect(s.enemies.map((e, i) => before[i] - e.hp)).toEqual([5, 2, 0]);
  });

  it("One Body: Target Ally Merges with Left Ally, taking its stats and equipment", () => {
    let s = setup(["squire", "knight"]);
    s = cast(s, "sword", on(s, 0));
    expect(validTargets(s, c("oneBody"))).toEqual([on(s, 1)]);
    s = cast(s, "oneBody", on(s, 1));
    expect(s.heroes.map((h) => h.id)).toEqual(["knight"]);
    expect([s.heroes[0].attack, s.heroes[0].maxHp, s.heroes[0].hp]).toEqual([9, 12, 12]);
    expect(s.heroes[0].equipment.map((e) => e.id)).toEqual(["sword"]);
    // The Squire's own Dawn came along, shown as gained.
    expect(s.heroes[0].abilities.some((a) => a.trigger.k === "dawn" && a.gained)).toBe(true);
    expect(s.exhaust.map((e) => e.id)).toContain("squire");
  });

  it("Double Harness: at Dusk, the wearer Merges with Left Ally, which Leaves (Memorial Bell sees it)", () => {
    let s = setup(["squire", "knight"]);
    s = cast(s, "doubleHarness", on(s, 1));
    s = cast(s, "memorialBell", on(s, 1));
    s = turn(s);
    expect(s.heroes.map((h) => h.id)).toEqual(["knight"]);
    // 3 + 2 merged + 1 from the Bell, then +1 from its own attack.
    expect(s.heroes[0].attack).toBe(7);
  });
});

describe("Ox pools", () => {
  it("each pool has 20 cards, and Yoke is Earth with Wood equipment", () => {
    for (const pool of ["healing", "thick", "ward", "yoke"])
      expect(
        ALL_CARDS.filter((d) => d.pool === pool),
        pool,
      ).toHaveLength(20);
    for (const d of ALL_CARDS.filter((d) => d.pool === "yoke")) expect(d.element).toBe(d.category === "equipment" ? "wood" : "earth");
  });

  it("card text is the sheet's, with each (base | up) pair resolved", () => {
    expect(cardText(c("leadOx"))).toBe("After this hero attacks, Left Ally attacks.");
    expect(cardText(c("oxbow+"))).toBe("Left Ally has +20 max HP.");
    expect(cardText(c("closeRanks+"))).toBe("Target Ally gains +5/+5 for each Adjacent Ally.");
    expect(cardText(c("sapPoultice"))).toBe("Give Target Ally Regrow 3.");
    expect(cardText(c("steelResolve"))).toBe("Give Target Ally Ward. If that Ward breaks this round, return this card to your hand.");
    expect(cardText(c("steelResolve+"))).toBe("Give Target Ally Ward. If that Ward breaks this round, return this card to your hand and it costs 0 this turn.");
    expect(cardText(c("reforge+"))).toBe("Target Ally gains Ward for each Ward that broke last round (at least 1, at most 3).");
    expect(cardText(c("earthshakerCharge"))).toBe("Target Ally attacks now with Heft. Exhaust");
    expect(cardText(c("earthshakerCharge+"))).toBe("Target Ally attacks now with Heft.");
    expect(cardText(c("ploughmate+"))).toBe("Dusk: split HP evenly with Adjacent Allies.");
  });
});
