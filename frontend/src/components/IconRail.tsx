import { NavLink, Link } from "react-router";
import * as Tooltip from "@radix-ui/react-tooltip";
import { Building, createLucideIcon, DollarSign, LayoutDashboard, Users } from "lucide-react";
import type { ComponentType } from "react";

type Section = {
  to: string;
  label: string;
  full: string;
  icon: ComponentType<{ size?: number; "aria-hidden"?: boolean }>;
};

// Three board columns of falling height, as drawn in the mockup. Lucide's own
// Kanban icon is now three bare lines, which reads poorly at this size.
const PipelineIcon = createLucideIcon("accountable-pipeline", [
  ["rect", { x: "3", y: "3", width: "5", height: "18", rx: "1", key: "a" }],
  ["rect", { x: "10", y: "3", width: "5", height: "12", rx: "1", key: "b" }],
  ["rect", { x: "17", y: "3", width: "4", height: "7", rx: "1", key: "c" }],
]);

export const SECTIONS: Section[] = [
  { to: "/", label: "Dashboard", full: "Dashboard", icon: LayoutDashboard },
  { to: "/organizations", label: "Orgs", full: "Organizations", icon: Building },
  { to: "/contacts", label: "Contacts", full: "Contacts", icon: Users },
  { to: "/deals", label: "Deals", full: "Deals", icon: DollarSign },
  { to: "/pipeline", label: "Pipeline", full: "Pipeline", icon: PipelineIcon },
];

export function IconRail() {
  return (
    <Tooltip.Provider delayDuration={300}>
      <nav className="rail" aria-label="Sections">
        <Link to="/" className="rail-mark" aria-label="Accountable">
          A
        </Link>
        {SECTIONS.map(({ to, label, full, icon: Icon }) => {
          const link = (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) => (isActive ? "rail-item active" : "rail-item")}
              aria-label={full}
            >
              <Icon size={20} aria-hidden />
              <span aria-hidden>{label}</span>
            </NavLink>
          );
          if (label === full) return link;
          return (
            <Tooltip.Root key={to}>
              <Tooltip.Trigger asChild>
                <span className="rail-tip">{link}</span>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Content side="right" sideOffset={6} className="tooltip">
                  {full}
                </Tooltip.Content>
              </Tooltip.Portal>
            </Tooltip.Root>
          );
        })}
      </nav>
    </Tooltip.Provider>
  );
}
