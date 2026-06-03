# AGENTS.md

## Core Commands
- **Dev server**: `npm run dev` — Vite dev server on port 5173
- **Build**: `npm run build` — TypeScript compile + Vite production build to `dist/`
- **Typecheck**: `npm run typecheck` — `tsc -b --noEmit`
- **Test**: `npm test` — Vitest (run full suite); `npm run test:watch` for watch mode
- **Lint**: `npm run lint` — ESLint flat config (`eslint.config.js`)
- **Preview**: `npm run preview` — serve `dist/` locally to test PWA

## Architecture
- **Single-page Vite app** (not a monorepo). All source in `src/`.
- **Layered**: `logic/` (pure TS, no DOM deps) → `hooks/` (React state bridges) → `components/` + `pages/`
- **Engine** (`src/logic/engine.ts`): `initialize()` creates `PortfolioState`; `yearly(state, return)` runs one year of the 3-bucket adjustment
- **Simulators** (`src/logic/simulator.ts`): `runMonteCarlo()` and `runHistoricalSequence()` produce failure counts + state snapshots
- **Persistence**: Dexie.js IndexedDB wrapper (`src/db/`) — tables: `profiles`, `simulations`

## Key Files
- `docs/NEW_APPLICATION_SPEC.md` — primary product spec
- `docs/reference/ocSPECIFICATION.md` — Python reference implementation
- `src/logic/engine.test.ts` — 14 tests covering all guardrail rules + simulators

## Toolchain Notes
- **PWA**: `vite-plugin-pwa` generates service worker on build. Config in `vite.config.ts`.
- **Charts**: Recharts available for visualization
- **Formatting**: Prettier not configured — run ESLint for code quality

## Known Spec Ambiguities
- Performance bump check uses `return_history.length > 0` (follows `NEW_APPLICATION_SPEC.md`). Python ref uses `> 1` — be aware of minor difference.