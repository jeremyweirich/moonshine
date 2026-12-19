import type { CSSProperties, PointerEvent, ReactNode } from "react";
import { cardDef } from "../data/cards";
import { cardCost, cardElement, cardName, costText, level, levelText } from "../game/cards";
import type { CardInst, CardLevel, Category } from "../game/types";
import { CategoryIcon, ELEMENT_COLOR, ElementBadge, StatIcon } from "./art/Icons";
import { HeroPortrait } from "./art/Portraits";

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

/** Card text with its numbers set apart: the serif's old-style figures read poorly at this size. */
function withNumbers(text: string): ReactNode[] {
  return text.split(/([+−-]?\d+)/).map((s, i) =>
    i % 2 ? (
      <b key={i} className="num">
        {s}
      </b>
    ) : (
      s
    ),
  );
}

/** Long names get a smaller size, and the longest may wrap to two lines in the name band. */
const nameSize = (name: string) => (name.length <= 8 ? "" : name.length <= 10 ? "name-m" : "name-l");

/** Player-facing category names: the design docs' "actions" are standard cards in the code. */
export const CATEGORY_LABEL: Record<Category, string> = { standard: "Action", hero: "Hero", equipment: "Equipment", nightmare: "Nightmare" };

// Each category has its own frame (CSS: .cat-hero arched indigo, .cat-standard ink, .cat-equipment riveted bronze,
// .cat-nightmare torn violet),
// and the element tints the parchment and shows as a badge in the footer.
export function CardView({ card, lv, upgraded, dim, className = "", style, onClick, ...pointer }: Props) {
  const def = cardDef(card.id);
  const l = lv ?? level(card);
  const up = upgraded ?? card.up;
  const name = lv ? (up && def.rarity !== "starter" ? `${def.name}+` : def.name) : cardName(card);
  const hero = l.hero;
  const el = cardElement(def);
  // A card a boss made for this fight only (The Prankster's gifts).
  const text = (card.temp && !l.temporary ? "Temporary. " : "") + levelText(def, l);
  const vars = { ...style, "--el": el ? ELEMENT_COLOR[el] : "transparent" } as CSSProperties;
  return (
    <div
      className={`card cat-${def.category} rarity-${def.rarity} ${up ? "up" : ""} ${dim ? "dim" : ""} ${className}`}
      style={vars}
      onClick={onClick}
      onContextMenu={(e) => e.preventDefault()}
      {...pointer}
    >
      <div className={`card-cost ${!lv && card.discount ? "cheaper" : ""}`}>{costText(l, lv ? l.cost : cardCost(card))}</div>
      {def.rarity !== "starter" && <div className="card-gem" title={def.rarity} />}
      <div className={`card-name ${nameSize(name)}`}>{name}</div>
      {hero && (
        <div className="card-hero">
          <span className="stat atk">
            <StatIcon kind="attack" />
            {hero.attack}
          </span>
          <div className="card-portrait">
            <HeroPortrait id={def.id} />
          </div>
          <span className="stat hp">
            <StatIcon kind="heart" />
            {hero.hp + (card.bonusHp ?? 0)}
          </span>
        </div>
      )}
      <div className={`card-text ${text.length > (hero ? 44 : 72) ? "text-long" : ""}`}>{withNumbers(text)}</div>
      <div className="card-foot">
        <CategoryIcon category={def.category} />
        <span className="card-cat">{CATEGORY_LABEL[def.category]}</span>
        {hero && (
          <span className="card-slots" title={`${hero.slots + (card.slots ?? 0)} equipment slot${hero.slots + (card.slots ?? 0) === 1 ? "" : "s"}`}>
            {"◆".repeat(hero.slots + (card.slots ?? 0))}
          </span>
        )}
        <ElementBadge element={el} />
      </div>
    </div>
  );
}
