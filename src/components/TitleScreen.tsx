import { useEffect, useState } from "react";
import { BEAST_KINDS } from "../data/beasts";
import { Rng } from "../game/rng";
import { BeastMask } from "./BeastMask";
import { Stage } from "./Stage";

// Animated title screen (art direction round 4, docs/art/round4/Title4.dc.html), drawn on a 390×844 stage.
// Layout, top to bottom, about 6:3:1: sky with the title and constellations / a band of drifting clouds / an earth sliver.

const r2 = (v: number) => Math.round(v * 100) / 100;

/** Everything random on the title is seeded, so it looks the same every time. */
function titleArt() {
  const rng = new Rng(11);
  const rnd = () => rng.next();

  const stars = Array.from({ length: 90 }, () => {
    const big = rnd() < 0.1;
    return {
      x: r2(rnd() * 388),
      y: r2(Math.pow(rnd(), 1.5) * 640),
      r: r2(big ? 2.2 + rnd() * 1.2 : 0.8 + rnd() * 1.1),
      a: r2(0.4 + rnd() * 0.55),
      d: r2(2 + rnd() * 4),
      dl: r2(rnd() * 5),
    };
  });

  // "ZODIAC" as constellations: star points along each letter's strokes on a 4×6 grid,
  // each letter with its own size and vertical offset, and a little seeded jitter.
  const u = 10.5;
  const gap = 1.7;
  const cy = 58;
  const sz = [1.25, 0.84, 1.06, 0.78, 1.16, 0.92];
  const lift = [-0.7, 1.0, -0.2, 1.4, -0.9, 0.5];
  const letters: [number, number][][][] = [
    [[[0, 0], [4, 0], [0, 6], [4, 6]]],
    [[[1, 0], [3, 0], [4, 1.5], [4, 4.5], [3, 6], [1, 6], [0, 4.5], [0, 1.5], [1, 0]]],
    [[[0, 0], [2.5, 0], [4, 1.5], [4, 4.5], [2.5, 6], [0, 6], [0, 0]]],
    [[[1, 0], [3, 0]], [[2, 0], [2, 6]], [[1, 6], [3, 6]]],
    [[[0, 6], [2, 0], [4, 6]], [[0.83, 3.5], [3.17, 3.5]]],
    [[[4, 1], [3, 0], [1, 0], [0, 1.5], [0, 4.5], [1, 6], [3, 6], [4, 5]]],
  ];
  const jitter = new Map<string, [number, number]>();
  const J = (x: number, y: number) => {
    const k = `${x.toFixed(1)},${y.toFixed(1)}`;
    if (!jitter.has(k)) jitter.set(k, [(rnd() - 0.5) * 0.35, (rnd() - 0.5) * 0.35]);
    return jitter.get(k)!;
  };
  const lines: string[] = [];
  const seen = new Set<string>();
  const pts: { x: number; y: number; r: number }[] = [];
  const add = (x: number, y: number, r: number) => {
    const k = `${Math.round(x)},${Math.round(y)}`;
    if (seen.has(k)) return;
    seen.add(k);
    pts.push({ x: r2(x), y: r2(y), r });
  };
  const total = sz.reduce((t, v) => t + 4 * v * u, 0) + 5 * gap * u;
  let bx = (350 - total) / 2;
  letters.forEach((strokes, i) => {
    const s = sz[i];
    for (const poly of strokes) {
      const P = poly.map(([x, y]) => {
        const j = J(i * 10 + x, y);
        return [bx + (x + j[0]) * s * u, cy + ((y - 3 + j[1]) * s + lift[i]) * u];
      });
      lines.push(P.map((q) => `${r2(q[0])},${r2(q[1])}`).join(" "));
      P.forEach((q, j) => {
        add(q[0], q[1], 2.7);
        // Long strokes get a smaller star halfway along.
        if (j > 0) {
          const p0 = P[j - 1];
          if (Math.hypot(q[0] - p0[0], q[1] - p0[1]) > 3 * u) add((q[0] + p0[0]) / 2, (q[1] + p0[1]) / 2, 1.6);
        }
      });
    }
    bx += (4 * s + gap) * u;
  });
  const dots = pts.map((p) => ({ ...p, dl: r2(rnd() * 3) }));
  const k = 7.5;
  const glints = pts
    .filter((p, i) => i % 3 === 0 && p.r > 2)
    .map((p) => ({
      d: `M${p.x} ${p.y - k}Q${p.x} ${p.y} ${p.x + k} ${p.y}Q${p.x} ${p.y} ${p.x} ${p.y + k}Q${p.x} ${p.y} ${p.x - k} ${p.y}Q${p.x} ${p.y} ${p.x} ${p.y - k}Z`,
      dl: r2(rnd() * 4.5),
    }));

  // Cloud wisps: arc segments concentric with the earth (center 195,1662).
  const wisp = (deg: number, len: number, R: number, sw: number, op: number) => {
    const a1 = ((deg - len / 2) * Math.PI) / 180;
    const a2 = ((deg + len / 2) * Math.PI) / 180;
    const P = (a: number) => `${r2(195 + R * Math.sin(a))} ${r2(1662 - R * Math.cos(a))}`;
    return { d: `M${P(a1)}A${R} ${R} 0 0 1 ${P(a2)}`, sw, op };
  };
  const wispsA = [wisp(-16, 6, 948, 5, 0.35), wisp(-7, 9, 935, 7, 0.3), wisp(3, 5, 958, 4, 0.4), wisp(12, 8, 940, 6, 0.3), wisp(21, 6, 952, 5, 0.35), wisp(-25, 7, 942, 6, 0.3)];
  const wispsB = [wisp(-12, 10, 972, 3, 0.25), wisp(-1, 7, 985, 3.5, 0.22), wisp(9, 11, 968, 3, 0.25), wisp(19, 7, 990, 2.5, 0.2), wisp(-22, 8, 980, 3, 0.22)];

  return { stars, lines, dots, glints, wispsA, wispsB };
}

const ART = titleArt();

/** Where each of the twelve sky masks sits. */
const MASK_POS: [number, number][] = [
  [22, 108], [104, 50], [196, 96], [250, 26], [304, 116], [30, 312],
  [140, 340], [236, 318], [318, 346], [84, 420], [190, 444], [290, 426],
];

/** Every few seconds the next mask in the sky brightens. */
const LIGHT_EVERY_MS = 2800;

export function TitleScreen({ onBegin }: { onBegin: () => void }) {
  const [lit, setLit] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setLit((n) => (n + 1) % BEAST_KINDS.length), LIGHT_EVERY_MS);
    return () => clearInterval(t);
  }, []);

  return (
    <Stage className="title-stage" outside="#05071A">
      <svg aria-hidden="true" width="390" height="844" className="title-sky">
        <defs>
          <filter id="t4-wash" x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves={4} seed={3} result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale={46} xChannelSelector="R" yChannelSelector="G" result="d" />
            <feGaussianBlur in="d" stdDeviation={2.5} />
          </filter>
          <filter id="t4-soft" x="-50%" y="-50%" width="200%" height="200%">
            <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves={3} seed={7} result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale={14} xChannelSelector="R" yChannelSelector="G" result="d" />
            <feGaussianBlur in="d" stdDeviation={3} />
          </filter>
          <filter id="t4-rough" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves={2} seed={5} result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale={5} xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <filter id="t4-grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={3} seed={2} />
            <feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.25  0 0 0 0 0.15  0 0 0 0.7 0" />
          </filter>
          <filter id="t4-edge" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves={2} seed={9} result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale={3} xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <clipPath id="t4-earth">
            <circle cx="195" cy="1662" r="900" />
          </clipPath>
          <linearGradient id="t4-shade" x1="0" y1="0" x2="0.35" y2="1">
            <stop offset="0" stopColor="#0A1020" stopOpacity="0" />
            <stop offset="1" stopColor="#0A1020" stopOpacity="0.75" />
          </linearGradient>
          <linearGradient id="t4-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#05071A" />
            <stop offset="0.55" stopColor="#141A40" />
            <stop offset="1" stopColor="#2A2A62" />
          </linearGradient>
        </defs>
        <rect x="-40" y="-40" width="470" height="924" fill="url(#t4-sky)" />
        {/* Nebula washes */}
        <path d="M-60 120C80 60 200 200 450 90V300C260 380 120 240 -60 330Z" fill="#3A3A80" opacity="0.28" filter="url(#t4-wash)" />
        <path d="M-60 520C90 470 260 560 450 480V640C280 690 100 600 -60 660Z" fill="#4E4290" opacity="0.22" filter="url(#t4-wash)" />
        <ellipse cx="195" cy="768" rx="330" ry="90" fill="#7EA8F0" opacity="0.22" filter="url(#t4-soft)" />
        {/* Moon */}
        <circle cx="346" cy="52" r="56" fill="#D9A24A" opacity="0.18" filter="url(#t4-soft)" />
        <circle cx="346" cy="52" r="26" fill="#EFE2C0" opacity="0.95" filter="url(#t4-edge)" />
        <circle cx="338" cy="45" r="6" fill="#C9B48C" opacity="0.35" filter="url(#t4-soft)" />
        <circle cx="354" cy="61" r="4" fill="#C9B48C" opacity="0.3" filter="url(#t4-soft)" />
        {/* Earth */}
        <circle cx="195" cy="1662" r="910" fill="#9CCBFF" opacity="0.35" filter="url(#t4-soft)" />
        <circle cx="195" cy="1662" r="900" fill="#2C5878" filter="url(#t4-edge)" />
        <g clipPath="url(#t4-earth)">
          <ellipse cx="70" cy="800" rx="80" ry="22" fill="#5C7A4A" opacity="0.85" filter="url(#t4-wash)" />
          <ellipse cx="250" cy="790" rx="64" ry="13" fill="#7D8A4E" opacity="0.8" filter="url(#t4-wash)" />
          <ellipse cx="352" cy="826" rx="56" ry="20" fill="#A08250" opacity="0.75" filter="url(#t4-wash)" />
          <ellipse cx="160" cy="838" rx="44" ry="14" fill="#5C7A4A" opacity="0.75" filter="url(#t4-wash)" />
          <path
            d="M-20 784C60 776 120 780 190 774M150 812C200 806 260 810 330 802M20 830C70 826 110 828 150 824"
            fill="none"
            stroke="#F4F0E6"
            strokeWidth="5"
            strokeLinecap="round"
            opacity="0.55"
            filter="url(#t4-soft)"
          />
          <rect x="-40" y="750" width="470" height="110" fill="url(#t4-shade)" />
        </g>
        <circle cx="195" cy="1662" r="900" fill="none" stroke="#CFE8FF" strokeWidth="2.2" opacity="0.85" filter="url(#t4-edge)" />
        {/* Clouds, in two groups slowly rocking around the earth's center */}
        <g className="title-drift">
          {ART.wispsA.map((w, i) => (
            <path key={i} d={w.d} fill="none" stroke="#F4F0FF" strokeWidth={w.sw} strokeLinecap="round" opacity={w.op} filter="url(#t4-soft)" />
          ))}
        </g>
        <g className="title-drift2">
          {ART.wispsB.map((w, i) => (
            <path key={i} d={w.d} fill="none" stroke="#DCE4FF" strokeWidth={w.sw} strokeLinecap="round" opacity={w.op} filter="url(#t4-soft)" />
          ))}
        </g>
        <rect width="390" height="844" filter="url(#t4-grain)" opacity="0.3" style={{ mixBlendMode: "multiply" }} />
      </svg>

      {ART.stars.map((s, i) => (
        <div
          key={i}
          className="title-star"
          aria-hidden="true"
          style={{ left: s.x, top: s.y, width: s.r, height: s.r, background: `rgba(236,196,104,${s.a})`, animationDuration: `${s.d}s`, animationDelay: `${s.dl}s` }}
        />
      ))}

      {BEAST_KINDS.map((kind, i) => (
        <div
          key={kind}
          className="title-mask"
          aria-hidden="true"
          style={{ left: MASK_POS[i][0], top: MASK_POS[i][1], opacity: i === lit ? 0.9 : 0.13, transform: `scale(${i === lit ? 1.18 : 1})` }}
        >
          <BeastMask kind={kind} look="astral" />
        </div>
      ))}

      <div className="title-word">
        <svg viewBox="0 0 350 116" role="img" aria-label="Zodiac">
          {ART.lines.map((p, i) => (
            <polyline key={i} points={p} fill="none" stroke="#E3B54C" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round" opacity="0.45" filter="url(#t4-rough)" />
          ))}
          {ART.dots.map((d, i) => (
            <circle key={i} className="title-dot" cx={d.x} cy={d.y} r={d.r} fill="#F7DC94" style={{ animationDelay: `${d.dl}s` }} />
          ))}
          {ART.glints.map((g, i) => (
            <path key={i} className="title-glint" d={g.d} fill="#FFF4D6" style={{ animationDelay: `${g.dl}s` }} />
          ))}
        </svg>
      </div>

      <div className="title-begin">
        <button className="parchment-btn" onClick={onBegin}>
          Begin
        </button>
      </div>
    </Stage>
  );
}
