import { useState } from "react";
import { ALL_CARDS, cardDef } from "../data/cards";
import { FINAL_FLOOR } from "../data/islands";
import { abilityText, cardName } from "../game/cards";
import type { CardInst, FightState, RunState, Unit } from "../game/types";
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
      <p>
        Attack <b>{unit.attack}</b>
        {unit.attacks > 1 && <> × {unit.attacks}</>} · HP <b>{unit.hp}</b>/{unit.maxHp}
        {unit.shield > 0 && (
          <>
            {" "}
            · Shield <b>{unit.shield}</b>
          </>
        )}
      </p>
      {unit.boss && <p>Boss. Kill it to win the fight.</p>}
      {unit.goblin && <p>Treasure goblin. Drops gold as it takes damage, more if killed. Leaves at the end of the round. Doesn't attack.</p>}
      {unit.abilities.map((a, i) => (
        <p key={i}>
          {abilityText(a)}
          {a.trigger.k === "everyNCards" && <span className="muted"> ({unit.counter % a.trigger.n}/{a.trigger.n})</span>}
        </p>
      ))}
      {unit.side === "hero" && (
        <p className="muted">
          Equipment ({unit.equipment.length}/{unit.slots}): {unit.equipment.length ? unit.equipment.map(cardName).join(", ") : "none"}
        </p>
      )}
      <div className="actions">
        <button className="primary" onClick={onClose}>
          OK
        </button>
      </div>
    </Modal>
  );
}

export function CardList({ title, cards, note, onCard, onClose }: { title: string; cards: CardInst[]; note?: string; onCard: (c: CardInst) => void; onClose: () => void }) {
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

export function Menu({ run, speedLabel, onSpeed, onDebug, onNewRun, onClose }: { run: RunState; speedLabel: string; onSpeed: () => void; onDebug: () => void; onNewRun: () => void; onClose: () => void }) {
  const [confirm, setConfirm] = useState(false);
  return (
    <Modal title="Menu" onClose={onClose}>
      <p className="muted">
        Seed <b>{run.seed}</b> · add <code>?seed={run.seed}</code> to the address to replay it.
      </p>
      <div className="menu-list">
        <button onClick={onSpeed}>Battle speed: {speedLabel}</button>
        <button onClick={onDebug}>Debug panel (`)</button>
        {confirm ? (
          <button className="danger" onClick={onNewRun}>
            Really abandon this run?
          </button>
        ) : (
          <button onClick={() => setConfirm(true)}>New run</button>
        )}
      </div>
      <div className="actions">
        <button className="primary" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}

export function FightOver({ fight, onContinue, onRetry }: { fight: FightState; onContinue: () => void; onRetry: () => void }) {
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
              <span className="muted small"> {r.bossRounds === 0 ? "killed on arrival" : `boss lived ${r.bossRounds} round${r.bossRounds === 1 ? "" : "s"}`}</span>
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
        <p className="muted small">No penalty: the fight starts again from just before it began.</p>
        <div className="actions">
          <button className="primary" onClick={onRetry}>
            Retry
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
