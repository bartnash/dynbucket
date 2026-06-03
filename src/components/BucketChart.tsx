import type { PortfolioState } from "../logic";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

interface BucketChartProps {
  history: PortfolioState[];
}

function formatCurrency(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n);
}

export default function BucketChart({ history }: BucketChartProps) {
  const data = history.map((h, i) => {
    const ci = h.cumulative_inflation > 0 ? h.cumulative_inflation : 1;
    return {
      year: i + 1,
      growth: Math.round(h.growth_bucket),
      safety: Math.round(h.safety_buffer),
      total: Math.round(h.growth_bucket + h.safety_buffer + h.spend_bucket),
      growthReal: Math.round(h.growth_bucket / ci),
      safetyReal: Math.round(h.safety_buffer / ci),
      totalReal: Math.round((h.growth_bucket + h.safety_buffer + h.spend_bucket) / ci),
    };
  });

  return (
    <div
      style={{
        background: "var(--color-surface)",
        borderRadius: "var(--radius)",
        boxShadow: "var(--shadow)",
        padding: "1.25rem",
      }}
    >
      <div style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--color-text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "1rem" }}>
        Portfolio Trajectory
      </div>
      <ResponsiveContainer width="100%" height={320}>
        <LineChart data={data} margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis
            dataKey="year"
            tick={{ fontSize: 12, fill: "#718096" }}
            label={{ value: "Year", position: "insideBottomRight", offset: -5, style: { fontSize: 12, fill: "#718096" } }}
          />
          <YAxis
            tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}k`}
            tick={{ fontSize: 12, fill: "#718096" }}
          />
          <Tooltip formatter={(value: number) => formatCurrency(value)} />
          <Legend />
          <Line type="monotone" dataKey="growth" name="Growth (nominal)" stroke="#2c5282" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="growthReal" name="Growth (real)" stroke="#2c5282" strokeWidth={1.5} strokeDasharray="4 4" dot={false} opacity={0.6} />
          <Line type="monotone" dataKey="safety" name="Buffer (nominal)" stroke="#38a169" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="safetyReal" name="Buffer (real)" stroke="#38a169" strokeWidth={1.5} strokeDasharray="4 4" dot={false} opacity={0.6} />
          <Line type="monotone" dataKey="total" name="Total (nominal)" stroke="#d69e2e" strokeWidth={2} dot={false} strokeDasharray="4 4" />
          <Line type="monotone" dataKey="totalReal" name="Total (real)" stroke="#d69e2e" strokeWidth={1.5} strokeDasharray="2 3" dot={false} opacity={0.6} />
        </LineChart>
      </ResponsiveContainer>
      <div style={{ fontSize: "0.7rem", color: "var(--color-text-muted)", textAlign: "center", marginTop: "0.5rem", opacity: 0.6 }}>
        Solid lines: nominal &nbsp;|&nbsp; Dashed lines: real (inflation-adjusted to start of run)
      </div>
    </div>
  );
}
