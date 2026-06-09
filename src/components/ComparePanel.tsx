import type { HistoricalResult } from "../hooks/useSimulation";

interface ComparePanelProps {
  result: HistoricalResult;
  selectedYears: Set<number>;
  onToggleYear: (year: number) => void;
}

function fmt(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n);
}

export default function ComparePanel({ result, selectedYears, onToggleYear }: ComparePanelProps) {
  const periods = result.periods.filter((p) => selectedYears.has(p.startYear));

  if (periods.length === 0) return null;

  const cellStyle: React.CSSProperties = {
    padding: "0.4rem 0.75rem",
    textAlign: "right",
    fontSize: "0.85rem",
    whiteSpace: "nowrap",
  };
  const labelStyle: React.CSSProperties = {
    padding: "0.4rem 0.75rem",
    fontSize: "0.85rem",
    fontWeight: 500,
    whiteSpace: "nowrap",
  };
  const yrCellStyle: React.CSSProperties = {
    padding: "0.4rem 0.75rem",
    textAlign: "center",
    fontWeight: 600,
    fontSize: "0.85rem",
  };

  return (
    <div
      style={{
        background: "var(--color-surface)",
        borderRadius: "var(--radius)",
        boxShadow: "var(--shadow)",
        padding: "1.25rem",
        overflowX: "auto",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
        <div style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--color-text-muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
          Compare Historical Sequences
        </div>
        <button
          onClick={() => selectedYears.forEach((y) => onToggleYear(y))}
          style={{
            background: "none",
            border: "none",
            color: "var(--color-danger)",
            cursor: "pointer",
            fontSize: "0.75rem",
            fontWeight: 600,
            padding: "0.25rem 0.5rem",
          }}
        >
          Clear All
        </button>
      </div>

      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ borderBottom: "2px solid #e2e8f0" }}>
            <th style={{ padding: "0.5rem 0.75rem", textAlign: "left", fontSize: "0.75rem", color: "var(--color-text-muted)" }}></th>
            {periods.map((p) => (
              <th key={p.startYear} style={yrCellStyle}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.15rem" }}>
                  <span>{p.startYear}–{p.startYear + p.history.length - 1}</span>
                  <button
                    onClick={() => onToggleYear(p.startYear)}
                    style={{
                      background: "none",
                      border: "none",
                      color: "var(--color-text-muted)",
                      cursor: "pointer",
                      fontSize: "0.65rem",
                      padding: 0,
                      opacity: 0.6,
                    }}
                  >
                    &times;
                  </button>
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[
            { label: "Total Spend", get: (p: typeof periods[number]) => fmt(p.totalSpend) },
            { label: "Final Portfolio", get: (p: typeof periods[number]) => fmt(p.finalTotal) },
            { label: "Total Available", get: (p: typeof periods[number]) => fmt(p.totalSpend + p.finalTotal) },
            { label: "Min Spend", get: (p: typeof periods[number]) => fmt(Math.min(...p.history.map(h => h.spend_bucket))) },
            { label: "Max Spend", get: (p: typeof periods[number]) => fmt(Math.max(...p.history.map(h => h.spend_bucket))) },
            { label: "Avg WR", get: (p: typeof periods[number]) => {
              const priorReturns = p.history[0].return_history.length;
              const wr = p.history.reduce((s, h, i) => {
                if (i === 0) return s + h.wRate;
                return s + h.return_history[priorReturns + i - 1];
              }, 0) / p.history.length;
              return wr.toFixed(1) + "%";
            }},
            { label: "Growth Final", get: (p: typeof periods[number]) => fmt(p.final.growth_bucket) },
            { label: "Buffer Final", get: (p: typeof periods[number]) => fmt(p.final.safety_buffer) },
            { label: "Result", get: (p: typeof periods[number]) => p.failed ? "FAIL" : "OK" },
          ].map((row) => (
            <tr key={row.label} style={{ borderBottom: "1px solid #edf2f7" }}>
              <td style={labelStyle}>{row.label}</td>
              {periods.map((p) => (
                <td key={p.startYear} style={{ ...cellStyle, color: row.label === "Result" ? (p.failed ? "var(--color-danger)" : "var(--color-accent)") : undefined, fontWeight: row.label === "Result" ? 700 : undefined }}>
                  {row.get(p)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
