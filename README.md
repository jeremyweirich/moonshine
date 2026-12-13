# Zodiac

A roguelike deckbuilding autobattler (repo name: moonshine). Zodiac spirits, pulled from the stars by a calamity, fight nightmares to get back to the sky.

This is the bare-bones skeleton for testing game feel: plain boxes and text, placeholder numbers. The design lives in [docs/SPEC.md](docs/SPEC.md) and the files next to it; card data is in a Google Sheet. Implementation notes are in [docs/IMPLEMENTATION.md](docs/IMPLEMENTATION.md).

Play: https://jeremyweirich.github.io/moonshine/ (add `?seed=123` to replay a seed).

## Development

```sh
npm install
npm run dev     # local dev server
npm test        # unit tests (vitest)
npm run build   # type-check and build to dist/
```

Every push to `main` runs the tests and the build and publishes to Pages (`.github/workflows/pages.yml`).

## Layout

- `src/game/`: the rules as pure TypeScript, no React. `fight.ts` (rounds, cards, battle, damage preview), `deck.ts` (piles), `run.ts` (floors, snapshot and retry), `events.ts` (shops and services), `rng.ts` (seeded mulberry32).
- `src/data/`: every card, hero, enemy, fight script and event, plus `tuning.ts` with every number (stats scaling, gold, prices, animation timings). Balance changes are one-line edits here.
- `src/components/`: React UI that only draws state and dispatches actions.
- `tests/`: Vitest tests for the rules.

## How a fight is drawn

Every rules action returns the new state plus a list of steps (attack, hit, death, gold…), each carrying a snapshot of the board right after it. The UI plays the steps back with durations from `tuning.ts` (speed 1x/2x/4x/instant, remembered), then shows the live state. The damage preview runs the battle phase on a copy of the state.

## Dev tools

Press `` ` `` (or Menu → Debug panel) for: add gold, add any card, set HP, win the current fight, jump to a floor.

## Conventions

- Saved data goes through `src/storage.ts`, whose keys carry a `moonshine.` prefix: every game on `jeremyweirich.github.io` shares one localStorage.
- `npm test` runs vitest through `scripts/test.mjs`, which fixes a Windows problem where a shell opened as `d:\...` makes every suite fail.
