# Working with me

These are personal hobby projects (mostly TypeScript web games hosted on GitHub Pages). Speed matters more than review gates; a rough patch here or there is fine.

- When I ask for changes, commit and push (which deploys) on your own once you're confident they work: typecheck, tests, build, and a visual check where it matters. No need to ask first.
- If missing tools or other problems keep you from being confident, fix them yourself when the fix is local to the project and touches nothing else on the machine. Ask me before installing anything bulky or changing shared or global config.

# This project

Zodiac, a roguelike deckbuilding autobattler. Spec: `docs/SPEC.md`. Stack: TypeScript, React 19, Vite, Vitest, no other runtime deps. Portrait, phone-first (~390×844, touch; no hover-only UI).

- Rules in `src/game/` (pure TS, no React, tested in `tests/`). Numbers in `src/data/` (`tuning.ts` holds every magic number). `src/components/` only draws state.
- Cards come in mechanic pools (SPEC §7.3–7.4): `src/data/mechanics.ts` maps spirits to mechanics, each built pool lives in `src/data/pools/`. Card text is generated from effects in `src/game/cards.ts`, so a new effect needs a text case there and a test in `tests/`. My design docs say "minions" for heroes and "actions" for standard cards.
- Rules actions clone the state and return `{ state, steps }`; each step carries a view snapshot that the UI plays back. Keep new effects emitting steps so they animate.
- Art (SPEC §5.11) lives in `src/components/art/`: enemies, hero portraits and event emblems are shape lists painted by `paint.ts`, filters are shared from `ArtDefs`, islands are `IslandScene`. A new enemy or hero without art gets a placeholder; `?art` shows every sprite, card, island and icon for review.
- The RNG state is a single number stored in the run/fight, so snapshot/restore and `?seed=` replays stay exact. Don't use `Math.random` in rules.
