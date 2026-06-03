interface SpinnerProps {
  size?: number;
  text?: string;
}

export default function Spinner({ size = 24, text }: SpinnerProps) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", padding: "2rem" }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        style={{ animation: "spin 0.8s linear infinite" }}
      >
        <circle cx="12" cy="12" r="10" stroke="var(--color-text-muted)" strokeWidth="3" opacity="0.25" />
        <path
          d="M12 2a10 10 0 0 1 10 10"
          stroke="var(--color-primary)"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      {text && <span style={{ fontSize: "0.85rem", color: "var(--color-text-muted)" }}>{text}</span>}
    </div>
  );
}
