import { useState } from "react";
import type { HistoricalResult } from "../hooks/useSimulation";

interface PeriodTableProps {
  result: HistoricalResult;
  compareYears: Set<number>;
  onToggleCompare: (year: number) => void;
}

function formatCurrency(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n);
}

function pct(n: number, d: number = 1): string {
  return (n * 100).toFixed(d) + "%";
}

interface DetailModalProps {
  period: HistoricalResult["periods"][number];
  onClose: () => void;
}

function DetailModal({ period, onClose }: DetailModalProps) {
  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.4)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
        padding: "1rem",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "var(--color-surface)",
          borderRadius: "var(--radius)",
          boxShadow: "0 8px 32px rgba(0,0,0,0.2)",
          maxWidth: "720px",
          width: "100%",
          maxHeight: "80vh",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "1rem 1.25rem", borderBottom: "1px solid #e2e8f0" }}>
          <div>
            <span style={{ fontWeight: 700, fontSize: "1rem" }}>{period.startYear}–{period.startYear + period.history.length - 1}</span>
            <span style={{ marginLeft: "0.75rem", fontSize: "0.8rem", color: "var(--color-text-muted)" }}>
              Total spend: {formatCurrency(period.totalSpend)} &middot; Final: {formatCurrency(period.finalTotal)}
            </span>
          </div>
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              fontSize: "1.25rem",
              cursor: "pointer",
              color: "var(--color-text-muted)",
              padding: "0.25rem",
              lineHeight: 1,
            }}
          >
            &times;
          </button>
        </div>
        <div style={{ overflowY: "auto", padding: "0.75rem 1.25rem 1.25rem" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.8rem" }}>
            <thead>
              <tr style={{ borderBottom: "2px solid #e2e8f0", textAlign: "left" }}>
                <th style={{ padding: "0.4rem 0.5rem" }}>#</th>
                <th style={{ padding: "0.4rem 0.5rem" }}>Year</th>
                <th style={{ padding: "0.4rem 0.5rem", textAlign: "right" }}>Market Ret</th>
                <th style={{ padding: "0.4rem 0.5rem", textAlign: "right" }}>WR Basis</th>
                <th style={{ padding: "0.4rem 0.5rem", textAlign: "right" }}>Inflation</th>
                <th style={{ padding: "0.4rem 0.5rem", textAlign: "right" }}>Spend</th>
                <th style={{ padding: "0.4rem 0.5rem", textAlign: "right" }}>Growth</th>
                <th style={{ padding: "0.4rem 0.5rem", textAlign: "right" }}>Buffer</th>
                <th style={{ padding: "0.4rem 0.5rem", textAlign: "right" }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {period.history.map((h, i) => {
                const total = h.growth_bucket + h.safety_buffer + h.spend_bucket;
                const priorReturns = period.history[0].return_history.length;
                const ret = i > 0 ? h.return_history[priorReturns + i - 1] : 0;
                const wrBasis = i === 0 ? h.wRate : h.return_history[priorReturns + i - 1];
                const cumBefore = i < h.cumulative_inflation_history.length ? h.cumulative_inflation_history[i] : 1;
                const inflMultiplier = h.cumulative_inflation / cumBefore;
                const inflRate = inflMultiplier - 1;
                return (
                  <tr key={i} style={{ borderBottom: "1px solid #edf2f7" }}>
                    <td style={{ padding: "0.3rem 0.5rem", color: "var(--color-text-muted)" }}>{i + 1}</td>
                    <td style={{ padding: "0.3rem 0.5rem" }}>{period.startYear + i}</td>
                    <td style={{ padding: "0.3rem 0.5rem", textAlign: "right" }}>{pct(ret, 1)}</td>
                    <td style={{ padding: "0.3rem 0.5rem", textAlign: "right", opacity: 0.7, fontStyle: "italic" }}>{pct(wrBasis, 1)}</td>
                    <td style={{ padding: "0.3rem 0.5rem", textAlign: "right", opacity: 0.7 }}>{pct(inflRate, 1)}</td>
                    <td style={{ padding: "0.3rem 0.5rem", textAlign: "right", fontWeight: 600 }}>{formatCurrency(h.spend_bucket)}</td>
                    <td style={{ padding: "0.3rem 0.5rem", textAlign: "right" }}>{formatCurrency(h.growth_bucket)}</td>
                    <td style={{ padding: "0.3rem 0.5rem", textAlign: "right" }}>{formatCurrency(h.safety_buffer)}</td>
                    <td style={{ padding: "0.3rem 0.5rem", textAlign: "right" }}>{formatCurrency(total)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function PeriodTable({ result, compareYears, onToggleCompare }: PeriodTableProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<HistoricalResult["periods"][number] | null>(null);

  return (
    <>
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
              <th style={{ padding: "0.5rem 0.5rem", width: "2rem", textAlign: "center" }}></th>
              <th style={{ padding: "0.5rem 0.75rem" }}>Start Year</th>
              <th style={{ padding: "0.5rem 0.75rem", textAlign: "right" }}>Total (nominal)</th>
              <th style={{ padding: "0.5rem 0.75rem", textAlign: "right" }}>Total Spend</th>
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
              const checked = compareYears.has(p.startYear);
              return (
                <tr
                  key={p.startYear}
                  onClick={() => setSelectedPeriod(p)}
                  style={{
                    borderBottom: "1px solid #edf2f7",
                    background: p.failed ? "rgba(229,62,62,0.05)" : checked ? "rgba(49,130,206,0.06)" : undefined,
                    cursor: "pointer",
                    transition: "background 0.15s",
                  }}
                  onMouseEnter={(e) => { if (!p.failed && !checked) (e.currentTarget as HTMLElement).style.background = "rgba(0,0,0,0.02)"; }}
                  onMouseLeave={(e) => { if (!p.failed && !checked) (e.currentTarget as HTMLElement).style.background = ""; }}
                >
                  <td style={{ padding: "0.5rem 0.5rem", textAlign: "center" }}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onClick={(e) => e.stopPropagation()}
                      onChange={() => onToggleCompare(p.startYear)}
                    />
                  </td>
                  <td style={{ padding: "0.5rem 0.75rem" }}>{p.startYear}</td>
                  <td style={{ padding: "0.5rem 0.75rem", textAlign: "right", fontWeight: p.failed ? 700 : undefined }}>
                    {formatCurrency(p.finalTotal)}
                  </td>
                  <td style={{ padding: "0.5rem 0.75rem", textAlign: "right" }}>
                    {formatCurrency(p.totalSpend)}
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

      {selectedPeriod && (
        <DetailModal period={selectedPeriod} onClose={() => setSelectedPeriod(null)} />
      )}
    </>
  );
}
