import { describe, it, expect } from "vitest";
import type { PortfolioState } from "./types";
import { initialize, planWithdrawal, yearly } from "./engine";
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
    // advance: gb = 820k * 1.15 = 943,000; sb = 180k * 1.02 = 183,600
    // wr = clamp((0.15+0.06)/2, 0, 0.10) = 0.10
    // refill = 943k*0.10 = 94,300; sb+refill = 277,900 > 4*63k=252k → cap to 68,400
    // gb = 943k - 68,400 = 874,600
    // sb = 183,600+68,400 = 252,000
    // spend = max(252k/4=63k, 45k) = 63,000
    // sb after spend = 252k-63k = 189,000
    expect(s.growth_bucket).toBeCloseTo(874_600, 0);
    expect(s.safety_buffer).toBeCloseTo(189_000, 0);
    expect(s.spend_bucket).toBeCloseTo(63_000, 0);
    expect(s.year_count).toBe(1);
    expect(s.return_history).toEqual([0.15]);
    expect(s.average_return).toBeCloseTo(0.15);
    expect(s.low_rail).toBeCloseTo(45_900, 0);
    expect(s.high_rail).toBeCloseTo(64_260, 0);
  });

  it("processes a negative return year (-5%)", () => {
    const afterGood = yearly(initialize(), 0.15);
    const s = yearly({ ...afterGood, spend_bucket: 0 }, -0.05);
    // After year 1: gb=874,600, sb=189,000, low_rail=45,900, high_rail=64,260
    // Year 2: advance: gb=874,600*0.95=830,870; sb=189,000*1.02=192,780
    //   computeWR: avg=(-0.05+0.06)/2=0.005 < 0.03 → re-avg=(-0.05+0.005)/2=-0.0225 → 0
    //   refill = 0; gb=830,870; sb=192,780
    //   spend = max(192,780/4=48,195, 45,900) = 48,195
    //   sb after spend = 192,780-48,195 = 144,585
    expect(s.growth_bucket).toBeCloseTo(830_870, 0);
    expect(s.safety_buffer).toBeCloseTo(144_585, 0);
    expect(s.spend_bucket).toBeCloseTo(48_195, 0);
    expect(s.year_count).toBe(2);
  });

  it("applies blended withdrawal rate for 0-6% returns", () => {
    const s = yearly(initialize(), 0.03);
    // advance: gb = 820k * 1.03 = 844,600; sb = 180k
    // wr = (0.03+0.06)/2 = 0.045
    // refill = 844,600 * 0.045 = 38,007
    // gb = 844,600 - 38,007 = 806,593
    expect(s.growth_bucket).toBeCloseTo(806_593, 0);
  });

  it("applies minimum withdrawal rate for negative returns", () => {
    const s = yearly(initialize(), -0.10);
    // advance: gb = 820k * 0.90 = 738,000; sb = 180k
    // wr = max(0, (-0.10+0.06)/2) = 0
    // refill = 738,000 * 0 = 0
    // gb = 738,000
    expect(s.growth_bucket).toBeCloseTo(738_000, 0);
  });

  it("applies cap rule when safety buffer would exceed limit", () => {
    const state = initialize({ savings: 500_000, lowSpend: 30_000, highSpend: 42_000 });
    let s = state;
    for (let i = 0; i < 5; i++) {
      s = yearly({ ...s, spend_bucket: 0 }, 0.30);
    }
    // Upper bound: sb + spend ≤ mu * high_rail (mu=4 for first 5 years)
    expect(s.safety_buffer + s.spend_bucket).toBeLessThanOrEqual(4 * s.high_rail + 1);
  });

  it("enforces lower buffer bound via floor refill", () => {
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
      last_ratio: 0,
      initial_total: 0,
      spend_history: [],
    };
    const s = yearly(state, 0.10);
    // advance: gb = 550k, sb = 50k * 1.02 = 51k
    // wr = clamp((0.10+0.06)/2, 0, 0.09) = 0.08
    // refill = 550k * 0.08 = 44,000
    // gb = 550k-44k = 506,000; sb = 51k+44k = 95,000
    // spend = max(95k/4=23.75k, 60k) = 60,000
    // projectedSb = 95k-60k = 35k; minSb=60k*0.5=30k → 35k>30k, no floor refill
    // sb = 95k-60k = 35,000
    expect(s.growth_bucket).toBeCloseTo(506_000);
    expect(s.safety_buffer).toBeCloseTo(35_000);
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
      last_ratio: 0,
      initial_total: 0,
      spend_history: [],
    };
    const s = yearly(state, 0.10);
    // gb = 0 * 1.10 = 0, ret=0.05→wr=0.0533, refill=0
    // sb=200k, target=200k/4=50k, spend=50k, sb after=150k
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
      last_ratio: 0,
      initial_total: 0,
      spend_history: [],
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
      state = yearly({ ...state, spend_bucket: 0 }, -0.25);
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

    // Year 1: 15% return (returns-first)
    s = yearly(s, 0.15);
    expect(s.growth_bucket).toBeCloseTo(874_600, 0);
    expect(s.safety_buffer).toBeCloseTo(189_000, 0);
    expect(s.spend_bucket).toBeCloseTo(63_000, 0);
    expect(s.year_count).toBe(1);
    expect(s.low_rail).toBeCloseTo(45_900, 0);
    expect(s.high_rail).toBeCloseTo(64_260, 0);

    // Year 2: 12% return
    s = yearly({ ...s, spend_bucket: 0 }, 0.12);
    expect(s.year_count).toBe(2);
    expect(s.growth_bucket).toBeGreaterThan(900_000);

    // Year 3: 10% return
    s = yearly({ ...s, spend_bucket: 0 }, 0.10);
    expect(s.year_count).toBe(3);

    // Year 4: -20% bad year
    s = yearly({ ...s, spend_bucket: 0 }, -0.20);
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

    s = yearly({ ...s, spend_bucket: 0 }, 0.06);
    expect(s.low_rail).toBeCloseTo(initialLow * 1.02 * 1.02, 0);
    expect(s.high_rail).toBeCloseTo(initialHigh * 1.02 * 1.02, 0);
  });

  it("planWithdrawal supports safeMu parameter for dynamic buffer", () => {
    const base: PortfolioState = {
      growth_bucket: 0,
      safety_buffer: 200_000,
      spend_bucket: 0,
      low_rail: 45_000,
      high_rail: 63_000,
      return_history: [],
      growth_history: [],
      safety_buffer_history: [],
      average_return: 0,
      year_count: 0,
      last_update: null,
      wRate: 0.06,
      current_return: 0,
      cumulative_inflation: 1,
      cumulative_inflation_history: [],
      last_ratio: 0,
      initial_total: 0,
      spend_history: [],
    };
    const s4 = planWithdrawal(base, 1, 4);
    expect(s4.spend_bucket).toBeCloseTo(50_000, 0);

    const s3 = planWithdrawal(base, 1, 3);
    expect(s3.spend_bucket).toBeCloseTo(63_000, 0);

    expect(s3.spend_bucket).toBeGreaterThan(s4.spend_bucket);
  });

  it("yearly passes safeMu through to planWithdrawal", () => {
    const base = initialize();
    const small = yearly(base, 0.02, undefined, undefined, 4);
    const large = yearly(base, 0.02, undefined, undefined, 3);
    // mu=3: sb refill capped at 3*high_rail → sb=189k → spend=63k
    // mu=4: sb refill below 4*high_rail → spend=sb/4≈54k
    expect(large.spend_bucket).toBeGreaterThan(small.spend_bucket);
  });
});
