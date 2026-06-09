export const INITIAL_LOW_RAIL_RATE = 0.045;
export const HIGH_RAIL_MULTIPLIER = 1.4;
export const SAFE_BUFFER_MULTIPLIER = 4.0;
export const MINIMUM_SAFE_BUFFER_MULTIPLIER = .5; // Minimum safe buffer after spend allocation
export const SAFETY_BUFFER_GROWTH = 0;
export const INFLATION_RATE = 1.02;
export const BASE_REFILL_RATE = 0.06;

export const STOCK_FACTOR = 0.80;

export const aoa_returns_pct: number[] = [
  -0.0105,  0.1800,  0.2000, -0.1252, -0.2061,  0.3234,  0.1629,  0.0105,  0.1274,  0.1219,
   0.2393, -0.0150,  0.1879,  0.2087,  0.0869,  0.3752,  0.3019,  0.0919,  0.1861,  0.2357,
  -0.0780,  0.2288,  0.0269,  0.1646,  0.0102,  0.2839,  0.1435,  0.2035,  0.2359,  0.1820,
  -0.0507, -0.1089, -0.1339,  0.2737,  0.1315,  0.0691,  0.1669,  0.0796, -0.2800,  0.2579,
   0.1674, -0.0174,  0.1503,  0.2242,  0.0601, -0.0108,  0.0777,  0.2004, -0.0787,  0.2260,
   0.1281,  0.1541, -0.1623,  0.1827,  0.1355,  0.1962,
   0.0500,  0.0500,  0.0600, -0.0100,  0.0500,
];

export const CONFIG = {
  SAFE_BUFFER_MULTIPLIER,
  MINIMUM_SAFE_BUFFER_MULTIPLIER,
  BASE_REFILL_RATE,
  INFLATION_FREEZE_THRESHOLD: 1.0,
  RETURN_LOOKBACK: 1,
  BUMP_WR_THRESHOLD: 1.0,
  BUMP_WR_RETURN_THRESHOLD: 0.10,
  BUMP_WR_CONSECUTIVE_YEARS: 2,
  BUMP_WR_AMOUNT: 0.02,
  BUMP_WR_CAP: 0.15,
  SB_GROWTH_RATE: -1,   // -1 = inflation-linked; >=0 = fixed rate

};

export const SORR_PROTECTION_YEARS = 5;
export const SORR_TRANSITION_YEARS = 3;

export function getSafeBufferMultiplier(yearIndex: number): number {
  const from = CONFIG.SAFE_BUFFER_MULTIPLIER;
  const to = 3;
  if (yearIndex < SORR_PROTECTION_YEARS) return from;
  const transitionEnd = SORR_PROTECTION_YEARS + SORR_TRANSITION_YEARS;
  if (yearIndex >= transitionEnd) return to;
  const progress = (yearIndex - SORR_PROTECTION_YEARS) / SORR_TRANSITION_YEARS;
  return +(from - progress * (from - to)).toFixed(2);
}

export const annual_inflation_pct: number[] = [
  0.0438, 0.0321, 0.0622, 0.1104, 0.0913,
  0.0576, 0.0650, 0.0759, 0.1135, 0.1350,
  0.1032, 0.0616, 0.0321, 0.0432, 0.0356,
  0.0186, 0.0365, 0.0414, 0.0482, 0.0540,
  0.0421, 0.0301, 0.0299, 0.0256, 0.0283,
  0.0295, 0.0229, 0.0156, 0.0221, 0.0336,
  0.0285, 0.0158, 0.0228, 0.0266, 0.0339,
  0.0323, 0.0283, 0.0386, -0.0037, 0.0168,
  0.0312, 0.0209, 0.0148, 0.0159, 0.0013,
  0.0127, 0.0212, 0.0245, 0.0183, 0.0121,
   0.0471, 0.0801, 0.0410, 0.0348, 0.0212,
   0.0300,
   0.0300, 0.0300, 0.0300, 0.0300, 0.0300,
];
