import { useState, useCallback, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useSimulation } from "../hooks/useSimulation";
import type { PortfolioState } from "../logic";
import SimConfigPanel from "../components/SimConfigPanel";
import PeriodTable from "../components/PeriodTable";
import ComparePanel from "../components/ComparePanel";
import PercentileTable from "../components/PercentileTable";
import BucketChart from "../components/BucketChart";
import Spinner from "../components/Spinner";
import EmptyState from "../components/EmptyState";
import SimHistory from "../components/SimHistory";

export default function Simulation() {
  const location = useLocation();
  const incomingState = (location.state as { portfolioState?: PortfolioState })?.portfolioState;

  const {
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
  } = useSimulation();

  useEffect(() => {
    if (incomingState) {
      setStartState(incomingState);
      updateConfig({
        savings: incomingState.initial_total,
        wRate: incomingState.wRate,
        safeBufferMultiplier: 4,
        minimumSafeBufferMultiplier: 0.5,
        inflationFreezeThreshold: 1,
        bumpEnabled: true,
      });
    }
  }, [incomingState, setStartState, updateConfig]);

  const [compareYears, setCompareYears] = useState<Set<number>>(new Set());
  const toggleCompare = useCallback((year: number) => {
    setCompareYears((prev) => {
      const next = new Set(prev);
      if (next.has(year)) next.delete(year);
      else next.add(year);
      return next;
    });
  }, []);

  const hasResults = mcResult || historicalResult || trajectory;

  return (
    <main style={{ padding: "2rem", maxWidth: "960px", margin: "0 auto" }}>
      <header style={{ marginBottom: "1.5rem", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h1 style={{ fontSize: "1.4rem", fontWeight: 700, color: "var(--color-primary)" }}>
            Simulation
          </h1>
          <p style={{ fontSize: "0.85rem", color: "var(--color-text-muted)", marginTop: "0.25rem" }}>
            Monte Carlo and Historical Sequence analysis
          </p>
          {startState && (
            <p style={{ fontSize: "0.8rem", color: "var(--color-warning)", marginTop: "0.5rem" }}>
              From saved state ({startState.year_count} years, initial ${startState.initial_total.toLocaleString()})
            </p>
          )}
        </div>
        {startState && (
          <button
            onClick={() => { setStartState(null); clear(); }}
            style={{
              padding: "0.5rem 1rem",
              borderRadius: "var(--radius)",
              border: "none",
              background: "var(--color-text-muted)",
              color: "#fff",
              cursor: "pointer",
              fontWeight: 600,
              fontSize: "0.85rem",
            }}
          >
            Start Fresh
          </button>
        )}
      </header>

      <SimConfigPanel
        config={config}
        onChange={updateConfig}
        running={running}
        onRunMC={runMC}
        onRunHistorical={runHistorical}
        onRunTrajectory={runTrajectory}
      />

      <SimHistory version={savedVersion} />

      {running ? (
        <Spinner text="Running simulation..." />
      ) : hasResults ? (
        <div style={{ marginTop: "1.5rem", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          {mcResult && (
            <div
              style={{
                background: "var(--color-surface)",
                borderRadius: "var(--radius)",
                boxShadow: "var(--shadow)",
                padding: "1.25rem",
              }}
            >
              <div style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--color-text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "0.5rem" }}>
                Monte Carlo Results
              </div>
              <div style={{ fontSize: "1.5rem", fontWeight: 700 }}>
                {mcResult.failures} / {mcResult.totalRuns}{" "}
                <span style={{ fontSize: "1rem", color: "var(--color-text-muted)" }}>
                  ({((mcResult.failures / mcResult.totalRuns) * 100).toFixed(1)}%) failed
                </span>
              </div>
              <p style={{ fontSize: "0.85rem", color: "var(--color-text-muted)", marginTop: "0.25rem" }}>
                Portfolio fell below ${config.failureThreshold.toLocaleString()} threshold within {config.years} years.
              </p>
            </div>
          )}

          {historicalResult && (
            <>
              <PercentileTable result={historicalResult} />
              <ComparePanel result={historicalResult} selectedYears={compareYears} onToggleYear={toggleCompare} />
              <PeriodTable result={historicalResult} compareYears={compareYears} onToggleCompare={toggleCompare} />
            </>
          )}

          {trajectory && trajectory.length > 0 && <BucketChart history={trajectory} />}

          <button
            onClick={clear}
            style={{
              alignSelf: "flex-start",
              padding: "0.5rem 1rem",
              borderRadius: "var(--radius)",
              border: "1px solid var(--color-text-muted)",
              background: "transparent",
              color: "var(--color-text-muted)",
              cursor: "pointer",
              fontWeight: 600,
              fontSize: "0.85rem",
            }}
          >
            Clear Results
          </button>
        </div>
      ) : (
        <EmptyState
          title="No Simulation Results"
          description="Configure parameters above and run a simulation to see results here."
        />
      )}
    </main>
  );
}
