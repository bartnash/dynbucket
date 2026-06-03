# Dynamic-Bucket Retirement Manager

A client-side Progressive Web App for retirement portfolio management and simulation using a three-bucket strategy. All logic executes in the browser with local IndexedDB persistence.

## The Strategy

The portfolio is split across three buckets that create a **5-year liquidity runway**:

| Bucket | Purpose | Target Size | Allocation |
|--------|---------|-------------|------------|
| **Growth** (Long-Term) | Primary growth engine | Remaining after seeding Buffer | ~80/20 stocks/bonds |
| **Safety Buffer** (Medium-Term) | Shock absorber — avoid selling stocks in downturns | 4 years of minimal spending | VTIP, CDs, short-term Treasuries |
| **Spend** (Immediate) | Liquid cash for annual expenses | 1 year of current spending | Money Market (e.g., SPAXX) |

Each year the engine:
1. Grows buckets by their respective return rates
2. Calculates a dynamic withdrawal rate based on market performance
3. Applies guardrail rules (cap, performance lift, floor) to the refill amount
4. Transfers spending cash from the Safety Buffer to the Spend Bucket
5. Adjusts guardrails for inflation

## Getting Started

```bash
npm install
npm run dev        # dev server at http://localhost:5173
npm test           # run test suite
npm run build      # production build to dist/
npm run preview    # serve production build + test PWA
```

## Project Structure

```
src/
  logic/          # Pure TypeScript engine (no DOM dependencies)
    engine.ts     #   initialize() + yearly() — core adjustment logic
    simulator.ts  #   runMonteCarlo() + runHistoricalSequence()
    constants.ts  #   System constants and historical data arrays
    types.ts      #   PortfolioState, SimulationResult interfaces
    engine.test.ts
  db/             # Dexie.js IndexedDB schema
  hooks/          # React hooks bridging logic → components
  components/     # Reusable UI components
  pages/          # Route-level pages (Dashboard, etc.)
```

## Current Status

- **Phase 1** ✅ Project scaffold (Vite + React + TS + PWA)
- **Phase 2** ✅ Core engine with full test coverage (14 tests)
- **Phase 3** 🔄 UI development (in progress)

## Tech Stack

- **Framework**: React 19, TypeScript (strict), React Router v7
- **Build**: Vite 6, `vite-plugin-pwa` (Workbox)
- **State**: React Context + `useReducer`
- **Persistence**: Dexie.js (IndexedDB)
- **Charts**: Recharts
- **Testing**: Vitest
- **Quality**: ESLint flat config

## License

MIT
