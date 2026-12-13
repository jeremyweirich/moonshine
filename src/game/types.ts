// Shared types for the rules. Data files (src/data) fill these in; nothing here holds numbers.

export type Rarity = "starter" | "common" | "uncommon" | "rare";
/** Nightmares are negative cards that clog the deck (Hesitation). */
export type Category = "standard" | "hero" | "equipment" | "nightmare";
/** The five Wu Xing elements. A card with none is colorless. */
export type Element = "wood" | "fire" | "earth" | "metal" | "water";
/** What a card is dropped on. Hero cards ignore this: they go into a gap in the hero row. */
export type TargetKind = "none" | "enemy" | "ally" | "any";

export type Effect =
  | { k: "damage"; n: number }
  | { k: "shield"; n: number }
  /** `times` times over (default 1); `x`: X times, plus `times`. */
  | { k: "buff"; atk: number; hp: number; times?: number; x?: boolean }
  /** Restores HP up to max HP. Overgrowth: half the healing past max HP (rounded down) raises max HP. */
  | { k: "heal"; n: number; overgrowth?: boolean }
  /** Ward stacks: each negates one whole hit. `leftmost`: goes to your leftmost hero instead of the target. */
  | { k: "ward"; n: number; leftmost?: boolean }
  | { k: "chill"; n: number }
  | { k: "poison"; n: number }
  /** Moves the target enemy n places to the left (toward the front). */
  | { k: "push"; n: number }
  /** The next card you play is copied: its effects resolve again on the same target. */
  | { k: "echo" }
  | { k: "attackNow" }
  /** `discount`: the drawn cards cost that much less until played. */
  | { k: "draw"; n: number; discount?: number }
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
  | { k: "dawnEcho" }
  /** Passive: half of each hit on the scoped ally (rounded down) goes to this unit instead. */
  | { k: "shareDamage" };
export interface Ability {
  trigger: Trigger;
  scope: Scope;
  effect: AbilityEffect;
  /** A Yoke ability (it names a neighbor); its text starts "Yoke:". */
  yoke?: boolean;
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
  /** The card pool it belongs to: a mechanic (see data/mechanics.ts), a signature (`signaturePool`), "nightmare", or none for starter cards. */
  pool?: string;
  /** You can only have one copy in your deck. */
  unique?: boolean;
  /** Starter cards: the spirit (a BeastKind) the card belongs to. */
  spirit?: string;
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
  /** In a fight: costs this much less until played. */
  discount?: number;
  /** In a fight: a card the fight made (The Prankster's gifts); exhausted at the end of the turn. */
  temp?: boolean;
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
  /** Rules text for the unit details (bosses and their minions). */
  ability?: string;
  /** A zodiac nightmare: the spirit it's the shadow of. */
  spirit?: string;
  /** The name on the floor tile, if not `name` (The Parted Lovers). */
  title?: string;
  /** Card ids shuffled into your draw pile when the fight starts, and at each reshuffle while it's on the board. */
  atStart?: string[];
  onShuffle?: string[];
  /** Enemies that arrive on round 1 when this boss is in the fight, however late the boss comes. */
  vanguard?: string[];
  /** Explode X: when its fuse (rounds) runs out, at the end of the enemy phase, it dies and deals X to every hero. */
  explode?: { n: number; fuse: number };
  /** The other half of a pair of bosses that bring each other back. */
  partner?: string;
}

export type Weather = "rain" | "wind" | "lightning" | "sun" | "fog";

/** What a boss mechanic keeps track of (game/bosses.ts). */
export interface BossState {
  /** Attack before gold-held or rage bonuses. */
  base?: number;
  /** Times hit. */
  hits?: number;
  asleep?: boolean;
  /** The Midnight Bell's countdown. */
  count?: number;
  /** Explode: rounds left on the fuse. */
  fuse?: number;
  /** Gold held (The Magpie). */
  gold?: number;
  /** Cards held (The Pilferer). */
  stolen?: CardInst[];
  shed?: boolean;
  /** Damage taken this fight (rage). */
  taken?: number;
  weather?: Weather;
  element?: Element;
  /** The partner died this round and comes back at cleanup. */
  partnerDown?: boolean;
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
  /** Each stack negates one whole hit. Lasts until it breaks. */
  ward: number;
  /** Attacks deal this much less. Halves at cleanup. */
  chill: number;
  /** Loses this much HP at the end of the enemy phase, then it drops by 1. */
  poison: number;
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
  /** Rounds on the board, counting the round it arrived as 1. */
  rounds?: number;
  bs?: BossState;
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
  /** Actions and draws each turn (more after the island bosses). */
  actionsPerTurn: number;
  drawPerTurn: number;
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
  /** Copies waiting for the next card played (Monkey See, Monkey Do). */
  echo: number;
  /** Your gold outside this fight, for bosses that steal it (The Magpie). */
  purse: number;
  /** Card ids of the spirit's pools, for bosses that hand out random cards (The Prankster). */
  pool: string[];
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
  /** `warded`: a Ward stack negated the whole hit. */
  | { t: "hit"; uid: number; amount: number; blocked: number; warded?: boolean }
  /** `grow`: max HP gained from Overgrowth. */
  | { t: "heal"; uid: number; amount: number; grow: number }
  /** A unit gains Ward, Chill or Poison. */
  | { t: "status"; uid: number; kind: "ward" | "chill" | "poison"; n: number }
  | { t: "move"; uid: number }
  /** The next card played will be copied. */
  | { t: "echo" }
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
  echo: number;
}

export interface Step {
  ev: FightEvent;
  phase: Phase;
  view: FightView;
}

/** trough: Pig's Trough, the removal merchant. */
export type EventKind = "recruit" | "cardShop" | "equipShop" | "blacksmith" | "trough" | "chest" | "blessing";

export interface FloorNode {
  kind: "fight" | EventKind;
  /** Fights: won. Events: opened at least once. */
  done: boolean;
  fightId?: string;
  /** Fights: the boss drawn from the island's pool. */
  bossId?: string;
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
  /** Shops, recruit and chest. Blacksmith and trough work on the deck instead. */
  offers: Offer[];
  /** Recruit, chest and blessing: one pick only. */
  taken: boolean;
  /** Blessing: the choice taken. */
  chosen?: number;
  /** Blacksmith and trough: the first use of a visit is free. */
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
  troughPaid: number;
  /** Bosses already drawn this run, so a pool doesn't repeat. */
  bossesMet: string[];
  /** Island rewards: extra actions and draws per turn for the rest of the run. */
  bonusActions: number;
  bonusDraw: number;
  losses: number;
  screen: Screen;
  event?: EventState;
  fight?: FightState;
  /** The floor node of the current fight. */
  fightNode?: number;
  /** The run just before the current fight started, restored on a loss. */
  snapshot?: RunState;
}
