import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { usePortfolio } from "../hooks/usePortfolio";
import BucketCard from "../components/BucketCard";
import GuardrailBar from "../components/GuardrailBar";
import ProfileManager from "../components/ProfileManager";
import AnnualUpdateForm from "../components/AnnualUpdateForm";
import YearHistoryPanel from "../components/YearHistoryPanel";
import Spinner from "../components/Spinner";
import EmptyState from "../components/EmptyState";
import { STOCK_FACTOR, toReal } from "../logic";

function formatCurrency(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n);
}

function formatPct(n: number): string {
  return (n * 100).toFixed(2) + "%";
}

export default function Dashboard() {
  const navigate = useNavigate();

  const {
    state,
    loading,
    profiles,
    profilesLoading,
    activeId,
    createProfile,
    loadProfile,
    deleteProfile,
    runYearly,
    runActualYear,
    setManualState,
    isInitialized,
  } = usePortfolio();

  useEffect(() => {
    if (!activeId && profiles.length > 0 && profiles[0].id !== undefined) {
      loadProfile(profiles[0].id);
    }
  }, [activeId, profiles, loadProfile]);

  if (profilesLoading) {
    return (
      <main style={{ padding: "2rem", maxWidth: "960px", margin: "0 auto" }}>
        <Spinner text="Loading profiles..." />
      </main>
    );
  }

  const total = state.growth_bucket + state.safety_buffer + state.spend_bucket;
  const stockPct = total > 0 ? (state.growth_bucket * STOCK_FACTOR) / total : 0;
  const real = toReal(state);

  return (
    <main style={{ padding: "2rem", maxWidth: "960px", margin: "0 auto" }}>
      <header style={{ marginBottom: "1.5rem" }}>
        <h1 style={{ fontSize: "1.4rem", fontWeight: 700, color: "var(--color-primary)" }}>
          Dynamic-Bucket Retirement Manager
        </h1>
        <p style={{ fontSize: "0.85rem", color: "var(--color-text-muted)", marginTop: "0.25rem" }}>
          Portfolio management and simulation tool
        </p>
      </header>

      <ProfileManager
        profiles={profiles}
        activeId={activeId}
        loading={loading}
        onCreate={createProfile}
        onLoad={loadProfile}
        onDelete={deleteProfile}
      />

      {!isInitialized ? (
        <EmptyState
          title="No Portfolio Loaded"
          description="Create a profile above to get started with your retirement portfolio."
        />
      ) : (
        <>
          {loading ? (
            <Spinner text="Loading portfolio..." />
          ) : (
            <>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                  gap: "1rem",
                  marginBottom: "1rem",
                }}
              >
                <BucketCard
                  title="Growth Bucket"
                  balance={state.growth_bucket}
                  subtitle="Long-term stocks/bonds"
                  color="var(--color-primary)"
                  realValue={real.growth_bucket}
                />
                <BucketCard
                  title="Safety Buffer"
                  balance={state.safety_buffer}
                  subtitle="Medium-term fixed income"
                  color="var(--color-accent)"
                  realValue={real.safety_buffer}
                />
                <BucketCard
                  title="Spend Bucket"
                  balance={state.spend_bucket}
                  subtitle="Cash for this year"
                  color="var(--color-warning)"
                  realValue={real.spend_bucket}
                />
              </div>

              <div style={{ marginBottom: "1rem" }}>
                <GuardrailBar
                  lowRail={state.low_rail}
                  highRail={state.high_rail}
                  currentSpend={state.spend_bucket}
                  lowRailReal={real.low_rail}
                  highRailReal={real.high_rail}
                  currentSpendReal={real.spend_bucket}
                />
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                  gap: "0.75rem",
                  marginBottom: "1rem",
                }}
              >
                <Stat label="Total Portfolio" value={formatCurrency(total)} />
                <Stat label="Real Total" value={formatCurrency(real.total)} />
                <Stat label="Stock %" value={formatPct(stockPct)} />
                <Stat label="Year" value={String(state.year_count)} />
                <Stat label="CAGR" value={state.year_count > 0 && state.initial_total > 0 ? formatPct(Math.pow(total / state.initial_total, 1 / state.year_count) - 1) : "—"} />
                <Stat label="Avg Market Ret" value={state.year_count > 0 ? formatPct(state.average_return) : "—"} />
                <Stat label="Last Return" value={state.year_count > 0 ? formatPct(state.current_return) : "—"} />
              </div>

              <div style={{ display: "flex", gap: "0.75rem", marginBottom: "1rem" }}>
                <button
                  onClick={() => navigate("/simulate", { state: { portfolioState: state } })}
                  style={{
                    padding: "0.6rem 1.25rem",
                    borderRadius: "var(--radius)",
                    border: "none",
                    background: "var(--color-primary)",
                    color: "#fff",
                    cursor: "pointer",
                    fontWeight: 600,
                    fontSize: "0.85rem",
                  }}
                >
                  Simulate from Current State
                </button>
              </div>

              <YearHistoryPanel state={state} initialTotal={state.initial_total} />

              <AnnualUpdateForm
                onRunYearly={runYearly}
                onRunActualYear={runActualYear}
                onManualAdjust={setManualState}
                disabled={loading}
              />
            </>
          )}
        </>
      )}
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        background: "var(--color-surface)",
        borderRadius: "var(--radius)",
        boxShadow: "var(--shadow)",
        padding: "0.75rem 1rem",
        textAlign: "center",
      }}
    >
      <div style={{ fontSize: "0.7rem", fontWeight: 600, color: "var(--color-text-muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
        {label}
      </div>
      <div style={{ fontSize: "1.1rem", fontWeight: 700, marginTop: "0.15rem" }}>{value}</div>
    </div>
  );
}
