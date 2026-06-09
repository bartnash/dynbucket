import type { PortfolioState } from "../logic";

interface YearHistoryPanelProps {
  state: PortfolioState;
  initialTotal: number;
}

function fmt(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n);
}

function pct(n: number): string {
  return (n * 100).toFixed(2) + "%";
}

export default function YearHistoryPanel({ state, initialTotal }: YearHistoryPanelProps) {
  const years = state.year_count;
  if (years === 0) return null;

  const rows: { year: number; ret: string; spend: string; gb: string; sb: string; total: string; cagr: string }[] = [];

  for (let i = 0; i < years; i++) {
    const ret = i < (state.return_history?.length ?? 0) ? state.return_history![i] : 0;
    const spend = i < (state.spend_history?.length ?? 0) ? state.spend_history![i] : (i === years - 1 ? state.spend_bucket : 0);
    const gb = i < (state.growth_history?.length ?? 0) ? state.growth_history![i] : state.growth_bucket;
    const sb = i < (state.safety_buffer_history?.length ?? 0) ? state.safety_buffer_history![i] : state.safety_buffer;
    const total = gb + sb + spend;
    const cagr = initialTotal > 0 ? Math.pow(total / initialTotal, 1 / (i + 1)) - 1 : 0;

    rows.push({
      year: state.year_count > 0 ? 2025 + i : i,
      ret: pct(ret),
      spend: fmt(spend),
      gb: fmt(gb),
      sb: fmt(sb),
      total: fmt(total),
      cagr: pct(cagr),
    });
  }

  const thStyle: React.CSSProperties = {
    padding: "0.4rem 0.6rem",
    fontSize: "0.75rem",
    color: "var(--color-text-muted)",
    textAlign: "right",
    whiteSpace: "nowrap",
    borderBottom: "2px solid #e2e8f0",
  };
  const tdStyle: React.CSSProperties = {
    padding: "0.35rem 0.6rem",
    fontSize: "0.8rem",
    textAlign: "right",
    whiteSpace: "nowrap",
    borderBottom: "1px solid #edf2f7",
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
      <div style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--color-text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "0.75rem" }}>
        Year History
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th style={{ ...thStyle, textAlign: "left" }}>#</th>
            <th style={{ ...thStyle, textAlign: "left" }}>Year</th>
            <th style={thStyle}>Return</th>
            <th style={thStyle}>Spend</th>
            <th style={thStyle}>Growth</th>
            <th style={thStyle}>Buffer</th>
            <th style={thStyle}>Total</th>
            <th style={thStyle}>CAGR</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td style={{ ...tdStyle, textAlign: "left", color: "var(--color-text-muted)" }}>{i + 1}</td>
              <td style={{ ...tdStyle, textAlign: "left" }}>{r.year}</td>
              <td style={tdStyle}>{r.ret}</td>
              <td style={{ ...tdStyle, fontWeight: 600 }}>{r.spend}</td>
              <td style={tdStyle}>{r.gb}</td>
              <td style={tdStyle}>{r.sb}</td>
              <td style={{ ...tdStyle, fontWeight: 600 }}>{r.total}</td>
              <td style={tdStyle}>{r.cagr}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
