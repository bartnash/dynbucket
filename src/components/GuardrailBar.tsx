interface GuardrailBarProps {
  lowRail: number;
  highRail: number;
  currentSpend: number;
  lowRailReal?: number;
  highRailReal?: number;
  currentSpendReal?: number;
}

function formatCurrency(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n);
}

export default function GuardrailBar({ lowRail, highRail, currentSpend, lowRailReal, highRailReal, currentSpendReal }: GuardrailBarProps) {
  const range = highRail - lowRail;
  const clamped = Math.max(lowRail, Math.min(highRail, currentSpend));
  const pct = range > 0 ? ((clamped - lowRail) / range) * 100 : 50;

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
        Spending Guardrails
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.35rem" }}>
        <span style={{ fontSize: "0.85rem", color: "var(--color-danger)", fontWeight: 600 }}>
          Floor {formatCurrency(lowRail)}
          {lowRailReal !== undefined && <span style={{ fontWeight: 400, opacity: 0.6 }}> / {formatCurrency(lowRailReal)}</span>}
        </span>
        <span style={{ fontSize: "0.85rem", color: "var(--color-accent)", fontWeight: 600 }}>
          Ceiling {formatCurrency(highRail)}
          {highRailReal !== undefined && <span style={{ fontWeight: 400, opacity: 0.6 }}> / {formatCurrency(highRailReal)}</span>}
        </span>
      </div>
      <div
        style={{
          position: "relative",
          height: "12px",
          background: "#edf2f7",
          borderRadius: "6px",
          overflow: "visible",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: `calc(${pct}% - 6px)`,
            top: "-4px",
            width: "12px",
            height: "20px",
            background: "var(--color-primary)",
            borderRadius: "3px",
            transition: "left 0.3s ease",
          }}
          title={`Current spend: ${formatCurrency(clamped)}`}
        />
      </div>
      <div style={{ fontSize: "0.8rem", color: "var(--color-text-muted)", textAlign: "center", marginTop: "0.35rem" }}>
        Current spend: {formatCurrency(clamped)}
        {currentSpendReal !== undefined && <span style={{ opacity: 0.6 }}> / {formatCurrency(currentSpendReal)}</span>}
      </div>
      {(lowRailReal !== undefined || highRailReal !== undefined) && (
        <div style={{ fontSize: "0.7rem", color: "var(--color-text-muted)", textAlign: "center", marginTop: "0.15rem", opacity: 0.6 }}>
          nominal / real (inflation-adjusted)
        </div>
      )}
    </div>
  );
}
