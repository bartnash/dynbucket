export interface PortfolioState {
  growth_bucket: number;
  safety_buffer: number;
  spend_bucket: number;
  low_rail: number;
  high_rail: number;
  return_history: number[];
  growth_history: number[];
  safety_buffer_history: number[];
  average_return: number;
  year_count: number;
  last_update: string | null;
  wRate: number;
  current_return: number;
  cumulative_inflation: number;
  cumulative_inflation_history: number[];
  last_ratio: number;
  initial_total: number;
  spend_history: number[];
}

export interface RealSnapshot {
  growth_bucket: number;
  safety_buffer: number;
  spend_bucket: number;
  total: number;
  low_rail: number;
  high_rail: number;
}

export function toReal(state: PortfolioState): RealSnapshot {
  const ci = state.cumulative_inflation > 0 ? state.cumulative_inflation : 1;
  return {
    growth_bucket: state.growth_bucket / ci,
    safety_buffer: state.safety_buffer / ci,
    spend_bucket: state.spend_bucket / ci,
    total: (state.growth_bucket + state.safety_buffer + state.spend_bucket) / ci,
    low_rail: state.low_rail / ci,
    high_rail: state.high_rail / ci,
  };
}

export interface SimulationResult {
  final_state: PortfolioState;
  history: PortfolioState[];
  failed: boolean;
}

export interface InitParams {
  savings?: number;
  wRate?: number;
  lowSpend?: number;
  highSpend?: number;
  safeBufferMultiplier?: number;
  minimumSafeBufferMultiplier?: number;
  inflationFreezeThreshold?: number;
  bumpWrThreshold?: number;
  sbGrowthRate?: number;
}
