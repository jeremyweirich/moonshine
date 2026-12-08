import type { CSSProperties, PointerEvent } from "react";
import { cardDef } from "../data/cards";
import { cardName, level, levelText } from "../game/cards";
import type { CardInst, CardLevel } from "../game/types";

interface Props {
  card: CardInst;
  /** Show this level instead of the card's own (for the upgrade preview). */
  lv?: CardLevel;
  upgraded?: boolean;
  dim?: boolean;
  className?: string;
  style?: CSSProperties;
  onPointerDown?: (e: PointerEvent<HTMLDivElement>) => void;
  onPointerMove?: (e: PointerEvent<HTMLDivElement>) => void;
  onPointerUp?: (e: PointerEvent<HTMLDivElement>) => void;
  onPointerCancel?: (e: PointerEvent<HTMLDivElement>) => void;
  onClick?: () => void;
}

const CATEGORY_LABEL = { standard: "Standard", hero: "Hero", equipment: "Equipment" };

export function CardView({ card, lv, upgraded, dim, className = "", style, onClick, ...pointer }: Props) {
  const def = cardDef(card.id);
  const l = lv ?? level(card);
  const up = upgraded ?? card.up;
  const name = lv ? (up && def.rarity !== "starter" ? `${def.name}+` : def.name) : cardName(card);
  const hero = l.hero;
  return (
    <div
      className={`card cat-${def.category} rarity-${def.rarity} ${up ? "up" : ""} ${dim ? "dim" : ""} ${className}`}
      style={style}
      onClick={onClick}
      onContextMenu={(e) => e.preventDefault()}
      {...pointer}
    >
      <div className="card-cost">{l.unplayable ? "–" : l.cost}</div>
      {def.rarity !== "starter" && <div className="card-gem" title={def.rarity} />}
      <div className="card-name">{name}</div>
      {hero && (
        <div className="card-stats">
          <span className="atk">{hero.attack}</span>
          <span className="hp">{hero.hp}</span>
        </div>
      )}
      <div className="card-text">{levelText(def, l)}</div>
      <div className="card-cat">
        {CATEGORY_LABEL[def.category]}
        {hero && ` · ${hero.slots} slot${hero.slots === 1 ? "" : "s"}`}
      </div>
    </div>
  );
}
