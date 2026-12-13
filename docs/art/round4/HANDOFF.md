# Zodiac art direction: round 4 handoff

These are the approved round 4 design mockups from the art direction canvas. They are
**reference designs, not drop-in code**. Each `.dc.html` file is a "Design Component":
plain HTML and inline SVG plus a small JS class. It uses a template syntax
(`{{hole}}`, `<sc-for>`, `<sc-if>`, `<dc-import>`) that only the design canvas
understands. Port them into the game's React and TypeScript code (`src/components/`),
keeping the visuals.

## Files

| File | What it is | Port to |
|---|---|---|
| `Beast4.dc.html` | **The core art asset.** One component draws all 12 animal masks as layered SVG. Props: `kind` (rat…pig), `look` (`ink` = watercolor portrait, `astral` = pale starlight outline for the sky). | `src/components/BeastMask.tsx` plus `src/data/beasts.ts` for the path data |
| `Title4.dc.html` | Animated title screen, 390×844 portrait | `TitleScreen.tsx` |
| `Select4.dc.html` | 3×4 spirit select grid with a detail panel and a 1–3 star complexity rating (lorem ipsum placeholder) | `ClassSelect.tsx` |
| `Beasts4.dc.html` | Reference sheet with all 12 masks | Not needed in game; useful for checking the port |

## How Beast4 works (keep this logic)

- Each animal is a list of `[role, svgPath, transform?]` shapes on a 100×100 viewBox.
  `P(role, d)` adds a shape and its left/right mirror (`matrix(-1 0 0 1 100 0)`).
- **Roles** map to paint. `wash` = the animal's watercolor tint (see `TINT`), with an
  ink outline, a darker "pooled" edge stroke, a shadow glaze and a highlight. Other roles
  are `back`, `red` (crimson #8E2A26), `bone` (#EDE2C8), `gold` (#E0A93C), `ink`
  (#2A1E16) and the line roles `line`, `rline` and `gline`.
- Straight-line polygons in the `wash`, `back`, `red` and `ink` roles are smoothed into
  curves by `smooth()` (Catmull-Rom, low tension). Keep this step: it is what made them
  look less angular.
- The watercolor look comes from SVG filters (`b4-wash`, `b4-rough`, `b4-blot`,
  `b4-glow`): `feTurbulence` plus `feDisplacementMap` plus a slight blur. In React, give
  the filter IDs a unique suffix per instance (`useId()`) or define them once in a shared
  `<svg><defs>` at the app root.
- Eyes are almond shapes with slit pupils and a glow filter.

## Title screen notes

- The layout is about 6:3:1: sky with the title and constellations / empty band with
  drifting clouds / earth sliver.
- "ZODIAC" is built from star points along letter strokes. Each letter has its own
  scale (`sz`) and vertical offset (`lift`), with a seeded jitter. Stars pulse, and
  4-point glints flash.
- The 12 masks use `look="astral"`, dim at 13% opacity. Every 2.8 s one brightens to
  90% and scales to 1.18.
- Clouds are arc segments concentric with the earth (center 195,1662, r≈935–990).
  They sit in two groups that rotate ±4° around the earth's center (70 s and 50 s,
  alternating).
- Background stars use the mulberry32 seeded RNG. The repo already has one.

## Palette and type

- Night sky gradient: #05071A → #141A40 → #2A2A62. Moon: #EFE2C0. Gold stars: #F7DC94 / #E3B54C.
- Earth: ocean #2C5878, land #5C7A4A / #7D8A4E / #A08250, atmosphere rim #CFE8FF.
- Parchment: #EFE3C6 → #E2D0A9 → #BFA06C, with an fractalNoise grain overlay (multiply).
- Ink: #2A1E16. Button on parchment: #2E3A5E. Selected-tile frame: #8E2A26.
- Font: **IM Fell English** (Google Fonts), regular and italic.
- No rotated UI elements (title, buttons, tiles). Use small vertical offsets only.

## Suggested prompt for local Claude Code

> Read `docs/art/round4/HANDOFF.md` and the `.dc.html` files next to it. Port `Beast4` into a
> typed React `BeastMask` component (data in `src/data/beasts.ts`), then build
> `TitleScreen` and `ClassSelect` to match `Title4` and `Select4` at 390×844 portrait.
> Keep the SVG filters, the path smoothing and the animations.

## Resources

- Midjourney asset plan and prompts: `../MIDJOURNEY.md`
- [Beginner's Guide to Using AI for Game Assets](https://gamineai.com/blog/beginners-guide-ai-game-assets) (Gamine AI): prompt structure and workflow used in `../MIDJOURNEY.md`
