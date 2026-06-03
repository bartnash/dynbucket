import { useInstallPrompt } from "../hooks/useInstallPrompt";

export default function InstallPrompt() {
  const { canInstall, install } = useInstallPrompt();

  if (!canInstall) return null;

  return (
    <div
      style={{
        position: "fixed",
        bottom: "1rem",
        left: "50%",
        transform: "translateX(-50%)",
        background: "var(--color-surface)",
        borderRadius: "var(--radius)",
        boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
        padding: "0.75rem 1.25rem",
        display: "flex",
        alignItems: "center",
        gap: "0.75rem",
        zIndex: 100,
        maxWidth: "calc(100vw - 2rem)",
      }}
    >
      <span style={{ fontSize: "0.85rem", color: "var(--color-text)" }}>
        Install this app for offline access
      </span>
      <button
        onClick={install}
        style={{
          padding: "0.4rem 0.9rem",
          borderRadius: "var(--radius)",
          border: "none",
          background: "var(--color-primary)",
          color: "#fff",
          cursor: "pointer",
          fontWeight: 600,
          fontSize: "0.8rem",
          whiteSpace: "nowrap",
        }}
      >
        Install
      </button>
    </div>
  );
}
