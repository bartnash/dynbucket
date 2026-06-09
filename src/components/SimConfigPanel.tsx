import type { SimConfig } from "../hooks/useSimulation";

interface SimConfigPanelProps {
  config: SimConfig;
  onChange: (patch: Partial<SimConfig>) => void;
  running: boolean;
  onRunMC: () => void;
  onRunHistorical: () => void;
  onRunTrajectory: () => void;
}

function fmtPct(n: number): string {
  return (n * 100).toFixed(1);
}

export default function SimConfigPanel({
  config,
  onChange,
  running,
  onRunMC,
  onRunHistorical,
  onRunTrajectory,
}: SimConfigPanelProps) {
  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "0.5rem 0.65rem",
    borderRadius: "var(--radius)",
    border: "1px solid #e2e8f0",
    fontSize: "0.9rem",
    background: "#fff",
    color: "var(--color-text)",
  };

  const labelStyle: React.CSSProperties = {
    fontSize: "0.8rem",
    color: "var(--color-text-muted)",
    display: "block",
    marginBottom: "0.15rem",
  };

  const btnBase: React.CSSProperties = {
    padding: "0.6rem 1.25rem",
    borderRadius: "var(--radius)",
    border: "none",
    cursor: running ? "not-allowed" : "pointer",
    fontWeight: 600,
    fontSize: "0.85rem",
    opacity: running ? 0.7 : 1,
    color: "#fff",
  };

  return (
    <div
      style={{
        background: "var(--color-surface)",
        borderRadius: "var(--radius)",
        boxShadow: "var(--shadow)",
        padding: "1.25rem",
        display: "flex",
        flexDirection: "column",
        gap: "1rem",
      }}
    >
      <div style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--color-text-muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
        Simulation Configuration
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "0.75rem" }}>
        <label>
          <span style={labelStyle}>Initial Savings ($)</span>
          <input type="number" value={config.savings} onChange={(e) => onChange({ savings: Math.max(0, Number(e.target.value)) })} style={inputStyle} min="0" step="10000" />
        </label>
        <label>
          <span style={labelStyle}>Refill Rate (%)</span>
          <input type="number" value={fmtPct(config.wRate)} onChange={(e) => onChange({ wRate: Number(e.target.value) / 100 })} style={inputStyle} min="0" step="0.5" />
        </label>
        <label>
          <span style={labelStyle}>Years</span>
          <input type="number" value={config.years} onChange={(e) => onChange({ years: Math.max(1, Number(e.target.value)) })} style={inputStyle} min="1" max="100" />
        </label>
        <label>
          <span style={labelStyle}>Monte Carlo Runs</span>
          <input type="number" value={config.runs} onChange={(e) => onChange({ runs: Math.max(1, Number(e.target.value)) })} style={inputStyle} min="1" step="100" />
        </label>
        <label>
          <span style={labelStyle}>Failure Threshold ($)</span>
          <input type="number" value={config.failureThreshold} onChange={(e) => onChange({ failureThreshold: Math.max(0, Number(e.target.value)) })} style={inputStyle} min="0" step="10000" />
        </label>
        <label>
          <span style={labelStyle}>Spend Floor ($, 0=auto)</span>
          <input type="number" value={config.lowSpend} onChange={(e) => onChange({ lowSpend: Math.max(0, Number(e.target.value)) })} style={inputStyle} min="0" step="1000" />
        </label>
        <label>
          <span style={labelStyle}>Spend Ceiling ($, 0=auto)</span>
          <input type="number" value={config.highSpend} onChange={(e) => onChange({ highSpend: Math.max(0, Number(e.target.value)) })} style={inputStyle} min="0" step="1000" />
        </label>
        <label>
          <span style={labelStyle}>Buffer Multiplier</span>
          <input type="number" value={config.safeBufferMultiplier} onChange={(e) => onChange({ safeBufferMultiplier: Math.max(1, Number(e.target.value)) })} style={inputStyle} min="1" step="0.5" />
        </label>
        <label>
          <span style={labelStyle}>Min Buffer Multiplier</span>
          <input type="number" value={config.minimumSafeBufferMultiplier} onChange={(e) => onChange({ minimumSafeBufferMultiplier: Math.max(0.1, Number(e.target.value)) })} style={inputStyle} min="0.1" step="0.1" />
        </label>
        <label>
          <span style={labelStyle}>Inflation Freeze Threshold</span>
          <input type="number" value={config.inflationFreezeThreshold} onChange={(e) => onChange({ inflationFreezeThreshold: Math.max(0, Number(e.target.value)) })} style={inputStyle} min="0" step="0.1" />
        </label>
        <label>
          <span style={labelStyle}>SB Growth Rate (%, 0=infl)</span>
          <input type="number" value={fmtPct(config.sbGrowthRate)} onChange={(e) => onChange({ sbGrowthRate: Number(e.target.value) / 100 })} style={inputStyle} min="0" step="0.5" />
        </label>
        <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", paddingTop: "1.2rem" }}>
          <input type="checkbox" checked={config.bumpEnabled} onChange={(e) => onChange({ bumpEnabled: e.target.checked })} />
          <span style={labelStyle}>Enable WR Bump</span>
        </label>
      </div>

      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
        <button onClick={onRunMC} disabled={running} style={{ ...btnBase, background: "var(--color-primary)" }}>
          {running ? "Running..." : "Run Monte Carlo"}
        </button>
        <button onClick={onRunHistorical} disabled={running} style={{ ...btnBase, background: "var(--color-accent)" }}>
          {running ? "Running..." : "Run Historical Sequence"}
        </button>
        <button onClick={onRunTrajectory} disabled={running} style={{ ...btnBase, background: "var(--color-primary-light)" }}>
          {running ? "Running..." : "Show Single Trajectory"}
        </button>
      </div>
    </div>
  );
}
