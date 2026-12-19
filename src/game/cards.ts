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
      return `${cap(target)} gains Flurry${e.n === 1 ? "" : ` ${e.n}`}.`;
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
    case "perNeighbor":
      return `It gets ${sign(e.atk)}/${sign(e.hp)} for each ally next to it.`;
    case "shareLoad":
      return `Spread ${target}'s missing HP evenly over it and the allies next to it.${e.heal ? ` Then heal each of them for ${e.heal}.` : ""}`;
    case "borrowAttack":
      return `It gains ${share(e.pct)} of the attack of the ally to its left.`;
    case "mergeLeft":
      return `${cap(target)} Merges with Left Ally.`;
    case "sharedFate":
      return `This turn, when ${target} takes damage, Adjacent Enemies take ${e.pct}% as much.`;
    case "stampede":
      return `For the rest of the fight, when an enemy takes damage, its Right Enemy takes ${e.pct}% as much.`;
  }
}

/** The words before an ability's colon, in the card sheet's wording. */
function triggerWords(t: Trigger): string {
  switch (t.k) {
    case "dawn":
      return "Dawn";
    case "dusk":
      return "Dusk";
    case "dawnEffect":
      return "Each Dawn trigger";
    case "onAttack":
      return "When this hero attacks";
    case "everyNCards":
      return `Cards ${t.n}`;
    case "passive":
      return "";
    case "healed":
      return "When healed";
    case "recover":
      return "Recover";
    case "allyHealed":
      return "When an ally is healed";
    case "enter":
      return "When played";
    case "wardBreak":
      return "When this hero's Ward breaks";
    case "allyWardBreak":
      return "When an ally's Ward breaks";
    case "gainMaxHp":
      return "Whenever this gains max HP";
    case "gainShield":
      return "When this hero gains Shield";
    case "afterAttack":
      return "After this hero attacks";
    case "leftAttacks":
      return "When Left Ally attacks";
    case "leftLeaves":
      return "When Left Ally Leaves";
    case "cleanup":
      return "At cleanup";
  }
}

/**
 * An ability's rules text, for abilities shown on their own (a hero's details, gained abilities). Cards show the sheet's
 * text instead; an ability given by a card that quotes it (Hitch Up, Herd Instinct) carries that quote as `text`.
 */
export function abilityText(a: Ability): string {
  if (a.text) return a.text;
  const who = {
    self: "this hero",
    selfAndLeft: "this hero and Left Ally",
    selfAndAdjacent: "this hero and Adjacent Allies",
    allAllies: "all allies",
    left: "Left Ally",
    right: "Right Ally",
    adjacent: "Adjacent Allies",
    it: "that ally",
    weakestEnemy: "the weakest enemy",
    allEnemies: "all enemies",
    frontEnemy: "the leftmost enemy",
    secondEnemy: "the second enemy",
    attacker: "the attacker",
  }[a.scope];
  const plural = ["selfAndLeft", "selfAndAdjacent", "allAllies", "adjacent", "allEnemies"].includes(a.scope);
  const gains = a.scope === "self" ? "gain" : plural ? `${who} gain` : `${who} gains`;
  const amountWord = { healed: "the amount healed", recover: "the HP recovered", wardBreak: "the negated damage", allyWardBreak: "the negated damage" }[a.trigger.k as string] ?? "that";
  const e = a.effect;
  if (e.k === "heal" && e.regrow) return `Regrow ${e.n}.`;
  let what: string;
  switch (e.k) {
    case "buff":
      what = e.hp ? `${gains} ${sign(e.atk)}/${sign(e.hp)}` : `${gains} ${sign(e.atk)} attack`;
      break;
    case "shield":
      what =
        e.pct !== undefined
          ? `${gains} ${e.pct === 100 ? "as much" : e.pct === 50 ? "half as much" : `${e.pct}% as much`} Shield`
          : `${gains} ${e.n} Shield`;
      break;
    case "damage":
      what =
        e.pct === undefined
          ? `deal ${e.n} damage to ${who}`
          : `deal ${e.pct}% of ${e.of === "attack" ? "this hero's attack" : amountWord} to ${who}`;
      break;
    case "attack": {
      const attacker = a.scope === "self" ? "it" : who;
      what = e.fresh ? "if you have not attacked this turn, attack" : `${attacker} attacks${count(e.times ?? 1)}`;
      break;
    }
    case "triggerDawn":
      what = a.scope === "self" ? "trigger your own Dawn effects" : `trigger ${who}'s Dawn effects`;
      break;
    case "heal":
      what = a.scope === "self" ? `heal ${e.n}` : `heal ${who} for ${e.n}`;
      break;
    case "ward":
      what = `${e.everyOther ? "every other turn, " : ""}${a.scope === "self" ? "gain" : `give ${who}`} Ward${e.n > 1 ? ` ${e.n}` : ""}${e.ifNone ? (plural ? " if they have none" : " if it has none") : ""}`;
      break;
    case "attackFromAmount":
      what = `it also gains ${share(e.pct)} that much attack`;
      break;
    case "growAndHurt":
      what = `gain ${e.hp} max HP and take ${e.dmg} damage`;
      break;
    case "inherit":
      what = `gain ${share(e.pct)} its attack and max HP`;
      break;
    case "shieldToMaxHp":
      what = `this hero gains max HP equal to ${e.pct}% of its unspent Shield`;
      break;
    case "splitHp":
      what = `split HP evenly with ${who}`;
      break;
    case "merge":
      what = `Merge with ${who}`;
      break;
    case "permanentHp":
      what = `permanently gain ${e.n} max HP`;
      break;
    case "dawnEcho":
      what = "your Dawn effects trigger an additional time";
      break;
    case "shareDamage":
      what = `shares damage with ${who}`;
      break;
    case "twin":
      what = `Actions that target this hero are copied to ${who}`;
      break;
    case "heft":
      what = "this hero has Heft";
      break;
    case "maxHpStrike":
      what = "deals damage equal to max HP when attacking";
      break;
    case "shieldStrike":
      what = "when attacking: deal damage equal to this hero's Shield instead of its attack";
      break;
    case "maxHpBonus":
      what = `when attacking: deal bonus damage equal to ${e.pct}% of this hero's max HP`;
      break;
    case "wardPower":
      what = `while this hero has Ward, its attacks deal +${e.pct}% damage`;
      break;
    case "wardMin":
      what = `this hero's Ward ignores hits under ${e.n} damage`;
      break;
    case "overgrowAll":
      what = "all healing received has Overgrowth";
      break;
    case "aura":
      what = [e.atk ? `${who} has ${sign(e.atk)} attack` : "", e.hp ? `${who} has ${sign(e.hp)} max HP` : ""].filter(Boolean).join(". ");
      break;
    case "maxHpMult":
      what = `whenever an ally gains max HP, it gains ${e.pct}% more`;
      break;
    case "cardMaxHp":
      what = `whenever this hero gains max HP from a card, it gains ${e.n} more`;
      break;
  }
  const when = triggerWords(a.trigger);
  return when ? `${when}: ${what}.` : `${cap(what)}.`;
}
/** A short label for a gained ability, for the floating text. */
export const abilityName = (a: Ability) => (a.trigger.k === "dawn" ? "Dawn" : a.trigger.k === "dawnEffect" ? "Dawn effect" : "Ability");

export function heroText(h: HeroStats): string {
  return (h.abilities ?? []).map((a) => abilityText(a)).join(" ");
}

/**
 * The sheet's text for one level: each "(base | up)" pair becomes one side, and a side that is "-" or empty becomes
 * nothing. Nothing else is reworded; only the spaces a dropped side leaves behind are tidied.
 */
export function sheetText(text: string, up: boolean): string {
  return text
    .replace(/\(([^()|]*)\|([^()|]*)\)/g, (_, a: string, b: string) => {
      const side = (up ? b : a).trim();
      return side === "-" ? "" : side;
    })
    .split("\n")
    .map((line) => line.replace(/[ \t]{2,}/g, " ").replace(/ +([.,])/g, "$1").trim())
    .join("\n");
}

/** Rules text for a card level: the sheet's words if the card has them, else generated from the effects. */
export function levelText(def: CardDef, lv: CardLevel): string {
  if (def.text) return sheetText(def.text, lv === def.up && lv !== def.base);
  if (lv.hero) return heroText(lv.hero);
  const target = { none: "", enemy: "an enemy", ally: "a hero", any: "a unit" }[lv.target ?? "none"];
  const effects = lv.effects ?? [];
  let parts: string[];
  if (def.category === "equipment") {
    // Gear that gives its wearer an ability reads as the ability; stat gear reads "Equip: +4 attack."
    const stats = effects.filter((e) => e.k !== "grant" && e.k !== "ward").map((e) => effectText(e, target));
    const attached = effects.flatMap((e) => (e.k === "ward" ? [`When attached, the wearer gets Ward ${e.n}.`] : []));
    const granted = effects.flatMap((e) => (e.k === "grant" ? [abilityText(e.ability)] : []));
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

/**
 * Reminder text for the keywords a card's text uses, shown in the card details. Rules come from the sheet's Keywords tab
 * word for word; the rest (Starlight, Chill, Poison, Keep, X) from docs/. `match` overrides the plain word search.
 */
const KEYWORDS: { word: string; rule: string; match?: RegExp }[] = [
  { word: "Left Ally / Right Ally", match: /\b(Left|Right) Ally\b/, rule: "The nearest living ally on that side, from the player's view. On a hero or its equipment, relative to that hero. On an action, relative to Target Ally. If there is none, the effect does nothing." },
  { word: "Left Enemy / Right Enemy", match: /\b(Left|Right) Enemy\b/, rule: "Same rule as Left/Right Ally, on the enemy row." },
  { word: "Adjacent Allies / Adjacent Enemies", match: /\bAdjacent (Ally|Allies|Enemy|Enemies)\b/, rule: "Left and Right Ally (or Enemy) together." },
  { word: "Target Ally / Target Enemy", match: /\bTarget (Ally|Enemy)\b/, rule: "The ally or enemy the card is played on. A card never targets more than one thing." },
  { word: "Leaves", rule: "A hero Leaves when it dies, is replaced, or is Merged away." },
  { word: "Merge", match: /\bMerges?\b/, rule: '"A Merges with B": A survives. A adds B\'s current attack, HP and max HP, and takes B\'s abilities and equipment (ignoring the equipment slot limit). B Leaves.' },
  { word: "Dawn", rule: "Start-of-turn trigger. Fires before you play cards, heroes left to right. A hero played this turn first triggers next turn." },
  { word: "Dusk", rule: "End-of-round trigger." },
  { word: "Exhaust", rule: "Card is removed until the next fight." },
  { word: "Unique", rule: "Card can only be played once.  Exhausts after playing and duplicate casts have no effect." },
  { word: "Temporary", rule: "Card exhausts instead of discarding at end of turn." },
  { word: "Unplayable", rule: "Can't be played." },
  { word: "Keep", rule: "Stays in hand at the end of the turn." },
  { word: "Shield", rule: "Absorbs damage. Expires each round and doesn't overheal." },
  { word: "Ward", rule: "Negates the next hit completely, whatever its size, then breaks. Applies after Shield." },
  { word: "Heal", match: /\bHeal(s|ed|ing)?\b/i, rule: "Heal X restores X HP to a minion." },
  { word: "Recover", match: /\bRecover(s|ed)?\b/, rule: "A minion Recovers when a heal restores at least 1 HP. Overheal is not counted" },
  { word: "Regrow", rule: "Minion heals X each Dawn this fight." },
  { word: "Overgrowth", rule: "Healing past max HP raises max HP by the same amount" },
  { word: "Heft", rule: "Attacks deal damage equal to the hero's current HP." },
  { word: "Rally", match: /\b(attacks now|attacks? (once|twice|three times)|Left Ally attacks|will attack|, attack\b)/, rule: "An attack a card causes, outside the normal battle attack." },
  { word: "Flurry X", match: /\bFlurry\b/, rule: "A unit attacks X additional times after its normal combat attack" },
  { word: "Cards X", match: /\bCards \(?\d/, rule: "Triggers every X card plays." },
  { word: "Permanent", match: /\bpermanent(ly)?\b/i, rule: "The effect lasts for the rest of the run" },
  { word: "Starlight", rule: "You recover that much HP, up to your max. It heals you, never a hero." },
  { word: "Chill", rule: "Attacks deal that much less. Halves at the end of the round." },
  { word: "Poison", rule: "Loses that much HP after the enemy phase, then Poison drops by 1." },
  { word: "X", match: /\bX\b/, rule: "X cost: spends all your remaining actions; X is how many." },
];

export function keywordsIn(text: string): [string, string][] {
  return KEYWORDS.filter((k) => (k.match ?? new RegExp(`\\b${k.word}\\b`)).test(text)).map((k) => [k.word, k.rule]);
}
