# Working with me

These are personal hobby projects (mostly TypeScript web games hosted on GitHub Pages). Speed matters more than review gates; a rough patch here or there is fine.

- When I ask for changes, commit and push (which deploys) on your own once you're confident they work: typecheck, tests, build, and a visual check where it matters. No need to ask first.
- If missing tools or other problems keep you from being confident, fix them yourself when the fix is local to the project and touches nothing else on the machine. Ask me before installing anything bulky or changing shared or global config.

# This project

Zodiac, a roguelike deckbuilding autobattler. Design: `docs/` (below). Implementation notes: `docs/IMPLEMENTATION.md`. Stack: TypeScript, React 19, Vite, Vitest, no other runtime deps. Portrait, phone-first (~390×844, touch; no hover-only UI).

- Rules in `src/game/` (pure TS, no React, tested in `tests/`). Numbers in `src/data/` (`tuning.ts` holds every magic number). `src/components/` only draws state.
- Cards come in mechanic pools: `src/data/mechanics.ts` maps spirits to mechanics, each built pool lives in `src/data/pools/`. Card text is the sheet's Ability column word for word (`CardDef.text`, "(base | up)" resolved by `sheetText` in `src/game/cards.ts`); a new effect needs a test in `tests/`, and an `abilityText` case if it can show up on a unit on its own. My design docs say "minions" for heroes and "actions" for standard cards.
- Rules actions clone the state and return `{ state, steps }`; each step carries a view snapshot that the UI plays back. Keep new effects emitting steps so they animate.
- Art lives in `src/components/art/`: enemies, hero portraits and event emblems are shape lists painted by `paint.ts`, filters are shared from `ArtDefs`, islands are `IslandScene`. A new enemy or hero without art gets a placeholder; `?art` shows every sprite, card, island and icon for review.
- The RNG state is a single number stored in the run/fight, so snapshot/restore and `?seed=` replays stay exact. Don't use `Math.random` in rules.

# Design source of truth

- **`docs/`**: `SPEC.md` (rules, run, fights, heroes, enemies, card rules, starter deck, screens, art direction), `MECHANICS.md` (spirits, packages, signatures, keywords, elements), `ENEMIES.md` (boss pools, enemy keywords), `EVENTS.md`, `BLESSINGS.md`, and `art/` (round 4 handoff, Midjourney plan).
- **Zodiac cards** (Google Sheet, Drive "Zodiac" folder): every card. You can read it, not edit it. Card data lives only there; don't copy card lists into `docs/`.
- The docs and the sheet are newer than the code. Before design work (cards, enemies, fights, events, rules), re-read the relevant docs and sheet rows and treat differences from the code as changes to build.
- Don't keep open questions or assumptions in the docs. Ask them in the conversation or the PR, and write only the settled answer into the docs.
