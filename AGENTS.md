# AGENTS.md

## Core Commands
- **Dev server**: `npm run dev` — Vite dev server on port 5173
- **Build**: `npm run build` — TypeScript compile + Vite production build to `dist/`
- **Typecheck**: `npm run typecheck` — `tsc -b --noEmit`
- **Test**: `npm test` — Vitest (run full suite); `npm run test:watch` for watch mode
- **Lint**: `npm run lint` — ESLint flat config (`eslint.config.js`)
- **Preview**: `npm run preview` — serve `dist/` locally to test PWA
- **Standalone scripts**: `npx tsx run_scenarios.ts` (comparison vs rebalancing baselines), `npx tsx run_optimization.ts` (param sweep)

## Architecture
- **Single-page Vite app** (not a monorepo). All source in `src/`.
- **Layered**: `logic/` (pure TS, no DOM deps) → `hooks/` (React state bridges) → `components/` + `pages/`
- **Engine** (`src/logic/engine.ts`): `initialize()` creates `PortfolioState`; `yearly(state, return)` runs one year of the 3-bucket adjustment; `applyActualYear()` for manual year-end entry
- **Simulators** (`src/logic/simulator.ts`): `runMonteCarlo()`, `runHistoricalSequence()`, `simulateSingleRun()` — all accept optional `startState` param
- **Persistence**: Dexie.js IndexedDB wrapper (`src/db/`) — tables: `profiles`, `simulations`

## Key Files
- `docs/NEW_APPLICATION_SPEC.md` — primary product spec
- `src/logic/engine.test.ts` — 36 tests covering all guardrail rules + simulators
- `docs/OPTIMIZATION_PLAN.md` — config optimization notes (partially stale)
- `issues/engine-logic-issues.md` — known design observations (non-blocking)

## Toolchain Notes
- **PWA**: `vite-plugin-pwa` generates service worker on build. Config in `vite.config.ts`.
- **Charts**: Recharts available for visualization
- **Formatting**: Prettier not configured — run ESLint for code quality

## Known Spec Ambiguities
- Performance bump check uses `return_history.length > 0` (follows `NEW_APPLICATION_SPEC.md`). Python ref uses `> 1` — be aware of minor difference.

## 2026-06-09: Safety Buffer Inflation-Tracking
- Safety buffer (VTIP) grows at the plan's inflation rate by default (`CONFIG.SB_GROWTH_RATE = -1` → inflation-linked). Set to a fixed % (e.g., 0.02) for constant growth.
- `yearly()` resolves `sbGrowth`: if no explicit `safetyBufferGrowth` param, uses `infl - 1` when `SB_GROWTH_RATE < 0`, else uses `CONFIG.SB_GROWTH_RATE`.
- `advancePortfolio()` defaults to `SAFETY_BUFFER_GROWTH` (0) when called directly (simulator path).
- Historical simulator passes actual historical inflation as sb growth to `advancePortfolio`.
- No spend bucket interest — cash growth deemed negligible (~$300/yr on $1M), and simulator always zeroes spend_bucket before advancing.
- UI: "SB Growth % (0=infl)" in SimConfigPanel and ProfileManager. 0 → -1 sentinel in InitParams.
- `InitParams` fields: `sbGrowthRate: number` (0 = inflation-linked, >0 = fixed rate).

## 2026-06-08: Actual Year Entry (Record Year by Balances)
- Refactored `planWithdrawal` into `recordYear(state)` (appends history + increments year_count) and `planBudget(state, inflation, safeMu)` (budget planning logic only). `planWithdrawal` now calls both in sequence — existing API unchanged.
- Added `applyActualYear(state, endingGb, endingSb, endingSpendBucket)` — computes implied return from total portfolio change, sets ending balances, records the year via `recordYear`, then plans next year's budget via `planBudget`.
- `usePortfolio` hook exposes `runActualYear(endingGb, endingSb, actualSpend)`.
- `AnnualUpdateForm` redesigned: primary action is **Record Year** (enter ending growth bucket, ending safety buffer, actual spend). "Simulate Growth" (market return %) and "Manual Balance Override" moved under `<details>` expandable sections.
- Dashboard passes `onRunActualYear` to the form.

## 2026-06-08: Forward Simulation + Year History
- `startState` param added to `runMonteCarlo`, `runHistoricalSequence`, `simulateSingleRun`.
- `initialize(params)` called for CONFIG side effects when startState provided; budget (spend_bucket) is preserved from startState.
- `useSimulation` hook exposes `startState`/`setStartState`; calls simulator with `startState ?? undefined`.
- Simulation page uses `location.state.portfolioState` from Dashboard to pre-set startState.
- Dashboard has "Simulate from Current State" button → navigates to /simulate with current portfolio state.
- YearHistoryPanel shows year-by-year table of returns, spend, growth bucket, safety buffer, total, and CAGR.

## 2026-06-08: WR Bump Logic
- `BUMP_WR_THRESHOLD` (default 1.0), `BUMP_WR_RETURN_THRESHOLD` (0.10), `BUMP_WR_CONSECUTIVE_YEARS` (2), `BUMP_WR_AMOUNT` (0.02), `BUMP_WR_CAP` (0.15) in CONFIG.
- Fires when: `safety_buffer / low_rail < BUMP_WR_THRESHOLD` AND last N consecutive returns >= BUMP_WR_RETURN_THRESHOLD.
- Set `BUMP_WR_THRESHOLD=0` to disable.
- All 4 configurable from UI: buffer multiplier, min buffer multiplier, inflation freeze threshold, bump on/off.

## Pre-existing Type Fixes
- Added missing `last_ratio: 0` to `EMPTY_STATE` in `usePortfolio.ts` and test state objects in `engine.test.ts` to satisfy typecheck.

## Design Notes
- 36 tests, typecheck clean, lint clean, production build succeeds.
- `computeWR` formula: `(ret + wRate)/2`, re-averages if below `wRate/2`, capped at 0–10%.
- CAGR computed from total (gb+sb+spend) vs `initial_total` over `year_count`.
- `return_history` accumulates ALL returns (recorded + simulated); display components offset by `period.history[0].return_history.length` for startState simulations.
- `run_optimization.ts` sweeps buffer params and outputs CSV for analysis.
- `run_scenarios.ts` bucket strategy vs 70/30 and 85/15 rebalancing baselines.
- No spending floor or belt-tightening model — mathematical only, behavioral decisions excluded.
