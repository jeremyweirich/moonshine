import type { Ability, CardDef, CardLevel, Effect, Element, Rarity, Scope, Trigger } from "../../game/types";

// Builders for pool cards, so each pool file reads like its rows in the card sheet: id, name, rarity, cost, (stats,)
// the sheet's rules text word for word, then the effects that do what it says.
// A level pair is [base, up]; a card whose two levels are the same can't be upgraded.

/** The sheet's hero stat words. A promoted hero gets +1 attack, +2 HP and a second equipment slot. */
const STAT = { low: 2, med: 5, high: 10 } as const;
type Stat = keyof typeof STAT;

const pair = <T>(v: T | [T, T]): [T, T] => (Array.isArray(v) ? (v as [T, T]) : [v, v]);

export const ability = (trigger: Trigger["k"] | Trigger, scope: Scope, effect: Ability["effect"]): Ability => ({
  trigger: typeof trigger === "string" ? ({ k: trigger } as Trigger) : trigger,
  scope,
  effect,
});
export const grant = (a: Ability): Effect => ({ k: "grant", ability: a });

export function poolKit(pool: string, element?: { hero?: Element; equipment?: Element; standard?: Element }) {
  const el = (c: "hero" | "equipment" | "standard") => (element?.[c] ? { element: element[c] } : {});
  return {
    /** stats: "low/high" is attack/HP. */
    hero(
      id: string,
      name: string,
      rarity: Rarity,
      cost: number | [number, number],
      stats: `${Stat}/${Stat}`,
      text: string,
      abilities: Ability[] | [Ability[], Ability[]],
    ): CardDef {
      const [a, h] = stats.split("/") as [Stat, Stat];
      const [c0, c1] = pair(cost);
      const [ab0, ab1] = Array.isArray(abilities[0]) ? (abilities as [Ability[], Ability[]]) : [abilities as Ability[], abilities as Ability[]];
      return {
        id,
        name,
        category: "hero",
        rarity,
        pool,
        text,
        ...el("hero"),
        base: { cost: c0, hero: { attack: STAT[a], hp: STAT[h], slots: 1, abilities: ab0 } },
        up: { cost: c1, hero: { attack: STAT[a] + 1, hp: STAT[h] + 2, slots: 2, abilities: ab1 } },
      };
    },
    /** Equipment: what it does when attached (stats, Ward, granted abilities). No `up`: it can't be upgraded. */
    gear(id: string, name: string, rarity: Rarity, cost: number | [number, number], text: string, base: Effect[], up?: Effect[]): CardDef {
      const [c0, c1] = pair(cost);
      const lv = (cost: number, effects: Effect[]): CardLevel => ({ cost, target: "ally", effects });
      return { id, name, category: "equipment", rarity, pool, text, ...el("equipment"), base: lv(c0, base), up: up || c1 !== c0 ? lv(c1, up ?? base) : undefined };
    },
    /** An action. `up` overrides parts of the base level; leave it out if the card can't be upgraded. */
    card(id: string, name: string, rarity: Rarity, text: string, base: CardLevel, up?: Partial<CardLevel>, extra: Partial<CardDef> = {}): CardDef {
      return { id, name, category: "standard", rarity, pool, text, ...el("standard"), base, up: up && { ...base, ...up }, ...extra };
    },
  };
}
