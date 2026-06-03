import { describe, it, expect } from "vitest";
import { runMonteCarlo, runHistoricalSequence, simulateSingleRun } from "./simulator";
import { aoa_returns_pct } from "./constants";

describe("runMonteCarlo", () => {
  it("returns correct structure for small run count", () => {
    const result = runMonteCarlo({}, 5, 3, 500_000);
    expect(result.failures).toBeGreaterThanOrEqual(0);
    expect(result.failures).toBeLessThanOrEqual(3);
    expect(result.failingStates.length).toBe(result.failures);
  });

  it("produces higher failure rate for smaller initial savings", () => {
    const conservative = runMonteCarlo({ savings: 200_000 }, 5, 10, 500_000);
    const generous = runMonteCarlo({ savings: 5_000_000 }, 5, 10, 500_000);
    expect(conservative.failures).toBeGreaterThanOrEqual(generous.failures);
  });

  it("fails zero times for extremely high savings", () => {
    const result = runMonteCarlo({ savings: 100_000_000 }, 5, 5, 500_000);
    expect(result.failures).toBe(0);
  });
});

describe("runHistoricalSequence", () => {
  it("returns correct number of periods", () => {
    const result = runHistoricalSequence({}, 10);
    expect(result.periods.length).toBe(aoa_returns_pct.length - 10 + 1);
  });

  it("all periods have correct start years", () => {
    const result = runHistoricalSequence({}, 20);
    expect(result.periods[0].startYear).toBe(1970);
    expect(result.periods[result.periods.length - 1].startYear).toBe(1970 + aoa_returns_pct.length - 20);
  });

  it("each period state is valid after simulation", () => {
    const result = runHistoricalSequence({}, 15);
    for (const p of result.periods) {
      expect(p.final.year_count).toBe(15);
      expect(p.final.growth_bucket).toBeGreaterThan(0);
      expect(p.final.safety_buffer).toBeGreaterThan(0);
      expect(p.final.average_return).not.toBeNaN();
    }
  });

  it("tracks failures correctly", () => {
    const result = runHistoricalSequence({ savings: 500_000 }, 30, 1_000_000);
    expect(result.failures).toBeGreaterThanOrEqual(0);
    expect(result.failures).toBeLessThanOrEqual(result.periods.length);
  });
});

describe("simulateSingleRun", () => {
  it("returns history array of correct length", () => {
    const history = simulateSingleRun({}, 10, false);
    expect(history.length).toBe(10);
  });

  it("each year's state has incremented year_count", () => {
    const history = simulateSingleRun({}, 5, false);
    history.forEach((s, i) => {
      expect(s.year_count).toBe(i + 1);
    });
  });

  it("bucket histories are populated", () => {
    const history = simulateSingleRun({}, 5, false);
    for (const s of history) {
      expect(s.growth_history.length).toBe(s.year_count);
      expect(s.safety_buffer_history.length).toBe(s.year_count);
    }
  });
});
