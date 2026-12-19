import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { enemyDef } from "../data/enemies";
import { TUNING } from "../data/tuning";
import { isHero } from "../game/cards";
import { canAfford, isValidTarget, previewBattle, validTargets, view } from "../game/fight";
import type { CardInst, FightState, PlayTarget, Step, Unit } from "../game/types";
import { EnemySprite } from "./art/Portraits";
import { CardView } from "./CardView";
import { Modal } from "./Modal";
import { UnitView, type UnitFx } from "./UnitView";

export type Pile = "draw" | "discard" | "exhaust";

interface Props {
  fight: FightState;
  /** The battle step being played back, or null when showing the live state. */
  step: Step | null;
  speed: number;
  onSpeed: () => void;
  onPlay: (uid: number, target: PlayTarget) => void;
  onEndTurn: () => void;
  /** Answers a pending choice (Trough Feast): a hand card to exhaust, or null to skip. */
  onChoose: (uid: number | null) => void;
  onCard: (card: CardInst) => void;
  onUnit: (unit: Unit) => void;
  onPile: (pile: Pile) => void;
  /** Reports where the island's ground should meet the hero row, in px from the top of the app column. */
  onHorizon?: (y: number) => void;
}

interface Drag {
  card: CardInst;
  x: number;
  y: number;
  sx: number;
  sy: number;
  t0: number;
  /** Picked up: follows the finger. */
  active: boolean;
  canDrag: boolean;
  hover: PlayTarget | null;
}

interface Float {
  id: number;
  x: number;
  y: number;
  text: string;
  kind: string;
  /** Drifts this far before it fades (the Hungry Ghost's drain). */
  to?: { dx: number; dy: number };
}

const HOLD_MS = 280;
const MOVE_PX = 8;
let floatId = 1;

const sameTarget = (a: PlayTarget | null, b: PlayTarget) => !!a && JSON.stringify(a) === JSON.stringify(b);

function fxFor(step: Step | null): Map<number, UnitFx> {
  const fx = new Map<number, UnitFx>();
  const add = (uid: number, f: UnitFx) => fx.set(uid, { ...fx.get(uid), ...f });
  const ev = step?.ev;
  if (!ev) return fx;
  if (ev.t === "attack") add(ev.from, { lunge: true });
  if (ev.t === "hit") add(ev.uid, { hit: true });
  if (ev.t === "buff") ev.uids.forEach((u) => add(u, { buff: true }));
  if (ev.t === "shield") ev.uids.forEach((u) => add(u, { shield: true }));
  if (ev.t === "dawn") add(ev.uid, { dawn: true });
  if (ev.t === "gain") add(ev.uid, { buff: true });
  if (ev.t === "heal") add(ev.uid, { buff: true });
  if (ev.t === "status") add(ev.uid, ev.kind === "ward" ? { shield: true } : { hit: true });
  if (ev.t === "move" && !ev.tumble) add(ev.uid, { buff: true });
  if (ev.t === "move" && ev.tumble) add(ev.uid, { hit: true });
  if (ev.t === "drain") add(ev.from, { hit: true });
  if (ev.t === "death") add(ev.uid, { dying: true });
  if (ev.t === "leave") ev.uids.forEach((u) => add(u, { leaving: true }));
  return fx;
}

const sign = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

export function FightScreen({ fight, step, speed, onSpeed, onPlay, onEndTurn, onChoose, onCard, onUnit, onPile, onHorizon }: Props) {
  const v = step ? step.view : view(fight);
  const interactive = !step && fight.status === "player";
  const preview = useMemo(() => (interactive ? previewBattle(fight) : null), [fight, interactive]);
  const fx = fxFor(step);
  const rootRef = useRef<HTMLDivElement>(null);
  const hpRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const [floats, setFloats] = useState<Float[]>([]);
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  dragRef.current = drag;
  // Where each unit was on the last render, so a unit that changes places slides (or tumbles) there.
  const rects = useRef(new Map<number, DOMRect>());
  const lastStep = useRef<Step | null>(null);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const ev = step && step !== lastStep.current ? step.ev : null;
    lastStep.current = step;
    const next = new Map<number, DOMRect>();
    root.querySelectorAll<HTMLElement>(".row [data-uid]").forEach((el) => {
      const uid = Number(el.dataset.uid);
      const r = el.getBoundingClientRect();
      next.set(uid, r);
      const old = rects.current.get(uid);
      if (!ev || !old || !speed || !el.animate) return;
      const dx = old.left - r.left;
      const dy = old.top - r.top;
      if (Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
      const ms = TUNING.anim.move / speed;
      if (ev.t === "move" && ev.tumble && ev.uid === uid) {
        // Knocked to the back of the row: a cartwheel along the way.
        const turn = dx < 0 ? 360 : -360;
        el.animate(
          [
            { transform: `translate(${dx}px, ${dy}px) rotate(0deg)` },
            { transform: `translate(${dx / 2}px, ${dy - 46}px) rotate(${turn / 2}deg)`, offset: 0.5 },
            { transform: `translate(0, 0) rotate(${turn}deg)` },
          ],
          { duration: ms * 1.6, easing: "ease-in-out" },
        );
      } else el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }], { duration: ms, easing: "ease-out" });
    });
    rects.current = next;
  });

  // The heroes stand on the island: its ground line follows the hero row wherever the layout puts it.
  useLayoutEffect(() => {
    const root = rootRef.current;
    const app = root?.closest(".app");
    const row = root?.querySelector(".row.heroes");
    if (!root || !app || !row || !onHorizon) return;
    const measure = () => {
      const a = app.getBoundingClientRect();
      const r = row.getBoundingClientRect();
      onHorizon(Math.round(r.top - a.top + r.height * 0.62));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    return () => ro.disconnect();
  }, [onHorizon]);

  // ---------- floating numbers and banners ----------

  useLayoutEffect(() => {
    const ev = step?.ev;
    const root = rootRef.current;
    if (!ev || !root) return;
    const rr = root.getBoundingClientRect();
    const at = (el: Element | null | undefined, dy = 0, fy = 0.35) => {
      const r = el?.getBoundingClientRect();
      return r ? { x: r.left + r.width / 2 - rr.left, y: r.top + r.height * fy - rr.top + dy } : null;
    };
    const unitAt = (uid: number) => at(root.querySelector(`[data-uid="${uid}"] .unit`));
    // Banners and loose gold go on the line between the two rows.
    const center = () => at(root.querySelector(".row.heroes"), 0, 0);
    const out: Float[] = [];
    const push = (p: { x: number; y: number } | null, text: string, kind: string) => p && out.push({ id: floatId++, ...p, text, kind });
    if (ev.t === "hit") {
      if (ev.warded) push(unitAt(ev.uid), "Ward!", "block");
      else if (ev.amount > 0) push(unitAt(ev.uid), `−${ev.amount}`, "dmg");
      else if (ev.blocked > 0) push(unitAt(ev.uid), `🛡${ev.blocked}`, "block");
    } else if (ev.t === "buff") {
      for (const uid of ev.uids) push(unitAt(uid), `${sign(ev.atk)}/${sign(ev.hp)}`, "buff");
    } else if (ev.t === "shield") {
      for (const uid of ev.uids) push(unitAt(uid), `+${ev.n}🛡`, "shield");
    } else if (ev.t === "heal") {
      push(unitAt(ev.uid), ev.grow ? `+${ev.amount} · +${ev.grow} max` : `+${ev.amount}`, "buff");
    } else if (ev.t === "status") {
      push(unitAt(ev.uid), `+${ev.n} ${ev.kind === "ward" ? "Ward" : ev.kind === "chill" ? "Chill" : "Poison"}`, ev.kind);
    } else if (ev.t === "echo") {
      push(center(), "The next card is copied", "banner small");
    } else if (ev.t === "dawn") {
      push(unitAt(ev.uid), "☀", "dawn");
    } else if (ev.t === "gain") {
      push(unitAt(ev.uid), `+${ev.text}`, "buff");
    } else if (ev.t === "gold") {
      // Fight rewards come in a burst; stack them under the victory banner instead of on top of each other.
      const dy = ev.label === "Victory" ? 0 : 40;
      push(
        ev.uid ? unitAt(ev.uid) : at(root.querySelector(".row.heroes"), dy, 0),
        `+${ev.amount}g${ev.uid ? "" : ` ${ev.label}`}`,
        ev.uid ? "gold" : "gold loose",
      );
    } else if (ev.t === "playerHit") {
      push(at(hpRef.current, -10), `−${ev.amount}`, "dmg player");
    } else if (ev.t === "playerHeal") {
      if (ev.amount > 0) push(at(hpRef.current, -10), `+${ev.amount} ✦`, "buff player");
    } else if (ev.t === "drain") {
      const from = unitAt(ev.from);
      const to = unitAt(ev.to);
      if (from && to) out.push({ id: floatId++, ...from, text: `−${ev.text}`, kind: "drain", to: { dx: to.x - from.x, dy: to.y - from.y } });
    } else if (ev.t === "phase") {
      const text =
        ev.phase === "start"
          ? `Round ${ev.round}`
          : ev.phase === "dusk"
            ? "Dusk"
            : ev.phase === "hero"
              ? "Heroes attack"
              : ev.phase === "enemy"
                ? "Enemies attack"
                : "";
      if (text) push(center(), text, "banner");
    } else if (ev.t === "win") push(at(root.querySelector(".row.heroes"), -56, 0), "Victory!", "banner win");
    else if (ev.t === "lose") push(center(), "Defeated", "banner lose");
    if (!out.length) return;
    setFloats((f) => [...f, ...out]);
    const life = 1000 / Math.sqrt(speed || 1);
    const ids = new Set(out.map((f) => f.id));
    setTimeout(() => setFloats((f) => f.filter((x) => !ids.has(x.id))), life);
  }, [step, speed]);

  // ---------- drag and drop ----------

  const targets = drag?.active ? validTargets(fight, drag.card) : [];
  const glows = (t: PlayTarget) => targets.some((x) => sameTarget(x, t));

  function targetAt(x: number, y: number, card: CardInst): PlayTarget | null {
    const el = document.elementFromPoint(x, y);
    if (!el) return null;
    const drop = el.closest("[data-drop]")?.getAttribute("data-drop");
    if (drop) {
      const [k, n] = drop.split(":");
      let t: PlayTarget = k === "gap" ? { k: "gap", index: Number(n) } : { k: "unit", uid: Number(n) };
      if (isHero(card) && t.k === "unit") t = { k: "replace", uid: t.uid };
      if (isValidTarget(fight, card, t)) return t;
    }
    if (el.closest("[data-area]") && isValidTarget(fight, card, { k: "none" })) return { k: "none" };
    return null;
  }

  // A press held still for a moment picks the card up too.
  useEffect(() => {
    if (!drag || drag.active || !drag.canDrag) return;
    const t = setTimeout(() => {
      const d = dragRef.current;
      if (d && !d.active) setDrag({ ...d, active: true });
    }, HOLD_MS);
    return () => clearTimeout(t);
  }, [drag]);

  const down = (card: CardInst) => (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const canDrag = interactive && validTargets(fight, card).length > 0;
    setDrag({ card, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t0: Date.now(), active: false, canDrag, hover: null });
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const moved = Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > MOVE_PX;
    const active = d.active || (moved && d.canDrag);
    setDrag({ ...d, x: e.clientX, y: e.clientY, active, hover: active ? targetAt(e.clientX, e.clientY, d.card) : null });
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    setDrag(null);
    if (!d) return;
    if (d.active) {
      const t = targetAt(e.clientX, e.clientY, d.card);
      if (t) onPlay(d.card.uid, t);
    } else if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) <= MOVE_PX) {
      onCard(d.card);
    }
  };
  const cancel = () => setDrag(null);

  // ---------- layout ----------

  const heroDrag = drag?.active && isHero(drag.card) && v.heroes.length < TUNING.maxHeroes;
  const battleOrder = step && (step.phase === "hero" || step.phase === "enemy") ? step.phase : null;
  const bossHere = v.enemies.some((e) => e.boss);
  const bossIn = fight.bossRound - v.round;
  const next = fight.script.filter((a) => a.round === v.round + 1).map((a) => a.enemyId);
  const playerHit = step?.ev.t === "playerHit";

  const renderUnit = (u: Unit, i: number) => {
    const isEnemy = u.side === "enemy";
    const t: PlayTarget = !isEnemy && drag && isHero(drag.card) ? { k: "replace", uid: u.uid } : { k: "unit", uid: u.uid };
    let order: number | undefined;
    if (battleOrder === "hero" && !isEnemy) order = i + 1;
    if (battleOrder === "enemy" && isEnemy && !u.goblin && u.attack > 0) order = v.enemies.filter((e, j) => j < i && !e.goblin && e.attack > 0).length + 1;
    return (
      <UnitView
        key={u.uid}
        unit={u}
        fx={fx.get(u.uid)}
        order={order}
        incoming={preview?.damage[u.uid]}
        dies={preview?.dies[u.uid]}
        glow={glows(t)}
        hover={sameTarget(drag?.hover ?? null, t)}
        dropKey={`unit:${u.uid}`}
        onTap={() => onUnit(u)}
      />
    );
  };

  const heroRow: ReactNode[] = [];
  v.heroes.forEach((h, i) => {
    if (heroDrag) heroRow.push(<Gap key={`g${i}`} index={i} end={i === 0} hover={sameTarget(drag!.hover, { k: "gap", index: i })} />);
    heroRow.push(renderUnit(h, i));
  });
  if (heroDrag) heroRow.push(<Gap key="glast" index={v.heroes.length} end hover={sameTarget(drag!.hover, { k: "gap", index: v.heroes.length })} />);

  const durations = Object.fromEntries(Object.entries(TUNING.anim).map(([k, ms]) => [`--d-${k}`, `${speed ? ms / speed : 0}ms`])) as CSSProperties;

  return (
    <div className="fight" ref={rootRef} style={durations}>
      <div className="fight-info">
        <button className="chip" onClick={onSpeed} title="Battle speed">
          {speed ? `${speed}x` : "⚡"}
        </button>
        <span className="fight-name">{fight.name}</span>
        <span className="spacer" />
        <span>Round {v.round}</span>
        <span className={bossHere ? "boss-here" : ""}>{bossHere ? "Boss!" : bossIn > 0 ? `Boss in ${bossIn}` : ""}</span>
        {next.length > 0 && (
          <span className="next" title="Arriving next round">
            Next
            {next.map((id, i) => {
              const d = enemyDef(id);
              return (
                <i key={i} className={d.boss ? "boss" : d.goblin ? "goblin" : ""} title={d.name}>
                  <EnemySprite id={id} still />
                </i>
              );
            })}
          </span>
        )}
      </div>

      {(v.duskDawn || !!v.stampede || v.watchers.length > 0 || v.echo > 0) && (
        <div className="fight-status">
          {v.duskDawn && <span className="status-chip sun">☀ Dawn at Dusk</span>}
          {!!v.stampede && <span className="status-chip">Stampede {v.stampede}%</span>}
          {v.echo > 0 && <span className="status-chip">Next card copied{v.echo > 1 ? ` ×${v.echo}` : ""}</span>}
          {v.watchers.map((w) => (
            <span key={w.id} className="status-chip">
              {w.name} · {w.left} Dawn{w.left === 1 ? "" : "s"}
            </span>
          ))}
        </div>
      )}

      <div className="board" ref={boardRef} data-area>
        <div className="row enemies">{v.enemies.length ? v.enemies.map(renderUnit) : <span className="row-empty">No enemies</span>}</div>
        <div className={`row heroes ${heroDrag ? "dragging" : ""}`}>{heroRow.length ? heroRow : <span className="row-empty">Drag a hero here</span>}</div>
      </div>

      <div className="fight-bottom">
        <div className={`hpbar ${playerHit ? "fx-hit" : ""}`} ref={hpRef}>
          <div className="hpfill" style={{ width: `${(100 * v.playerHp) / v.maxHp}%` }} />
          {preview && preview.player > 0 && (
            <div
              className="hppreview"
              style={{
                left: `${(100 * Math.max(0, v.playerHp - preview.player)) / v.maxHp}%`,
                width: `${(100 * Math.min(v.playerHp, preview.player)) / v.maxHp}%`,
              }}
            />
          )}
          <span className="hptext">
            HP {v.playerHp}/{v.maxHp}
            {preview && preview.player > 0 && <b> −{preview.player}</b>}
          </span>
        </div>

        <div className="controls">
          <button className="pile" onClick={() => onPile("draw")}>
            Draw <b>{v.counts.draw}</b>
          </button>
          <button className="pile" onClick={() => onPile("discard")}>
            Discard <b>{v.counts.discard}</b>
          </button>
          <button className="pile" onClick={() => onPile("exhaust")}>
            Exhaust <b>{v.counts.exhaust}</b>
          </button>
          <span className="spacer" />
          <span className="actions-left" title="Actions left">
            {v.actions <= 5 ? (
              Array.from({ length: Math.max(v.actions, fight.actionsPerTurn) }, (_, i) => <i key={i} className={i < v.actions ? "on" : ""} />)
            ) : (
              <b>{v.actions}</b>
            )}
          </span>
          <button className="end-turn" disabled={!interactive} onClick={onEndTurn}>
            End turn
          </button>
        </div>

        <Hand
          cards={v.hand}
          dragging={drag?.active ? drag.card.uid : null}
          playable={(c) => interactive && canAfford(fight, c) && validTargets(fight, c).length > 0}
          onDown={down}
          onMove={move}
          onUp={up}
          onCancel={cancel}
        />
      </div>

      {drag?.active && (
        <div className="ghost" style={{ left: drag.x, top: drag.y }}>
          <CardView card={drag.card} className={drag.hover ? "will-play" : ""} />
        </div>
      )}

      {interactive && fight.choice && (
        <Modal title={fight.choice.name} onClose={() => onChoose(null)}>
          <p className="muted small">Exhaust a card from your hand to do it again?</p>
          <div className="card-grid">
            {fight.hand.map((c) => (
              <CardView key={c.uid} card={c} onClick={() => onChoose(c.uid)} />
            ))}
          </div>
          <div className="actions">
            <button className="primary" onClick={() => onChoose(null)}>
              Skip
            </button>
          </div>
        </Modal>
      )}

      <div className="floats">
        {floats.map((f) => (
          <div
            key={f.id}
            className={`float ${f.kind}`}
            style={{ left: f.x, top: f.y, ...(f.to ? ({ "--dx": `${f.to.dx}px`, "--dy": `${f.to.dy}px` } as CSSProperties) : {}) }}
          >
            {f.text}
          </div>
        ))}
      </div>
    </div>
  );
}

function Gap({ index, end, hover }: { index: number; end?: boolean; hover: boolean }) {
  return <div className={`gap ${end ? "end" : ""} ${hover ? "hover" : ""}`} data-drop={`gap:${index}`} />;
}

// ---------- hand ----------

interface HandProps {
  cards: CardInst[];
  dragging: number | null;
  playable: (c: CardInst) => boolean;
  onDown: (c: CardInst) => (e: PointerEvent<HTMLDivElement>) => void;
  onMove: (e: PointerEvent<HTMLDivElement>) => void;
  onUp: (e: PointerEvent<HTMLDivElement>) => void;
  onCancel: () => void;
}

const CARD_W = 84;

function Hand({ cards, dragging, playable, onDown, onMove, onUp, onCancel }: HandProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(360);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  const n = cards.length;
  const spacing = n > 1 ? Math.min(CARD_W + 6, (width - CARD_W - 8) / (n - 1)) : 0;
  const total = CARD_W + spacing * (n - 1);
  const mid = (n - 1) / 2;
  return (
    <div className="hand" ref={ref}>
      {cards.map((c, i) => {
        const off = i - mid;
        const style: CSSProperties = {
          left: (width - total) / 2 + i * spacing,
          transform: `translateY(${off * off * 1.6}px) rotate(${off * Math.min(4, 16 / n)}deg)`,
          zIndex: i,
          visibility: c.uid === dragging ? "hidden" : undefined,
        };
        return (
          <CardView
            key={c.uid}
            card={c}
            dim={!playable(c)}
            className="in-hand"
            style={style}
            onPointerDown={onDown(c)}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onCancel}
          />
        );
      })}
    </div>
  );
}
