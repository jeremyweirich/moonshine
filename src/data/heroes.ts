import type { CardDef, HeroStats } from "../game/types";

// Starting heroes: each spirit's own animal, always promoted. Pool heroes live in src/data/pools/.

const OX: HeroStats = {
  attack: 3,
  hp: 10,
  slots: 2,
  abilities: [
    { trigger: { k: "passive" }, scope: "left", effect: { k: "shareDamage" } },
    { trigger: { k: "dawn" }, scope: "self", effect: { k: "buff", atk: 1, hp: 2 } },
  ],
};

export const HEROES: CardDef[] = [
  {
    id: "ox",
    name: "Ox",
    category: "hero",
    rarity: "starter",
    spirit: "ox",
    element: "earth",
    text: "Shares damage with Left Ally.\nDawn: gain +1/+2",
    // Always promoted, so both levels are the same hero.
    base: { cost: 1, hero: OX },
    up: { cost: 1, hero: OX },
  },
];
