import { ALL_CARDS } from "../../data/cards";
import { ENEMIES } from "../../data/enemies";
import { ISLANDS } from "../../data/islands";
import { CardView } from "../CardView";
import type { Category, Element, EventKind } from "../../game/types";
import { EVENT_ART } from "./eventArt";
import { HERO_ART } from "./heroArt";
import { IslandScene } from "./IslandScene";
import { CategoryIcon, ElementBadge, ElementIcon, ELEMENT_COLOR, StatIcon, type StatIconKind } from "./Icons";
import { EnemySprite, HeroPortrait } from "./Portraits";
import { Sprite } from "./Sprite";

// A reference sheet of the game's art, at ?art. Not linked from the game; for reviewing sprites and icons.

const SKIES = ["#E8A07A", "#9FB4CC", "#1E1C48"];
const ELEMENTS: Element[] = ["wood", "fire", "earth", "metal", "water", "astral"];
const CATEGORIES: Category[] = ["hero", "standard", "equipment", "nightmare"];
const STATS: StatIconKind[] = ["attack", "heart", "shield", "ward", "chill", "poison", "coin", "sun"];

export function ArtSheet() {
  return (
    <div className="art-sheet">
      <h1>Zodiac art sheet</h1>
      <h2>Islands</h2>
      <div className="art-scenes">
        {ISLANDS.map((isl, i) => (
          <figure key={isl.name}>
            <div className="art-scene">
              <IslandScene island={i + 1} horizon="58%" />
            </div>
            <figcaption>{isl.name}</figcaption>
          </figure>
        ))}
      </div>
      <h2>Cards</h2>
      <div className="art-cards">
        {ALL_CARDS.map((c, i) => (
          <CardView key={c.id} card={{ uid: i, id: c.id, up: false }} />
        ))}
      </div>
      <h2>Enemies</h2>
      <div className="art-grid">
        {ENEMIES.map((e) => (
          <figure key={e.id}>
            <div className="art-skies">
              {SKIES.map((bg) => (
                <div key={bg} className="art-cell" style={{ background: bg }}>
                  <EnemySprite id={e.id} />
                </div>
              ))}
            </div>
            <figcaption>{e.name}</figcaption>
          </figure>
        ))}
      </div>
      <h2>Heroes</h2>
      <div className="art-grid">
        {["ox", ...Object.keys(HERO_ART), "unknown"].map((id) => (
          <figure key={id}>
            <div className="art-cell parchment">
              <HeroPortrait id={id} />
            </div>
            <figcaption>{id}</figcaption>
          </figure>
        ))}
      </div>
      <h2>Events</h2>
      <div className="art-grid">
        {(Object.keys(EVENT_ART) as EventKind[]).map((k) => (
          <figure key={k}>
            <div className="art-cell parchment">
              <Sprite art={EVENT_ART[k]} />
            </div>
            <figcaption>{k}</figcaption>
          </figure>
        ))}
      </div>
      <h2>Icons</h2>
      <div className="art-icons">
        {ELEMENTS.map((el) => (
          <span key={el} style={{ color: ELEMENT_COLOR[el] }}>
            <ElementIcon element={el} />
          </span>
        ))}
        {ELEMENTS.map((el) => (
          <ElementBadge key={el} element={el} />
        ))}
        <ElementBadge />
        {CATEGORIES.map((c) => (
          <CategoryIcon key={c} category={c} />
        ))}
        {STATS.map((s) => (
          <StatIcon key={s} kind={s} />
        ))}
      </div>
    </div>
  );
}
