import { useState } from "react";
import { DEFAULT_SPIRIT, SPIRITS, type BeastKind } from "../data/beasts";
import { BeastMask } from "./BeastMask";

// Spirit select (art direction round 4, docs/art/round4/Select4.dc.html): a 3×4 grid of masks on parchment,
// and a detail panel with the picked spirit's name, complexity and blurb. The parchment fills the screen; the grid
// and panel sit in a centered column, and the grid's rows share whatever height the panel leaves.

/** Small vertical offsets so the grid feels hand-placed (no rotation). */
const TILE_DY = [2, -3, 4, -2, 3, -4, 3, -1, 2, -3, 4, -2];

const STAR_PATH = "M10 1.5L12.6 7.2L18.8 7.8L14.1 11.9L15.5 18L10 14.8L4.5 18L5.9 11.9L1.2 7.8L7.4 7.2Z";

export function ClassSelect({ onBegin, onBack, onLibrary }: { onBegin: (spirit: BeastKind) => void; onBack: () => void; onLibrary: () => void }) {
  const [picked, setPicked] = useState<BeastKind>(DEFAULT_SPIRIT);
  const spirit = SPIRITS.find((s) => s.kind === picked)!;
  return (
    <div className="select-screen">
      <svg aria-hidden="true" className="select-paper" viewBox="0 0 390 844" preserveAspectRatio="none">
        <defs>
          <filter id="s4-rough" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves={2} seed={8} result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale={4} xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <filter id="s4-wash" x="-30%" y="-30%" width="160%" height="160%">
            <feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves={4} seed={6} result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale={30} xChannelSelector="R" yChannelSelector="G" result="d" />
            <feGaussianBlur in="d" stdDeviation={2} />
          </filter>
          <filter id="s4-grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={3} seed={4} />
            <feColorMatrix values="0 0 0 0 0.4  0 0 0 0 0.28  0 0 0 0 0.16  0 0 0 0.8 0" />
          </filter>
        </defs>
        <circle cx="20" cy="40" r="150" fill="#3E527E" opacity="0.16" filter="url(#s4-wash)" />
        <circle cx="380" cy="560" r="170" fill="#B8742E" opacity="0.13" filter="url(#s4-wash)" />
        <circle cx="60" cy="820" r="120" fill="#5A4A7A" opacity="0.12" filter="url(#s4-wash)" />
        <rect width="390" height="844" filter="url(#s4-grain)" opacity="0.4" style={{ mixBlendMode: "multiply" }} />
      </svg>
      <div className="select-col">
        <div className="select-grid">
          {SPIRITS.map((s, i) => {
            const on = s.kind === picked;
            return (
              <button
                key={s.kind}
                className={`select-tile ${on ? "on" : ""}`}
                aria-pressed={on}
                aria-label={s.name}
                onClick={() => setPicked(s.kind)}
                style={{ transform: `translateY(${TILE_DY[i]}px)` }}
              >
                <svg aria-hidden="true" viewBox="0 0 112 134" preserveAspectRatio="none" className="select-frame">
                  <path
                    d="M4 4L108 4L108 130L4 130Z"
                    fill="none"
                    stroke={on ? "#8E2A26" : "rgba(30,22,18,0.55)"}
                    strokeWidth={on ? 3 : 1.4}
                    filter="url(#s4-rough)"
                  />
                </svg>
                <div className="select-mask">
                  <BeastMask kind={s.kind} look="ink" />
                </div>
                <span className="select-name">{s.name}</span>
                {on && <div className="select-seal" aria-hidden="true" />}
              </button>
            );
          })}
        </div>

        <div className="select-detail">
          <svg aria-hidden="true" viewBox="0 0 358 200" preserveAspectRatio="none" className="select-frame">
            <path d="M3 3L355 3L355 197L3 197Z" fill="rgba(30,22,18,0.06)" stroke="#1E1612" strokeWidth="2" filter="url(#s4-rough)" />
          </svg>
          <div className="select-head">
            <span className="select-title">{spirit.name}</span>
            <div className="select-complexity">
              <span>Complexity</span>
              <div role="img" aria-label={`Complexity ${spirit.complexity} of 3`} className="select-stars">
                {[0, 1, 2].map((k) => (
                  <svg key={k} aria-hidden="true" viewBox="0 0 20 20">
                    <path d={STAR_PATH} fill={k < spirit.complexity ? "#C9932E" : "transparent"} stroke="#5A4020" strokeWidth="1.3" strokeLinejoin="round" />
                  </svg>
                ))}
              </div>
            </div>
          </div>
          <p className="select-blurb">{spirit.blurb}</p>
          <div className="select-actions">
            <button className="select-back" onClick={onBack}>
              Back
            </button>
            <button className="select-back" onClick={onLibrary}>
              Card library
            </button>
            <button className="ink-btn" disabled={!spirit.playable} onClick={() => onBegin(picked)}>
              {spirit.playable ? "Begin" : "Coming soon"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
