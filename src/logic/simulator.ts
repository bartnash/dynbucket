import type { PortfolioState, InitParams } from "./types";
import { initialize, yearly } from "./engine";
import { aoa_returns_pct, annual_inflation_pct, INFLATION_RATE } from "./constants";

function randomReturn(): number {
  return aoa_returns_pct[Math.floor(Math.random() * aoa_returns_pct.length)];
}

export function runMonteCarlo(
  params: InitParams,
  years: number = 30,
  runs: number = 1000,
  failureThreshold: number = 500_000,
): { failures: number; failingStates: PortfolioState[] } {
  let failures = 0;
  const failingStates: PortfolioState[] = [];

  for (let r = 0; r < runs; r++) {
    let state = initialize(params);

    for (let i = 0; i < years; i++) {
      let highRail = state.high_rail;
      let lowRail = state.low_rail;

      if (i === 5) {
        highRail -= 10_000;
        lowRail -= 5_000;
      }
      if (i === 10) {
        highRail -= 40_000;
        lowRail -= 40_000;
      }

      state = {
        ...yearly({ ...state, high_rail: highRail, low_rail: lowRail }, randomReturn()),
        high_rail: highRail,
        low_rail: lowRail,
      };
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
): {
  periods: { startYear: number; final: PortfolioState; failed: boolean }[];
  failures: number;
} {
  const periods: { startYear: number; final: PortfolioState; failed: boolean }[] = [];
  let failures = 0;
  const maxStart = aoa_returns_pct.length - years;

  for (let j = 0; j <= maxStart; j++) {
    let state = initialize(params);

    for (let i = 0; i < years; i++) {
      let highRail = state.high_rail;
      let lowRail = state.low_rail;

      if (i === 5) {
        highRail -= 10_000;
        lowRail -= 10_000;
      }
      if (i === 10) {
        highRail -= 40_000;
        lowRail -= 40_000;
      }

      const index = j + i;
      const rate =
        index < aoa_returns_pct.length
          ? aoa_returns_pct[index]
          : state.average_return;

      const inflIdx = Math.min(index, annual_inflation_pct.length - 1);
      const inflRate = index <= annual_inflation_pct.length ? annual_inflation_pct[inflIdx] : INFLATION_RATE - 1;

      state = {
        ...yearly({ ...state, high_rail: highRail, low_rail: lowRail }, rate, inflRate + 1),
        high_rail: highRail,
        low_rail: lowRail,
      };
    }

    const total = state.growth_bucket + state.safety_buffer + state.spend_bucket;
    const failed = total < failureThreshold;
    if (failed) failures++;
    periods.push({ startYear: 1970 + j, final: state, failed });
  }

  return { periods, failures };
}

export function simulateSingleRun(
  params: InitParams,
  years: number = 30,
  useHistorical?: boolean,
): PortfolioState[] {
  const history: PortfolioState[] = [];
  let state = initialize(params);

  for (let i = 0; i < years; i++) {
    const rate = useHistorical
      ? i < aoa_returns_pct.length
        ? aoa_returns_pct[i]
        : state.average_return
      : randomReturn();
    const inflIdx = Math.min(i, annual_inflation_pct.length - 1);
    const inflRate = useHistorical && i <= annual_inflation_pct.length
      ? annual_inflation_pct[inflIdx]
      : INFLATION_RATE - 1;
    state = yearly(state, rate, inflRate + 1);
    history.push(state);
  }

  return history;
}
