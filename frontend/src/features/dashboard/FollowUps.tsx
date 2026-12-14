import { useNavigate } from "react-router";
import * as Checkbox from "@radix-ui/react-checkbox";
import { CalendarDays, Check, CircleAlert } from "lucide-react";
import { errorMessage } from "../../lib/api";
import { relativeDay, shortDate } from "../../lib/format";
import { toast } from "../../components/Toasts";
import { useActivityChanges, type Activity } from "../activities/api";
import { aboutName, recordLink } from "./api";

// Overdue follow-ups oldest first, then those due in the next 7 days, soonest
// first. The checkbox marks one done; the rest of the row opens its record.
export function FollowUps({ overdue, dueSoon, today }: { overdue: Activity[]; dueSoon: Activity[]; today: string }) {
  const total = overdue.length + dueSoon.length;
  return (
    <section className="panel" aria-label="Follow-ups" data-testid="follow-ups">
      <div className="panel-head">
        <h2>Follow-ups</h2>
        <span className="panel-aside">{total} to do</span>
      </div>
      {total === 0 ? (
        <div className="chart-empty" data-testid="follow-ups-empty">
          Nothing due in the next 7 days
        </div>
      ) : (
        <>
          {overdue.length > 0 && (
            <>
              <div className="fu-group fu-over">
                <CircleAlert size={14} aria-hidden />
                {overdue.length} overdue
              </div>
              {overdue.map((entry) => (
                <FollowUp key={entry.id} entry={entry} overdue today={today} />
              ))}
            </>
          )}
          {dueSoon.length > 0 && (
            <>
              <div className="fu-group fu-soon">
                <CalendarDays size={14} aria-hidden />
                Next 7 days
              </div>
              {dueSoon.map((entry) => (
                <FollowUp key={entry.id} entry={entry} today={today} />
              ))}
            </>
          )}
        </>
      )}
    </section>
  );
}

function FollowUp({ entry, overdue = false, today }: { entry: Activity; overdue?: boolean; today: string }) {
  const navigate = useNavigate();
  const { setDone } = useActivityChanges();
  const link = recordLink(entry);
  const due = entry.follow_up_date!;
  const label = due === today ? "Today" : shortDate(due);

  async function markDone() {
    try {
      await setDone.mutateAsync({ id: entry.id, done: true });
      toast("Follow-up marked done");
    } catch (err) {
      toast(errorMessage(err), "error");
    }
  }

  return (
    <div className={overdue ? "fu fu-row-over" : "fu"} data-testid="follow-up">
      <Checkbox.Root
        className="checkbox"
        checked={false}
        onCheckedChange={markDone}
        aria-label={`Mark done: ${entry.description}`}
        disabled={setDone.isPending}
      >
        <Checkbox.Indicator>
          <Check size={12} aria-hidden />
        </Checkbox.Indicator>
      </Checkbox.Root>
      <button
        type="button"
        className="fu-open"
        onClick={() => link && navigate(link)}
        title={relativeDay(due)}
      >
        <span className="fu-text">{entry.description}</span>
        <span className="fu-about">{aboutName(entry)}</span>
      </button>
      <span className="fu-date mono">{label}</span>
    </div>
  );
}
