import { BEAST_KINDS, type BeastKind } from "../../data/beasts";
import { BeastMask } from "../BeastMask";
import { enemyArt } from "./enemyArt";
import { FALLBACK_HERO, HERO_ART } from "./heroArt";
import { Sprite } from "./Sprite";

const isBeast = (id: string): id is BeastKind => (BEAST_KINDS as readonly string[]).includes(id);

/** A hero's portrait: its spirit mask for a starting hero (card id = spirit), else its painting. */
export function HeroPortrait({ id }: { id: string }) {
  if (isBeast(id)) return <BeastMask kind={id} look="ink" />;
  return <Sprite art={HERO_ART[id] ?? FALLBACK_HERO} still />;
}

/** An enemy sprite. `still` turns the idle motion off (icons, previews). */
export function EnemySprite({ id, still, seed = 0 }: { id: string; still?: boolean; seed?: number }) {
  return <Sprite art={enemyArt(id)} still={still} delay={-((seed * 0.37) % 3)} />;
}
