import { useState } from "react";
import { ALL_CARDS, cardDef } from "../data/cards";
import { enemyDef } from "../data/enemies";
import { FINAL_FLOOR } from "../data/islands";
import { abilityText, cardName, isEquipment, isHero, keywordsIn, level, levelText, sortDeck } from "../game/cards";
import { unitTag } from "../game/bosses";
import { canWear, gearOn, heroSlots, pointsUsed } from "../game/run";
import type { CardInst, FightState, RunState, Unit } from "../game/types";
import { EnemySprite, HeroPortrait } from "./art/Portraits";
import { CardView } from "./CardView";
import { Modal } from "./Modal";

export function CardDetail({ card, onClose }: { card: CardInst; onClose: () => void }) {
  const def = cardDef(card.id);
  const upWord = def.category === "hero" ? "Promoted" : "Upgraded";
  return (
    <Modal title={cardName(card)} onClose={onClose}>
      <div className="detail-cards">
        <div className={!card.up ? "current" : ""}>
          <CardView card={card} lv={def.base} upgraded={false} />
          <span className="muted small">Base</span>
        </div>
        {def.up && (
          <div className={card.up ? "current" : ""}>
            <CardView card={card} lv={def.up} upgraded />
            <span className="muted small">{upWord}</span>
          </div>
        )}
      </div>
      <p className="muted small">
        {def.category} · {def.rarity}
        {!def.up && " · can't be upgraded"}
      </p>
      {keywordsIn([def.base, def.up].map((l) => (l ? levelText(def, l) : "")).join(" ")).map(([word, help]) => (
        <p key={word} className="small keyword">
          <b>{word}:</b> {help}
        </p>
      ))}
      <div className="actions">
        <button className="primary" onClick={onClose}>
          OK
        </button>
      </div>
    </Modal>
  );
}

export function UnitDetail({ unit, onClose }: { unit: Unit; onClose: () => void }) {
  return (
    <Modal title={unit.name} onClose={onClose}>
      <div className="unit-detail">
        <div className="unit-detail-art">{unit.side === "hero" ? <HeroPortrait id={unit.id} /> : <EnemySprite id={unit.id} />}</div>
        <div>
          {unit.side === "enemy" && enemyDef(unit.id).ability && <p className="unit-ability">{enemyDef(unit.id).ability}</p>}
          {unit.side === "enemy" && unitTag(unit) && (
            <p>
              Now: <b>{unitTag(unit)}</b>
            </p>
          )}
          <p>
            Attack <b>{unit.attack}</b>
            {unit.strike !== undefined && <> (hits for <b>{unit.strike}</b>)</>}
            {unit.attacks > 1 && <> × {unit.attacks}</>} · HP <b>{unit.hp}</b>/{unit.maxHp}
            {unit.shield > 0 && (
              <>
                {" "}
                · Shield <b>{unit.shield}</b>
              </>
            )}
          </p>
          {unit.ward > 0 && <p>Ward {unit.ward}: negates the next {unit.ward === 1 ? "hit" : `${unit.ward} hits`} completely.</p>}
          {unit.chill > 0 && (
            <p>
              Chill {unit.chill}: deals {unit.chill} less{unit.chill >= unit.attack ? " (Frozen: deals nothing)" : ""}. Halves at the end of the round.
            </p>
          )}
          {unit.poison > 0 && <p>Poison {unit.poison}: loses {unit.poison} HP after the enemy phase, then Poison drops by 1.</p>}
          {unit.boss && <p>{enemyDef(unit.id).partner ? "Boss. Kill both Lovers to win the fight." : "Boss. Kill it to win the fight."}</p>}
          {unit.goblin && <p>Treasure goblin. Drops gold as it takes damage, more if killed. Leaves at the end of the round. Doesn't attack.</p>}
          {unit.card && <p className="unit-text">{levelText(cardDef(unit.card.id), level(unit.card))}</p>}
          {unit.side === "hero" &&
            unit.equipment.map((c) => (
              <p key={c.uid}>
                <b>{cardName(c)}:</b> {levelText(cardDef(c.id), level(c))}
              </p>
            ))}
          {unit.abilities
            .filter((a) => a.gained)
            .map((a, i) => (
              <p key={i}>{abilityText(a)}</p>
            ))}
          {[...new Set(unit.abilities.flatMap((a) => (a.trigger.k === "everyNCards" ? [a.trigger.n] : [])))].map((n) => (
            <p key={n} className="muted">
              Cards {n}: {unit.counter % n}/{n}
            </p>
          ))}
          {unit.side === "hero" && !unit.equipment.length && <p className="muted">Equipment: none</p>}
        </div>
      </div>
      <div className="actions">
        <button className="primary" onClick={onClose}>
          OK
        </button>
      </div>
    </Modal>
  );
}

export function DeckDialog({
  run,
  onCard,
  onHero,
  onClose,
}: {
  run: RunState;
  onCard: (c: CardInst) => void;
  onHero: (c: CardInst) => void;
  onClose: () => void;
}) {
  const inFight = !!run.fight;
  const nameOf = (uid: number) => {
    const c = run.deck.find((d) => d.uid === uid);
    return c ? cardName(c) : "?";
  };
  return (
    <Modal title={`Deck (${run.deck.length})`} onClose={onClose}>
      <p className="muted small">{inFight ? "Gear can be changed between fights." : "Tap a hero to change its gear."}</p>
      <div className="card-grid">
        {sortDeck(run.deck).map((c) => (
          <div key={c.uid} className={`deck-card ${c.on !== undefined ? "worn" : ""}`}>
            <CardView card={c} onClick={() => (isHero(c) && !inFight ? onHero(c) : onCard(c))} />
            <span className="caption">{isHero(c) ? `Gear ${pointsUsed(run, c.uid)}/${heroSlots(c)}` : c.on !== undefined ? `On ${nameOf(c.on)}` : ""}</span>
          </div>
        ))}
      </div>
      <div className="actions">
        <button className="primary" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}

/** Out of combat: choose what a hero wears. Worn gear isn't drawn; it comes into play with the hero. */
export function GearDialog({
  run,
  heroUid,
  onWear,
  onTakeOff,
  onClose,
}: {
  run: RunState;
  heroUid: number;
  onWear: (gear: number) => void;
  onTakeOff: (gear: number) => void;
  onClose: () => void;
}) {
  const hero = run.deck.find((c) => c.uid === heroUid);
  if (!hero) return null;
  const worn = gearOn(run, heroUid);
  const spare = run.deck.filter((c) => isEquipment(c) && c.on !== heroUid);
  const nameOf = (uid: number) => cardName(run.deck.find((d) => d.uid === uid)!);
  return (
    <Modal title={`${cardName(hero)}: gear`} onClose={onClose}>
      <p>
        Points <b>{pointsUsed(run, heroUid)}</b>/{heroSlots(hero)}{" "}
        <span className="muted small">
          Each piece costs its card cost. Worn gear isn't drawn: it comes into play on the hero. In a fight, any hero can take any amount.
        </span>
      </p>
      <h3 className="sub">Wearing · tap to take off</h3>
      {worn.length ? (
        <div className="card-grid">
          {worn.map((c) => (
            <CardView key={c.uid} card={c} onClick={() => onTakeOff(c.uid)} />
          ))}
        </div>
      ) : (
        <p className="muted small">Nothing.</p>
      )}
      <h3 className="sub">Your equipment · tap to wear</h3>
      {spare.length ? (
        <div className="card-grid">
          {spare.map((c) => {
            const ok = canWear(run, c.uid, heroUid);
            return (
              <div key={c.uid} className="deck-card">
                <CardView card={c} dim={!ok} onClick={() => ok && onWear(c.uid)} />
                <span className="caption">{c.on !== undefined ? `On ${nameOf(c.on)}` : ""}</span>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="muted small">No equipment in your deck. Buy some at the armory.</p>
      )}
      <div className="actions">
        <button className="primary" onClick={onClose}>
          Done
        </button>
      </div>
    </Modal>
  );
}

export function CardList({
  title,
  cards,
  note,
  onCard,
  onClose,
}: {
  title: string;
  cards: CardInst[];
  note?: string;
  onCard: (c: CardInst) => void;
  onClose: () => void;
}) {
  return (
    <Modal title={`${title} (${cards.length})`} onClose={onClose}>
      {note && <p className="muted small">{note}</p>}
      {cards.length ? (
        <div className="card-grid">
          {cards.map((c) => (
            <CardView key={c.uid} card={c} onClick={() => onCard(c)} />
          ))}
        </div>
      ) : (
        <p className="muted">Empty.</p>
      )}
      <div className="actions">
        <button className="primary" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}

/** The menu. Without a run (before one starts) it shows only the settings. */
export function Menu({
  run,
  speedLabel,
  onSpeed,
  music,
  onMusic,
  onDebug,
  onAbandonFight,
  onNewRun,
  onClose,
}: {
  run?: RunState;
  speedLabel: string;
  onSpeed: () => void;
  music: boolean;
  onMusic: () => void;
  onDebug?: () => void;
  /** Give up on the fight in progress: back to the floor, counted as a loss. */
  onAbandonFight?: () => void;
  onNewRun?: () => void;
  onClose: () => void;
}) {
  const [confirm, setConfirm] = useState<"fight" | "run" | null>(null);
  return (
    <Modal title="Menu" onClose={onClose}>
      {run && (
        <p className="muted">
          Seed <b>{run.seed}</b> · add <code>?seed={run.seed}</code> to the address to replay it.
        </p>
      )}
      <div className="menu-list">
        <button onClick={onSpeed}>Battle speed: {speedLabel}</button>
        <button onClick={onMusic}>Music: {music ? "on" : "off"}</button>
        {onDebug && <button onClick={onDebug}>Debug panel (`)</button>}
        {onAbandonFight &&
          (confirm === "fight" ? (
            <button className="danger" onClick={onAbandonFight}>
              Give up this fight? It counts as a loss
            </button>
          ) : (
            <button onClick={() => setConfirm("fight")}>Abandon fight</button>
          ))}
        {onNewRun &&
          (confirm === "run" ? (
            <button className="danger" onClick={onNewRun}>
              Really abandon this run?
            </button>
          ) : (
            <button onClick={() => setConfirm("run")}>New run</button>
          ))}
      </div>
      <div className="actions">
        <button className="primary" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}

export function FightOver({
  fight,
  reward,
  onContinue,
  onLeave,
}: {
  fight: FightState;
  /** The island reward this win gives, if it's an island boss. */
  reward?: { actions: number; draw: number };
  onContinue: () => void;
  onLeave: () => void;
}) {
  if (fight.status === "won") {
    const r = fight.rewards!;
    return (
      <div className="backdrop">
        <div className="panel result win">
          <h2>Victory!</h2>
          <ul className="rewards">
            <li>
              Fight reward <b>+{r.base}g</b>
            </li>
            <li>
              Boss speed bonus <b>+{r.speed}g</b>
              <span className="muted small">
                {" "}
                {r.bossRounds === 0 ? "killed on arrival" : `boss lived ${r.bossRounds} round${r.bossRounds === 1 ? "" : "s"}`}
              </span>
            </li>
            {r.goblin > 0 && (
              <li>
                Treasure goblin <b>+{r.goblin}g</b>
              </li>
            )}
            <li className="total">
              Total <b>+{fight.gold}g</b>
            </li>
          </ul>
          {reward && (
            <p className="island-reward">
              <b>Island reward</b>
              {reward.actions > 0 && <span>+{reward.actions} action per turn for the rest of the run</span>}
              {reward.draw > 0 && <span>+{reward.draw} card drawn per turn for the rest of the run</span>}
            </p>
          )}
          <div className="actions">
            <button className="primary" onClick={onContinue}>
              Continue
            </button>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="backdrop">
      <div className="panel result lose">
        <h2>Fight lost</h2>
        <p>{fight.lostReason === "cap" ? "The night dragged on too long." : "Your HP ran out."}</p>
        <p className="muted small">The run goes back to just before the fight. Try it again whenever you're ready.</p>
        <div className="actions">
          <button className="primary" onClick={onLeave}>
            Back to the island
          </button>
        </div>
      </div>
    </div>
  );
}

interface DebugProps {
  run: RunState;
  onGold: () => void;
  onCard: (id: string, up: boolean) => void;
  onHp: (hp: number) => void;
  onWin: () => void;
  onJump: (floor: number) => void;
  onClose: () => void;
}

export function DebugPanel({ run, onGold, onCard, onHp, onWin, onJump, onClose }: DebugProps) {
  const [cardId, setCardId] = useState(ALL_CARDS[0].id);
  const [up, setUp] = useState(false);
  const [hp, setHp] = useState(run.fight?.playerHp ?? run.maxHp);
  const [floor, setFloor] = useState(run.floor);
  return (
    <div className="debug">
      <div className="debug-head">
        <b>Debug</b> <span className="muted">seed {run.seed}</span>
        <button onClick={onClose}>×</button>
      </div>
      <div className="debug-row">
        <button onClick={onGold}>+100 gold</button>
        <button onClick={onWin} disabled={!run.fight || run.fight.status !== "player"}>
          Win fight
        </button>
      </div>
      <div className="debug-row">
        <select value={cardId} onChange={(e) => setCardId(e.target.value)}>
          {ALL_CARDS.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <label>
          <input type="checkbox" checked={up} onChange={(e) => setUp(e.target.checked)} /> up
        </label>
        <button onClick={() => onCard(cardId, up)}>Add card</button>
      </div>
      <div className="debug-row">
        <input type="number" value={hp} min={1} onChange={(e) => setHp(Number(e.target.value))} />
        <button onClick={() => onHp(hp)}>Set HP</button>
        <input type="number" value={floor} min={1} max={FINAL_FLOOR} onChange={(e) => setFloor(Number(e.target.value))} />
        <button onClick={() => onJump(floor)}>Jump to floor</button>
      </div>
    </div>
  );
}
