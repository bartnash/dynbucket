interface EmptyStateProps {
  title: string;
  description: string;
  action?: { label: string; onClick: () => void };
}

export default function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div
      style={{
        background: "var(--color-surface)",
        borderRadius: "var(--radius)",
        boxShadow: "var(--shadow)",
        padding: "2.5rem 2rem",
        textAlign: "center",
        maxWidth: "480px",
        margin: "2rem auto",
      }}
    >
      <div style={{ fontSize: "2.5rem", marginBottom: "0.75rem", color: "var(--color-text-muted)", opacity: 0.5 }}>
        —
      </div>
      <h3 style={{ fontSize: "1.05rem", fontWeight: 700, marginBottom: "0.4rem" }}>{title}</h3>
      <p style={{ fontSize: "0.85rem", color: "var(--color-text-muted)", marginBottom: action ? "1.25rem" : 0 }}>
        {description}
      </p>
      {action && (
        <button
          onClick={action.onClick}
          style={{
            padding: "0.5rem 1.25rem",
            borderRadius: "var(--radius)",
            border: "none",
            background: "var(--color-primary)",
            color: "#fff",
            cursor: "pointer",
            fontWeight: 600,
            fontSize: "0.85rem",
          }}
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
