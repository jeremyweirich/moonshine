import { useMemo } from "react";
import { circle, spriteLayers, type Art } from "./paint";

/**
 * Paints an Art on a 100×100 box. Fills its container. Filters come from ArtDefs.
 * `delay` offsets the idle motion (seconds, usually negative) so a row of the same enemy doesn't move in step.
 */
export function Sprite({ art, className = "", still, delay }: { art: Art; className?: string; still?: boolean; delay?: number }) {
  const { paint, glow } = useMemo(() => spriteLayers(art), [art]);
  return (
    <svg
      viewBox="-4 -4 108 108"
      aria-hidden="true"
      className={`sprite ${art.anim && !still ? `sprite-${art.anim}` : ""} ${className}`}
      style={delay ? { animationDelay: `${delay}s` } : undefined}
    >
      {art.aura && <path d={circle(50, 56, 34)} fill={art.aura} opacity={0.3} filter="url(#zs-blot)" />}
      <g className="sprite-body">
        <g filter="url(#zs-paint)" strokeLinecap="round" strokeLinejoin="round">
          {paint.map((l, i) =>
            l.k === "f" ? (
              <path key={i} d={l.d} transform={l.t} fill={l.fill} opacity={l.op} />
            ) : (
              <path key={i} d={l.d} transform={l.t} fill="none" stroke={l.stroke} strokeWidth={l.w} opacity={l.op} />
            ),
          )}
        </g>
        {glow.length > 0 && (
          <g filter="url(#zs-glow)" className="sprite-glow">
            {glow.map((l, i) => (
              <path key={i} d={l.d} transform={l.t} fill={l.fill} opacity={l.op} />
            ))}
          </g>
        )}
      </g>
    </svg>
  );
}
