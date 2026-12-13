import { useState } from "react";
import { cardDef } from "../data/cards";
import { enemyDef } from "../data/enemies";
import { BLESSINGS, eventInfo } from "../data/events";
import { TUNING } from "../data/tuning";
import { fightDef, withBoss } from "../data/fights";
import { FINAL_FLOOR, islandOf, ISLANDS, LAST_FLOOR } from "../data/islands";
import { cardName } from "../game/cards";
import { canSmith, ownedUnique, promotes, smithPrice, troughPrice } from "../game/events";
import { floorCleared } from "../game/run";
import type { CardInst, EventKind, RunState } from "../game/types";
import { BeastMask } from "./BeastMask";
import { eventArtFor } from "./art/eventArt";
import { EnemySprite } from "./art/Portraits";
import { Sprite } from "./art/Sprite";
import { CardView } from "./CardView";
import { Modal } from "./Modal";

/** An event's emblem: a spirit merchant shows its mask, anything else its painting. */
function EventEmblem({ kind, spirit }: { kind: EventKind; spirit: string }) {
  const info = eventInfo(kind, spirit);
  return info.spirit ? <BeastMask kind={info.spirit} /> : <Sprite art={eventArtFor(kind)} still />;
}

export function FloorScreen({ run, onOpen, onNext }: { run: RunState; onOpen: (i: number) => void; onNext: () => void }) {
  const island = islandOf(Math.min(run.floor, LAST_FLOOR));
  const final = run.floor >= FINAL_FLOOR;
  return (
    <div className="floor">
      <div className="floor-head">
        <p className="floor-isle">{ISLANDS[island - 1].name}</p>
        <h2>{final ? "The final boss" : `Floor ${run.floor}`}</h2>
        {!final && <p className="floor-hint">Open every event and win the fight</p>}
      </div>
      <div className={`tiles ${final ? "single" : ""}`}>
        {run.nodes.map((node, i) => {
          if (node.kind === "fight") {
            const def = withBoss(fightDef(node.fightId!), node.bossId);
            const boss = def.script.map((a) => enemyDef(a.enemyId)).find((e) => e.boss)!;
            return (
              <button key={i} className={`tile fight ${node.done ? "done" : ""}`} disabled={node.done} onClick={() => onOpen(i)}>
                <span className="tile-kind">Fight</span>
                <span className="tile-art">
                  <EnemySprite id={boss.id} still={node.done} />
                </span>
                <span className="tile-name">{def.name}</span>
                <span className="tile-line">Boss: {boss.title ?? boss.name}</span>
                {node.done && <span className="tile-done">✓</span>}
              </button>
            );
          }
          const ev = eventInfo(node.kind, run.spirit);
          return (
            <button key={i} className={`tile event ev-${node.kind} ${node.done ? "visited" : ""}`} onClick={() => onOpen(i)}>
              <span className="tile-kind">{ev.spirit ? "Merchant" : "Event"}</span>
              <span className="tile-art">
                <EventEmblem kind={node.kind} spirit={run.spirit} />
              </span>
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
  onBless: (i: number) => void;
  onUpgrade: (uid: number) => void;
  onRemove: (uid: number) => void;
  onCard: (card: CardInst) => void;
  onClose: () => void;
}

export function EventPanel({ run, onTake, onBless, onUpgrade, onRemove, onCard, onClose }: EventProps) {
  const ev = run.event!;
  const info = eventInfo(ev.kind, run.spirit);
  const [chosen, setChosen] = useState<CardInst | null>(null);
  const smith = ev.kind === "blacksmith";
  const deckService = ev.kind === "blacksmith" || ev.kind === "trough";
  const cost = ev.kind === "blacksmith" ? smithPrice(run) : ev.kind === "trough" ? troughPrice(run) : 0;
  // Pig eats the cards you give it; the plain stall just takes them away.
  const verb = smith ? "Upgrade" : info.spirit === "pig" ? "Feed" : "Remove";
  const costLabel = cost ? `${cost}g` : "Free";
  return (
    <div className="backdrop">
      <div className="panel event-panel" role="dialog" aria-label={info.name}>
        <div className="panel-head">
          <div className="title">
            <span className="event-art">
              <EventEmblem kind={ev.kind} spirit={run.spirit} />
            </span>
            <h2>{info.name}</h2>
          </div>
          <button className="close" onClick={onClose} aria-label="Leave">
            Leave
          </button>
        </div>
        <p className="muted">{info.line}</p>
        {ev.kind === "blessing" ? (
          <div className="blessings">
            {BLESSINGS.map((b, i) => (
              <div key={b.name} className={`blessing ${ev.chosen === i ? "chosen" : ""}`}>
                <span className="blessing-art">
                  <Sprite art={eventArtFor("blessing")} still />
                </span>
                <b>{b.name}</b>
                <span className="muted small">Gain {TUNING.blessingGold} gold.</span>
                <button className="buy" disabled={ev.taken} onClick={() => onBless(i)}>
                  {ev.chosen === i ? "Taken" : "Take"}
                </button>
              </div>
            ))}
          </div>
        ) : deckService ? (
          <DeckService cards={smith ? run.deck.filter(canSmith) : run.deck} verb={verb.toLowerCase()} costLabel={costLabel} onPick={setChosen} />
        ) : ev.offers.length === 0 ? (
          <p className="muted">{ev.kind === "recruit" ? "Every hero you could recruit is already promoted." : "Nothing on offer."}</p>
        ) : (
          <div className="offers">
            {ev.offers.map((o, i) => {
              const shop = ev.kind === "cardShop" || ev.kind === "equipShop";
              const label = o.sold
                ? shop
                  ? "Sold"
                  : "Taken"
                : ownedUnique(run, o.card)
                  ? "Owned"
                  : shop
                    ? `Buy · ${o.price}g`
                    : promotes(run, o.card)
                      ? "Promote"
                      : "Take";
              return (
                <div key={o.card.uid} className={`offer ${o.sold ? "sold" : ""}`}>
                  <CardView card={o.card} onClick={() => onCard(o.card)} />
                  <button className="buy" disabled={o.sold || ev.taken || o.price > run.gold || ownedUnique(run, o.card)} onClick={() => onTake(i)}>
                    {label}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
      {chosen && (
        <Modal title={`${verb} ${cardName(chosen)}?`} onClose={() => setChosen(null)}>
          {smith ? (
            <div className="detail-cards">
              <div>
                <CardView card={chosen} />
                <span className="muted small">Now</span>
              </div>
              <div className="current">
                <CardView card={chosen} lv={cardDef(chosen.id).up} upgraded />
                <span className="muted small">Upgraded</span>
              </div>
            </div>
          ) : (
            <div className="detail-cards">
              <div className="current">
                <CardView card={chosen} />
              </div>
            </div>
          )}
          <div className="actions">
            <button onClick={() => setChosen(null)}>Cancel</button>
            <button
              className="primary"
              disabled={cost > run.gold}
              onClick={() => {
                if (smith) onUpgrade(chosen.uid);
                else onRemove(chosen.uid);
                setChosen(null);
              }}
            >
              {verb} · {costLabel}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function DeckService({ cards, verb, costLabel, onPick }: { cards: CardInst[]; verb: string; costLabel: string; onPick: (c: CardInst) => void }) {
  if (!cards.length) return <p className="muted">Nothing left to {verb}.</p>;
  return (
    <>
      <p>
        Tap a card to {verb} it. Next one: <b>{costLabel}</b>
      </p>
      <div className="card-grid">
        {cards.map((c) => (
          <CardView key={c.uid} card={c} onClick={() => onPick(c)} />
        ))}
      </div>
    </>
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
