import { countdown, countdownText, unitTag } from "../game/bosses";
import type { Unit } from "../game/types";
import { StatIcon } from "./art/Icons";
import { EnemySprite, HeroPortrait } from "./art/Portraits";

export interface UnitFx {
  lunge?: boolean;
  hit?: boolean;
  buff?: boolean;
  shield?: boolean;
  dawn?: boolean;
  dying?: boolean;
  leaving?: boolean;
}

interface Props {
  unit: Unit;
  fx?: UnitFx;
  /** Attack order shown during battle phases. */
  order?: number;
  /** Damage preview for the coming battle phase. */
  incoming?: number;
  dies?: boolean;
  glow?: boolean;
  hover?: boolean;
  dropKey?: string;
  onTap?: () => void;
}

// Heroes stand in a parchment frame with their portrait and name; enemies are free sprites floating in the sky.
export function UnitView({ unit, fx = {}, order, incoming, dies, glow, hover, dropKey, onTap }: Props) {
  const kind = unit.boss ? "boss" : unit.goblin ? "goblin" : unit.side;
  const clock = unit.side === "enemy" ? countdown(unit) : undefined;
  const hero = unit.side === "hero";
  const fxClass = ["hit", "buff", "shield", "dawn"].filter((k) => fx[k as keyof UnitFx]).map((k) => `fx-${k}`);
  return (
    <div className={`unit-slot slot-${kind} ${fx.dying ? "dying" : ""} ${fx.leaving ? "leaving" : ""}`} data-uid={unit.uid} data-drop={dropKey}>
      {order !== undefined && <div className="order">{order}</div>}
      <div className={`unit-body ${fx.lunge ? `lunge-${unit.side}` : ""}`}>
        <button
          className={`unit side-${unit.side} kind-${kind} ${fxClass.join(" ")} ${glow ? "glow" : ""} ${hover ? "hover" : ""}`}
          onClick={onTap}
          aria-label={unit.name}
        >
          <span className="unit-art">{hero ? <HeroPortrait id={unit.id} /> : <EnemySprite id={unit.id} seed={unit.uid} />}</span>
          {hero && <span className="unit-name">{unit.name}</span>}
          {unit.boss && <span className="unit-crown" aria-hidden="true" />}
          {unitTag(unit) && <span className="unit-tag">{unitTag(unit)}</span>}
          {clock && (
            <span className={`countdown ${clock.n <= 1 ? "soon" : ""}`} title={countdownText(clock)}>
              <StatIcon kind={clock.cards ? "cards" : "hourglass"} />
              <b>{clock.n}</b>
            </span>
          )}
          {unit.shield > 0 && (
            <span className="badge shield">
              <StatIcon kind="shield" />
              <b>{unit.shield}</b>
            </span>
          )}
          {(unit.ward > 0 || unit.chill > 0 || unit.poison > 0) && (
            <span className="statuses">
              {unit.ward > 0 && (
                <span className="status ward" title={`Ward ${unit.ward}`}>
                  <StatIcon kind="ward" />
                  <b>{unit.ward}</b>
                </span>
              )}
              {unit.chill > 0 && (
                <span className={`status chill ${unit.chill >= unit.attack ? "frozen" : ""}`} title={`Chill ${unit.chill}`}>
                  <StatIcon kind="chill" />
                  <b>{unit.chill}</b>
                </span>
              )}
              {unit.poison > 0 && (
                <span className="status poison" title={`Poison ${unit.poison}`}>
                  <StatIcon kind="poison" />
                  <b>{unit.poison}</b>
                </span>
              )}
            </span>
          )}
          {unit.equipment.length > 0 && (
            <span className="slots" title="Equipment">
              {unit.equipment.slice(0, 4).map((c) => (
                <i key={c.uid} />
              ))}
              {unit.equipment.length > 4 && <b>+{unit.equipment.length - 4}</b>}
            </span>
          )}
          <span className="unit-stats">
            {unit.attack > 0 || !unit.goblin ? (
              <span className="atk">
                <StatIcon kind="attack" />
                {unit.strike ?? (unit.chill > 0 ? Math.max(0, unit.attack - unit.chill) : unit.attack)}
                {unit.attacks > 1 && <small>×{unit.attacks}</small>}
              </span>
            ) : (
              <span />
            )}
            <span className={`hp ${unit.hp < unit.maxHp ? "hurt" : ""}`}>
              <StatIcon kind="heart" />
              {unit.hp}
            </span>
          </span>
        </button>
      </div>
      <div className="incoming">{dies ? <span className="dies">☠ −{incoming}</span> : incoming ? <span>−{incoming}</span> : null}</div>
    </div>
  );
}
