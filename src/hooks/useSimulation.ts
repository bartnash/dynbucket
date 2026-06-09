import { useState, useCallback } from "react";
import type { PortfolioState, InitParams } from "../logic";
import { runMonteCarlo, runHistoricalSequence, simulateSingleRun } from "../logic/simulator";
import { db } from "../db";

export interface SimConfig {
  savings: number;
  wRate: number;
  years: number;
  runs: number;
  failureThreshold: number;
  lowSpend: number;
  highSpend: number;
  safeBufferMultiplier: number;
  minimumSafeBufferMultiplier: number;
  inflationFreezeThreshold: number;
  bumpEnabled: boolean;
  sbGrowthRate: number;  // 0 = inflation-linked
}

const DEFAULT_CONFIG: SimConfig = {
  savings: 1_000_000,
  wRate: 0.06,
  years: 30,
  runs: 1000,
  failureThreshold: 500_000,
  lowSpend: 0,
  highSpend: 0,
  safeBufferMultiplier: 4.0,
  minimumSafeBufferMultiplier: 0.5,
  inflationFreezeThreshold: 1.0,
  bumpEnabled: true,
  sbGrowthRate: 0,      // 0 = inflation-linked
};

export interface MCResult {
  failures: number;
  totalRuns: number;
}

export interface HistoricalResult {
  periods: { startYear: number; final: PortfolioState; failed: boolean; finalTotal: number; totalSpend: number; history: PortfolioState[] }[];
  failures: number;
  totalPeriods: number;
  initialPortfolio: number;
}

export function useSimulation() {
  const [config, setConfig] = useState<SimConfig>(DEFAULT_CONFIG);
  const [running, setRunning] = useState(false);
  const [mcResult, setMcResult] = useState<MCResult | null>(null);
  const [historicalResult, setHistoricalResult] = useState<HistoricalResult | null>(null);
  const [trajectory, setTrajectory] = useState<PortfolioState[] | null>(null);
  const [savedVersion, setSavedVersion] = useState(0);
  const [startState, setStartState] = useState<PortfolioState | null>(null);

  const persist = useCallback(async (type: "monte_carlo" | "historical" | "trajectory", params: InitParams, result: unknown, summary: string) => {
    try {
      await db.simulations.add({
        type,
        params: params as unknown as Record<string, unknown>,
        result,
        summary,
        created_at: new Date().toISOString(),
      });
      setSavedVersion((v) => v + 1);
    } catch (err) {
      console.error("Failed to save simulation result:", err);
    }
  }, []);

  const updateConfig = useCallback((patch: Partial<SimConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const runMC = useCallback(async () => {
    setRunning(true);
    setMcResult(null);
    const params: InitParams = {
      savings: config.savings,
      wRate: config.wRate,
      safeBufferMultiplier: config.safeBufferMultiplier,
      minimumSafeBufferMultiplier: config.minimumSafeBufferMultiplier,
      inflationFreezeThreshold: config.inflationFreezeThreshold,
      bumpWrThreshold: config.bumpEnabled ? 1.0 : 0,
      sbGrowthRate: config.sbGrowthRate === 0 ? -1 : config.sbGrowthRate,
    };
    if (config.lowSpend > 0) params.lowSpend = config.lowSpend;
    if (config.highSpend > 0) params.highSpend = config.highSpend;

    // Yield to let React paint the loading state
    await new Promise((r) => setTimeout(r, 0));

    const result = runMonteCarlo(params, config.years, config.runs, config.failureThreshold, startState ?? undefined);

    const mcResultData = { failures: result.failures, totalRuns: config.runs };
    setMcResult(mcResultData);
    persist("monte_carlo", params, mcResultData, `${result.failures}/${config.runs} runs failed (${((result.failures / config.runs) * 100).toFixed(1)}%)`);
    setRunning(false);
  }, [config, persist, startState]);

  const runHistorical = useCallback(async () => {
    setRunning(true);
    setHistoricalResult(null);
    const params: InitParams = {
      savings: config.savings,
      wRate: config.wRate,
      safeBufferMultiplier: config.safeBufferMultiplier,
      minimumSafeBufferMultiplier: config.minimumSafeBufferMultiplier,
      inflationFreezeThreshold: config.inflationFreezeThreshold,
      bumpWrThreshold: config.bumpEnabled ? 1.0 : 0,
      sbGrowthRate: config.sbGrowthRate === 0 ? -1 : config.sbGrowthRate,
    };
    if (config.lowSpend > 0) params.lowSpend = config.lowSpend;
    if (config.highSpend > 0) params.highSpend = config.highSpend;

    await new Promise((r) => setTimeout(r, 0));

    const result = runHistoricalSequence(params, config.years, config.failureThreshold, startState ?? undefined);

    const initialVal = startState
      ? startState.growth_bucket + startState.safety_buffer + startState.spend_bucket
      : config.savings;
    const histResultData = {
      periods: result.periods.map((p) => ({
        ...p,
        finalTotal: p.final.growth_bucket + p.final.safety_buffer + p.final.spend_bucket,
        totalSpend: p.history.reduce((sum, h) => sum + h.spend_bucket, 0),
      })),
      failures: result.failures,
      totalPeriods: result.periods.length,
      initialPortfolio: initialVal,
    };
    setHistoricalResult(histResultData);
    persist("historical", params, histResultData, `${result.failures}/${result.periods.length} periods failed (${((result.failures / result.periods.length) * 100).toFixed(1)}%)`);
    setRunning(false);
  }, [config, persist, startState]);

  const runTrajectory = useCallback(async () => {
    setRunning(true);
    setTrajectory(null);

    const params: InitParams = {
      savings: config.savings,
      wRate: config.wRate,
      safeBufferMultiplier: config.safeBufferMultiplier,
      minimumSafeBufferMultiplier: config.minimumSafeBufferMultiplier,
      inflationFreezeThreshold: config.inflationFreezeThreshold,
      bumpWrThreshold: config.bumpEnabled ? 1.0 : 0,
      sbGrowthRate: config.sbGrowthRate === 0 ? -1 : config.sbGrowthRate,
    };

    await new Promise((r) => setTimeout(r, 0));

    const history = simulateSingleRun(params, config.years, false, startState ?? undefined);
    setTrajectory(history);
    const finalTotal = history[history.length - 1].growth_bucket + history[history.length - 1].safety_buffer + history[history.length - 1].spend_bucket;
    persist("trajectory", params, { years: config.years, finalTotal }, `Single run ${config.years} years, final portfolio $${finalTotal.toLocaleString()}`);
    setRunning(false);
  }, [config, persist, startState]);

  const clear = useCallback(() => {
    setMcResult(null);
    setHistoricalResult(null);
    setTrajectory(null);
  }, []);

  return {
    config,
    updateConfig,
    running,
    mcResult,
    historicalResult,
    trajectory,
    runMC,
    runHistorical,
    runTrajectory,
    clear,
    savedVersion,
    startState,
    setStartState,
  };
}
