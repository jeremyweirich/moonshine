import { BEASTS, BONE, CRIMSON, GOLD, INK, MIRROR, type BeastKind, type Role } from "../data/beasts";

// Turns a beast's shapes into painted SVG layers (port of Beast4.dc.html). Pure, so it's memoised and tested.

export type BeastLook = "ink" | "astral";

/** Filters every mask uses; BeastMask gives each an instance-unique id. */
export type BeastFilter = "wash" | "rough" | "blot" | "glow";

export interface FillLayer {
  d: string;
  t: string;
  fill: string;
  op: number;
  f: BeastFilter;
}
export interface StrokeLayer {
  d: string;
  t: string;
  stroke: string;
  sw: number;
  op: number;
}
export interface EyeLayer {
  d: string;
  t: string;
  c: string;
}
export interface BeastLayers {
  fills: FillLayer[];
  strokes: StrokeLayer[];
  eyes: EyeLayer[];
  /** CSS filter on the whole mask (the astral glow), or "none". */
  glow: string;
}

const circle = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const round2 = (v: number) => Math.round(v * 100) / 100;

/**
 * Smooths a closed straight-line polygon ("M x y L x y … Z") into a Catmull-Rom curve with tension k.
 * Anything else (curves, arcs, open lines, several subpaths) is returned unchanged.
 */
export function smooth(d: string, k: number): string {
  if (!/^M[^MCQA]*Z$/.test(d)) return d;
  const n = d
    .replace(/[MZ]/g, "")
    .split("L")
    .map((p) => p.trim().split(/[\s,]+/).map(Number));
  if (n.length < 3) return d;
  const L = n.length;
  let out = `M${n[0][0]} ${n[0][1]}`;
  for (let i = 0; i < L; i++) {
    const p0 = n[(i - 1 + L) % L];
    const p1 = n[i];
    const p2 = n[(i + 1) % L];
    const p3 = n[(i + 2) % L];
    out += `C${round2(p1[0] + (p2[0] - p0[0]) * k)} ${round2(p1[1] + (p2[1] - p0[1]) * k)} ${round2(p2[0] - (p3[0] - p1[0]) * k)} ${round2(p2[1] - (p3[1] - p1[1]) * k)} ${p2[0]} ${p2[1]}`;
  }
  return out + "Z";
}

/** Smoothing tension per role; roles not listed keep their shapes as drawn. */
const SOFT: Partial<Record<Role, number>> = { wash: 0.13, back: 0.15, red: 0.12, ink: 0.1 };

interface Paint {
  fill?: string;
  op?: number;
  stroke?: string;
  sw?: number;
  /** A wider stroke in the tint along the edge, like pooled pigment. */
  pool?: boolean;
  /** A shadow glaze and a highlight over the shape. */
  glaze?: boolean;
}

const STAR = "#DCE8FF";

function paints(look: BeastLook, tint: string): Record<Role, Paint> {
  if (look === "astral")
    return {
      wash: { fill: "#9FB8FF", op: 0.07, stroke: STAR, sw: 0.9 },
      back: { fill: "#9FB8FF", op: 0.04, stroke: STAR, sw: 0.6 },
      red: { stroke: STAR, sw: 0.6 },
      bone: { fill: STAR, op: 0.08, stroke: STAR, sw: 0.8 },
      gold: { stroke: STAR, sw: 0.7 },
      ink: { fill: STAR, op: 0.35 },
      line: { stroke: STAR, sw: 0.7 },
      rline: { stroke: STAR, sw: 0.7 },
      gline: { stroke: STAR, sw: 0.7 },
    };
  return {
    wash: { fill: tint, op: 0.58, stroke: INK, sw: 0.9, pool: true, glaze: true },
    back: { fill: tint, op: 0.26, stroke: INK, sw: 0.6 },
    red: { fill: CRIMSON, op: 0.62 },
    bone: { fill: BONE, op: 0.92, stroke: INK, sw: 0.8 },
    gold: { fill: GOLD, op: 0.9, stroke: INK, sw: 0.7 },
    ink: { fill: INK, op: 0.82 },
    line: { stroke: INK, sw: 0.85 },
    rline: { stroke: CRIMSON, sw: 1.3 },
    gline: { stroke: GOLD, sw: 1.8 },
  };
}

export function beastLayers(kind: BeastKind, look: BeastLook): BeastLayers {
  const b = BEASTS[kind];
  const astral = look === "astral";
  const role = paints(look, b.tint);
  // Background blots: a cool wash behind the mask (and a warm one in the animal's tint, in ink).
  const fills: FillLayer[] = astral
    ? [{ d: circle(50, 54, 36), t: "", fill: "#7F9BFF", op: 0.1, f: "blot" }]
    : [
        { d: circle(46, 52, 42), t: "", fill: "#3E527E", op: 0.15, f: "blot" },
        { d: circle(58, 62, 30), t: "", fill: b.tint, op: 0.16, f: "blot" },
      ];
  const glazes: FillLayer[] = [];
  const strokes: StrokeLayer[] = [];
  for (const [r, d0, t0] of b.shapes) {
    const p = role[r];
    const soft = SOFT[r];
    const d = soft ? smooth(d0, soft) : d0;
    const t = t0 ?? "";
    if (p.fill) fills.push({ d, t, fill: p.fill, op: p.op!, f: "wash" });
    if (p.glaze) {
      glazes.push({ d, t: `${t} translate(50 56) scale(0.86) translate(-50 -52)`, fill: "#1E1830", op: 0.16, f: "wash" });
      glazes.push({ d, t: `${t} translate(50 50) scale(0.5) translate(-50 -64)`, fill: "#FFF6E0", op: 0.18, f: "blot" });
    }
    if (p.pool) strokes.push({ d, t, stroke: b.tint, sw: 2.6, op: 0.5 });
    if (p.stroke) strokes.push({ d, t, stroke: p.stroke, sw: p.sw!, op: 0.9 });
  }
  // Almond eyes with slit pupils.
  const ey = b.ey;
  const eyeD = `M30 ${ey - 4}Q38 ${ey - 4} 45 ${ey + 1}Q38 ${ey + 3.2} 32 ${ey + 2}Q29.5 ${ey} 30 ${ey - 4}Z`;
  const pupilD = `M38.4 ${ey - 2}Q39.1 ${ey} 38.4 ${ey + 2.2}Q37.7 ${ey} 38.4 ${ey - 2}Z`;
  const ec = astral ? "#FFF4D0" : b.eye;
  const eyes: EyeLayer[] = [
    { d: eyeD, t: "", c: ec },
    { d: eyeD, t: MIRROR, c: ec },
  ];
  if (!astral) eyes.push({ d: pupilD, t: "", c: "#1A120C" }, { d: pupilD, t: MIRROR, c: "#1A120C" });
  const glow = astral ? "drop-shadow(0 0 1.5px rgba(200,220,255,0.9)) drop-shadow(0 0 7px rgba(130,160,255,0.55))" : "none";
  return { fills: fills.concat(glazes), strokes, eyes, glow };
}
