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
  it("Sprouting Calf grows when healed while hurt; Thornheart Druid hits every enemy", () => {
    let s = setup(["sproutingCalf", "thornheartDruid"]);
    s.heroes[0].hp = 5;
    s = cast(s, "poultice", on(s, 0));
    expect(hp(s, 0)).toEqual([11, 11]);
    expect(s.heroes[0].attack).toBe(3);
    // At full HP: Overgrowth turns all 5 into max HP, but it wasn't hurt, so no +1/+1.
    s = cast(s, "poultice", on(s, 0));
    expect(hp(s, 0)).toEqual([11, 16]);
    expect(s.heroes[0].attack).toBe(3);
    const before = s.enemies[0].hp;
    s.heroes[1].hp = 1;
    s = cast(s, "mend", on(s, 1));
    expect(s.enemies[0].hp).toBe(before - 5);
  });

  it("Willow Nurse heals the ally to her left when an ally is healed; Herbalist buffs whoever was healed", () => {
    let s = setup(["knight", "willowNurse", "herbalist"]);
    s.heroes[0].hp = 1;
    s.heroes[2].hp = 1;
    s = cast(s, "poultice", on(s, 2));
    // Herbalist healed (+1/+1), Willow heals the Knight for 1 (+1/+1 from Herbalist), and Willow's heal doesn't set her off again.
    expect([s.heroes[0].attack, s.heroes[0].hp]).toEqual([4, 3]);
    expect([s.heroes[2].attack, s.heroes[2].hp, s.heroes[2].maxHp]).toEqual([6, 6, 7]);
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

  it("Heft attacks deal max HP; Ramming Horns adds a share of it; Tower Pavise deals Shield", () => {
    let s = setup(["boulderBull"]);
    let before = s.enemies[0].hp;
    s = turn(s);
    expect(s.enemies[0].hp).toBe(before - 10);

    s = setup(["squire"]);
    before = s.enemies[0].hp;
    s = cast(s, "earthshakerCharge", on(s, 0));
    expect(s.enemies[0].hp).toBe(before - 6);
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
  it("Nurse Cow shares healing with the ally to its right", () => {
    let s = setup(["nurseCow", "squire"]);
    s.heroes[0].hp = 1;
    s.heroes[1].hp = 1;
    s = cast(s, "poultice", on(s, 0));
    expect([s.heroes[0].hp, s.heroes[1].hp]).toEqual([6, 6]);
  });

  it("Twin Calf copies actions played on it onto the ally to its right", () => {
    let s = setup(["twinCalf", "squire"]);
    s = cast(s, "heartyMeal", on(s, 0));
    expect([s.heroes[0].maxHp, s.heroes[1].maxHp]).toEqual([11, 12]);
  });

  it("Ploughmate adds attack; Lead Rope grows the ally to the right at Dawn; Starbound Yoke borrows its neighbors' Yoke abilities", () => {
    let s = setup(["ploughmate"]);
    expect(power(s.heroes[0], s)).toBe(5);
    s = setup(["squire", "ploughmate"]);
    expect(power(s.heroes[1], s)).toBe(8);
    expect(view(s).heroes[1].strike).toBe(8);

    s = setup(["squire", "squire", "squire"]);
    s = cast(s, "leadRope+", on(s, 0));
    s = cast(s, "starboundYoke", on(s, 1));
    s = turn(s);
    // The middle Squire gets +2 from Lead Rope, and with Starbound Yoke it has Lead Rope's Yoke too, pointing at its own right.
    expect(s.heroes.map((h) => h.attack)).toEqual([2, 4, 4]);
  });

  it("Lead Ox: after it attacks, the ally to its left attacks again", () => {
    let s = setup(["squire", "leadOx"]);
    const before = s.enemies[0].hp;
    s = turn(s);
    expect(s.enemies[0].hp).toBe(before - 2 - 5 - 2);
  });

  it("Oxbow passes half its Shield to the left; Drover's Goad buffs the ally to the right", () => {
    let s = setup(["squire", "squire"]);
    s = cast(s, "oxbow", on(s, 1));
    s = cast(s, "snort", on(s, 1));
    expect([s.heroes[0].shield, s.heroes[1].shield]).toEqual([2, 5]);
    s = cast(s, "droversGoad", on(s, 0));
    s = turn(s);
    expect(s.heroes[1].attack).toBe(3);
  });

  it("Memorial Bell: when the ally to its left dies, the wearer takes half its stats", () => {
    let s = setup(["squire", "priest"]);
    s = cast(s, "memorialBell", on(s, 1));
    s.enemies[0].attack = 50;
    s = turn(s);
    expect(s.heroes.map((h) => h.id)).toEqual(["priest"]);
    expect([s.heroes[0].attack, s.heroes[0].maxHp]).toEqual([2, 9]);
  });

  it("Furrow Plough hits the second enemy when the ally to its left attacks", () => {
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
    expect(s.heroes.map((h) => h.attack)).toEqual([4, 5, 2]);
    s = cast(s, "teamPull", on(s, 1));
    expect(s.heroes.map((h) => h.shield)).toEqual([4, 4, 0]);
    s = cast(s, "closeRanks", on(s, 1));
    expect(s.heroes[1].attack).toBe(9);
    expect(validTargets(s, c("borrowedStrength")).length).toBe(2);
    s = cast(s, "borrowedStrength+", on(s, 2));
    expect(s.heroes[2].attack).toBe(11);
  });

  it("Hitch Up shares the left ally's damage; Change Places swaps two heroes", () => {
    let s = setup(["squire", "knight"]);
    expect(validTargets(s, c("changePlaces"))).toEqual([on(s, 1)]);
    s = cast(s, "hitchUp", on(s, 1));
    s.enemies[0].attack = 4;
    s = turn(s);
    expect([s.heroes[0].hp, s.heroes[1].hp]).toEqual([4, 5]);
    s = cast(s, "changePlaces", on(s, 1));
    expect(s.heroes.map((h) => h.id)).toEqual(["knight", "squire"]);
  });

  it("Share the Load spreads a wound over the hero and its neighbors", () => {
    let s = setup(["squire", "knight", "priest"]);
    s.heroes[1].hp = 1;
    s = cast(s, "shareTheLoad+", on(s, 1));
    // 5 missing: 1 each to the neighbors, so the Knight gets 2 back; then everyone heals 2.
    expect(s.heroes.map((h) => h.hp)).toEqual([6, 5, 6]);
  });

  it("Great Harness spreads card buffs to neighbors; Field of Plenty counts Yoke abilities", () => {
    let s = setup(["squire", "knight", "priest"]);
    s = cast(s, "greatHarness");
    s = cast(s, "heartyMeal", on(s, 1));
    expect(s.heroes.map((h) => h.maxHp)).toEqual([12, 12, 12]);

    s = setup(["nurseCow", "twinCalf"]);
    s = cast(s, "fieldOfPlenty");
    expect(s.heroes.map((h) => h.attack)).toEqual([4, 7]);
  });

  it("One Body absorbs the ally to the right, equipment and all", () => {
    let s = setup(["squire", "knight"]);
    s = cast(s, "sword", on(s, 1));
    expect(validTargets(s, c("oneBody"))).toEqual([on(s, 0)]);
    s = cast(s, "oneBody", on(s, 0));
    expect(s.heroes.map((h) => h.id)).toEqual(["squire"]);
    expect([s.heroes[0].attack, s.heroes[0].maxHp, s.heroes[0].hp]).toEqual([9, 12, 12]);
    expect(s.heroes[0].equipment.map((e) => e.id)).toEqual(["sword"]);
    expect(s.exhaust.map((e) => e.id)).toContain("knight");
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

  it("text reads from the effects", () => {
    expect(cardText(c("leadOx"))).toBe("Yoke: after attacking, the ally to its left attacks.");
    expect(cardText(c("brassSentry+"))).toBe("When attacking: it gets Ward 2.");
    expect(cardText(c("leadRope"))).toBe("Yoke: at Dawn, the ally to the wearer's right gets +1/+0.");
    expect(cardText(c("sapPoultice"))).toBe("A hero gets Regrow 3.");
    expect(cardText(c("steelResolve+"))).toBe("A hero gets Ward 1. If that Ward breaks this round, return this card to your hand (it costs 0).");
  });
});
