import { cardDef } from "../data/cards";
import { MECHANIC_ELEMENT, type Mechanic } from "../data/mechanics";
import type { Ability, CardDef, CardInst, CardLevel, Effect, Element, HeroStats, Spread, Trigger } from "./types";

export function level(card: CardInst): CardLevel {
  const def = cardDef(card.id);
  return card.up && def.up ? def.up : def.base;
}

/** The card's element: its own, else its elemental pool's, else none (colorless). */
export const cardElement = (def: CardDef): Element | undefined => def.element ?? MECHANIC_ELEMENT[def.pool as Mechanic];

export const canUpgrade = (card: CardInst) => !card.up && !!cardDef(card.id).up;
export const isHero = (card: CardInst) => cardDef(card.id).category === "hero";
export const isEquipment = (card: CardInst) => cardDef(card.id).category === "equipment";

export function cardName(card: CardInst): string {
  const def = cardDef(card.id);
  // Heroes are promoted, not upgraded; the starter is always promoted, so only mark recruits.
  return card.up && def.up && def.rarity !== "starter" ? `${def.name}+` : def.name;
}

const sign = (n: number) => (n >= 0 ? `+${n}` : `${n}`);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const times = (n: number, x?: boolean) => (x ? (n ? ` X+${n} times` : " X times") : n === 1 ? "" : ` ${n} times`);
const count = (n: number) => (n === 1 ? "" : n === 2 ? " twice" : n === 3 ? " three times" : ` ${n} times`);
/** 50 → "half", 100 → "all", else "N%". */
const share = (pct: number) => (pct === 50 ? "half" : pct === 100 ? "all" : `${pct}%`);

/** Who an effect with `to` lands on, and whether that's more than one hero. */
function spreadWho(target: string, to?: Spread): [string, boolean] {
  switch (to) {
    case "all":
      return ["all allies", true];
    case "adjacent":
      return ["the allies next to it", true];
    case "withRight":
      return [`${target} and the ally to its right`, true];
    case "withLeft":
      return [`${target} and the ally to its left`, true];
    default:
      return [target, false];
  }
}

function effectText(e: Effect, target: string): string {
  switch (e.k) {
    case "damage":
      return `Deal ${e.n} damage to ${target}.${e.ifWard ? ` If any ally has Ward, deal ${e.ifWard} more.` : ""}`;
    case "shield": {
      const [who, many] = spreadWho(target, e.to);
      return `${cap(who)} ${many ? "get" : "gets"} ${e.n} shield.`;
    }
    case "buff": {
      const [who, many] = spreadWho(target, e.to);
      return `${cap(who)} ${many ? "get" : "gets"} ${sign(e.atk)}/${sign(e.hp)}${e.x || e.times !== undefined ? times(e.times ?? 1, e.x) : ""}.`;
    }
    case "heal": {
      const [who] = spreadWho(target, e.to);
      const again = e.perHealing ? " Repeat once for each other Healing card you played this turn." : "";
      return `Heal ${who} for ${e.n}.${e.overgrowth ? " Overgrowth." : ""}${again}`;
    }
    case "ward": {
      const [who, many] = spreadWho(e.leftmost ? "your leftmost hero" : target, e.to);
      return `${cap(who)} ${many ? "get" : "gets"} Ward ${e.n}.`;
    }
    case "chill":
      return `Chill ${e.n}.`;
    case "poison":
      return `Poison ${e.n}.`;
    case "push":
      return `Move it left ${e.n === 1 ? "one place" : `${e.n} places`}.`;
    case "echo":
      return "Copy the next card you play.";
    case "attackNow":
      return `It attacks${count(e.times ?? 1)} now${e.heft ? " with Heft (dealing its max HP)" : ""}.`;
    case "draw":
      if (e.discount) return `Draw ${e.n}. ${e.n === 1 ? "It costs" : "They cost"} ${e.discount} less until played.`;
      return `Draw ${e.n}.`;
    case "gainAction":
      return `Gain ${e.n} action${e.n === 1 ? "" : "s"}.`;
    case "starlight":
      return `Starlight ${e.n}.`;
    case "equip":
      return [e.hp ? `${sign(e.hp)} max HP` : "", e.atk ? `${sign(e.atk)} attack` : ""].filter(Boolean).join(", ") + ".";
    case "grant":
      return `It gains “${abilityText(e.ability)}”`;
    case "flurry":
      return `${cap(target)} gets Flurry (attacks twice).`;
    case "triggerDawn":
      return `Trigger ${e.all ? "every hero's" : `${target}'s`} Dawn effects${times(e.times, e.x)}.`;
    case "afterDawn":
      return e.then.k === "draw" ? `After ${e.n} more Dawn effects, draw ${e.then.n}.` : `${cap(target)} attacks after ${e.n} more Dawn effects.`;
    case "damagePerDawn":
      return `Deal ${e.n} damage to ${target} for each Dawn effect this turn.`;
    case "duskDawn":
      return "For the rest of the fight, Dawn effects also trigger at Dusk.";
    case "regrow": {
      const [who, many] = spreadWho(target, e.to);
      return `${cap(who)} ${many ? "get" : "gets"} Regrow ${e.n}.`;
    }
    case "regrowOvergrowth":
      return "For the rest of the fight, Regrow healing has Overgrowth.";
    case "damageAll":
      return `Deal ${e.n} damage to every hero and enemy.`;
    case "healToDamage":
      return `Fully heal the ally missing the most HP. Deal the amount healed to ${target}.`;
    case "maxHpHit":
      return `Deal damage to the leftmost enemy equal to ${e.pct}% of ${target}'s max HP.`;
    case "shieldIfBig":
      return `If it has ${e.min} or more max HP, it also gets ${e.n} shield.`;
    case "exhaustForMore":
      return "You may exhaust a card from your hand to do it again.";
    case "gainedHit":
      return `Deal damage to ${target} equal to ${e.pct === 100 ? "the" : `${e.pct}% of the`} max HP your heroes gained this turn.`;
    case "doubleMaxHp":
      return `Double ${target}'s max HP.`;
    case "massHit":
      return `Deal damage to ${target} equal to ${e.pct}% of your heroes' max HP added up.`;
    case "skipAttack":
      return "It doesn't attack this round.";
    case "breakWard":
      return `Break ${target}'s Ward.`;
    case "reforge":
      return `${cap(target)} gets Ward for each of your Wards that broke last round (at least 1, at most ${e.max}).`;
    case "returnIfBroken":
      return `If that Ward breaks this round, return this card to your hand${e.free ? " (it costs 0)" : ""}.`;
    case "watchful":
      return `For the rest of the fight, the first time each round an ally's Ward breaks, draw a card next turn${e.shield ? ` and that ally gets ${e.shield} shield` : ""}.`;
    case "unyielding":
      return `This round ${target}'s Ward negates every hit without breaking.`;
    case "swapLeft":
      return "It swaps places with the ally to its left.";
    case "perNeighbor":
      return `It gets ${sign(e.atk)}/${sign(e.hp)} for each ally next to it.`;
    case "shareLoad":
      return `Spread ${target}'s missing HP evenly over it and the allies next to it.${e.heal ? ` Then heal each of them for ${e.heal}.` : ""}`;
    case "borrowAttack":
      return `It gains ${share(e.pct)} of the attack of the ally to its left.`;
    case "harness":
      return "For the rest of the fight, buffs a hero gets from cards also go to the allies next to it.";
    case "perYoke":
      return `All allies get ${sign(e.atk)}/${sign(e.hp)} for each Yoke ability on your heroes and their equipment.`;
    case "absorbRight":
      return "It absorbs the ally to its right: its attack, max HP and equipment. That hero goes to exhaust.";
  }
}

/** The words before an ability's colon. `its` is the holder's possessive ("its", "the wearer's"). */
function triggerWords(t: Trigger, subject: string, its: string): string {
  switch (t.k) {
    case "dawn":
      return "Dawn";
    case "dawnEffect":
      return "After each Dawn effect";
    case "onAttack":
      return "When attacking";
    case "everyNCards":
      return `Every ${t.n === 1 ? "card" : `${t.n} cards`} played`;
    case "passive":
      return "";
    case "healed":
      return t.hurt ? `When ${subject} is healed while hurt` : `When ${subject} is healed`;
    case "allyHealed":
      return "When an ally is healed";
    case "enter":
      return "When played";
    case "wardBreak":
      return `When ${its} Ward breaks`;
    case "allyWardBreak":
      return "When an ally's Ward breaks";
    case "gainMaxHp":
      return `Whenever ${subject} gains max HP`;
    case "gainShield":
      return `When ${subject} gains shield`;
    case "afterAttack":
      return "After attacking";
    case "leftAttacks":
      return `When the ally to ${its} left attacks`;
    case "leftLeaves":
      return `When the ally to ${its} left dies or is replaced`;
    case "cleanup":
      return "At the end of the round";
  }
}

/** An ability's rules text. `subject` is the unit that has it: "it" on a hero, "the wearer" on equipment. */
export function abilityText(a: Ability, subject = "it"): string {
  const its = subject === "it" ? "its" : `${subject}'s`;
  const who = {
    self: subject,
    selfAndAdjacent: `${subject} and adjacent allies`,
    allAllies: "all allies",
    left: `the ally to ${its} left`,
    right: `the ally to ${its} right`,
    adjacent: "adjacent allies",
    it: "that ally",
    weakestEnemy: "the weakest enemy",
    allEnemies: "all enemies",
    frontEnemy: "the leftmost enemy",
    secondEnemy: "the second enemy",
    attacker: "the attacker",
  }[a.scope];
  const plural = a.scope === "selfAndAdjacent" || a.scope === "allAllies" || a.scope === "adjacent" || a.scope === "allEnemies";
  const gets = plural ? "get" : "gets";
  const amountWord =
    { healed: "the amount healed", wardBreak: "the damage it negated", allyWardBreak: "the damage it negated" }[a.trigger.k as string] ?? "that";
  const e = a.effect;
  // Regrow and Brass Sentry's Ward read as keywords.
  if (e.k === "heal" && e.regrow) return `Regrow ${e.n}.`;
  if (a.trigger.k === "enter" && e.k === "ward" && a.scope === "self") return `Enters with Ward ${e.n}.`;
  let what: string;
  switch (e.k) {
    case "buff":
      what = `${who} ${gets} ${sign(e.atk)}/${sign(e.hp)}`;
      break;
    case "shield":
      what =
        e.pct !== undefined
          ? `${who} ${gets} ${e.pct === 100 ? "as much" : e.pct === 50 ? "half as much" : `${e.pct}% as much`} shield`
          : `${who} ${gets} ${e.n} shield`;
      break;
    case "damage":
      what =
        e.pct === undefined
          ? `deal ${e.n} damage to ${who}`
          : `deal damage to ${who} equal to ${e.pct}% of ${e.of === "attack" ? `${its} attack` : amountWord}`;
      break;
    case "attack": {
      const attacker = a.scope === "self" ? subject : who;
      what = e.fresh ? `if ${attacker} hasn't attacked this turn, it attacks` : `${attacker} attacks${count(e.times ?? 1)}`;
      break;
    }
    case "triggerDawn":
      what = a.scope === "self" ? `trigger ${its} own Dawn effects` : `trigger the Dawn effects of ${who}`;
      break;
    case "heal":
      what = `heal ${who} for ${e.n}`;
      break;
    case "ward":
      what = `${e.everyOther ? "every other round, " : ""}${who} ${gets} Ward ${e.n}${e.ifNone ? (plural ? " if they have none" : " if it has none") : ""}`;
      break;
    case "attackFromAmount":
      what = `${subject} also gains ${e.pct === 100 ? "that much" : `${share(e.pct)} that much`} attack`;
      break;
    case "growAndHurt":
      what = `${subject} gains ${e.hp} max HP and takes ${e.dmg} damage`;
      break;
    case "inherit":
      what = `${subject} gains ${share(e.pct)} of its attack and max HP`;
      break;
    case "shieldToMaxHp":
      what = `${subject} gains max HP equal to ${e.pct}% of its unspent shield`;
      break;
    case "dawnEcho":
      what = "your Dawn effects trigger an additional time";
      break;
    case "shareDamage":
      what = a.scope === "left" ? "takes half of the left ally's damage" : `takes half the damage dealt to ${who}`;
      break;
    case "shareHealing":
      what = `when ${subject} is healed, ${who} is healed as much`;
      break;
    case "twin":
      what = `action cards played on ${subject} are copied on ${who}`;
      break;
    case "heft":
      what = `${subject === "it" ? "Heft" : `${subject} has Heft`}: its attacks deal its max HP instead of its attack`;
      break;
    case "shieldStrike":
      what = `${its} attacks deal its shield instead of its attack`;
      break;
    case "maxHpBonus":
      what = `${its} attacks deal ${e.pct}% of its max HP more`;
      break;
    case "wardPower":
      what = `while ${subject} has Ward, its attacks deal +${e.pct}% damage`;
      break;
    case "wardMin":
      what = `${its} Ward ignores hits under ${e.n} damage`;
      break;
    case "overgrowAll":
      what = `all healing ${subject} receives has Overgrowth`;
      break;
    case "aura":
      what = `${who} has +${e.n} attack${e.whileLeft ? ` while the ally to ${its} left is alive` : ""}`;
      break;
    case "maxHpMult":
      what = `whenever an ally gains max HP, it gains ${e.pct}% more`;
      break;
    case "cardMaxHp":
      what = `whenever ${subject} gains max HP from a card, it gains ${e.n} more`;
      break;
    case "starbound":
      what = `${subject} has every Yoke ability of the allies next to it`;
      break;
  }
  const when = triggerWords(a.trigger, subject, its);
  const text = when ? `${when}: ${what}.` : `${cap(what)}.`;
  // "Yoke: after attacking, …" rather than two colons.
  const lead = a.trigger.k === "dawn" ? "at Dawn" : `${when.charAt(0).toLowerCase()}${when.slice(1)}`;
  return a.yoke ? `Yoke: ${when ? `${lead}, ${what}` : what}.` : text;
}

/** A short label for a gained ability, for the floating text. */
export const abilityName = (a: Ability) => (a.trigger.k === "dawn" ? "Dawn" : a.trigger.k === "dawnEffect" ? "Dawn effect" : "Ability");

export function heroText(h: HeroStats): string {
  return (h.abilities ?? []).map((a) => abilityText(a)).join(" ");
}

/** Short rules text for a card level. */
export function levelText(def: CardDef, lv: CardLevel): string {
  if (lv.hero) return heroText(lv.hero);
  const target = { none: "", enemy: "an enemy", ally: "a hero", any: "a unit" }[lv.target ?? "none"];
  const effects = lv.effects ?? [];
  let parts: string[];
  if (def.category === "equipment") {
    // Gear that gives its wearer an ability reads as the ability; stat gear reads "Equip: +4 attack."
    const stats = effects.filter((e) => e.k !== "grant" && e.k !== "ward").map((e) => effectText(e, target));
    const attached = effects.flatMap((e) => (e.k === "ward" ? [`When attached, the wearer gets Ward ${e.n}.`] : []));
    const granted = effects.flatMap((e) => (e.k === "grant" ? [abilityText(e.ability, "the wearer")] : []));
    parts = [stats.length ? "Equip: " + stats.join(" ") : "", ...attached, ...granted].filter(Boolean);
  } else {
    parts = effects.map((e) => effectText(e, target));
    // "A hero gets +2/+0." + "It attacks now." reads fine; a lone "It ..." needs its subject.
    if (parts[0]?.startsWith("It ")) parts[0] = cap(target) + parts[0].slice(2);
  }
  const kw = [def.unique && "Unique", lv.unplayable && "Unplayable", lv.temporary && "Temporary", lv.keep && "Keep", lv.exhaust && "Exhaust"]
    .filter(Boolean)
    .join(". ");
  return [kw && kw + ".", ...parts].filter(Boolean).join(" ");
}

/** What a card costs to play right now: its level's cost minus any discount it picked up in the fight. */
export const cardCost = (card: CardInst) => Math.max(0, level(card).cost - (card.discount ?? 0));

/** "X" for X-cost cards. `cost` overrides the level's (a discounted card). */
export const costText = (lv: CardLevel, cost = lv.cost) => (lv.unplayable ? "–" : lv.x ? "X" : String(cost));

export const cardText = (card: CardInst) => levelText(cardDef(card.id), level(card));

const CATEGORY_ORDER: Record<string, number> = { hero: 0, equipment: 1, standard: 3, nightmare: 4 };
const RARITY_ORDER: Record<string, number> = { rare: 0, uncommon: 1, common: 2, starter: 3 };

/**
 * The deck in the order it's shown: heroes, worn equipment, other equipment, actions, nightmares; within each,
 * rare to common, then costliest first (X cost counts as the costliest), then by name.
 */
export function sortDeck(cards: CardInst[]): CardInst[] {
  const key = (c: CardInst) => {
    const def = cardDef(c.id);
    const lv = level(c);
    return [CATEGORY_ORDER[def.category] + (def.category === "equipment" && c.on === undefined ? 1 : 0), RARITY_ORDER[def.rarity], -(lv.x ? 99 : lv.cost)];
  };
  return [...cards].sort((a, b) => {
    const ka = key(a);
    const kb = key(b);
    for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] - kb[i];
    return cardName(a).localeCompare(cardName(b));
  });
}

/** Reminder text for the keywords a card's text uses, shown in the card details. */
const KEYWORDS: [string, string][] = [
  ["Starlight", "You recover that much HP, up to your max. It heals you, never a hero."],
  ["Ward", "Negates the next hit completely, then loses a stack. Lasts until it breaks."],
  ["Shield", "Absorbs damage point for point. Gone at the end of the round."],
  ["Overgrowth", "Healing past max HP raises max HP instead."],
  ["Regrow", "Heals the hero that much at each Dawn this fight."],
  ["Dawn", "Triggers at the start of each of your turns."],
  ["Yoke", "An ability that names a neighbor."],
  ["Heft", "Attacks deal its max HP instead of its attack."],
  ["Flurry", "Attacks twice each round."],
  ["Chill", "Attacks deal that much less. Halves at the end of the round."],
  ["Poison", "Loses that much HP after the enemy phase, then Poison drops by 1."],
  ["Exhaust", "Out until the end of the fight."],
  ["Temporary", "Exhausted instead of discarded at the end of the turn."],
  ["Unplayable", "Can't be played."],
];

export function keywordsIn(text: string): [string, string][] {
  return KEYWORDS.filter(([word]) => new RegExp(`\\b${word}\\b`, "i").test(text));
}
