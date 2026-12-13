import { cardDef } from "../data/cards";
import { MECHANIC_ELEMENT, type Mechanic } from "../data/mechanics";
import type { Ability, CardDef, CardInst, CardLevel, Effect, Element, HeroStats } from "./types";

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

function effectText(e: Effect, target: string): string {
  switch (e.k) {
    case "damage":
      return `Deal ${e.n} damage to ${target}.`;
    case "shield":
      return `${cap(target)} gets ${e.n} shield.`;
    case "buff":
      return `${cap(target)} gets ${sign(e.atk)}/${sign(e.hp)}${e.x || e.times !== undefined ? times(e.times ?? 1, e.x) : ""}.`;
    case "heal":
      return `Heal ${target} for ${e.n}.${e.overgrowth ? " Overgrowth." : ""}`;
    case "ward":
      return `${e.leftmost ? "Your leftmost hero" : cap(target)} gets Ward ${e.n}.`;
    case "chill":
      return `Chill ${e.n}.`;
    case "poison":
      return `Poison ${e.n}.`;
    case "push":
      return `Move it left ${e.n === 1 ? "one place" : `${e.n} places`}.`;
    case "echo":
      return "Copy the next card you play.";
    case "attackNow":
      return `It attacks now.`;
    case "draw":
      if (e.discount) return `Draw ${e.n}. ${e.n === 1 ? "It costs" : "They cost"} ${e.discount} less until played.`;
      return `Draw ${e.n}.`;
    case "gainAction":
      return `Gain ${e.n} action${e.n === 1 ? "" : "s"}.`;
    case "equip":
      return [e.atk ? `${sign(e.atk)} attack` : "", e.hp ? `${sign(e.hp)} HP` : ""].filter(Boolean).join(", ") + ".";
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
  }
}

const TRIGGER_WORD = { dawn: "Dawn", dawnEffect: "After each Dawn effect", onAttack: "When attacking", passive: "" };

/** An ability's rules text. `subject` is the unit that has it: "it" on a hero, "the wearer" on equipment. */
export function abilityText(a: Ability, subject = "it"): string {
  const its = subject === "it" ? "its" : `${subject}'s`;
  const who = {
    self: subject,
    selfAndAdjacent: `${subject} and adjacent allies`,
    allAllies: "all allies",
    left: `the ally to ${its} left`,
    adjacent: "adjacent allies",
    weakestEnemy: "the weakest enemy",
  }[a.scope];
  const plural = a.scope === "selfAndAdjacent" || a.scope === "allAllies" || a.scope === "adjacent";
  const gets = plural ? "get" : "gets";
  const e = a.effect;
  const what = {
    buff: () => e.k === "buff" && `${who} ${gets} ${sign(e.atk)}/${sign(e.hp)}`,
    shield: () => e.k === "shield" && `${who} ${gets} ${e.n} shield`,
    damage: () => e.k === "damage" && `deal ${e.n} damage to ${who}`,
    attack: () => e.k === "attack" && (e.fresh ? `if ${subject} hasn't attacked this turn, it attacks` : `${subject} attacks`),
    triggerDawn: () => (a.scope === "self" ? `trigger ${its} own Dawn effects` : `trigger the Dawn effects of ${who}`),
    dawnEcho: () => "your Dawn effects trigger an additional time",
    shareDamage: () => (a.scope === "left" ? "takes half of the left ally's damage" : `takes half the damage dealt to ${who}`),
  }[e.k]() as string;
  const when = a.trigger.k === "everyNCards" ? `Every ${a.trigger.n} cards played` : TRIGGER_WORD[a.trigger.k];
  const text = when ? `${when}: ${what}.` : `${cap(what)}.`;
  return a.yoke ? `Yoke: ${when ? text : what + "."}` : text;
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
    const stats = effects.filter((e) => e.k !== "grant").map((e) => effectText(e, target));
    const granted = effects.flatMap((e) => (e.k === "grant" ? [abilityText(e.ability, "the wearer")] : []));
    parts = [stats.length ? "Equip: " + stats.join(" ") : "", ...granted].filter(Boolean);
  } else {
    parts = effects.map((e) => effectText(e, target));
    // "A hero gets +2/+0." + "It attacks now." reads fine; a lone "It ..." needs its subject.
    if (parts[0]?.startsWith("It ")) parts[0] = cap(target) + parts[0].slice(2);
  }
  const kw = [def.unique && "Unique", lv.unplayable && "Unplayable", lv.temporary && "Temporary", lv.keep && "Keep", lv.exhaust && "Exhaust"].filter(Boolean).join(". ");
  return [kw && kw + ".", ...parts].filter(Boolean).join(" ");
}

/** What a card costs to play right now: its level's cost minus any discount it picked up in the fight. */
export const cardCost = (card: CardInst) => Math.max(0, level(card).cost - (card.discount ?? 0));

/** "X" for X-cost cards. `cost` overrides the level's (a discounted card). */
export const costText = (lv: CardLevel, cost = lv.cost) => (lv.unplayable ? "–" : lv.x ? "X" : String(cost));

export const cardText = (card: CardInst) => levelText(cardDef(card.id), level(card));
