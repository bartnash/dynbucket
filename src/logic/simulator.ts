import type { PortfolioState, InitParams } from "./types";
import { initialize, yearly, planWithdrawal, advancePortfolio } from "./engine";
import { aoa_returns_pct, annual_inflation_pct, INFLATION_RATE, getSafeBufferMultiplier } from "./constants";

function randomReturn(): number {
  return aoa_returns_pct[Math.floor(Math.random() * aoa_returns_pct.length)];
}

export function runMonteCarlo(
  params: InitParams,
  years: number = 30,
  runs: number = 1000,
  failureThreshold: number = 500_000,
  startState?: PortfolioState,
): { failures: number; failingStates: PortfolioState[] } {
  let failures = 0;
  const failingStates: PortfolioState[] = [];

  for (let r = 0; r < runs; r++) {
    let state = startState ? { ...startState } : initialize(params);
    if (startState) {
      initialize(params);
    }

    state = planWithdrawal(state, undefined, getSafeBufferMultiplier(0));

    for (let i = 0; i < years; i++) {
      state = yearly({ ...state, spend_bucket: 0 }, randomReturn(), undefined, undefined, getSafeBufferMultiplier(i));
    }

    const total = state.growth_bucket + state.safety_buffer + state.spend_bucket;
    if (total < failureThreshold) {
      failures++;
      failingStates.push(state);
    }
  }

  return { failures, failingStates };
}

export function runHistoricalSequence(
  params: InitParams,
  years: number = 30,
  failureThreshold: number = 500_000,
  startState?: PortfolioState,
): {
  periods: { startYear: number; final: PortfolioState; failed: boolean; history: PortfolioState[] }[];
  failures: number;
} {
  const periods: { startYear: number; final: PortfolioState; failed: boolean; history: PortfolioState[] }[] = [];
  let failures = 0;
  const maxStart = aoa_returns_pct.length - years;

  for (let j = 0; j <= maxStart; j++) {
    let state = startState ? { ...startState } : initialize(params);
    if (startState) {
      initialize(params);
    }

    // Apply first year's inflation to rails and set budget
    const firstInfl = annual_inflation_pct[Math.min(j, annual_inflation_pct.length - 1)] ?? INFLATION_RATE - 1;
    state = planWithdrawal(state, 1 + firstInfl, getSafeBufferMultiplier(0));

    const periodHistory: PortfolioState[] = [];

    for (let i = 0; i < years; i++) {
      periodHistory.push({ ...state }); // spend_bucket = budget for year i+1

      const index = j + i;
      const rate =
        index < aoa_returns_pct.length
          ? aoa_returns_pct[index]
          : state.average_return;
      const inflIdx = Math.min(index, annual_inflation_pct.length - 1);
      const yearInfl = annual_inflation_pct[inflIdx] ?? INFLATION_RATE - 1;

      state = advancePortfolio({ ...state, spend_bucket: 0 }, rate, yearInfl);

      if (i < years - 1) {
        const nextInflIdx = Math.min(index + 1, annual_inflation_pct.length - 1);
        const nextInflRate = annual_inflation_pct[nextInflIdx] ?? INFLATION_RATE - 1;
        state = planWithdrawal(state, 1 + nextInflRate, getSafeBufferMultiplier(i + 1));
      }
    }

    const total = state.growth_bucket + state.safety_buffer + state.spend_bucket;
    const failed = total < failureThreshold;
    if (failed) failures++;
    periods.push({ startYear: 1970 + j, final: state, failed, history: periodHistory });
  }

  return { periods, failures };
}

export function simulateSingleRun(
  params: InitParams,
  years: number = 30,
  useHistorical?: boolean,
  startState?: PortfolioState,
): PortfolioState[] {
  const history: PortfolioState[] = [];
  let state = startState ? { ...startState } : initialize(params);
  if (startState) {
    initialize(params);
  }

  const firstInfl = useHistorical
    ? (annual_inflation_pct[0] ?? INFLATION_RATE - 1)
    : INFLATION_RATE - 1;
  state = planWithdrawal(state, 1 + firstInfl, getSafeBufferMultiplier(0));

  for (let i = 0; i < years; i++) {
    history.push({ ...state });

    const rate = useHistorical
      ? i < aoa_returns_pct.length
        ? aoa_returns_pct[i]
        : state.average_return
      : randomReturn();
    const inflIdx = useHistorical
      ? Math.min(i, annual_inflation_pct.length - 1)
      : 0;
    const yearInfl = useHistorical
      ? (annual_inflation_pct[inflIdx] ?? INFLATION_RATE - 1)
      : INFLATION_RATE - 1;

    state = advancePortfolio({ ...state, spend_bucket: 0 }, rate, yearInfl);

    if (i < years - 1) {
      const idx = Math.min(i + 1, annual_inflation_pct.length - 1);
      const infl = useHistorical && i + 1 <= annual_inflation_pct.length
        ? annual_inflation_pct[idx]
        : INFLATION_RATE - 1;
      state = planWithdrawal(state, 1 + infl, getSafeBufferMultiplier(i + 1));
    }
  }

  return history;
}
