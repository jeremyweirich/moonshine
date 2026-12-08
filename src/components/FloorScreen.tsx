import { enemyDef } from "../data/enemies";
import { EVENTS } from "../data/events";
import { fightDef } from "../data/fights";
import { FINAL_FLOOR, islandOf, ISLANDS, LAST_FLOOR } from "../data/islands";
import { canUpgrade } from "../game/cards";
import { smithPrice, tavernPrice } from "../game/events";
import { floorCleared } from "../game/run";
import type { CardInst, RunState } from "../game/types";
import { CardView } from "./CardView";

export function FloorScreen({ run, onOpen, onNext }: { run: RunState; onOpen: (i: number) => void; onNext: () => void }) {
  const island = islandOf(Math.min(run.floor, LAST_FLOOR));
  const final = run.floor >= FINAL_FLOOR;
  return (
    <div className="floor">
      <div className="floor-head">
        <h2>{final ? "The final boss" : `Floor ${run.floor}`}</h2>
        <p className="muted">
          Island {island} · {ISLANDS[island - 1].name}
          {!final && " · Open every event and win the fight"}
        </p>
      </div>
      <div className={`tiles ${final ? "single" : ""}`}>
        {run.nodes.map((node, i) => {
          if (node.kind === "fight") {
            const def = fightDef(node.fightId!);
            const boss = def.script.map((a) => enemyDef(a.enemyId)).find((e) => e.boss)!;
            return (
              <button key={i} className={`tile fight ${node.done ? "done" : ""}`} disabled={node.done} onClick={() => onOpen(i)}>
                <span className="tile-kind">Fight</span>
                <span className="tile-name">{def.name}</span>
                <span className="tile-line">Boss: {boss.name}</span>
                {node.done && <span className="tile-done">✓</span>}
              </button>
            );
          }
          const ev = EVENTS[node.kind];
          return (
            <button key={i} className={`tile event ev-${node.kind} ${node.done ? "done" : ""}`} disabled={node.done} onClick={() => onOpen(i)}>
              <span className="tile-kind">Event</span>
              <span className="tile-name">{ev.name}</span>
              <span className="tile-line">{ev.line}</span>
              {node.done && <span className="tile-done">✓</span>}
            </button>
          );
        })}
      </div>
      <div className="floor-foot">
        {floorCleared(run) && !final && (
          <button className="primary big" onClick={onNext}>
            {run.floor === LAST_FLOOR ? "Face the final boss" : `Continue to floor ${run.floor + 1}`}
          </button>
        )}
        <p className="muted small">
          Seed {run.seed} · Fights lost {run.losses}
        </p>
      </div>
    </div>
  );
}

interface EventProps {
  run: RunState;
  onTake: (i: number) => void;
  onUpgrade: (uid: number) => void;
  onRemove: (uid: number) => void;
  onCard: (card: CardInst) => void;
  onClose: () => void;
}

export function EventPanel({ run, onTake, onUpgrade, onRemove, onCard, onClose }: EventProps) {
  const ev = run.event!;
  const info = EVENTS[ev.kind];
  const deckService = ev.kind === "blacksmith" || ev.kind === "tavern";
  const cost = ev.kind === "blacksmith" ? smithPrice(run) : ev.kind === "tavern" ? tavernPrice(run) : 0;
  const costLabel = cost ? `${cost}g` : "Free";
  return (
    <div className="backdrop">
      <div className="panel event-panel" role="dialog" aria-label={info.name}>
        <div className="panel-head">
          <h2>{info.name}</h2>
          <button className="close" onClick={onClose} aria-label="Leave">
            Leave
          </button>
        </div>
        <p className="muted">{info.line}</p>
        {deckService ? (
          <>
            <p>
              Next {ev.kind === "blacksmith" ? "upgrade" : "removal"}: <b>{costLabel}</b>
            </p>
            <div className="card-grid">
              {run.deck.map((c) => {
                const ok = ev.kind === "blacksmith" ? canUpgrade(c) : true;
                return (
                  <div key={c.uid} className="offer">
                    <CardView card={c} onClick={() => onCard(c)} />
                    <button
                      className="buy"
                      disabled={!ok || cost > run.gold}
                      onClick={() => (ev.kind === "blacksmith" ? onUpgrade(c.uid) : onRemove(c.uid))}
                    >
                      {ev.kind === "blacksmith" ? (ok ? `Upgrade · ${costLabel}` : "Maxed") : `Remove · ${costLabel}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="offers">
            {ev.offers.map((o, i) => {
              const shop = ev.kind === "cardShop" || ev.kind === "equipShop";
              const label = o.sold ? (shop ? "Sold" : "Taken") : shop ? `Buy · ${o.price}g` : "Take";
              return (
                <div key={o.card.uid} className={`offer ${o.sold ? "sold" : ""}`}>
                  <CardView card={o.card} onClick={() => onCard(o.card)} />
                  <button className="buy" disabled={o.sold || ev.taken || o.price > run.gold} onClick={() => onTake(i)}>
                    {label}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export function EndScreen({ run, onNew, onCard }: { run: RunState; onNew: () => void; onCard: (c: CardInst) => void }) {
  return (
    <div className="end">
      <h1>The spirits return to the sky</h1>
      <div className="end-stats">
        <div>
          <b>{run.losses}</b>
          <span>fights lost</span>
        </div>
        <div>
          <b>{run.goldEarned}</b>
          <span>gold earned</span>
        </div>
        <div>
          <b>{run.seed}</b>
          <span>seed</span>
        </div>
      </div>
      <h2>Final deck</h2>
      <div className="card-grid">
        {run.deck.map((c) => (
          <CardView key={c.uid} card={c} onClick={() => onCard(c)} />
        ))}
      </div>
      <button className="primary big" onClick={onNew}>
        New run
      </button>
    </div>
  );
}
