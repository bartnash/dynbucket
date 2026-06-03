# Implementation Plan: Dynamic-Bucket Retirement Manager

## Current Status

- **Phase 1** ✅ Project scaffold (Vite + React 19 + TS + PWA + Dexie + Recharts + Vitest)
- **Phase 2** ✅ Core engine with 14 tests (initialize, yearly, guardrails, simulators)
- **Phase 3** 🔜 UI development (this plan)

---

## Phase 3 — Dashboard & Portfolio Tracking (Mode A)

**Goal**: Deliver a functional single-page app where a user can see portfolio state and run an annual adjustment.

### Tasks

| # | Task | Files | Agent |
|---|------|-------|-------|
| 3.1 | Build Dashboard layout with bucket balance cards, guardrail display, stock percentage | `src/components/DashboardLayout.tsx`, `src/components/BucketCard.tsx`, `src/components/GuardrailBar.tsx`, `src/pages/Dashboard.tsx` | coder |
| 3.2 | Build initialize-portfolio form (savings, withdrawal rate, guardrail overrides) | `src/components/InitForm.tsx` | coder |
| 3.3 | Build annual update form (market return input, balance overrides) | `src/components/AnnualUpdateForm.tsx` | coder |
| 3.4 | Wire up `usePortfolio` hook to engine (initialize, yearly, save/load from Dexie) | `src/hooks/usePortfolio.ts` (update) | coder |
| 3.5 | Add profile management (create, save, load, delete profiles) | `src/components/ProfileManager.tsx`, `src/db/index.ts` (update if needed) | coder |
| 3.6 | Test the full Mode A flow | `src/logic/engine.test.ts` (extend), new integration tests | qa |

### Checkpoint 🟢 — Manual Test

> 1. Open the app, create a profile with $1M savings
> 2. Verify initial bucket split: Growth ~$820K, Buffer ~$180K, Guardrails $45K/$63K
> 3. Run an annual update with 15% return
> 4. Verify: Growth ~$886,420, Buffer ~$192,144, Spend ~$48,036
> 5. Save profile, reload page, verify state persists
> 6. Run a second year with -5% return
> 7. Verify floor guardrail kicks spend to current low_rail

---

## Phase 4 — Simulation Mode (Mode B)

**Goal**: Users can run Monte Carlo and Historical Sequence simulations with configurable parameters and see results.

### Tasks

| # | Task | Files | Agent |
|---|------|-------|-------|
| 4.1 | Build simulation config panel (savings, wRate, years, runs, guardrails) | `src/components/SimConfigPanel.tsx` | coder |
| 4.2 | Run Monte Carlo simulation from UI, display failure count | `src/hooks/useSimulation.ts`, `src/pages/Simulation.tsx` | coder |
| 4.3 | Run Historical Sequence from UI, display period-by-period results | `src/hooks/useSimulation.ts` (extend), `src/components/PeriodTable.tsx` | coder |
| 4.4 | Chart bucket trajectories over time (Recharts) | `src/components/BucketChart.tsx` | coder |
| 4.5 | Add routing between Dashboard and Simulation views | `src/App.tsx` (update router) | coder |
| 4.6 | Test simulation results for sanity (deterministic inputs → expected outputs) | `src/logic/simulator.test.ts` | qa |

### Checkpoint 🟢 — Manual Test

> 1. Open Simulation tab, run Monte Carlo with defaults ($1M, 30yr, 1000 runs)
> 2. Verify failure count is non-negative and reasonable (typically ~5-15%)
> 3. Run Historical Sequence (27 periods), verify each period has valid state
> 4. Toggle a chart view, verify it renders
> 5. Adjust savings to $500K, verify failure rate increases
> 6. Run with conservative guardrails, verify failure rate decreases

---

## Phase 5 — Persistence, PWA Polish & Edge Cases

**Goal**: Production-quality PWA with save/load, offline support, error handling.

### Tasks

| # | Task | Files | Agent |
|---|------|-------|-------|
| 5.1 | Save simulation results to IndexedDB, compare history view | `src/db/index.ts` (verify), `src/components/SimHistory.tsx` | coder |
| 5.2 | Error boundaries for all pages | `src/components/ErrorBoundary.tsx`, wrap in `App.tsx` | coder |
| 5.3 | Loading states for all async operations (Dexie reads/writes, simulations) | `src/components/Spinner.tsx`, `src/hooks/*` | coder |
| 5.4 | Empty states (no profile, no simulation results) | `src/components/EmptyState.tsx` | coder |
| 5.5 | PWA install prompt | `src/components/InstallPrompt.tsx`, `src/hooks/useInstallPrompt.ts` | coder |
| 5.6 | Responsive layout (mobile-friendly) | `src/index.css` (media queries), grid adjustments | coder |
| 5.7 | Lighthouse audit — fix PWA/accessibility issues | various | researcher |
| 5.8 | Review: code quality, security, edge cases | all files | reviewer |

### Checkpoint 🟢 — Manual Test

> 1. Verify app works fully offline (load page, run sim, save profile)
> 2. Verify PWA install prompt appears (or can be triggered)
> 3. Verify Lighthouse PWA badge passes
> 4. Verify app is usable at 375px viewport width
> 5. Test error states: delete IndexedDB data mid-session, refresh, verify graceful recovery
> 6. Test with empty state (no profiles exist) — app should still guide user to create one

---

## Appendix: Agent Role Definitions

| Agent | Best for |
|-------|----------|
| **coder** | Writing components, hooks, pages, styles, and wiring them together |
| **qa** | Writing tests, verifying edge cases, testing failure modes |
| **researcher** | Investigating tool choices (PWA patterns, Lighthouse best practices) |
| **reviewer** | Final code review pass — correctness, security, maintainability |
| **architect** | Design decisions, structure changes, cross-cutting concerns |

---

## File Map (by layer)

```
src/
  logic/              # Pure TS — already complete
    engine.ts
    simulator.ts
    constants.ts
    types.ts
    index.ts
    engine.test.ts
    simulator.test.ts     ← Phase 4

  db/                 # Persistence — Phase 3 uses existing schema
    index.ts

  hooks/              # React state bridges
    usePortfolio.ts       ← Phase 3 (extend)
    useSimulation.ts      ← Phase 4 (new)
    useInstallPrompt.ts   ← Phase 5 (new)

  components/         # Reusable UI
    BucketCard.tsx        ← Phase 3
    GuardrailBar.tsx      ← Phase 3
    InitForm.tsx          ← Phase 3
    AnnualUpdateForm.tsx  ← Phase 3
    ProfileManager.tsx    ← Phase 3
    SimConfigPanel.tsx    ← Phase 4
    PeriodTable.tsx       ← Phase 4
    BucketChart.tsx       ← Phase 4
    SimHistory.tsx        ← Phase 5
    ErrorBoundary.tsx     ← Phase 5
    Spinner.tsx           ← Phase 5
    EmptyState.tsx        ← Phase 5
    InstallPrompt.tsx     ← Phase 5

  pages/
    Dashboard.tsx         ← Phase 3 (rewrite)
    Simulation.tsx        ← Phase 4 (new)

  App.tsx               ← Phase 4 (routing)
  main.tsx              ← unchanged
  index.css             ← Phase 5 (responsive)
```
