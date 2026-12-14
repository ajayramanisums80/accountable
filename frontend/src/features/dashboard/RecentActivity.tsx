import { Link } from "react-router";
import { ArrowRight, Mail, Phone, StickyNote, UserCheck } from "lucide-react";
import { relativeDateTime } from "../../lib/format";
import type { Activity, ActivityKind } from "../activities/api";
import { aboutName, recordLink } from "./api";

const ICONS: Record<ActivityKind, typeof StickyNote> = {
  note: StickyNote,
  call: Phone,
  email: Mail,
  stage_change: ArrowRight,
  became_customer: UserCheck,
};

// The 10 latest entries of any kind, newest first, in two columns. The app's
// own entries are in muted italic.
export function RecentActivity({ entries }: { entries: Activity[] }) {
  return (
    <section className="panel" aria-label="Recent activity">
      <div className="panel-head">
        <h2>Recent activity</h2>
      </div>
      {entries.length === 0 ? (
        <div className="chart-empty">No activity yet</div>
      ) : (
        <ol className="recent">
          {entries.map((entry) => {
            const Icon = ICONS[entry.kind];
            const link = recordLink(entry);
            return (
              <li key={entry.id}>
                <Link
                  to={link ?? "/"}
                  className={entry.auto ? "act act-auto" : "act"}
                  data-entry={entry.auto ? "auto" : "logged"}
                  data-testid="recent-entry"
                >
                  <Icon size={17} aria-hidden className="act-icon" />
                  <span>
                    <span className="act-text">{entry.description}</span>
                    <span className="act-about">{aboutName(entry)}</span>
                  </span>
                  <time className="act-when" dateTime={entry.occurred_at}>
                    {relativeDateTime(entry.occurred_at)}
                  </time>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
