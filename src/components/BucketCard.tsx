interface BucketCardProps {
  title: string;
  balance: number;
  subtitle: string;
  color: string;
  realValue?: number;
}

function formatCurrency(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n);
}

export default function BucketCard({ title, balance, subtitle, color, realValue }: BucketCardProps) {
  return (
    <div
      style={{
        background: "var(--color-surface)",
        borderRadius: "var(--radius)",
        boxShadow: "var(--shadow)",
        padding: "1.25rem",
        borderTop: `4px solid ${color}`,
      }}
    >
      <div style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--color-text-muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
        {title}
      </div>
      <div style={{ fontSize: "1.6rem", fontWeight: 700, marginTop: "0.25rem" }}>
        {formatCurrency(balance)}
      </div>
      <div style={{ fontSize: "0.8rem", color: "var(--color-text-muted)", marginTop: "0.25rem" }}>
        {subtitle}
      </div>
      {realValue !== undefined && (
        <div style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", marginTop: "0.25rem", opacity: 0.75 }}>
          Real: {formatCurrency(realValue)}
        </div>
      )}
    </div>
  );
}
