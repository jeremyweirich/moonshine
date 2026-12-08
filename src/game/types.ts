// Shared types for the rules. Data files (src/data) fill these in; nothing here holds numbers.

export type Rarity = "starter" | "common" | "uncommon" | "rare";
export type Category = "standard" | "hero" | "equipment";
/** What a card is dropped on. Hero cards ignore this: they go into a gap in the hero row. */
export type TargetKind = "none" | "enemy" | "ally" | "any";

export type Effect =
  | { k: "damage"; n: number }
  | { k: "shield"; n: number }
  | { k: "buff"; atk: number; hp: number }
  | { k: "attackNow" }
  | { k: "draw"; n: number }
  | { k: "gainAction"; n: number }
  | { k: "equip"; atk: number; hp: number };

export type Trigger = { k: "growth" } | { k: "onAttack" } | { k: "everyNCards"; n: number };
export type Scope = "self" | "selfAndAdjacent" | "allAllies";
export type AbilityEffect = { k: "buff"; atk: number; hp: number } | { k: "shield"; n: number };
export interface Ability {
  trigger: Trigger;
  scope: Scope;
  effect: AbilityEffect;
}

export interface HeroStats {
  attack: number;
  hp: number;
  attacks?: number;
  slots: number;
  abilities?: Ability[];
}

/** One version of a card: the base one or the upgraded one. */
export interface CardLevel {
  cost: number;
  target?: TargetKind;
  effects?: Effect[];
  hero?: HeroStats;
  exhaust?: boolean;
  temporary?: boolean;
  unplayable?: boolean;
}

export interface CardDef {
  id: string;
  name: string;
  category: Category;
  rarity: Rarity;
  base: CardLevel;
  /** Missing: the card can't be upgraded. */
  up?: CardLevel;
}

/** A card in the deck. `up` is upgraded (or promoted, for heroes). */
export interface CardInst {
  uid: number;
  id: string;
  up: boolean;
  /** Equipment only: the uid of the hero card wearing it (set out of combat). Worn gear isn't drawn. */
  on?: number;
}

export interface EnemyDef {
  id: string;
  name: string;
  attack: number;
  hp: number;
  attacks?: number;
  boss?: boolean;
  goblin?: boolean;
}

export interface Arrival {
  round: number;
  enemyId: string;
}

export interface FightDef {
  id: string;
  name: string;
  island: number;
  /** Multiplies enemy stats on top of the island scaling. */
  scale: number;
  goblin: boolean;
  /** Arrivals, including the boss. */
  script: Arrival[];
}

export interface Unit {
  uid: number;
  side: "hero" | "enemy";
  id: string;
  name: string;
  attack: number;
  hp: number;
  maxHp: number;
  shield: number;
  attacks: number;
  // Heroes
  card?: CardInst;
  /** Equipment points the hero can wear out of combat. In a fight, any amount can be added. */
  slots: number;
  equipment: CardInst[];
  abilities: Ability[];
  /** Cards played since this hero entered, for "every N cards". */
  counter: number;
  // Enemies
  boss?: boolean;
  goblin?: boolean;
  /** Damage the goblin has taken; gold is paid out per chunk of it. */
  goblinDamage?: number;
}

export type FightStatus = "player" | "won" | "lost";

export interface Rewards {
  base: number;
  speed: number;
  /** Rounds the boss lived after arriving. */
  bossRounds: number;
  goblin: number;
}

export interface FightState {
  fightId: string;
  name: string;
  island: number;
  round: number;
  status: FightStatus;
  lostReason?: "hp" | "cap";
  rng: number;
  nextUid: number;
  draw: CardInst[];
  hand: CardInst[];
  /** Equipment worn by hero cards; it comes into play attached to its hero. */
  worn: CardInst[];
  limbo: CardInst[];
  discard: CardInst[];
  exhaust: CardInst[];
  actions: number;
  heroes: Unit[];
  enemies: Unit[];
  playerHp: number;
  maxHp: number;
  script: Arrival[];
  /** Enemy stat multipliers for this fight (island × fight scale). */
  atkScale: number;
  hpScale: number;
  bossRound: number;
  bossArrivedRound?: number;
  /** Gold earned in this fight so far (goblin, then rewards on a win). */
  gold: number;
  goblinGold: number;
  rewards?: Rewards;
}

/** Where a card is dropped. */
export type PlayTarget =
  | { k: "none" }
  | { k: "unit"; uid: number }
  | { k: "gap"; index: number }
  | { k: "replace"; uid: number };

export type Phase = "start" | "player" | "hero" | "enemy" | "end";

/** One thing that happens, for the battle presentation. */
export type FightEvent =
  | { t: "phase"; phase: Phase; round: number }
  | { t: "play"; card: CardInst }
  | { t: "attack"; from: number; to: number | "player" }
  | { t: "hit"; uid: number; amount: number; blocked: number }
  | { t: "playerHit"; amount: number }
  | { t: "death"; uid: number }
  | { t: "buff"; uids: number[]; atk: number; hp: number }
  | { t: "shield"; uids: number[]; n: number }
  | { t: "arrive"; uid: number }
  | { t: "leave"; uids: number[] }
  | { t: "gold"; amount: number; uid?: number; label: string }
  | { t: "draw"; n: number }
  | { t: "win" }
  | { t: "lose" };

/** What the fight screen draws: the board, hand and counters at one moment. */
export interface FightView {
  heroes: Unit[];
  enemies: Unit[];
  hand: CardInst[];
  counts: { draw: number; discard: number; exhaust: number; limbo: number };
  actions: number;
  playerHp: number;
  maxHp: number;
  gold: number;
  round: number;
  status: FightStatus;
}

export interface Step {
  ev: FightEvent;
  phase: Phase;
  view: FightView;
}

export type EventKind = "recruit" | "cardShop" | "equipShop" | "blacksmith" | "tavern" | "chest";

export interface FloorNode {
  kind: "fight" | EventKind;
  /** Fights: won. Events: opened at least once. */
  done: boolean;
  fightId?: string;
  /** An event's state, kept when you leave so it can be reopened as it was. */
  event?: EventState;
}

export interface Offer {
  card: CardInst;
  price: number;
  sold: boolean;
}

export interface EventState {
  node: number;
  kind: EventKind;
  /** Shops, recruit and chest. Blacksmith and tavern work on the deck instead. */
  offers: Offer[];
  /** Recruit and chest: one pick only. */
  taken: boolean;
  /** Blacksmith and tavern: the first use of a visit is free. */
  freeUsed: boolean;
}

export type Screen = "floor" | "event" | "fight" | "end";

export interface RunState {
  seed: number;
  rng: number;
  nextUid: number;
  deck: CardInst[];
  gold: number;
  /** Gold earned from fights over the run, for the end screen. */
  goldEarned: number;
  maxHp: number;
  /** 1–12, then 13 for the final boss. */
  floor: number;
  nodes: FloorNode[];
  smithPaid: number;
  tavernPaid: number;
  losses: number;
  screen: Screen;
  event?: EventState;
  fight?: FightState;
  /** The floor node of the current fight. */
  fightNode?: number;
  /** The run just before the current fight started, restored on a loss. */
  snapshot?: RunState;
}
