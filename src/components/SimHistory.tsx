import { useState, useEffect, useCallback } from "react";
import { db, type SimulationRun } from "../db";

interface SimHistoryProps {
  version?: number;
}

export default function SimHistory({ version }: SimHistoryProps) {
  const [runs, setRuns] = useState<SimulationRun[]>([]);
  const [loaded, setLoaded] = useState(false);

  const fetchRuns = useCallback(async () => {
    try {
      const all = await db.simulations.orderBy("created_at").reverse().toArray();
      setRuns(all);
    } catch {
      setRuns([]);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    fetchRuns();
  }, [fetchRuns, version]);

  const deleteRun = useCallback(async (id: number) => {
    try {
      await db.simulations.delete(id);
      setRuns((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      console.error("Failed to delete simulation run:", err);
    }
  }, []);

  if (!loaded) return null;

  if (runs.length === 0) return null;

  return (
    <div
      style={{
        background: "var(--color-surface)",
        borderRadius: "var(--radius)",
        boxShadow: "var(--shadow)",
        padding: "1.25rem",
      }}
    >
      <div
        style={{
          fontSize: "0.8rem",
          fontWeight: 600,
          color: "var(--color-text-muted)",
          textTransform: "uppercase",
          letterSpacing: "0.05em",
          marginBottom: "0.75rem",
        }}
      >
        Past Simulation Runs
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
        {runs.map((run) => (
          <div
            key={run.id}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "0.5rem",
              padding: "0.5rem 0.75rem",
              borderRadius: "var(--radius)",
              background: "var(--color-bg)",
              fontSize: "0.85rem",
              flexWrap: "wrap",
            }}
          >
            <div>
              <span style={{ fontWeight: 600, textTransform: "capitalize" }}>
                {run.type.replace("_", " ")}
              </span>
              <span style={{ color: "var(--color-text-muted)", marginLeft: "0.5rem" }}>
                {new Date(run.created_at).toLocaleDateString()}
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <span style={{ color: "var(--color-text)", fontSize: "0.8rem" }}>
                {run.summary}
              </span>
              <button
                onClick={() => run.id !== undefined && deleteRun(run.id)}
                style={{
                  padding: "0.2rem 0.5rem",
                  borderRadius: "var(--radius)",
                  border: "1px solid var(--color-danger)",
                  background: "transparent",
                  color: "var(--color-danger)",
                  cursor: "pointer",
                  fontSize: "0.75rem",
                }}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
