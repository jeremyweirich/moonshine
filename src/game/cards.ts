import { cardDef } from "../data/cards";
import type { Ability, CardDef, CardInst, CardLevel, Effect, HeroStats } from "./types";

export function level(card: CardInst): CardLevel {
  const def = cardDef(card.id);
  return card.up && def.up ? def.up : def.base;
}

export const canUpgrade = (card: CardInst) => !card.up && !!cardDef(card.id).up;
export const isHero = (card: CardInst) => cardDef(card.id).category === "hero";
export const isEquipment = (card: CardInst) => cardDef(card.id).category === "equipment";

export function cardName(card: CardInst): string {
  const def = cardDef(card.id);
  // Heroes are promoted, not upgraded; the starter is always promoted, so only mark recruits.
  return card.up && def.up && def.rarity !== "starter" ? `${def.name}+` : def.name;
}

const sign = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

function effectText(e: Effect, target: string): string {
  switch (e.k) {
    case "damage":
      return `Deal ${e.n} damage to ${target}.`;
    case "shield":
      return `${cap(target)} gets ${e.n} shield.`;
    case "buff":
      return `${cap(target)} gets ${sign(e.atk)}/${sign(e.hp)}.`;
    case "attackNow":
      return `It attacks now.`;
    case "draw":
      return `Draw ${e.n}.`;
    case "gainAction":
      return `Gain ${e.n} action${e.n === 1 ? "" : "s"}.`;
    case "equip":
      return [e.atk ? `${sign(e.atk)} attack` : "", e.hp ? `${sign(e.hp)} HP` : ""].filter(Boolean).join(", ") + ".";
  }
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function abilityText(a: Ability): string {
  const who = { self: "it", selfAndAdjacent: "it and adjacent allies", allAllies: "all allies" }[a.scope];
  const what = a.effect.k === "buff" ? `${who} ${a.scope === "allAllies" ? "get" : "gets"} ${sign(a.effect.atk)}/${sign(a.effect.hp)}` : `${who} gets ${a.effect.n} shield`;
  const when = a.trigger.k === "growth" ? "Growth" : a.trigger.k === "onAttack" ? "When attacking" : `Every ${a.trigger.n} cards played`;
  return `${when}: ${what}.`;
}

export function heroText(h: HeroStats): string {
  return (h.abilities ?? []).map(abilityText).join(" ");
}

/** Short rules text for a card level. */
export function levelText(def: CardDef, lv: CardLevel): string {
  if (lv.hero) return heroText(lv.hero);
  const target = { none: "", enemy: "an enemy", ally: "a hero", any: "a unit" }[lv.target ?? "none"];
  let parts = (lv.effects ?? []).map((e) => effectText(e, target));
  // "A hero gets +2/+0." + "It attacks now." reads fine; a lone "It attacks now." needs its subject.
  if (parts[0] === "It attacks now.") parts[0] = `${cap(target)} attacks now.`;
  if (def.category === "equipment") parts = ["Equip: " + parts.join(" ")];
  const kw = [lv.unplayable && "Unplayable", lv.temporary && "Temporary", lv.exhaust && "Exhaust"].filter(Boolean).join(". ");
  return [kw && kw + ".", ...parts].filter(Boolean).join(" ");
}

export const cardText = (card: CardInst) => levelText(cardDef(card.id), level(card));
