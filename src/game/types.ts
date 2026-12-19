// Shared types for the rules. Data files (src/data) fill these in; nothing here holds numbers.

export type Rarity = "starter" | "common" | "uncommon" | "rare";
/** Nightmares are negative cards that clog the deck (Hesitation). */
export type Category = "standard" | "hero" | "equipment" | "nightmare";
/** The five Wu Xing elements, plus Astral (Dragon's, outside the cycle). A card with none is colorless. */
export type Element = "wood" | "fire" | "earth" | "metal" | "water" | "astral";
/** What a card is dropped on. Hero cards ignore this: they go into a gap in the hero row. */
export type TargetKind = "none" | "enemy" | "ally" | "any";

/**
 * Who a card's effect lands on, relative to its target ally: `all` every ally, `adjacent` the target's neighbors
 * (not the target), `withRight` / `withLeft` the target and that neighbor. Unset: the target.
 */
export type Spread = "all" | "adjacent" | "withRight" | "withLeft";

export type Effect =
  /** `ifWard`: this much more if any ally has Ward. */
  | { k: "damage"; n: number; ifWard?: number }
  | { k: "shield"; n: number; to?: Spread }
  /** `times` times over (default 1); `x`: X times, plus `times`. */
  | { k: "buff"; atk: number; hp: number; times?: number; x?: boolean; to?: Spread }
  /**
   * Restores HP up to max HP. Overgrowth: the healing past max HP raises max HP (times TUNING.overgrowth).
   * `perHealing`: once more for each other Healing card played this turn.
   */
  | { k: "heal"; n: number; overgrowth?: boolean; to?: Spread; perHealing?: boolean }
  /** Ward stacks: each negates one whole hit. `leftmost`: goes to your leftmost hero instead of the target. */
  | { k: "ward"; n: number; leftmost?: boolean; to?: Spread }
  | { k: "chill"; n: number }
  | { k: "poison"; n: number }
  /** Moves the target enemy n places to the left (toward the front). */
  | { k: "push"; n: number }
  /** The next card you play is copied: its effects resolve again on the same target. */
  | { k: "echo" }
  /** The target attacks now (a Rally attack), `times` times; `heft`: dealing its current HP. */
  | { k: "attackNow"; times?: number; heft?: boolean }
  /** `discount`: the drawn cards cost that much less until played. */
  | { k: "draw"; n: number; discount?: number }
  | { k: "gainAction"; n: number }
  /** Starlight X: you (the spirit, not a hero) recover X HP, up to your max HP. */
  | { k: "starlight"; n: number }
  | { k: "equip"; atk: number; hp: number }
  /** The target gains an ability for the rest of the fight (equipment: while it's attached). */
  | { k: "grant"; ability: Ability }
  /** Flurry X: X more attacks after its normal combat attack. */
  | { k: "flurry"; n: number }
  /** Triggers the Dawn effects of the target ally, or of every ally. `x`: X times (plus `times`). */
  | { k: "triggerDawn"; all: boolean; times: number; x?: boolean }
  /** Once this many more Dawn effects have triggered: draw, or the target ally attacks. */
  | { k: "afterDawn"; n: number; then: { k: "draw"; n: number } | { k: "attack" } }
  /** n damage to the target for each Dawn effect this turn. */
  | { k: "damagePerDawn"; n: number }
  /** For the rest of the fight, Dawn effects also trigger at Dusk. */
  | { k: "duskDawn" }
  // Healing
  /** Regrow X: the hero heals X at each Dawn this fight (a Dawn effect; more Regrow adds to it). */
  | { k: "regrow"; n: number; to?: Spread }
  /** For the rest of the fight, Regrow healing has Overgrowth. */
  | { k: "regrowOvergrowth" }
  /** n damage to every unit, heroes included. */
  | { k: "damageAll"; n: number }
  /** Fully heals the ally missing the most HP, then deals the amount healed to the target enemy. */
  | { k: "healToDamage" }
  // Thick
  /** Damage to the leftmost enemy: `pct` of the target ally's max HP. */
  | { k: "maxHpHit"; pct: number }
  /** If the target has at least `min` max HP, it gains Shield equal to `n`. */
  | { k: "shieldIfBig"; n: number; min: number }
  /** You may exhaust a card from your hand to resolve this card's other effects again. */
  | { k: "exhaustForMore" }
  /** Damage to the target: `pct` of the max HP your heroes gained this turn. */
  | { k: "gainedHit"; pct: number }
  /** The target's max HP doubles. */
  | { k: "doubleMaxHp" }
  /** Damage to the target: `pct` of your heroes' max HP added up. */
  | { k: "massHit"; pct: number }
  // Ward
  /** The target doesn't attack this round. */
  | { k: "skipAttack" }
  /** The target's Ward breaks (one stack). */
  | { k: "breakWard" }
  /** Ward for each of your Wards that broke last round, at least 1 and at most `max`. */
  | { k: "reforge"; max: number }
  /** If the Ward just given breaks this round, this card returns to your hand (`free`: costing 0). */
  | { k: "returnIfBroken"; free?: boolean }
  /** For the rest of the fight, the first Ward of yours that breaks each round draws a card next turn (and gives `shield`). */
  | { k: "watchful"; shield: number }
  /** This round the target's Ward doesn't break: it negates every hit. */
  | { k: "unyielding" }
  // Yoke
  /** +atk/+hp for each ally next to the target. */
  | { k: "perNeighbor"; atk: number; hp: number }
  /** Spreads the target's missing HP evenly over it and Adjacent Allies, then heals each of them `heal`. */
  | { k: "shareLoad"; heal: number }
  /** The target gains `pct` of the attack of the ally to its left. */
  | { k: "borrowAttack"; pct: number }
  /** The target Merges with its Left Ally. */
  | { k: "mergeLeft" }
  /** This round, when the target enemy takes damage, Adjacent Enemies take `pct` as much. */
  | { k: "sharedFate"; pct: number }
  /** For the rest of the fight, when an enemy takes damage, its Right Enemy takes `pct` as much. */
  | { k: "stampede"; pct: number };

/**
 * dawn: start of each player turn (and whenever something triggers Dawn effects).
 * dawnEffect: after each of your Dawn effects. passive: always on while the unit is on the board.
 * Some triggers come with an amount (healed, damage negated, max HP or Shield gained) that effects can scale with,
 * and a unit they're about ("it": the ally healed or whose Ward broke; "attacker": who hit the broken Ward).
 */
export type Trigger =
  | { k: "dawn" }
  | { k: "dawnEffect" }
  | { k: "onAttack" }
  | { k: "everyNCards"; n: number }
  | { k: "passive" }
  /** This hero is healed (any heal on it, even at full HP). */
  | { k: "healed" }
  /** Recover: a heal restored at least 1 HP to this hero. The amount is the HP restored (overheal doesn't count). */
  | { k: "recover" }
  /** Any of your heroes is healed (this one included). */
  | { k: "allyHealed" }
  /** This hero is played onto the board. */
  | { k: "enter" }
  /** One of this hero's Ward stacks breaks (negates a hit). */
  | { k: "wardBreak" }
  /** One of your heroes' Ward stacks breaks. */
  | { k: "allyWardBreak" }
  | { k: "gainMaxHp" }
  | { k: "gainShield" }
  /** After this hero's attack has landed. */
  | { k: "afterAttack" }
  /** The ally to the left attacks (each hit). */
  | { k: "leftAttacks" }
  /** Left Ally Leaves: it dies, is replaced, or is Merged away. */
  | { k: "leftLeaves" }
  /** At Dusk, after End Turn and before the battle. */
  | { k: "dusk" }
  /** At cleanup, before Shield expires. */
  | { k: "cleanup" };
/**
 * left / right / adjacent: Left Ally, Right Ally, Adjacent Allies (not itself). selfAndLeft: it and Left Ally.
 * it: the unit the trigger is about.
 * frontEnemy / secondEnemy: the first or second enemy in the row. attacker: who hit a broken Ward.
 */
export type Scope =
  "self" | "selfAndLeft" | "selfAndAdjacent" | "allAllies" | "left" | "right" | "adjacent" | "it" | "weakestEnemy" | "allEnemies" | "frontEnemy" | "secondEnemy" | "attacker";
export type AbilityEffect =
  | { k: "buff"; atk: number; hp: number }
  /** `pct`: that share of the trigger's amount instead of n (rounded down). */
  | { k: "shield"; n: number; pct?: number }
  /** `pct` of the trigger's amount (`of: "amount"`) or of this hero's attack (`of: "attack"`) instead of n. */
  | { k: "damage"; n: number; pct?: number; of?: "amount" | "attack" }
  /** `fresh`: only if it hasn't attacked this turn. `times`: attacks that many times. */
  | { k: "attack"; fresh?: boolean; times?: number }
  | { k: "triggerDawn" }
  /** `regrow`: this is Regrow (a Dawn heal on itself; more Regrow adds to it). */
  | { k: "heal"; n: number; regrow?: boolean }
  /** `ifNone`: only if it has no Ward. `everyOther`: only on even rounds. */
  | { k: "ward"; n: number; ifNone?: boolean; everyOther?: boolean }
  /** Gains attack: `pct` of the trigger's amount (rounded down). */
  | { k: "attackFromAmount"; pct: number }
  /** Gains max HP and takes damage (Bloodroot Talisman). */
  | { k: "growAndHurt"; hp: number; dmg: number }
  /** Gains `pct` of the departed ally's attack and max HP. */
  | { k: "inherit"; pct: number }
  /** Gains max HP: `pct` of its unspent Shield. */
  | { k: "shieldToMaxHp"; pct: number }
  /** Pools its current HP with the scoped allies' and splits it evenly (no one past max HP; the overflow goes to the others). */
  | { k: "splitHp" }
  /** It Merges with the scoped ally (Left Ally). */
  | { k: "merge" }
  /** Permanent: +max HP for the rest of the run (and now). */
  | { k: "permanentHp"; n: number }
  // Passives
  /** Your Dawn effects trigger one more time. */
  | { k: "dawnEcho" }
  /** Half of each hit on the scoped ally (rounded down) goes to this unit instead. */
  | { k: "shareDamage" }
  /** Actions that target this hero are copied to the scoped ally. */
  | { k: "twin" }
  /** Heft: its attacks deal its current HP instead of its attack. */
  | { k: "heft" }
  /** Its attacks deal its max HP instead of its attack (Boulder Bull). */
  | { k: "maxHpStrike" }
  /** Its attacks deal its Shield instead of its attack. */
  | { k: "shieldStrike" }
  /** Its attacks deal `pct` of its max HP more. */
  | { k: "maxHpBonus"; pct: number }
  /** While it has Ward, its attacks deal `pct` more. */
  | { k: "wardPower"; pct: number }
  /** Its Ward ignores hits under n damage. */
  | { k: "wardMin"; n: number }
  /** All healing it receives has Overgrowth. */
  | { k: "overgrowAll" }
  /** The scoped ally has +atk attack and +hp max HP while it's there. */
  | { k: "aura"; atk: number; hp: number }
  /** Whenever an ally gains max HP, it gains `pct` more. */
  | { k: "maxHpMult"; pct: number }
  /** Whenever this hero gains max HP from a card, it gains n more. */
  | { k: "cardMaxHp"; n: number };
export interface Ability {
  trigger: Trigger;
  scope: Scope;
  effect: AbilityEffect;
  /** Given by this equipment card (uid), so it moves with it. */
  from?: number;
  /** Gained in the fight from an action, or from a hero Merged into this one: shown apart from the hero card's own text. */
  gained?: boolean;
  /** The sheet's words for it, when a card quotes the ability it gives ('Target Ally gains "Dawn: …"'). */
  text?: string;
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
  /** Only allies that have Ward, an ally to the left, or an ally to the right can be targeted. */
  needs?: "ward" | "left" | "right";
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
  /**
   * Rules text, copied exactly from the card sheet: "(base | up)" pairs pick a level, "-" is nothing. Heroes: base | promoted.
   * Missing: generated from the effects.
   */
  text?: string;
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
  /** Heroes: extra equipment slots (the golden promotion). */
  slots?: number;
  /** Heroes: Permanent max HP gained over the run (Sprouting Calf). */
  bonusHp?: number;
}

export interface EnemyDef {
  id: string;
  name: string;
  attack: number;
  hp: number;
  attacks?: number;
  /** Attack on each island, used as is instead of scaling `attack` (Imps hit harder from island 2). */
  attackByIsland?: number[];
  /** Its stats aren't scaled by the island or the fight (The Night Mare's 5/5 Night Foals). */
  fixed?: boolean;
  boss?: boolean;
  goblin?: boolean;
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
  /** Cards played while it's on the board (The Night Mare's stride). */
  cards?: number;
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
  /** Doesn't attack in this round's battle (Brace). */
  skipAttack?: boolean;
  /** This round its Ward negates every hit without breaking (Unyielding). */
  unyielding?: boolean;
  /** For the view: what its attacks deal now (Heft, auras, …), if not its attack. */
  strike?: number;
  /** Max HP it has from auras now (Oxbow), so the aura can be taken back when it ends. */
  auraHp?: number;
  /** This round, Adjacent Enemies take this share of the damage it takes (Shared Fate). */
  fate?: number;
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
  /** Card ids played this turn, in order. */
  played: string[];
  /** Max HP your heroes gained this turn (Avalanche). */
  maxHpGained: number;
  /** Your Wards that broke this round, and last round (Reforge). */
  wardBreaks: number;
  wardBreaksLast: number;
  /** Fight-long effects of played cards. */
  regrowOvergrowth?: boolean;
  /** Stampede: when an enemy takes damage, its Right Enemy takes this share of it. */
  stampede?: number;
  /** Permanent max HP heroes gained this fight, by hero card uid; the run keeps it after a win. */
  permanent: Record<number, number>;
  /** Watchful Discipline: Shield it gives, and the round it last fired. */
  watchful?: { shield: number; round: number };
  /** Extra cards to draw at the start of the next turn. */
  extraDraw: number;
  /** Steel Resolve: cards that come back to hand if their hero's Ward breaks this round. */
  resolves: { card: number; hero: number; round: number; free: boolean }[];
  /** A choice the player must make before anything else (Trough Feast: a card to exhaust, or none). */
  choice?: Choice;
}

/** A pending choice: exhaust a card from hand to resolve these effects again (on the same target), or skip. */
export interface Choice {
  k: "exhaust";
  name: string;
  card: CardInst;
  effects: Effect[];
  target?: number;
}

export interface Watcher {
  id: number;
  name: string;
  left: number;
  total: number;
  then: { k: "draw"; n: number } | { k: "attack"; uid: number };
}

/** Where a card is dropped. */
export type PlayTarget = { k: "none" } | { k: "unit"; uid: number } | { k: "gap"; index: number } | { k: "replace"; uid: number };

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
  /** `tumble`: it was knocked there (Mischief's headbutt), not walked. */
  | { t: "move"; uid: number; tumble?: boolean }
  /** Stats drained from one unit into another (The Hungry Ghost). */
  | { t: "drain"; from: number; to: number; text: string }
  /** The next card played will be copied. */
  | { t: "echo" }
  | { t: "playerHit"; amount: number }
  /** You recovered HP (Starlight). */
  | { t: "playerHeal"; amount: number }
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
  /** Stampede's share, if it's in play. */
  stampede?: number;
  echo: number;
  choice?: Choice;
}

export interface Step {
  ev: FightEvent;
  phase: Phase;
  view: FightView;
}

/**
 * trough: Pig's Trough, the removal merchant. recruit: pick one of three heroes (island 1); heroShop: buy heroes
 * (islands 2–3); promotion: the golden promotion (island 3).
 */
export type EventKind = "recruit" | "heroShop" | "promotion" | "cardShop" | "equipShop" | "blacksmith" | "trough" | "chest" | "blessing";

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
  /** Recruit (after the first) and hero shop: a free refresh of the offers is left. */
  refresh?: boolean;
  /** Golden promotion: the hero card picked. */
  promoted?: number;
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
