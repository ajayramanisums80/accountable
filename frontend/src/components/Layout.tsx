import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";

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

          <div className="topbar-actions">{headerAction}</div>
        </div>
      </header>

      <main className="page-container">{children}</main>
    </div>
  );
}
