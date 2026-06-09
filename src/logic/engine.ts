import type { PortfolioState, InitParams } from "./types";
import {
  CONFIG,
  INITIAL_LOW_RAIL_RATE,
  HIGH_RAIL_MULTIPLIER,
  SAFETY_BUFFER_GROWTH,
  INFLATION_RATE,
} from "./constants";

export function initialize(params?: InitParams): PortfolioState {
  if (params?.safeBufferMultiplier !== undefined) CONFIG.SAFE_BUFFER_MULTIPLIER = params.safeBufferMultiplier;
  if (params?.minimumSafeBufferMultiplier !== undefined) CONFIG.MINIMUM_SAFE_BUFFER_MULTIPLIER = params.minimumSafeBufferMultiplier;
  if (params?.inflationFreezeThreshold !== undefined) CONFIG.INFLATION_FREEZE_THRESHOLD = params.inflationFreezeThreshold;
  if (params?.bumpWrThreshold !== undefined) CONFIG.BUMP_WR_THRESHOLD = params.bumpWrThreshold;
  if (params?.sbGrowthRate !== undefined) CONFIG.SB_GROWTH_RATE = params.sbGrowthRate;

  const rawSavings = params?.savings ?? 1_000_000;
  const savings = isFinite(rawSavings) && rawSavings > 0 ? rawSavings : 1_000_000;

  const rawWRate = params?.wRate ?? CONFIG.BASE_REFILL_RATE;
  const wRate = isFinite(rawWRate) && rawWRate > 0 ? rawWRate : CONFIG.BASE_REFILL_RATE;

  const low_rail =
    params?.lowSpend && params.lowSpend > 0
      ? params.lowSpend
      : savings * INITIAL_LOW_RAIL_RATE;

  const high_rail =
    params?.highSpend && params.highSpend > 0
      ? params.highSpend
      : low_rail * HIGH_RAIL_MULTIPLIER;

  const safety_buffer = low_rail * CONFIG.SAFE_BUFFER_MULTIPLIER;
  const growth_bucket = savings - safety_buffer;

    return {
     growth_bucket,
     safety_buffer,
     spend_bucket: 0,
     low_rail,
     high_rail,
     return_history: [],
     growth_history: [],
     safety_buffer_history: [],
     average_return: 0,
     year_count: 0,
     last_update: null,
     wRate,
     current_return: 0,
      cumulative_inflation: 1,
      cumulative_inflation_history: [],
      last_ratio: 0,
      initial_total: savings,
      spend_history: [],
    };
}

function computeWR(ret: number, wRate: number): number {
  let  avg = (ret + wRate) / 2;
  if(avg < (wRate/2)) {avg = (ret + avg) / 2;}
  return Math.min(Math.max(avg, 0), 0.10);
}

export function planWithdrawal(state: PortfolioState, inflation?: number, safeMu?: number): PortfolioState {
  const recorded = recordYear(state);
  return planBudget(recorded, inflation, safeMu);
}

function recordYear(state: PortfolioState): PortfolioState {
  return {
    ...state,
    spend_history: [...state.spend_history, state.spend_bucket],
    growth_history: [...state.growth_history, state.growth_bucket],
    safety_buffer_history: [...state.safety_buffer_history, state.safety_buffer],
    year_count: state.year_count + 1,
    last_update: new Date().toISOString(),
  };
}

function planBudget(state: PortfolioState, inflation?: number, safeMu?: number): PortfolioState {
  const freezeThreshold = CONFIG.INFLATION_FREEZE_THRESHOLD ?? 0;
  const inflRaw = isFinite(inflation ?? INFLATION_RATE) ? (inflation ?? INFLATION_RATE) : INFLATION_RATE;
  const freeze = freezeThreshold > 0 && state.last_ratio > 0 && state.last_ratio < freezeThreshold;
  const infl = freeze ? 1.0 : inflRaw;
  const mu = safeMu ?? CONFIG.SAFE_BUFFER_MULTIPLIER;

  let gb = state.growth_bucket;
  let sb = state.safety_buffer + state.spend_bucket;

  const lookback = Math.max(1, CONFIG.RETURN_LOOKBACK ?? 1);
  const recentReturns = state.return_history.slice(-lookback);
  const avgRet = recentReturns.length > 0
    ? recentReturns.reduce((a, b) => a + b, 0) / recentReturns.length
    : 0;
  const ret = avgRet !== 0 ? avgRet : state.wRate;
  let wr = computeWR(ret, state.wRate);

  const bumpThreshold = CONFIG.BUMP_WR_THRESHOLD ?? 0;
  if (bumpThreshold > 0 && state.low_rail > 0) {
    const bufferRatio = state.safety_buffer / state.low_rail;
    if (bufferRatio < bumpThreshold) {
      const consecutiveYears = Math.max(1, CONFIG.BUMP_WR_CONSECUTIVE_YEARS ?? 2);
      const recentReturns = state.return_history.slice(-consecutiveYears);
      if (recentReturns.length >= consecutiveYears &&
          recentReturns.every(r => r >= (CONFIG.BUMP_WR_RETURN_THRESHOLD ?? 0.10))) {
        const bumpAmt = CONFIG.BUMP_WR_AMOUNT ?? 0.02;
        const bumpCap = CONFIG.BUMP_WR_CAP ?? 0.15;
        wr = Math.min(wr + bumpAmt, bumpCap);
      }
    }
  }

  let refill_amount = gb * wr;

  // Upper bound: post-refill sb must not exceed mu * high_rail
  const maxSb = mu * state.high_rail;
  if (sb > maxSb) {
    const excess = sb - maxSb;
    gb += excess;
    sb = maxSb;
  }
  if (sb + refill_amount > maxSb) {
    refill_amount = Math.max(0, maxSb - sb);
  }

  gb -= refill_amount;
  sb += refill_amount;

  // Spend is the greater of sb/mu and low_rail
  let spend_amount = Math.max(sb / mu, state.low_rail);

  // Lower bound: post-spend sb must not fall below 1.5 * low_rail.
  // If it would, draw a floor refill from gb.
  const minSb = state.low_rail * CONFIG.MINIMUM_SAFE_BUFFER_MULTIPLIER;
  const projectedSb = sb - spend_amount;
  if (projectedSb < minSb && gb > 0) {
    const needed = minSb + state.low_rail - sb; // enough so sb + refill - low_rail >= minSb
    const additionalRefill = Math.min(needed, gb);
    if (additionalRefill > 0) {
      refill_amount += additionalRefill;
      gb -= additionalRefill;
      sb += additionalRefill;
      spend_amount = Math.max(sb / mu, state.low_rail);
    }
  }

  // Critical override: if total portfolio < 3 years of low_rail, cap spend to protect remaining
  const totalPortfolio = sb + gb;
  const criticalThreshold = state.low_rail * 3;
  if (sb < minSb && totalPortfolio < criticalThreshold) {
    spend_amount = Math.min(spend_amount, totalPortfolio / mu);
  }

  sb -= spend_amount;

  const last_ratio = spend_amount > 0 ? sb / spend_amount : 0;

  return {
    ...state,
    growth_bucket: gb,
    safety_buffer: sb,
    spend_bucket: spend_amount,
    low_rail: state.low_rail * infl,
    high_rail: state.high_rail * infl,
    cumulative_inflation: state.cumulative_inflation * infl,
    cumulative_inflation_history: [...state.cumulative_inflation_history, state.cumulative_inflation],
    last_ratio,
  };
}

export function applyActualYear(
  state: PortfolioState,
  endingGb: number,
  endingSb: number,
  endingSpendBucket: number,
  inflation?: number,
): PortfolioState {
  const prevTotal = state.growth_bucket + state.safety_buffer + state.spend_bucket;
  const newTotal = endingGb + endingSb + endingSpendBucket;
  const impliedReturn = prevTotal > 0 ? newTotal / prevTotal - 1 : 0;

  const return_history = [...state.return_history, impliedReturn];
  const average_return = return_history.reduce((a, b) => a + b, 0) / return_history.length;

  // Record the completed year with actual ending balances
  const yearEnd = {
    ...state,
    growth_bucket: endingGb,
    safety_buffer: endingSb,
    spend_bucket: endingSpendBucket,
    return_history,
    average_return,
    current_return: impliedReturn,
  };

  // Use recordYear to append history and increment year_count
  const recorded = recordYear(yearEnd);

  // Now plan next year's budget — the ending spend bucket balance
  // is the cash that remains available; planBudget will add it to sb
  return planBudget(recorded, inflation, undefined);
}

export function advancePortfolio(state: PortfolioState, marketReturn: number, safetyBufferGrowth?: number): PortfolioState {
  const ret = isFinite(marketReturn) ? marketReturn : 0;
  const sbGrowth = isFinite(safetyBufferGrowth ?? SAFETY_BUFFER_GROWTH) ? (safetyBufferGrowth ?? SAFETY_BUFFER_GROWTH) : SAFETY_BUFFER_GROWTH;

  const gb = state.growth_bucket * (1 + ret);
  const sb = state.safety_buffer * (1 + sbGrowth);

  const return_history = [...state.return_history, ret];
  const sum = return_history.reduce((a, b) => a + b, 0);
  const average_return = sum / return_history.length;

  return {
    ...state,
    growth_bucket: gb,
    safety_buffer: sb,
    return_history,
    average_return,
    current_return: ret,
  };
}

export function yearly(state: PortfolioState, marketReturn: number, guardrailInflation?: number, safetyBufferGrowth?: number, safeMu?: number): PortfolioState {
  const infl = isFinite(guardrailInflation ?? INFLATION_RATE) ? (guardrailInflation ?? INFLATION_RATE) : INFLATION_RATE;
  const sbGrowth = safetyBufferGrowth ?? (CONFIG.SB_GROWTH_RATE < 0 ? infl - 1 : CONFIG.SB_GROWTH_RATE);
  const s = advancePortfolio(state, marketReturn, sbGrowth);
  return planWithdrawal(s, infl, safeMu);
}
