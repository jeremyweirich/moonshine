import { useEffect, useMemo, useState } from "react";
import { BEAST_KINDS } from "../data/beasts";
import { Rng } from "../game/rng";
import { BeastMask } from "./BeastMask";
import { useViewport } from "./useViewport";

// Animated title screen (art direction round 4, docs/art/round4/Title4.dc.html), laid out on the real screen.
// Layout, top to bottom, about 6:3:1: sky with the title and constellations / a band of drifting clouds / an earth sliver.
// The art was designed at 390×844; that stays the reference, and every other shape stretches the bands to fit:
// the sky fills the whole width, the masks spread over a centered column, the earth keeps its curve.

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
    [
      [
        [0, 0],
        [4, 0],
        [0, 6],
        [4, 6],
      ],
    ],
    [
      [
        [1, 0],
        [3, 0],
        [4, 1.5],
        [4, 4.5],
        [3, 6],
        [1, 6],
        [0, 4.5],
        [0, 1.5],
        [1, 0],
      ],
    ],
    [
      [
        [0, 0],
        [2.5, 0],
        [4, 1.5],
        [4, 4.5],
        [2.5, 6],
        [0, 6],
        [0, 0],
      ],
    ],
    [
      [
        [1, 0],
        [3, 0],
      ],
      [
        [2, 0],
        [2, 6],
      ],
      [
        [1, 6],
        [3, 6],
      ],
    ],
    [
      [
        [0, 6],
        [2, 0],
        [4, 6],
      ],
      [
        [0.83, 3.5],
        [3.17, 3.5],
      ],
    ],
    [
      [
        [4, 1],
        [3, 0],
        [1, 0],
        [0, 1.5],
        [0, 4.5],
        [1, 6],
        [3, 6],
        [4, 5],
      ],
    ],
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

  return { stars, lines, dots, glints };
}

const ART = titleArt();

// Cloud wisps, as designed for an earth of radius 900 at 390×844: [degrees, length in degrees, radius, width, opacity].
const WISPS_A: number[][] = [
  [-16, 6, 948, 5, 0.35],
  [-7, 9, 935, 7, 0.3],
  [3, 5, 958, 4, 0.4],
  [12, 8, 940, 6, 0.3],
  [21, 6, 952, 5, 0.35],
  [-25, 7, 942, 6, 0.3],
];
const WISPS_B: number[][] = [
  [-12, 10, 972, 3, 0.25],
  [-1, 7, 985, 3.5, 0.22],
  [9, 11, 968, 3, 0.25],
  [19, 7, 990, 2.5, 0.2],
  [-22, 8, 980, 3, 0.22],
];

/** Where everything sits on a w×h screen. */
function titleLayout(w: number, h: number) {
  const sy = h / 844;
  // The masks and the word stay within a centered column; the sky and earth span the whole screen.
  const col = Math.min(w, 560);
  const left = (w - col) / 2;
  const k = Math.max(0.72, Math.min(col / 390, sy, 1.35));
  const er = Math.max(900, w * 0.8);
  const sliver = Math.max(64, h * 0.097);
  const ex = w / 2;
  const ey = h - sliver + er;
  // Wisps keep their height above the earth (scaled to the screen) and their spread across it.
  const wisp = ([deg, len, R, sw, op]: number[]) => {
    const rr = er + (R - 900) * sy;
    const a1 = ((deg - len / 2) * Math.PI * 900) / 180 / er;
    const a2 = ((deg + len / 2) * Math.PI * 900) / 180 / er;
    const P = (a: number) => `${r2(ex + rr * Math.sin(a))} ${r2(ey - rr * Math.cos(a))}`;
    return { d: `M${P(a1)}A${r2(rr)} ${r2(rr)} 0 0 1 ${P(a2)}`, sw, op };
  };
  return {
    sx: w / 390,
    sy,
    k,
    col,
    left,
    earth: { x: ex, y: ey, r: er, top: h - sliver },
    wispsA: WISPS_A.map(wisp),
    wispsB: WISPS_B.map(wisp),
    mask: (x: number, y: number) => ({ left: left + (x / 390) * col, top: y * sy }),
  };
}

/** Where each of the twelve sky masks sits. */
const MASK_POS: [number, number][] = [
  [22, 108],
  [104, 50],
  [196, 96],
  [250, 26],
  [304, 116],
  [30, 312],
  [140, 340],
  [236, 318],
  [318, 346],
  [84, 420],
  [190, 444],
  [290, 426],
];

/** Every few seconds the next mask in the sky brightens. */
const LIGHT_EVERY_MS = 2800;

export function TitleScreen({ onBegin }: { onBegin: () => void }) {
  const [lit, setLit] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setLit((n) => (n + 1) % BEAST_KINDS.length), LIGHT_EVERY_MS);
    return () => clearInterval(t);
  }, []);
  const { w, h } = useViewport();
  const L = useMemo(() => titleLayout(w, h), [w, h]);
  const E = L.earth;
  // The 390×844 nebulae and land, stretched to the screen; the land hugs the earth's top edge.
  const stretch = `scale(${r2(L.sx)} ${r2(L.sy)})`;
  const land = `translate(${r2(E.x - 195 * L.k)} ${r2(E.top - 762 * L.k)}) scale(${r2(L.k)})`;

  return (
    <div className="title-screen">
      <svg aria-hidden="true" width={w} height={h} className="title-sky">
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
            <circle cx={E.x} cy={E.y} r={E.r} />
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
        <rect x="-40" y="-40" width={w + 80} height={h + 80} fill="url(#t4-sky)" />
        {/* Nebula washes */}
        <g transform={stretch}>
          <path d="M-60 120C80 60 200 200 450 90V300C260 380 120 240 -60 330Z" fill="#3A3A80" opacity="0.28" filter="url(#t4-wash)" />
          <path d="M-60 520C90 470 260 560 450 480V640C280 690 100 600 -60 660Z" fill="#4E4290" opacity="0.22" filter="url(#t4-wash)" />
        </g>
        <ellipse cx={E.x} cy={E.top - 8} rx={Math.max(330, w * 0.85)} ry={90 * L.sy} fill="#7EA8F0" opacity="0.22" filter="url(#t4-soft)" />
        {/* Moon, in the top right of the column */}
        <g transform={`translate(${r2(Math.min(w, L.left + L.col) - 44)} ${r2(52 * Math.min(1, L.sy))})`}>
          <circle r="56" fill="#D9A24A" opacity="0.18" filter="url(#t4-soft)" />
          <circle r="26" fill="#EFE2C0" opacity="0.95" filter="url(#t4-edge)" />
          <circle cx="-8" cy="-7" r="6" fill="#C9B48C" opacity="0.35" filter="url(#t4-soft)" />
          <circle cx="8" cy="9" r="4" fill="#C9B48C" opacity="0.3" filter="url(#t4-soft)" />
        </g>
        {/* Earth */}
        <circle cx={E.x} cy={E.y} r={E.r + 10} fill="#9CCBFF" opacity="0.35" filter="url(#t4-soft)" />
        <circle cx={E.x} cy={E.y} r={E.r} fill="#2C5878" filter="url(#t4-edge)" />
        <g clipPath="url(#t4-earth)">
          <g transform={land}>
            <ellipse cx="70" cy="800" rx="80" ry="22" fill="#5C7A4A" opacity="0.85" filter="url(#t4-wash)" />
            <ellipse cx="250" cy="790" rx="64" ry="13" fill="#7D8A4E" opacity="0.8" filter="url(#t4-wash)" />
            <ellipse cx="352" cy="826" rx="56" ry="20" fill="#A08250" opacity="0.75" filter="url(#t4-wash)" />
            <ellipse cx="160" cy="838" rx="44" ry="14" fill="#5C7A4A" opacity="0.75" filter="url(#t4-wash)" />
            <ellipse cx="-160" cy="820" rx="70" ry="18" fill="#7D8A4E" opacity="0.75" filter="url(#t4-wash)" />
            <ellipse cx="540" cy="808" rx="76" ry="20" fill="#5C7A4A" opacity="0.8" filter="url(#t4-wash)" />
            <path
              d="M-20 784C60 776 120 780 190 774M150 812C200 806 260 810 330 802M20 830C70 826 110 828 150 824"
              fill="none"
              stroke="#F4F0E6"
              strokeWidth="5"
              strokeLinecap="round"
              opacity="0.55"
              filter="url(#t4-soft)"
            />
          </g>
          <rect x="-40" y={E.top - 12} width={w + 80} height={h - E.top + 40} fill="url(#t4-shade)" />
        </g>
        <circle cx={E.x} cy={E.y} r={E.r} fill="none" stroke="#CFE8FF" strokeWidth="2.2" opacity="0.85" filter="url(#t4-edge)" />
        {/* Clouds, in two groups slowly rocking around the earth's center */}
        <g className="title-drift" style={{ transformOrigin: `${E.x}px ${E.y}px` }}>
          {L.wispsA.map((wp, i) => (
            <path key={i} d={wp.d} fill="none" stroke="#F4F0FF" strokeWidth={wp.sw} strokeLinecap="round" opacity={wp.op} filter="url(#t4-soft)" />
          ))}
        </g>
        <g className="title-drift2" style={{ transformOrigin: `${E.x}px ${E.y}px` }}>
          {L.wispsB.map((wp, i) => (
            <path key={i} d={wp.d} fill="none" stroke="#DCE4FF" strokeWidth={wp.sw} strokeLinecap="round" opacity={wp.op} filter="url(#t4-soft)" />
          ))}
        </g>
        <rect width={w} height={h} filter="url(#t4-grain)" opacity="0.3" style={{ mixBlendMode: "multiply" }} />
      </svg>

      {ART.stars.map((s, i) => (
        <div
          key={i}
          className="title-star"
          aria-hidden="true"
          style={{
            left: s.x * L.sx,
            top: s.y * L.sy,
            width: s.r,
            height: s.r,
            background: `rgba(236,196,104,${s.a})`,
            animationDuration: `${s.d}s`,
            animationDelay: `${s.dl}s`,
          }}
        />
      ))}

      {BEAST_KINDS.map((kind, i) => (
        <div
          key={kind}
          className="title-mask"
          aria-hidden="true"
          style={{ ...L.mask(MASK_POS[i][0], MASK_POS[i][1]), opacity: i === lit ? 0.9 : 0.13, transform: `scale(${r2(L.k * (i === lit ? 1.18 : 1))})` }}
        >
          <BeastMask kind={kind} look="astral" />
        </div>
      ))}

      <div className="title-word" style={{ top: 190 * L.sy, height: 116 * L.k }}>
        <svg viewBox="0 0 350 116" role="img" aria-label="Zodiac" style={{ width: 350 * L.k, height: 116 * L.k }}>
          {ART.lines.map((p, i) => (
            <polyline
              key={i}
              points={p}
              fill="none"
              stroke="#E3B54C"
              strokeWidth="1.3"
              strokeLinejoin="round"
              strokeLinecap="round"
              opacity="0.45"
              filter="url(#t4-rough)"
            />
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
    </div>
  );
}

/**
 * The first screen: browsers won't play sound until the page is touched, so one tap here starts the music
 * (useMusic listens for it) and opens the title. It moves on at click, after the tap ends, so the tap can't
 * also land on the title's Begin button.
 */
export function TapToStart({ onStart }: { onStart: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "`") onStart();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onStart]);
  return (
    <button className="title-screen tap-start" onClick={onStart} aria-label="Tap to start">
      <span className="tap-name">Zodiac</span>
      <span className="tap-hint">Tap anywhere</span>
    </button>
  );
}
