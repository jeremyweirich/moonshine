import type { Unit } from "../game/types";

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

export function UnitView({ unit, fx = {}, order, incoming, dies, glow, hover, dropKey, onTap }: Props) {
  const kind = unit.boss ? "boss" : unit.goblin ? "goblin" : unit.side;
  return (
    <div
      className={`unit-slot ${fx.dying ? "dying" : ""} ${fx.leaving ? "leaving" : ""}`}
      data-uid={unit.uid}
      data-drop={dropKey}
    >
      {order !== undefined && <div className="order">{order}</div>}
      <div className={`unit-body ${fx.lunge ? `lunge-${unit.side}` : ""}`}>
        <button
          className={`unit kind-${kind} ${fx.hit ? "fx-hit" : ""} ${fx.buff ? "fx-buff" : ""} ${fx.shield ? "fx-shield" : ""} ${fx.dawn ? "fx-dawn" : ""} ${glow ? "glow" : ""} ${hover ? "hover" : ""}`}
          onClick={onTap}
        >
          {unit.shield > 0 && <span className="badge shield">{unit.shield}</span>}
          {unit.equipment.length > 0 && (
            <span className="slots" title="Equipment">
              {unit.equipment.slice(0, 4).map((c) => (
                <i key={c.uid} className="full" />
              ))}
              {unit.equipment.length > 4 && <b>+{unit.equipment.length - 4}</b>}
            </span>
          )}
          <span className="unit-name">{unit.name}</span>
          <span className="unit-stats">
            <span className="atk">
              {unit.attack}
              {unit.attacks > 1 && <small>×{unit.attacks}</small>}
            </span>
            <span className={`hp ${unit.hp < unit.maxHp ? "hurt" : ""}`}>{unit.hp}</span>
          </span>
        </button>
      </div>
      <div className="incoming">{dies ? <span className="dies">☠ −{incoming}</span> : incoming ? <span>−{incoming}</span> : null}</div>
    </div>
  );
}
