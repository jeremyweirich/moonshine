// Shared types for the rules. Data files (src/data) fill these in; nothing here holds numbers.

export type Rarity = "starter" | "common" | "uncommon" | "rare";
export type Category = "standard" | "hero" | "equipment";
/** The five Wu Xing elements (SPEC §7.3). A card with none is colorless. */
export type Element = "wood" | "fire" | "earth" | "metal" | "water";
/** What a card is dropped on. Hero cards ignore this: they go into a gap in the hero row. */
export type TargetKind = "none" | "enemy" | "ally" | "any";

export type Effect =
  | { k: "damage"; n: number }
  | { k: "shield"; n: number }
  | { k: "buff"; atk: number; hp: number }
  | { k: "attackNow" }
  | { k: "draw"; n: number }
  | { k: "gainAction"; n: number }
  | { k: "equip"; atk: number; hp: number }
  /** The target gains an ability for the rest of the fight (equipment: while it's attached). */
  | { k: "grant"; ability: Ability }
  | { k: "flurry" }
  /** Triggers the Dawn effects of the target ally, or of every ally. `x`: X times (plus `times`). */
  | { k: "triggerDawn"; all: boolean; times: number; x?: boolean }
  /** Once this many more Dawn effects have triggered: draw, or the target ally attacks. */
  | { k: "afterDawn"; n: number; then: { k: "draw"; n: number } | { k: "attack" } }
  /** n damage to the target for each Dawn effect this turn. */
  | { k: "damagePerDawn"; n: number }
  /** For the rest of the fight, Dawn effects also trigger at Dusk. */
  | { k: "duskDawn" };

/**
 * dawn: start of each player turn (and whenever something triggers Dawn effects).
 * dawnEffect: after each of your Dawn effects. passive: always on while the unit is on the board.
 */
export type Trigger = { k: "dawn" } | { k: "dawnEffect" } | { k: "onAttack" } | { k: "everyNCards"; n: number } | { k: "passive" };
/** left / adjacent: the ally to the left, or both neighbours (not itself). */
export type Scope = "self" | "selfAndAdjacent" | "allAllies" | "left" | "adjacent" | "weakestEnemy";
export type AbilityEffect =
  | { k: "buff"; atk: number; hp: number }
  | { k: "shield"; n: number }
  | { k: "damage"; n: number }
  /** `fresh`: only if it hasn't attacked this turn. */
  | { k: "attack"; fresh?: boolean }
  | { k: "triggerDawn" }
  /** Passive: your Dawn effects trigger one more time. */
  | { k: "dawnEcho" };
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
  /** X cost: spends every action left; X is how many. `cost` is then 0. */
  x?: boolean;
  target?: TargetKind;
  effects?: Effect[];
  hero?: HeroStats;
  exhaust?: boolean;
  temporary?: boolean;
  unplayable?: boolean;
  /** Stays in hand at the end of the turn. */
  keep?: boolean;
}

export interface CardDef {
  id: string;
  name: string;
  category: Category;
  rarity: Rarity;
  /** The card pool it belongs to: a mechanic (see data/mechanics.ts), a signature (`signaturePool`), "placeholder", or none for starter cards. */
  pool?: string;
  /** You can only have one copy in your deck. */
  unique?: boolean;
  /** Unset: the pool's element if it is an elemental mechanic (MECHANIC_ELEMENT), otherwise colorless. */
  element?: Element;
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
  /** Flavor text for the unit details. */
  blurb?: string;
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
  /** Has attacked since the start of this round. */
  attacked: boolean;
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
  /** Dawn effects since the start of this round. */
  dawnThisTurn: number;
  /** Second Sunrise: Dawn effects also trigger at Dusk. */
  duskDawn: boolean;
  /** Delayed effects counting down Dawn effects (Count the Days, Bullheaded). */
  watchers: Watcher[];
  /** Unique cards that have taken effect this fight; another copy played does nothing. */
  uniquePlayed: string[];
}

export interface Watcher {
  id: number;
  name: string;
  left: number;
  total: number;
  then: { k: "draw"; n: number } | { k: "attack"; uid: number };
}

/** Where a card is dropped. */
export type PlayTarget =
  | { k: "none" }
  | { k: "unit"; uid: number }
  | { k: "gap"; index: number }
  | { k: "replace"; uid: number };

export type Phase = "start" | "player" | "dusk" | "hero" | "enemy" | "end";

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
  /** One Dawn effect of this unit is about to resolve. */
  | { t: "dawn"; uid: number }
  /** A unit gains an ability or keyword. */
  | { t: "gain"; uid: number; text: string }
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
  watchers: Watcher[];
  duskDawn: boolean;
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
  /** The spirit (class) being played; its mechanics decide which cards are offered. */
  spirit: string;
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
