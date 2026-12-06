# Moonshine

A browser game (working title), hosted on GitHub Pages: https://jeremyweirich.github.io/moonshine/

## Development

```sh
npm install
npm run dev     # local dev server
npm test        # unit tests (vitest)
npm run build   # type-check and build to dist/
```

Every push to `main` runs the tests and the build and publishes to Pages (`.github/workflows/pages.yml`).

## Conventions

- Game logic lives in `src/game/` as pure TypeScript with no React, with tests in `tests/`. `src/components/` only draws it.
- Saved data goes through `src/storage.ts`, whose keys carry a `moonshine.` prefix: every game on `jeremyweirich.github.io` shares one localStorage.
- `npm test` runs vitest through `scripts/test.mjs`, which fixes a Windows problem where a shell opened as `d:\...` makes every suite fail.
