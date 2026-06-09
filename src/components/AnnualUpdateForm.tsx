import { useState } from "react";

interface AnnualUpdateFormProps {
  onRunYearly: (marketReturn: number) => Promise<void>;
  onRunActualYear: (endingGb: number, endingSb: number, endingSpendBucket: number) => Promise<void>;
  onManualAdjust: (partial: Record<string, number>) => Promise<void>;
  disabled: boolean;
}

export default function AnnualUpdateForm({ onRunYearly, onRunActualYear, onManualAdjust, disabled }: AnnualUpdateFormProps) {
  const [returnPct, setReturnPct] = useState("");
  const [endingGb, setEndingGb] = useState("");
  const [endingSb, setEndingSb] = useState("");
  const [endingSpendBucket, setEndingSpendBucket] = useState("");
  const [gbOverride, setGbOverride] = useState("");
  const [sbOverride, setSbOverride] = useState("");
  const [spendOverride, setSpendOverride] = useState("");
  const [running, setRunning] = useState(false);

  const handleSubmit = async () => {
    const r = parseFloat(returnPct) / 100;
    if (isNaN(r)) return;
    setRunning(true);
    await onRunYearly(r);
    setRunning(false);
    setReturnPct("");
  };

  const handleActual = async () => {
    const gb = parseFloat(endingGb);
    const sb = parseFloat(endingSb);
    const spb = parseFloat(endingSpendBucket);
    if (isNaN(gb) || isNaN(sb) || isNaN(spb)) return;
    setRunning(true);
    await onRunActualYear(gb, sb, spb);
    setRunning(false);
    setEndingGb("");
    setEndingSb("");
    setEndingSpendBucket("");
  };

  const handleOverride = async () => {
    const partial: Record<string, number> = {};
    const gb = parseFloat(gbOverride);
    const sb = parseFloat(sbOverride);
    const sp = parseFloat(spendOverride);
    if (!isNaN(gb)) partial.growth_bucket = gb;
    if (!isNaN(sb)) partial.safety_buffer = sb;
    if (!isNaN(sp)) partial.spend_bucket = sp;
    if (Object.keys(partial).length === 0) return;
    setRunning(true);
    await onManualAdjust(partial);
    setRunning(false);
    setGbOverride("");
    setSbOverride("");
    setSpendOverride("");
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "0.5rem 0.65rem",
    borderRadius: "var(--radius)",
    border: "1px solid #e2e8f0",
    fontSize: "0.9rem",
    background: "#fff",
    color: "var(--color-text)",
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
        Annual Adjustment
      </div>

      <div style={{ fontSize: "0.85rem", color: "var(--color-text-muted)", marginBottom: "0.25rem" }}>
        Enter your actual end-of-year balances to record the year and plan the next budget.
      </div>

      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "flex-end" }}>
        <label style={{ flex: "1 1 150px" }}>
          <span style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>Ending Growth Bucket</span>
          <input type="number" value={endingGb} onChange={(e) => setEndingGb(e.target.value)} style={inputStyle} step="100" />
        </label>
        <label style={{ flex: "1 1 150px" }}>
          <span style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>Ending Safety Buffer</span>
          <input type="number" value={endingSb} onChange={(e) => setEndingSb(e.target.value)} style={inputStyle} step="100" />
        </label>
        <label style={{ flex: "1 1 150px" }}>
          <span style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>Ending Spend Bucket</span>
          <input type="number" value={endingSpendBucket} onChange={(e) => setEndingSpendBucket(e.target.value)} style={inputStyle} step="100" />
        </label>
        <button
          onClick={handleActual}
          disabled={disabled || running || endingGb === "" || endingSb === "" || endingSpendBucket === ""}
          style={{
            padding: "0.5rem 1.25rem",
            borderRadius: "var(--radius)",
            border: "none",
            background: "var(--color-primary)",
            color: "#fff",
            cursor: disabled || running ? "not-allowed" : "pointer",
            fontWeight: 600,
            fontSize: "0.85rem",
            opacity: disabled || running ? 0.7 : 1,
          }}
        >
          {running ? "Running..." : "Record Year"}
        </button>
      </div>

      <details>
        <summary style={{ cursor: "pointer", fontSize: "0.85rem", color: "var(--color-text-muted)" }}>
          Simulate Growth (enter market return %)
        </summary>
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "flex-end", flexWrap: "wrap", marginTop: "0.75rem" }}>
          <label style={{ flex: "1 1 200px" }}>
            <span style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>Market Return (%)</span>
            <input
              type="number"
              value={returnPct}
              onChange={(e) => setReturnPct(e.target.value)}
              style={inputStyle}
              step="0.1"
              placeholder="e.g. 8.5"
            />
          </label>
          <button
            onClick={handleSubmit}
            disabled={disabled || running || returnPct === ""}
            style={{
              padding: "0.5rem 1.25rem",
              borderRadius: "var(--radius)",
              border: "none",
              background: "var(--color-accent)",
              color: "#fff",
              cursor: disabled || running || !returnPct ? "not-allowed" : "pointer",
              fontWeight: 600,
              fontSize: "0.85rem",
              opacity: disabled || running ? 0.7 : 1,
            }}
          >
            Run Year
          </button>
        </div>
      </details>

      <details>
        <summary style={{ cursor: "pointer", fontSize: "0.85rem", color: "var(--color-text-muted)" }}>
          Manual Balance Override
        </summary>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginTop: "0.75rem", alignItems: "flex-end" }}>
          <label style={{ flex: "1 1 130px" }}>
            <span style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>Growth Bucket</span>
            <input type="number" value={gbOverride} onChange={(e) => setGbOverride(e.target.value)} style={inputStyle} step="100" />
          </label>
          <label style={{ flex: "1 1 130px" }}>
            <span style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>Safety Buffer</span>
            <input type="number" value={sbOverride} onChange={(e) => setSbOverride(e.target.value)} style={inputStyle} step="100" />
          </label>
          <label style={{ flex: "1 1 130px" }}>
            <span style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>Spend Bucket</span>
            <input type="number" value={spendOverride} onChange={(e) => setSpendOverride(e.target.value)} style={inputStyle} step="100" />
          </label>
          <button
            onClick={handleOverride}
            disabled={disabled || running}
            style={{
              padding: "0.5rem 1rem",
              borderRadius: "var(--radius)",
              border: "1px solid var(--color-warning)",
              background: "transparent",
              color: "var(--color-warning)",
              cursor: disabled || running ? "not-allowed" : "pointer",
              fontWeight: 600,
              fontSize: "0.85rem",
              opacity: disabled || running ? 0.7 : 1,
            }}
          >
            Apply Override
          </button>
        </div>
      </details>
    </div>
  );
}
