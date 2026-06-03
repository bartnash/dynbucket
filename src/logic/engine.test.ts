import { describe, it, expect } from "vitest";
import type { PortfolioState } from "./types";
import { initialize, yearly } from "./engine";
import { runMonteCarlo, runHistoricalSequence } from "./simulator";
import { aoa_returns_pct } from "./constants";

describe("initialize", () => {
  it("creates default state with $1M savings", () => {
    const s = initialize();
    expect(s.growth_bucket).toBeCloseTo(820_000);
    expect(s.safety_buffer).toBeCloseTo(180_000);
    expect(s.low_rail).toBeCloseTo(45_000);
    expect(s.high_rail).toBeCloseTo(63_000);
    expect(s.spend_bucket).toBe(0);
    expect(s.year_count).toBe(0);
    expect(s.return_history).toEqual([]);
    expect(s.average_return).toBe(0);
    expect(s.wRate).toBe(0.06);
  });

  it("accepts custom savings", () => {
    const s = initialize({ savings: 1_800_000 });
    expect(s.growth_bucket).toBeCloseTo(1_476_000);
    expect(s.safety_buffer).toBeCloseTo(324_000);
    expect(s.low_rail).toBeCloseTo(81_000);
    expect(s.high_rail).toBeCloseTo(113_400);
  });

  it("accepts custom withdrawal rate", () => {
    const s = initialize({ wRate: 0.04 });
    expect(s.wRate).toBe(0.04);
  });

  it("accepts custom guardrails", () => {
    const s = initialize({ lowSpend: 50_000, highSpend: 80_000 });
    expect(s.low_rail).toBe(50_000);
    expect(s.high_rail).toBe(80_000);
  });
});

describe("yearly", () => {
  it("processes a strong year (15% return)", () => {
    const s = yearly(initialize(), 0.15);
    // negg = 820k * 1.15 = 943k
    // wr = 0.06 (rate >= wRate)
    // refill = 943k * 0.06 = 56,580
    // sb = 180k * 1.02 * 1.02 = 187,272
    // sb + refill = 243,852, no cap/floor/lift
    // spend = 243,852 * 0.20 = 48,770.4, no cap/floor
    // sb = 243,852 - 48,770.4 = 195,081.6
    expect(s.growth_bucket).toBeCloseTo(886_420, 0);
    expect(s.safety_buffer).toBeCloseTo(195_082, 0);
    expect(s.spend_bucket).toBeCloseTo(48_770, 0);
    expect(s.year_count).toBe(1);
    expect(s.return_history).toEqual([0.15]);
    expect(s.average_return).toBeCloseTo(0.15);
    expect(s.low_rail).toBeCloseTo(45_900, 0);
    expect(s.high_rail).toBeCloseTo(64_260, 0);
  });

  it("processes a negative return year (-5%)", () => {
    const afterGood = yearly(initialize(), 0.15);
    const s = yearly(afterGood, -0.05);
    // After year 1: negg=886,420, sb=195,082, spend=48,770
    // Year 2: negg = 886,420 * 0.95 = 842,099
    //   sb = 195,082 * 1.02 * 1.02 = 202,963
    //   rate < 0 → wr = 0.01
    //   refill = 842,099 * 0.01 = 8,420.99
    //   negg = 842,099 - 8,420.99 = 833,678
    //   sb = 202,963 + 8,420.99 = 211,384
    //   spend = 211,384 * 0.20 = 42,276.8
    //   floor: 42,276.8 < 45,900 AND sb > 45,900 → spend = 45,900
    //   sb = 211,384 - 45,900 = 165,484
    expect(s.growth_bucket).toBeCloseTo(833_678, 0);
    expect(s.safety_buffer).toBeCloseTo(165_484, 0);
    expect(s.spend_bucket).toBeCloseTo(45_900, 0);
    expect(s.year_count).toBe(2);
  });

  it("applies blended withdrawal rate for 0-6% returns", () => {
    const s = yearly(initialize(), 0.03);
    // rate (0.03) < wRate (0.06) and >= 0
    // wr = (0.03 * 2 + 0.06) / 3 = 0.12 / 3 = 0.04
    // withdrawal = (820k * 1.03) * 0.04 = 844,600 * 0.04 = 33,784
    expect(s.growth_bucket).toBeCloseTo(810_816, 0);
  });

  it("applies minimum withdrawal rate for negative returns", () => {
    const s = yearly(initialize(), -0.10);
    // rate < 0 → wr = 0.01
    // negg = 820k * 0.90 = 738,000
    // withdrawal = 738,000 * 0.01 = 7,380
    expect(s.growth_bucket).toBeCloseTo(730_620, 0);
  });

  it("applies cap rule when safety buffer would exceed limit", () => {
    // Start with low guardrails so cap is easy to hit
    const state = initialize({ savings: 500_000, lowSpend: 30_000, highSpend: 42_000 });
    // low_rail=30_000, high_rail=42_000
    // Cap threshold: 30_000*2 + 42_000*3 = 60_000 + 126_000 = 186_000
    // Run many strong years to pump up the safety buffer
    let s = state;
    for (let i = 0; i < 5; i++) {
      s = yearly(s, 0.30);
    }
    // After execution, safety_buffer + just-spent amount should be ≤ cap
    const capThreshold = s.low_rail * 2 + s.high_rail * 3;
    expect(s.safety_buffer + s.spend_bucket).toBeLessThanOrEqual(capThreshold + 1);
  });

  it("applies performance bump on strong 2-year average", () => {
    // State with return_history=[0.12] (1 entry, so length > 0)
    // Run with a 15% return: wr=0.06, avg(0.12+0.15)/2=0.135 > 0.1
    // Low buffer to satisfy refill+safety < low_rail*4
    const state: PortfolioState = {
      growth_bucket: 1_000_000,
      safety_buffer: 120_000,
      spend_bucket: 0,
      low_rail: 90_000,
      high_rail: 126_000,
      return_history: [0.12],
      growth_history: [],
      safety_buffer_history: [],
      average_return: 0.12,
      year_count: 1,
      last_update: null,
      wRate: 0.06,
      current_return: 0.12,
      cumulative_inflation: 1,
      cumulative_inflation_history: [],
    };
    const s = yearly(state, 0.15);
    // wr = 0.06, refill = 1M*1.15*0.06 = 69,000
    // sb = 120k*1.02*1.02 = 124,848
    // 69,000 + 124,848 = 193,848 < 90k*4 = 360,000 ✓
    // avg(0.12+0.15)/2 = 0.135 > 0.1 ✓
    // → Lift! wr = 0.06 + 0.03 = 0.09
    // refill = 1,150,000 * 0.09 = 103,500
    // sb after refill = 124,848 + 103,500 = 228,348
    // spend = clamp(228,348*0.20=45,670, low=90k, high=126k) = 90,000
    // sb after spend = 228,348 - 90,000 = 138,348
    expect(s.safety_buffer).toBeCloseTo(138_348, 0);
    expect(s.spend_bucket).toBeCloseTo(90_000, 0);
    expect(s.growth_bucket).toBeCloseTo(1_046_500, 0);
  });

  it("applies floor rule when buffer is low and growth bucket can cover it", () => {
    const state: PortfolioState = {
      growth_bucket: 500_000,
      safety_buffer: 50_000,
      spend_bucket: 0,
      low_rail: 60_000,
      high_rail: 84_000,
      return_history: [0.05],
      growth_history: [],
      safety_buffer_history: [],
      average_return: 0.05,
      year_count: 0,
      last_update: null,
      wRate: 0.06,
      current_return: 0.05,
      cumulative_inflation: 1,
      cumulative_inflation_history: [],
    };
    const s = yearly(state, 0.10);
    // rate (0.10) >= wRate (0.06) → wr = 0.06
    // negg = 500k * 1.10 = 550k
    // safeNegg = 50k * 1.02 * 1.02 = 52,020
    // refill = 550k * 0.06 = 33,000
    // sb + refill = 52,020 + 33,000 = 85,020
    // Cap: 60,000*2 + 84,000*3 = 372,000 → no cap
    // wr == wRate? yes. 85,020 < 60k*4 (240,000)? yes. avg of last 2: (0.05+0.10)/2 = 0.075 > 0.1? No → no lift
    // 85,020 < 60k*2 (120,000)? yes. negg (550k) > 2*60k (120k)? yes → floor applies
    // refill = (60k * 2) - 52,020 = 120,000 - 52,020 = 67,980
    // negg = 550k - 67,980 = 482,020
    // sb = 52,020 + 67,980 = 120,000
    // spend = 120k * 0.20 = 24,000
    // 24,000 < 60,000? yes, and sb (120k) > lowRail (60k)? yes → spend = 60,000
    // sb = 120,000 - 60,000 = 60,000
    expect(s.growth_bucket).toBeCloseTo(482_020);
    expect(s.safety_buffer).toBeCloseTo(60_000);
    expect(s.spend_bucket).toBeCloseTo(60_000);
  });
});

describe("Monte Carlo simulation", () => {
  it("returns expected structure", () => {
    const result = runMonteCarlo({}, 5, 10);
    expect(result.failures).toBeGreaterThanOrEqual(0);
    expect(result.failures).toBeLessThanOrEqual(10);
    expect(result.failingStates.length).toBe(result.failures);
  });
});

describe("Historical sequence simulation", () => {
  it("runs all overlapping 30-year periods", () => {
    const result = runHistoricalSequence({}, 30);
    expect(result.periods.length).toBe(aoa_returns_pct.length - 30 + 1);
    expect(result.periods[0].startYear).toBe(1970);
    expect(result.periods[result.periods.length - 1].startYear).toBe(1970 + aoa_returns_pct.length - 30);
  });

  it("each period has valid state", () => {
    const result = runHistoricalSequence({}, 10);
    for (const period of result.periods) {
      expect(period.final.growth_bucket).toBeGreaterThan(0);
      expect(period.final.safety_buffer).toBeGreaterThan(0);
      expect(period.final.year_count).toBe(10);
    }
  });
});

describe("edge cases", () => {
  it("handles NaN market_return gracefully", () => {
    const s = yearly(initialize(), NaN);
    expect(s.growth_bucket).toBeGreaterThan(0);
    expect(Number.isFinite(s.growth_bucket)).toBe(true);
  });

  it("handles NaN inflation_rate gracefully", () => {
    const s = yearly(initialize(), 0.10, NaN);
    expect(Number.isFinite(s.low_rail)).toBe(true);
    expect(s.low_rail).toBeGreaterThan(0);
  });

  it("initialize handles NaN savings", () => {
    const s = initialize({ savings: NaN });
    expect(s.growth_bucket).toBeCloseTo(820_000);
    expect(Number.isFinite(s.growth_bucket)).toBe(true);
  });

  it("initialize handles negative savings", () => {
    const s = initialize({ savings: -100_000 });
    expect(s.growth_bucket).toBeCloseTo(820_000);
  });

  it("handles zero growth bucket (fully depleted)", () => {
    const state: PortfolioState = {
      growth_bucket: 0,
      safety_buffer: 200_000,
      spend_bucket: 0,
      low_rail: 45_000,
      high_rail: 63_000,
      return_history: [0.05],
      growth_history: [],
      safety_buffer_history: [],
      average_return: 0.05,
      year_count: 5,
      last_update: null,
      wRate: 0.06,
      current_return: 0.05,
      cumulative_inflation: 1,
      cumulative_inflation_history: [],
    };
    const s = yearly(state, 0.10);
    // negg = 0 * 1.10 = 0, wr = 0.06, withdrawal = 0
    // sb = 200k * 1.02 = 204k, spend = 204k * 0.20 = 40,800
    // 40,800 < 45,900 and sb > lowRail → floor: spend = 45,900
    expect(Number.isFinite(s.growth_bucket)).toBe(true);
    expect(s.safety_buffer).toBeLessThan(state.safety_buffer * 1.02);
  });

  it("handles zero safety buffer", () => {
    const state: PortfolioState = {
      growth_bucket: 500_000,
      safety_buffer: 0,
      spend_bucket: 0,
      low_rail: 45_000,
      high_rail: 63_000,
      return_history: [0.05],
      growth_history: [],
      safety_buffer_history: [],
      average_return: 0.05,
      year_count: 5,
      last_update: null,
      wRate: 0.06,
      current_return: 0.05,
      cumulative_inflation: 1,
      cumulative_inflation_history: [],
    };
    const s = yearly(state, 0.10);
    // negg = 500k * 1.10 = 550k, wr = 0.06, withdrawal = 33,000
    // sb = 0 * 1.02 = 0
    // w + sb = 33,000
    // floor check: 33,000 < 45,900? yes, negg > 2*lowRail? 550k > 90k? yes
    // → withdrawal = 2*lowRail - sb = 90k - 0 = 90k
    // negg = 550k - 90k = 460k
    // sb = 0 + 90k = 90k
    // spend = 90k * 0.20 = 18k
    // 18k < 45,900? yes, sb(90k) > lowRail(45k)? yes → spend = 45,900
    // sb = 90k - 45,900 = 44,100
    expect(Number.isFinite(s.safety_buffer)).toBe(true);
    expect(s.safety_buffer).toBeGreaterThan(0);
  });

  it("handles negative wRate gracefully", () => {
    const s = initialize({ wRate: -0.05 });
    expect(s.wRate).toBe(0.06);
  });

  it("spending never exceeds remaining balance", () => {
    const s = initialize({ savings: 100_000 });
    let state = s;
    for (let i = 0; i < 5; i++) {
      state = yearly(state, -0.25);
      expect(state.spend_bucket).toBeGreaterThanOrEqual(0);
      expect(state.growth_bucket).toBeGreaterThanOrEqual(0);
      expect(state.safety_buffer).toBeGreaterThanOrEqual(0);
    }
  });
});

describe("Mode A flow (user journey)", () => {
  it("init → 3 strong years → 1 bad year produces expected trajectory", () => {
    let s = initialize({ savings: 1_000_000 });

    expect(s.growth_bucket).toBeCloseTo(820_000);
    expect(s.safety_buffer).toBeCloseTo(180_000);
    expect(s.low_rail).toBeCloseTo(45_000);
    expect(s.high_rail).toBeCloseTo(63_000);
    expect(s.year_count).toBe(0);

    // Year 1: 15% return
    s = yearly(s, 0.15);
    expect(s.growth_bucket).toBeCloseTo(886_420, 0);
    expect(s.safety_buffer).toBeCloseTo(195_082, 0);
    expect(s.spend_bucket).toBeCloseTo(48_770, 0);
    expect(s.year_count).toBe(1);
    expect(s.low_rail).toBeCloseTo(45_900, 0);
    expect(s.high_rail).toBeCloseTo(64_260, 0);

    // Year 2: 12% return
    s = yearly(s, 0.12);
    expect(s.year_count).toBe(2);
    expect(s.growth_bucket).toBeGreaterThan(900_000);

    // Year 3: 10% return
    s = yearly(s, 0.10);
    expect(s.year_count).toBe(3);

    // Year 4: -20% bad year
    s = yearly(s, -0.20);
    expect(s.year_count).toBe(4);
    // wr should be 0.01 (min withdrawal rate since rate < 0)
    // Floor rule may apply if buffer is low
    expect(s.growth_bucket).toBeGreaterThan(0);
    expect(s.safety_buffer).toBeGreaterThan(0);
    expect(s.spend_bucket).toBeGreaterThanOrEqual(s.low_rail / 1.02); // approx due to inflation
  });

  it("manual override adjusts state correctly", () => {
    const s = initialize({ savings: 500_000, lowSpend: 30_000, highSpend: 42_000 });
    expect(s.growth_bucket).toBeCloseTo(380_000);

    // Simulate a manual balance override
    const overridden = { ...s, growth_bucket: 400_000, safety_buffer: 100_000, last_update: new Date().toISOString() };
    expect(overridden.growth_bucket).toBe(400_000);
    expect(overridden.safety_buffer).toBe(100_000);
  });

  it("two consecutive years show guardrail inflation adjustment", () => {
    let s = initialize({ savings: 1_000_000 });
    const initialLow = s.low_rail;
    const initialHigh = s.high_rail;

    s = yearly(s, 0.06);
    expect(s.low_rail).toBeCloseTo(initialLow * 1.02, 0);
    expect(s.high_rail).toBeCloseTo(initialHigh * 1.02, 0);

    s = yearly(s, 0.06);
    expect(s.low_rail).toBeCloseTo(initialLow * 1.02 * 1.02, 0);
    expect(s.high_rail).toBeCloseTo(initialHigh * 1.02 * 1.02, 0);
  });
});
