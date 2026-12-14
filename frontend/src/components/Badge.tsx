import type { ReactNode } from "react";
import { stage, type StageKey } from "../lib/stages";

// Pill-shaped badges: a tint of the colour with Midnight text.
type Props = { tint: string; children: ReactNode; testId?: string; dot?: string; title?: string };

export function Badge({ tint, children, testId, dot, title }: Props) {
  return (
    <span className="badge" style={{ background: tint }} data-testid={testId} title={title}>
      {dot && <i className="badge-dot" style={{ background: dot }} aria-hidden />}
      {children}
    </span>
  );
}

export function StageBadge({ stage: key }: { stage: StageKey }) {
  const s = stage(key);
  return (
    <Badge tint={s.tint} dot={s.color} testId="stage-badge">
      {s.name}
    </Badge>
  );
}

const STATUS = {
  lead: { name: "Lead", tint: "#D6EDF5" },
  qualified: { name: "Qualified", tint: "#FFF0CF" },
  customer: { name: "Customer", tint: "#D5F7EE" },
} as const;

export type ContactStatus = keyof typeof STATUS;

export function statusName(status: ContactStatus): string {
  return STATUS[status].name;
}

export function StatusBadge({ status }: { status: ContactStatus }) {
  return (
    <Badge tint={STATUS[status].tint} testId="status-badge">
      {STATUS[status].name}
    </Badge>
  );
}

export function LateBadge({ days }: { days?: number }) {
  return (
    <span className="badge badge-alert" data-testid="late-badge">
      {days ? `Late ${days} ${days === 1 ? "day" : "days"}` : "Late"}
    </span>
  );
}

export function OverdueBadge() {
  return <span className="badge badge-alert">Overdue</span>;
}

export function FlagBadge({ children }: { children: ReactNode }) {
  return (
    <span className="badge badge-flag" data-testid="flag-badge">
      {children}
    </span>
  );
}
