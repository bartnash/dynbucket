import type { PortfolioState, InitParams } from "./types";
import {
  INITIAL_LOW_RAIL_RATE,
  HIGH_RAIL_MULTIPLIER,
  SAFE_BUFFER_MULTIPLIER,
  FIXED_INCOME_GROWTH,
  INFLATION_RATE,
  BASE_WITHDRAWAL_RATE,
  MIN_WITHDRAWAL_RATE,
  WITHDRAWAL_BUMP,
  SPEND_RATE,
} from "./constants";

export function initialize(params?: InitParams): PortfolioState {
  const rawSavings = params?.savings ?? 1_000_000;
  const savings = isFinite(rawSavings) && rawSavings > 0 ? rawSavings : 1_000_000;

  const rawWRate = params?.wRate ?? BASE_WITHDRAWAL_RATE;
  const wRate = isFinite(rawWRate) && rawWRate > 0 ? rawWRate : BASE_WITHDRAWAL_RATE;

  const low_rail =
    params?.lowSpend && params.lowSpend > 0
      ? params.lowSpend
      : savings * INITIAL_LOW_RAIL_RATE;

  const high_rail =
    params?.highSpend && params.highSpend > 0
      ? params.highSpend
      : low_rail * HIGH_RAIL_MULTIPLIER;

  const safety_buffer = low_rail * SAFE_BUFFER_MULTIPLIER;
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
  };
}

export function yearly(state: PortfolioState, market_return: number, inflation_rate?: number): PortfolioState {
  const infl = isFinite(inflation_rate ?? INFLATION_RATE) ? (inflation_rate ?? INFLATION_RATE) : INFLATION_RATE;
  const ret = isFinite(market_return) ? market_return : 0;

  let gb = state.growth_bucket * (1 + ret);
  let sb = state.safety_buffer * (1 + FIXED_INCOME_GROWTH) * infl;

  let wr: number;
  if (ret < state.wRate) {
    if (ret >= 0) {
      wr = (ret * 2 + state.wRate) / 3;
    } else {
      wr = MIN_WITHDRAWAL_RATE;
    }
  } else {
    wr = state.wRate;
  }

  let refill_amount = gb * wr;

  const guardrail_cap = state.low_rail * 2 + state.high_rail * 3;

  if (refill_amount + sb > guardrail_cap) {
    refill_amount = Math.max(0, guardrail_cap - sb);
  } else if (
    wr === state.wRate &&
    refill_amount + sb < state.low_rail * 4 &&
    state.return_history.length > 0 &&
    (state.return_history[state.return_history.length - 1] + ret) / 2 > 0.1
  ) {
    refill_amount = gb * (wr + WITHDRAWAL_BUMP);
  } else if (refill_amount + sb < state.low_rail * 2 && gb > 2 * state.low_rail) {
    refill_amount = Math.max(0, state.low_rail * 2 - sb);
  }

  gb -= refill_amount;
  sb += refill_amount;

  const target_spend = sb * SPEND_RATE;
  let spend_amount: number;
  if (target_spend > state.high_rail) {
    spend_amount = state.high_rail;
  } else if (target_spend < state.low_rail && sb > state.low_rail) {
    spend_amount = state.low_rail;
  } else {
    spend_amount = target_spend;
  }

  sb -= spend_amount;

  const cumulative_inflation = state.cumulative_inflation * infl;

  const return_history = [...state.return_history, market_return];
  const sum = return_history.reduce((a, b) => a + b, 0);
  const average_return = sum / return_history.length;

  return {
    growth_bucket: gb,
    safety_buffer: sb,
    spend_bucket: spend_amount,
    low_rail: state.low_rail * infl,
    high_rail: state.high_rail * infl,
    return_history,
    growth_history: [...state.growth_history, state.growth_bucket],
    safety_buffer_history: [...state.safety_buffer_history, state.safety_buffer],
    cumulative_inflation_history: [...state.cumulative_inflation_history, state.cumulative_inflation],
    average_return,
    year_count: state.year_count + 1,
    last_update: new Date().toISOString(),
    wRate: state.wRate,
    current_return: ret,
    cumulative_inflation,
  };
}
