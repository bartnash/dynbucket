# Blueprint: Retirement Planning Progressive Web App (PWA)

## Context
This document serves as a comprehensive blueprint for migrating the Python-based retirement simulation logic into a modern, interactive PWA. This blueprint is intended to be used as a reference when initializing a new project environment.

## Architecture
- **Frontend**: React (TypeScript) + Vite
- **PWA**: `vite-plugin-pwa` for service worker and manifest management.
- **Storage**: IndexedDB (via `dexie`) for persisting user profiles and simulation history.
- **Logic**: A pure TypeScript implementation of the rules defined in `SPECIFICATION.md`.
- **Visualization**: `Recharts` for interactive performance projections.

## Key Components
1. **Simulator Engine (`src/logic/simulator.ts`)**: 
   - Pure function/class implementing the `yearly()` logic.
   - Accepts a configuration object instead of using hardcoded constants.
2. **Database Layer (`src/db/index.ts`)**:
   - Manages user profiles (savings, withdrawal rates, guardrails).
   - Stores simulation results for comparison.
3. **Configuration UI**:
   - A settings panel to modify all simulation constants (Inflation, Spend Rate, etc.).
4. **Dashboard**:
   - Real-time spend calculation based on current inputs.
   - Multi-year projection chart.

## Implementation Steps

### Phase 1: Project Setup & Core Logic
- [ ] Initialize Vite + React + TS project.
- [ ] Configure `vite-plugin-pwa`.
- [ ] Port the simulation logic from `SPECIFICATION.md` to `SimulatorEngine.ts`.
- [ ] Add unit tests for the engine to ensure parity with the Python implementation.

### Phase 2: Data & Persistence
- [ ] Setup `dexie` for IndexedDB management.
- [ ] Create schemas for `Profiles` (user inputs) and `Simulations` (run results).
- [ ] Implement a "Save/Load" mechanism for different scenarios.

### Phase 3: UI Development
- [ ] Build a reactive form for all simulation inputs.
- [ ] Implement the "Annual Spend" calculator (real-time feedback).
- [ ] Integrate `Recharts` to visualize `negg` and `safeNegg` trajectories over 30+ years.

### Phase 4: PWA & Offline Support
- [ ] Finalize `manifest.json` (icons, theme colors).
- [ ] Implement offline caching strategy (assets and data).
- [ ] Add "Install App" prompt logic.

## Verification & Testing
- **Logic Parity**: Compare PWA simulation results against the Jupyter Notebook for a standard scenario (1M savings, 6% rate).
- **Persistence**: Verify data survives page refreshes and browser restarts.
- **PWA Audit**: Run Lighthouse audit to ensure PWA compliance.
- **Responsiveness**: Ensure the app is usable on mobile devices.
