import type { HistoricalResult } from "../hooks/useSimulation";

interface PeriodTableProps {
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

export default function PeriodTable({ result }: PeriodTableProps) {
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
        Historical Periods — {result.failures} / {result.totalPeriods} failed
      </div>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
        <thead>
          <tr style={{ borderBottom: "2px solid #e2e8f0", textAlign: "left" }}>
            <th style={{ padding: "0.5rem 0.75rem" }}>Start Year</th>
            <th style={{ padding: "0.5rem 0.75rem", textAlign: "right" }}>Total (nominal)</th>
            <th style={{ padding: "0.5rem 0.75rem", textAlign: "right" }}>Real Total</th>
            <th style={{ padding: "0.5rem 0.75rem", textAlign: "right" }}>Growth</th>
            <th style={{ padding: "0.5rem 0.75rem", textAlign: "right" }}>Buffer</th>
            <th style={{ padding: "0.5rem 0.75rem", textAlign: "center" }}>Failed</th>
          </tr>
        </thead>
        <tbody>
          {result.periods.map((p) => {
            const ci = p.final.cumulative_inflation > 0 ? p.final.cumulative_inflation : 1;
            const realTotal = p.finalTotal / ci;
            return (
              <tr
                key={p.startYear}
                style={{
                  borderBottom: "1px solid #edf2f7",
                  background: p.failed ? "rgba(229,62,62,0.05)" : undefined,
                }}
              >
                <td style={{ padding: "0.5rem 0.75rem" }}>{p.startYear}</td>
                <td style={{ padding: "0.5rem 0.75rem", textAlign: "right", fontWeight: p.failed ? 700 : undefined }}>
                  {formatCurrency(p.finalTotal)}
                </td>
                <td style={{ padding: "0.5rem 0.75rem", textAlign: "right", opacity: 0.75 }}>
                  {formatCurrency(realTotal)}
                </td>
                <td style={{ padding: "0.5rem 0.75rem", textAlign: "right" }}>{formatCurrency(p.final.growth_bucket)}</td>
                <td style={{ padding: "0.5rem 0.75rem", textAlign: "right" }}>{formatCurrency(p.final.safety_buffer)}</td>
                <td style={{ padding: "0.5rem 0.75rem", textAlign: "center", color: p.failed ? "var(--color-danger)" : "var(--color-accent)", fontWeight: 600 }}>
                  {p.failed ? "FAIL" : "OK"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
