// A small watercolor-and-ink paint system for sprites drawn on a 100×100 box (enemies, hero portraits, event icons).
// Same idea as beastPaint: each part is a shape plus a role, and the role decides the layers it paints.
// Paths use absolute M/L/C/Q/Z commands only, so their bounding box can be read off the numbers.

export const INK = "#1E1422";
export const BONE = "#EADCB8";
export const GOLD = "#E8B04A";
export const CRIMSON = "#8E2A26";

/**
 * body: watercolor wash with a shadow glaze, a pooled edge and an ink outline.
 * flat: wash and outline. bone: bone-white with an outline. dark: solid ink.
 * line: a stroke only (`w` wide, color `c`, default ink). glow: bright, drawn on top with a glow (eyes, embers).
 */
export type PartRole = "body" | "flat" | "bone" | "dark" | "line" | "glow";

export interface Part {
  r: PartRole;
  d: string;
  /** Color: the wash for body/flat, the stroke for line, the light for glow. */
  c?: string;
  /** Opacity of the fill (or stroke, for lines). */
  op?: number;
  /** Stroke width for lines and outlines; 0 for a flat shape with no outline. */
  w?: number;
  /** Also paint a left-right mirror copy (around x = 50). */
  m?: boolean;
}

export interface Art {
  parts: Part[];
  /** The soft colored blot behind the sprite. */
  aura?: string;
  /** Idle motion, a CSS class suffix: sprite-<anim>. */
  anim?: "bob" | "float" | "flicker" | "breathe" | "hover";
}

export const MIRROR = "matrix(-1 0 0 1 100 0)";

export interface FillLayer {
  d: string;
  t?: string;
  fill: string;
  op: number;
}
export interface StrokeLayer {
  d: string;
  t?: string;
  stroke: string;
  w: number;
  op: number;
}
export interface SpriteLayers {
  /** Painted in order: fills and outlines interleaved, so a front part covers the lines behind it. */
  paint: (({ k: "f" } & FillLayer) | ({ k: "s" } & StrokeLayer))[];
  glow: FillLayer[];
}

/** The bounding box of a path made of absolute commands. */
export function bbox(d: string) {
  const n = (d.match(/-?\d*\.?\d+/g) ?? []).map(Number);
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (let i = 0; i + 1 < n.length; i += 2) {
    x0 = Math.min(x0, n[i]);
    x1 = Math.max(x1, n[i]);
    y0 = Math.min(y0, n[i + 1]);
    y1 = Math.max(y1, n[i + 1]);
  }
  return { x0, y0, x1, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
}

const r2 = (v: number) => Math.round(v * 100) / 100;

/** A darker version of a #rrggbb color, mixed toward ink. */
export function deepen(c: string, k = 0.45): string {
  const a = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const b = [0x1e, 0x14, 0x22];
  return (
    "#" +
    a
      .map((v, i) =>
        Math.round(v + (b[i] - v) * k)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}

export function spriteLayers(art: Art): SpriteLayers {
  const paint: SpriteLayers["paint"] = [];
  const glow: FillLayer[] = [];
  for (const p of art.parts) {
    const copies = p.m ? [undefined, MIRROR] : [undefined];
    for (const t of copies) {
      const c = p.c ?? "#6A5A7A";
      switch (p.r) {
        case "body": {
          const b = bbox(p.d);
          // The glaze: the shape shrunk toward its lower part, dark; a highlight shrunk toward the top, light.
          const shade = `translate(${r2(b.cx + b.w * 0.04)} ${r2(b.cy + b.h * 0.08)}) scale(0.84) translate(${r2(-b.cx)} ${r2(-b.cy)})`;
          const lite = `translate(${r2(b.cx - b.w * 0.08)} ${r2(b.cy - b.h * 0.14)}) scale(0.5) translate(${r2(-b.cx)} ${r2(-b.cy)})`;
          paint.push({ k: "f", d: p.d, t, fill: c, op: p.op ?? 0.92 });
          paint.push({ k: "f", d: p.d, t: [t, shade].filter(Boolean).join(" "), fill: "#140A1E", op: 0.2 });
          paint.push({ k: "f", d: p.d, t: [t, lite].filter(Boolean).join(" "), fill: "#FFF3DC", op: 0.14 });
          paint.push({ k: "s", d: p.d, t, stroke: deepen(c), w: 2.6, op: 0.4 });
          paint.push({ k: "s", d: p.d, t, stroke: INK, w: p.w ?? 1.1, op: 0.92 });
          break;
        }
        case "flat":
          paint.push({ k: "f", d: p.d, t, fill: c, op: p.op ?? 0.9 });
          if (p.w !== 0) paint.push({ k: "s", d: p.d, t, stroke: INK, w: p.w ?? 1, op: 0.85 });
          break;
        case "bone":
          paint.push({ k: "f", d: p.d, t, fill: p.c ?? BONE, op: p.op ?? 0.95 });
          paint.push({ k: "s", d: p.d, t, stroke: INK, w: p.w ?? 0.9, op: 0.9 });
          break;
        case "dark":
          paint.push({ k: "f", d: p.d, t, fill: p.c ?? INK, op: p.op ?? 0.9 });
          break;
        case "line":
          paint.push({ k: "s", d: p.d, t, stroke: p.c ?? INK, w: p.w ?? 1.2, op: p.op ?? 0.9 });
          break;
        case "glow":
          glow.push({ d: p.d, t, fill: c, op: p.op ?? 1 });
          break;
      }
    }
  }
  return { paint, glow };
}

// ---------- path helpers ----------

/** A circle as an absolute path. */
export const circle = (x: number, y: number, r: number) =>
  `M${x - r} ${y}C${x - r} ${r2(y - r * 0.55)} ${r2(x - r * 0.55)} ${y - r} ${x} ${y - r}C${r2(x + r * 0.55)} ${y - r} ${x + r} ${r2(y - r * 0.55)} ${x + r} ${y}C${x + r} ${r2(y + r * 0.55)} ${r2(x + r * 0.55)} ${y + r} ${x} ${y + r}C${r2(x - r * 0.55)} ${y + r} ${x - r} ${r2(y + r * 0.55)} ${x - r} ${y}Z`;

/** An ellipse as an absolute path. */
export const ellipse = (x: number, y: number, rx: number, ry: number) =>
  `M${x - rx} ${y}C${x - rx} ${r2(y - ry * 0.55)} ${r2(x - rx * 0.55)} ${y - ry} ${x} ${y - ry}C${r2(x + rx * 0.55)} ${y - ry} ${x + rx} ${r2(y - ry * 0.55)} ${x + rx} ${y}C${x + rx} ${r2(y + ry * 0.55)} ${r2(x + rx * 0.55)} ${y + ry} ${x} ${y + ry}C${r2(x - rx * 0.55)} ${y + ry} ${x - rx} ${r2(y + ry * 0.55)} ${x - rx} ${y}Z`;

/** A small triangle (tooth, spike) from a base midpoint, pointing toward (tx, ty). */
export function spike(x: number, y: number, tx: number, ty: number, half: number) {
  const dx = tx - x;
  const dy = ty - y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * half;
  const ny = (dx / len) * half;
  return `M${r2(x + nx)} ${r2(y + ny)}L${r2(tx)} ${r2(ty)}L${r2(x - nx)} ${r2(y - ny)}Z`;
}

/** Points on a circle, for spikes and coronas. */
export const onCircle = (cx: number, cy: number, r: number, deg: number): [number, number] => [
  r2(cx + r * Math.sin((deg * Math.PI) / 180)),
  r2(cy - r * Math.cos((deg * Math.PI) / 180)),
];
