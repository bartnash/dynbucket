import type { HistoricalResult } from "../hooks/useSimulation";

interface PercentileTableProps {
  result: HistoricalResult;
}

function formatCurrency(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n);
}

function percentile(sorted: number[], p: number): number {
  const idx = Math.round(p * (sorted.length - 1));
  return sorted[Math.max(0, Math.min(idx, sorted.length - 1))];
}

export default function PercentileTable({ result }: PercentileTableProps) {
  const initialSpend: number[] = [];
  const initialSpendRate: number[] = [];
  const realSpendYr10: number[] = [];
  const realSpendYr20: number[] = [];
  const realSpendYr30: number[] = [];
  const realWealthYr30: number[] = [];

  for (const p of result.periods) {
    if (p.history.length < 30) continue;

    const h0 = p.history[0];
    const h10 = p.history[9];
    const h20 = p.history[19];
    const h30 = p.history[29];

    const ci10 = h10.cumulative_inflation > 0 ? h10.cumulative_inflation : 1;
    const ci20 = h20.cumulative_inflation > 0 ? h20.cumulative_inflation : 1;
    const ci30 = h30.cumulative_inflation > 0 ? h30.cumulative_inflation : 1;

    initialSpend.push(h0.spend_bucket);
    initialSpendRate.push((h0.spend_bucket / result.initialPortfolio) * 100);
    realSpendYr10.push(h10.spend_bucket / ci10);
    realSpendYr20.push(h20.spend_bucket / ci20);
    realSpendYr30.push(h30.spend_bucket / ci30);

    const total30 = h30.growth_bucket + h30.safety_buffer + h30.spend_bucket;
    realWealthYr30.push(total30 / ci30);
  }

  initialSpend.sort((a, b) => a - b);
  initialSpendRate.sort((a, b) => a - b);
  realSpendYr10.sort((a, b) => a - b);
  realSpendYr20.sort((a, b) => a - b);
  realSpendYr30.sort((a, b) => a - b);
  realWealthYr30.sort((a, b) => a - b);

  const rows = [
    { label: "Initial Spend (Yr 1)", fmt: "currency" as const, col10: percentile(initialSpend, 0.1), col50: percentile(initialSpend, 0.5), col90: percentile(initialSpend, 0.9) },
    { label: "Initial Spend Rate", fmt: "percent" as const, col10: percentile(initialSpendRate, 0.1), col50: percentile(initialSpendRate, 0.5), col90: percentile(initialSpendRate, 0.9) },
    { label: "Real Spend (Yr 10)", fmt: "currency" as const, col10: percentile(realSpendYr10, 0.1), col50: percentile(realSpendYr10, 0.5), col90: percentile(realSpendYr10, 0.9) },
    { label: "Real Spend (Yr 20)", fmt: "currency" as const, col10: percentile(realSpendYr20, 0.1), col50: percentile(realSpendYr20, 0.5), col90: percentile(realSpendYr20, 0.9) },
    { label: "Real Spend (Yr 30)", fmt: "currency" as const, col10: percentile(realSpendYr30, 0.1), col50: percentile(realSpendYr30, 0.5), col90: percentile(realSpendYr30, 0.9) },
    { label: "Real Wealth (Yr 30)", fmt: "currency" as const, col10: percentile(realWealthYr30, 0.1), col50: percentile(realWealthYr30, 0.5), col90: percentile(realWealthYr30, 0.9) },
  ];

  return (
    <div
      style={{
        background: "var(--color-surface)",
        borderRadius: "var(--radius)",
        boxShadow: "var(--shadow)",
        padding: "1.25rem",
      }}
    >
      <div style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--color-text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "0.75rem" }}>
        Historical Percentiles (inflation-adjusted)
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
        <thead>
          <tr style={{ borderBottom: "2px solid #e2e8f0", textAlign: "left" }}>
            <th style={{ padding: "0.5rem 0.75rem" }}></th>
            <th style={{ padding: "0.5rem 0.75rem", textAlign: "right" }}>10th</th>
            <th style={{ padding: "0.5rem 0.75rem", textAlign: "right" }}>50th</th>
            <th style={{ padding: "0.5rem 0.75rem", textAlign: "right" }}>90th</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const fmt = (n: number) =>
              r.fmt === "percent" ? `${n.toFixed(1)}%` : formatCurrency(n);
            return (
              <tr key={r.label} style={{ borderBottom: "1px solid #edf2f7" }}>
                <td style={{ padding: "0.5rem 0.75rem", fontWeight: 500 }}>{r.label}</td>
                <td style={{ padding: "0.5rem 0.75rem", textAlign: "right" }}>{fmt(r.col10)}</td>
                <td style={{ padding: "0.5rem 0.75rem", textAlign: "right", fontWeight: 600 }}>{fmt(r.col50)}</td>
                <td style={{ padding: "0.5rem 0.75rem", textAlign: "right" }}>{fmt(r.col90)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
