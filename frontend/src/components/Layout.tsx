import type { ReactNode } from "react";
import { Moon, Sun } from "lucide-react";
import { NavLink } from "react-router-dom";

import { useTheme } from "../theme";

interface LayoutProps {
  children: ReactNode;
  headerAction?: ReactNode;
}

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/organizations", label: "Organizations", end: false },
  { to: "/contacts", label: "Contacts", end: false },
  { to: "/deals", label: "Deals", end: false },
  { to: "/pipeline", label: "Pipeline", end: false },
];

export function Layout({ children, headerAction }: LayoutProps) {
  const { theme, toggleTheme } = useTheme();
  const nextLabel = theme === "dark" ? "Light mode" : "Dark mode";

  return (
    <div className="app-shell">
      <header className="topbar-wrap">
        <div className="topbar">
          <div className="brand-lockup">
            <NavLink to="/" className="brand-name">
              Accountable
            </NavLink>
            <span className="brand-tag">Sales workspace</span>
          </div>

          <nav className="seg-nav" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `seg-link${isActive ? " active" : ""}`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="topbar-actions">
            <button
              type="button"
              className="btn theme-toggle"
              onClick={toggleTheme}
              aria-label={nextLabel}
            >
              {theme === "dark" ? (
                <Sun size={14} aria-hidden="true" />
              ) : (
                <Moon size={14} aria-hidden="true" />
              )}
              <span>{nextLabel}</span>
            </button>
            {headerAction}
          </div>
        </div>
      </header>

      <main className="page-container">{children}</main>
    </div>
  );
}
