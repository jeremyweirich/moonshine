import { memo, type ReactNode } from "react";
import { Rng } from "../../game/rng";
import { circle, ellipse } from "./paint";

// The painted backdrop of each island: Sunset, Clouds, Astral. Two layers so the ground can sit at any height:
// the sky (400×700, anchored to its bottom edge, the horizon) and the ground (400×500, anchored to its top edge).
// Static, and promoted to its own layer, so the watercolor filters are painted once.

const r2 = (v: number) => Math.round(v * 100) / 100;

function stars(seed: number, n: number, h: number, alpha: number) {
  const rng = new Rng(seed);
  return Array.from({ length: n }, () => {
    const big = rng.next() < 0.1;
    return {
      x: r2(rng.next() * 400),
      y: r2(Math.pow(rng.next(), 1.4) * h),
      r: r2(big ? 1.6 + rng.next() : 0.5 + rng.next() * 0.8),
      a: r2(alpha * (0.4 + rng.next() * 0.6)),
    };
  });
}

/** A streak of cloud: a long soft ellipse. */
const Streak = ({ x, y, w, h, c, op }: { x: number; y: number; w: number; h: number; c: string; op: number }) => (
  <path d={ellipse(x, y, w, h)} fill={c} opacity={op} filter="url(#zn-soft)" />
);

/** A cumulus: a row of puffs with a shaded underside. */
function Cumulus({ x, y, w, c = "#F6F8FC", shade = "#9AAAC4", op = 0.9 }: { x: number; y: number; w: number; c?: string; shade?: string; op?: number }) {
  const n = Math.max(3, Math.round(w / 26));
  const puffs = Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    const lift = Math.sin(t * Math.PI);
    return circle(r2(x - w / 2 + t * w), r2(y - lift * w * 0.16), r2(w * (0.12 + lift * 0.1)));
  });
  return (
    <g opacity={op} filter="url(#zn-soft)">
      <path d={ellipse(x, y + w * 0.06, w * 0.56, w * 0.1)} fill={shade} />
      {puffs.map((d, i) => (
        <path key={i} d={d} fill={c} />
      ))}
      <path d={ellipse(x, y + w * 0.1, w * 0.5, w * 0.05)} fill={shade} opacity={0.6} />
    </g>
  );
}

/** A small floating island far away. */
function FarIsle({ x, y, w, c, top, fall }: { x: number; y: number; w: number; c: string; top: string; fall?: string }) {
  const h = w * 0.7;
  return (
    <g filter="url(#zn-edge)">
      {fall && <path d={`M${x + w * 0.3} ${y}L${x + w * 0.3} ${y + h * 1.6}`} stroke={fall} strokeWidth={w * 0.05} opacity={0.6} filter="url(#zn-soft)" />}
      <path
        d={`M${x - w / 2} ${y}C${x - w / 3} ${y + h * 0.4} ${x - w / 8} ${y + h * 0.7} ${x} ${y + h}C${x + w / 8} ${y + h * 0.6} ${x + w / 3} ${y + h * 0.4} ${x + w / 2} ${y}Z`}
        fill={c}
      />
      <path d={ellipse(x, y, w / 2, w * 0.07)} fill={top} />
    </g>
  );
}

interface Look {
  sky: [number, string][];
  /** Below the horizon around the island, top to bottom. */
  below: [number, string][];
  skyArt: ReactNode;
  ground: { top: string; rim: string; body: [string, string]; art: ReactNode };
}

const SUNSET_STARS = stars(21, 26, 260, 0.7);
const ASTRAL_STARS = stars(33, 120, 700, 1);

const LOOKS: Look[] = [
  // Island 1: Sunset
  {
    sky: [
      [0, "#2A1840"],
      [0.35, "#6A2E58"],
      [0.68, "#C85A4C"],
      [0.88, "#F09A5C"],
      [1, "#F8CC84"],
    ],
    below: [
      [0, "#F4B070"],
      [0.25, "#9A4A50"],
      [1, "#1E1222"],
    ],
    skyArt: (
      <>
        {SUNSET_STARS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#FFE6B8" opacity={s.a} />
        ))}
        <Streak x={90} y={210} w={150} h={9} c="#9A4A7A" op={0.45} />
        <Streak x={320} y={290} w={130} h={7} c="#B85A7A" op={0.4} />
        <path d={circle(292, 640, 120)} fill="#FFB060" opacity={0.4} filter="url(#zn-soft)" />
        <path d={circle(292, 640, 48)} fill="#FFE8B0" filter="url(#zn-edge)" />
        <FarIsle x={70} y={540} w={70} c="#6A2E4A" top="#8A4A50" />
        <FarIsle x={350} y={470} w={44} c="#7A3650" top="#9A5458" />
        <Streak x={130} y={600} w={220} h={10} c="#F2A0A0" op={0.55} />
        <Streak x={300} y={652} w={180} h={8} c="#FFC8A0" op={0.6} />
        <Streak x={60} y={676} w={140} h={7} c="#E88A80" op={0.5} />
      </>
    ),
    ground: {
      top: "#7A8A3A",
      rim: "#F0B868",
      body: ["#6A4030", "#22141C"],
      art: (
        <>
          {/* A stone lantern on the left, tufts and pebbles. */}
          <g filter="url(#zn-edge)" opacity={0.9}>
            <path d="M22 34L22 8L30 8L30 34Z" fill="#5A4A48" />
            <path d="M16 10L26 2L36 10Z" fill="#4A3A3A" />
            <path d="M23 12L29 12L29 18L23 18Z" fill="#FFD27A" />
            <path d={ellipse(372, 36, 14, 6)} fill="#5A4A42" />
            <path d={ellipse(356, 38, 8, 4)} fill="#6A5A4C" />
          </g>
          <path d="M70 34L74 24L76 34M80 33L84 22L86 33M300 34L304 25L306 34M314 34L318 26L320 34" stroke="#4A5A28" strokeWidth={2} fill="none" />
        </>
      ),
    },
  },
  // Island 2: Clouds
  {
    sky: [
      [0, "#2E4874"],
      [0.45, "#6484B0"],
      [0.82, "#AEC4DC"],
      [1, "#D6E2EE"],
    ],
    below: [
      [0, "#DCE6F0"],
      [0.25, "#7A8CA8"],
      [1, "#141A28"],
    ],
    skyArt: (
      <>
        <path d={circle(96, 170, 70)} fill="#FFF6DC" opacity={0.35} filter="url(#zn-soft)" />
        <path d={circle(96, 170, 26)} fill="#FFF8E8" opacity={0.85} filter="url(#zn-edge)" />
        <Cumulus x={300} y={250} w={180} op={0.75} />
        <Cumulus x={70} y={380} w={150} op={0.7} />
        <FarIsle x={330} y={430} w={60} c="#4A5874" top="#6A8A6A" fall="#F4F8FF" />
        <Cumulus x={250} y={520} w={220} op={0.85} />
        <FarIsle x={90} y={540} w={40} c="#56647E" top="#7A9A7A" />
        <Cumulus x={60} y={640} w={240} op={0.95} />
        <Cumulus x={330} y={660} w={260} op={0.95} />
      </>
    ),
    ground: {
      top: "#6A9A6A",
      rim: "#E8F4E8",
      body: ["#5A6478", "#1A1E2C"],
      art: (
        <>
          {/* A waterfall off the right edge, and mossy stones. */}
          <path d="M366 40L364 330" stroke="#F4F8FF" strokeWidth={9} opacity={0.65} filter="url(#zn-soft)" />
          <path d="M372 40L372 260" stroke="#FFFFFF" strokeWidth={3} opacity={0.7} filter="url(#zn-edge)" />
          <g filter="url(#zn-edge)">
            <path d={ellipse(30, 36, 16, 7)} fill="#7A8698" />
            <path d={ellipse(30, 32, 12, 3)} fill="#8AB08A" />
          </g>
          <path d="M90 34L93 25L95 34M100 33L103 24L105 33M290 34L293 26L295 34" stroke="#4A7A4A" strokeWidth={2} fill="none" />
        </>
      ),
    },
  },
  // Island 3: Astral
  {
    sky: [
      [0, "#05071A"],
      [0.55, "#141A40"],
      [1, "#2E2E6A"],
    ],
    below: [
      [0, "#2E2E6A"],
      [0.3, "#141A40"],
      [1, "#06071A"],
    ],
    skyArt: (
      <>
        <path d="M-60 140C80 80 200 220 460 110V320C260 400 120 260 -60 350Z" fill="#3A3A80" opacity={0.3} filter="url(#zn-wash)" />
        <path d="M-60 480C90 430 260 520 460 440V600C280 650 100 560 -60 620Z" fill="#4E4290" opacity={0.25} filter="url(#zn-wash)" />
        {ASTRAL_STARS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill={i % 7 ? "#F7DC94" : "#DCE8FF"} opacity={s.a} />
        ))}
        <polyline points="40,120 78,150 120,138 150,180 196,170" fill="none" stroke="#DCE8FF" strokeWidth={0.8} opacity={0.35} />
        <polyline points="260,330 300,300 344,318 360,360" fill="none" stroke="#DCE8FF" strokeWidth={0.8} opacity={0.3} />
        <path d={circle(330, 110, 60)} fill="#D9A24A" opacity={0.16} filter="url(#zn-soft)" />
        <path d="M330 80C350 80 362 96 362 112C362 130 348 142 330 142C344 134 350 122 350 110C350 98 344 88 330 80Z" fill="#EFE2C0" filter="url(#zn-edge)" />
        <FarIsle x={80} y={500} w={50} c="#2A2456" top="#5A4E96" />
        <FarIsle x={320} y={560} w={36} c="#2A2456" top="#5A4E96" />
        <path d={ellipse(200, 700, 300, 50)} fill="#7EA8F0" opacity={0.22} filter="url(#zn-soft)" />
      </>
    ),
    ground: {
      top: "#4A3E7A",
      rim: "#CFE8FF",
      body: ["#2A2050", "#0A0818"],
      art: (
        <>
          {/* Glowing crystals. */}
          <g filter="url(#zn-edge)">
            <path d="M20 36L26 6L34 36Z" fill="#9FB8FF" opacity={0.75} />
            <path d="M30 36L38 16L42 36Z" fill="#C8D8FF" opacity={0.7} />
            <path d="M360 36L368 12L374 36Z" fill="#B898FF" opacity={0.7} />
            <path d="M372 36L378 22L384 36Z" fill="#9FB8FF" opacity={0.65} />
          </g>
          <path d={ellipse(30, 26, 26, 18)} fill="#9FB8FF" opacity={0.2} filter="url(#zn-soft)" />
          <path d={ellipse(370, 26, 24, 16)} fill="#B898FF" opacity={0.2} filter="url(#zn-soft)" />
        </>
      ),
    },
  },
];

const ISLAND_BODY =
  "M-20 38C60 24 140 30 200 27C270 25 340 31 420 38L420 150C380 200 330 214 300 262C270 320 236 344 200 430C166 344 130 320 100 262C70 214 20 200 -20 150Z";
const ISLAND_TOP = "M-20 38C60 24 140 30 200 27C270 25 340 31 420 38L420 52C340 46 270 42 200 44C140 46 60 42 -20 52Z";

/**
 * The backdrop for an island (1–3). `horizon` is where the ground's top edge sits (a CSS length from the top).
 */
export const IslandScene = memo(function IslandScene({ island, horizon }: { island: number; horizon: string }) {
  const look = LOOKS[Math.min(Math.max(island, 1), 3) - 1];
  const id = `isl${island}`;
  return (
    <div className="scene" aria-hidden="true">
      <svg className="scene-sky" viewBox="0 0 400 700" preserveAspectRatio="xMidYMax slice" style={{ height: `calc(${horizon} + 40px)` }}>
        <defs>
          <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
            {look.sky.map(([o, c]) => (
              <stop key={o} offset={o} stopColor={c} />
            ))}
          </linearGradient>
        </defs>
        <rect x="-400" y="-400" width="1200" height="1200" fill={`url(#${id}-sky)`} />
        {look.skyArt}
      </svg>
      <svg
        className="scene-ground"
        viewBox="0 0 400 500"
        preserveAspectRatio="xMidYMin slice"
        style={{ top: `calc(${horizon} - 30px)`, height: `calc(100% - ${horizon} + 30px)` }}
      >
        <defs>
          <linearGradient id={`${id}-below`} x1="0" y1="0" x2="0" y2="1">
            {look.below.map(([o, c]) => (
              <stop key={o} offset={o} stopColor={c} />
            ))}
          </linearGradient>
          <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0.05" stopColor={look.ground.body[0]} />
            <stop offset="0.8" stopColor={look.ground.body[1]} />
          </linearGradient>
        </defs>
        <rect x="-400" y="0" width="1200" height="1000" fill={`url(#${id}-below)`} />
        <path d={ISLAND_BODY} fill={`url(#${id}-body)`} filter="url(#zn-edge)" />
        <path
          d="M60 120C100 140 140 130 180 150M220 170C260 150 300 160 340 140M120 220C150 240 170 232 200 260"
          stroke="#000"
          strokeWidth={3}
          opacity={0.18}
          fill="none"
          filter="url(#zn-edge)"
        />
        <path d={ISLAND_TOP} fill={look.ground.top} filter="url(#zn-edge)" />
        <path
          d="M-20 38C60 24 140 30 200 27C270 25 340 31 420 38"
          stroke={look.ground.rim}
          strokeWidth={2.4}
          fill="none"
          opacity={0.75}
          filter="url(#zn-edge)"
        />
        {look.ground.art}
      </svg>
      <svg className="scene-grain" width="100%" height="100%" preserveAspectRatio="none">
        <rect width="100%" height="100%" filter="url(#zn-grain)" opacity={0.22} />
      </svg>
    </div>
  );
});
