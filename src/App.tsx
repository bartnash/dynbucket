import { lazy, Suspense } from "react";
import { Routes, Route, Navigate, NavLink } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import ErrorBoundary from "./components/ErrorBoundary";
import Spinner from "./components/Spinner";
import InstallPrompt from "./components/InstallPrompt";

const Simulation = lazy(() => import("./pages/Simulation"));

const linkBase: React.CSSProperties = {
  padding: "0.5rem 1rem",
  textDecoration: "none",
  fontWeight: 600,
  fontSize: "0.9rem",
  borderRadius: "var(--radius) var(--radius) 0 0",
  color: "var(--color-text-muted)",
  borderBottom: "2px solid transparent",
  transition: "color 0.15s, border-color 0.15s",
};

const activeStyle: React.CSSProperties = {
  color: "var(--color-primary)",
  borderBottomColor: "var(--color-primary)",
};

export default function App() {
  return (
    <div style={{ maxWidth: "960px", margin: "0 auto", padding: "0 0.5rem" }}>
      <nav
        style={{
          display: "flex",
          gap: "0.25rem",
          paddingTop: "0.75rem",
          borderBottom: "1px solid #e2e8f0",
        }}
      >
        <NavLink
          to="/"
          end
          style={({ isActive }) => ({ ...linkBase, ...(isActive ? activeStyle : {}) })}
        >
          Portfolio
        </NavLink>
        <NavLink
          to="/simulate"
          style={({ isActive }) => ({ ...linkBase, ...(isActive ? activeStyle : {}) })}
        >
          Simulation
        </NavLink>
      </nav>
      <Routes>
        <Route path="/" element={<ErrorBoundary><Dashboard /></ErrorBoundary>} />
        <Route
          path="/simulate"
          element={
            <ErrorBoundary>
              <Suspense fallback={<Spinner text="Loading simulation..." />}>
                <Simulation />
              </Suspense>
            </ErrorBoundary>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <InstallPrompt />
    </div>
  );
}
