import { useState } from "react";
import type { Profile } from "../db";
import type { InitParams } from "../logic";

interface ProfileManagerProps {
  profiles: Profile[];
  activeId: number | null;
  loading: boolean;
  onCreate: (name: string, params: InitParams) => Promise<number | undefined>;
  onLoad: (id: number) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

export default function ProfileManager({ profiles, activeId, loading, onCreate, onLoad, onDelete }: ProfileManagerProps) {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [savings, setSavings] = useState("1000000");
  const [wRate, setWRate] = useState("6");
  const [lowSpend, setLowSpend] = useState("");
  const [highSpend, setHighSpend] = useState("");
  const [safeBufferMultiplier, setSafeBufferMultiplier] = useState("4");
  const [minimumSafeBufferMultiplier, setMinimumSafeBufferMultiplier] = useState("0.5");
  const [inflationFreezeThreshold, setInflationFreezeThreshold] = useState("1.0");
  const [bumpEnabled, setBumpEnabled] = useState(true);
  const [sbGrowthRate, setSbGrowthRate] = useState("0");
  const [creating, setCreating] = useState(false);

  const handleCreate = async () => {
    if (!name.trim()) return;
    setCreating(true);
    const params: InitParams = {};
    const s = parseFloat(savings);
    if (!isNaN(s) && s > 0) params.savings = s;
    const w = parseFloat(wRate) / 100;
    if (!isNaN(w) && w > 0) params.wRate = w;
    const ls = parseFloat(lowSpend);
    if (!isNaN(ls) && ls > 0) params.lowSpend = ls;
    const hs = parseFloat(highSpend);
    if (!isNaN(hs) && hs > 0) params.highSpend = hs;
    const sbm = parseFloat(safeBufferMultiplier);
    if (!isNaN(sbm) && sbm > 0) params.safeBufferMultiplier = sbm;
    const mbm = parseFloat(minimumSafeBufferMultiplier);
    if (!isNaN(mbm) && mbm > 0) params.minimumSafeBufferMultiplier = mbm;
    const ift = parseFloat(inflationFreezeThreshold);
    if (!isNaN(ift) && ift >= 0) params.inflationFreezeThreshold = ift;
    params.bumpWrThreshold = bumpEnabled ? 1.0 : 0;
    const sbr = parseFloat(sbGrowthRate);
    params.sbGrowthRate = isNaN(sbr) || sbr === 0 ? -1 : sbr / 100;
    await onCreate(name.trim(), params);
    setCreating(false);
    setShowForm(false);
    setName("");
    setSavings("1000000");
    setWRate("6");
    setLowSpend("");
    setHighSpend("");
    setSafeBufferMultiplier("4");
    setMinimumSafeBufferMultiplier("0.5");
    setInflationFreezeThreshold("1.0");
    setBumpEnabled(true);
    setSbGrowthRate("0");
  };

  const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "0.5rem 0.65rem",
    borderRadius: "var(--radius)",
    border: "1px solid #e2e8f0",
    fontSize: "0.9rem",
    background: "#fff",
    color: "var(--color-text)",
  };

  return (
    <div style={{ marginBottom: "1.5rem" }}>
      <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", flexWrap: "wrap" }}>
        <select
          value={activeId ?? ""}
          onChange={(e) => {
            const v = e.target.value;
            if (v) onLoad(Number(v));
          }}
          disabled={loading}
          style={{ ...inputStyle, width: "auto", minWidth: "180px" }}
        >
          <option value="">-- Select Profile --</option>
          {profiles.filter((p): p is Profile & { id: number } => p.id !== undefined).map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <button
          onClick={() => setShowForm(!showForm)}
          style={{
            padding: "0.5rem 1rem",
            borderRadius: "var(--radius)",
            border: "1px solid var(--color-primary)",
            background: showForm ? "var(--color-primary)" : "transparent",
            color: showForm ? "#fff" : "var(--color-primary)",
            cursor: "pointer",
            fontWeight: 600,
            fontSize: "0.85rem",
          }}
        >
          {showForm ? "Cancel" : "+ New Profile"}
        </button>

        {activeId && (
          <button
            onClick={() => { if (confirm("Delete this profile?")) onDelete(activeId); }}
            style={{
              padding: "0.5rem 1rem",
              borderRadius: "var(--radius)",
              border: "1px solid var(--color-danger)",
              background: "transparent",
              color: "var(--color-danger)",
              cursor: "pointer",
              fontWeight: 600,
              fontSize: "0.85rem",
            }}
          >
            Delete
          </button>
        )}
      </div>

      {showForm && (
        <div
          style={{
            marginTop: "1rem",
            background: "var(--color-surface)",
            borderRadius: "var(--radius)",
            boxShadow: "var(--shadow)",
            padding: "1.25rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.75rem",
          }}
        >
          <input
            placeholder="Profile name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={inputStyle}
          />
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <label style={{ flex: "1 1 150px" }}>
              <span style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>Initial Savings ($)</span>
              <input type="number" value={savings} onChange={(e) => setSavings(e.target.value)} style={inputStyle} min="0" step="10000" />
            </label>
            <label style={{ flex: "1 1 120px" }}>
              <span style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>Refill Rate (%)</span>
              <input type="number" value={wRate} onChange={(e) => setWRate(e.target.value)} style={inputStyle} min="0" step="0.5" />
            </label>
          </div>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <label style={{ flex: "1 1 150px" }}>
              <span style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>Spending Floor ($, optional)</span>
              <input type="number" value={lowSpend} onChange={(e) => setLowSpend(e.target.value)} style={inputStyle} min="0" step="1000" />
            </label>
            <label style={{ flex: "1 1 150px" }}>
              <span style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>Spending Ceiling ($, optional)</span>
              <input type="number" value={highSpend} onChange={(e) => setHighSpend(e.target.value)} style={inputStyle} min="0" step="1000" />
            </label>
          </div>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <label style={{ flex: "1 1 120px" }}>
              <span style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>Buffer Multiplier</span>
              <input type="number" value={safeBufferMultiplier} onChange={(e) => setSafeBufferMultiplier(e.target.value)} style={inputStyle} min="1" step="0.5" />
            </label>
            <label style={{ flex: "1 1 120px" }}>
              <span style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>Min Buffer Multiplier</span>
              <input type="number" value={minimumSafeBufferMultiplier} onChange={(e) => setMinimumSafeBufferMultiplier(e.target.value)} style={inputStyle} min="0.1" step="0.1" />
            </label>
            <label style={{ flex: "1 1 120px" }}>
              <span style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>Inflation Freeze Threshold</span>
              <input type="number" value={inflationFreezeThreshold} onChange={(e) => setInflationFreezeThreshold(e.target.value)} style={inputStyle} min="0" step="0.1" />
            </label>
            <label style={{ flex: "1 1 120px" }}>
              <span style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>SB Growth % (0=infl)</span>
              <input type="number" value={sbGrowthRate} onChange={(e) => setSbGrowthRate(e.target.value)} style={inputStyle} min="0" step="0.5" />
            </label>
            <label style={{ flex: "1 1 120px", display: "flex", alignItems: "center", gap: "0.5rem", paddingTop: "1.2rem" }}>
              <input type="checkbox" checked={bumpEnabled} onChange={(e) => setBumpEnabled(e.target.checked)} />
              <span style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>Enable WR Bump</span>
            </label>
          </div>
          <button
            onClick={handleCreate}
            disabled={creating || !name.trim()}
            style={{
              padding: "0.6rem 1.25rem",
              borderRadius: "var(--radius)",
              border: "none",
              background: "var(--color-primary)",
              color: "#fff",
              cursor: creating ? "not-allowed" : "pointer",
              fontWeight: 600,
              fontSize: "0.9rem",
              opacity: creating ? 0.7 : 1,
              alignSelf: "flex-start",
            }}
          >
            {creating ? "Creating..." : "Create Profile"}
          </button>
        </div>
      )}
    </div>
  );
}
