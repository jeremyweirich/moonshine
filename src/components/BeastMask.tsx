import { useId, useMemo } from "react";
import type { BeastKind } from "../data/beasts";
import { beastLayers, type BeastFilter, type BeastLook } from "./beastPaint";

/**
 * A spirit mask: layered watercolor SVG (look "ink") or a pale starlight outline for the sky (look "astral").
 * Fills its container; give the container a size.
 */
export function BeastMask({ kind, look = "ink" }: { kind: BeastKind; look?: BeastLook }) {
  const layers = useMemo(() => beastLayers(kind, look), [kind, look]);
  // Filter ids must be unique per instance; useId's characters aren't all safe inside url(#…).
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const url = (f: BeastFilter) => `url(#bm${uid}-${f})`;
  const id = (f: BeastFilter) => `bm${uid}-${f}`;
  return (
    <svg viewBox="-5 -5 110 110" aria-hidden="true" className="beast-mask" style={{ filter: layers.glow }}>
      <defs>
        <filter id={id("wash")} x="-30%" y="-30%" width="160%" height="160%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves={3} seed={4} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={3.5} xChannelSelector="R" yChannelSelector="G" result="d" />
          <feGaussianBlur in="d" stdDeviation={0.6} />
        </filter>
        <filter id={id("rough")} x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves={2} seed={2} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={1.1} xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id={id("blot")} x="-60%" y="-60%" width="220%" height="220%">
          <feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves={4} seed={9} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={24} xChannelSelector="R" yChannelSelector="G" result="d" />
          <feGaussianBlur in="d" stdDeviation={1.4} />
        </filter>
        <filter id={id("glow")} x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur in="SourceGraphic" stdDeviation={1.8} result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <g strokeLinecap="round" strokeLinejoin="round">
        {layers.fills.map((s, i) => (
          <path key={`f${i}`} d={s.d} transform={s.t || undefined} fill={s.fill} opacity={s.op} filter={url(s.f)} />
        ))}
        {layers.strokes.map((s, i) => (
          <path key={`s${i}`} d={s.d} transform={s.t || undefined} fill="none" stroke={s.stroke} strokeWidth={s.sw} opacity={s.op} filter={url("rough")} />
        ))}
        {layers.eyes.map((e, i) => (
          <path key={`e${i}`} d={e.d} transform={e.t || undefined} fill={e.c} filter={url("glow")} />
        ))}
      </g>
    </svg>
  );
}
