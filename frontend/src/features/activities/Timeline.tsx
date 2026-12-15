import { useState } from "react";
import { Link } from "react-router";
import * as Checkbox from "@radix-ui/react-checkbox";
import { ArrowRight, Check, Mail, Pencil, Phone, StickyNote, Trash2, UserCheck } from "lucide-react";
import { errorMessage } from "../../lib/api";
import { date, relativeDateTime } from "../../lib/format";
import { Dialog } from "../../components/Dialog";
import { EmptyState } from "../../components/EmptyState";
import { toast } from "../../components/Toasts";
import { LogActivityForm } from "./LogActivityForm";
import type { Activity, ActivityKind, NewActivity } from "./api";

// A record's timeline, newest first. Logged activities have edit, delete and,
// with a follow-up date, a done checkbox. The app's own entries are a quieter
// line with no actions.

const ICONS: Record<ActivityKind, typeof StickyNote> = {
  note: StickyNote,
  call: Phone,
  email: Mail,
  stage_change: ArrowRight,
  became_customer: UserCheck,
};

type Props = {
  entries: Activity[];
  // On an organization's timeline each entry names its contact or deal.
  showAbout?: boolean;
  onEdit: (id: number, body: NewActivity) => Promise<unknown>;
  onDelete: (id: number) => Promise<unknown>;
  onSetDone: (id: number, done: boolean) => Promise<unknown>;
};

function About({ entry }: { entry: Activity }) {
  const parts = [];
  if (entry.deal_id && entry.deal_name) {
    parts.push(
      <Link key="deal" to={`/deals/${entry.deal_id}`}>
        {entry.deal_name}
      </Link>,
    );
  }
  if (entry.contact_id && entry.contact_name) {
    parts.push(
      <Link key="contact" to={`/contacts/${entry.contact_id}`}>
        {entry.contact_name}
      </Link>,
    );
  }
  if (!parts.length) return null;
  return (
    <div className="entry-about" data-testid="entry-about">
      {parts.reduce<React.ReactNode[]>((all, part, i) => (i ? [...all, " · ", part] : [part]), [])}
    </div>
  );
}

export function Timeline({ entries, showAbout = false, onEdit, onDelete, onSetDone }: Props) {
  const [editing, setEditing] = useState<Activity | null>(null);
  const [deleting, setDeleting] = useState<Activity | null>(null);
  const [busy, setBusy] = useState(false);

  if (!entries.length) return <EmptyState testId="timeline-empty">No activity yet</EmptyState>;

  async function confirmDelete() {
    if (!deleting) return;
    setBusy(true);
    try {
      await onDelete(deleting.id);
      toast("Activity deleted");
      setDeleting(null);
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setBusy(false);
    }
  }

  async function toggleDone(entry: Activity, done: boolean) {
    try {
      await onSetDone(entry.id, done);
      toast(done ? "Follow-up marked done" : "Follow-up marked not done");
    } catch (err) {
      toast(errorMessage(err), "error");
    }
  }

  return (
    <>
      <ol className="timeline" data-testid="timeline">
        {entries.map((entry) => {
          const Icon = ICONS[entry.kind];
          if (entry.auto) {
            return (
              <li key={entry.id} className="entry entry-auto" data-entry="auto" data-testid="timeline-entry">
                <Icon size={14} aria-hidden className="entry-icon" />
                <div className="entry-body">
                  <span className="entry-text">{entry.description}</span>
                  {showAbout && <About entry={entry} />}
                </div>
                <time className="entry-when" dateTime={entry.occurred_at}>
                  {relativeDateTime(entry.occurred_at)}
                </time>
              </li>
            );
          }
          return (
            <li key={entry.id} className="entry" data-entry="logged" data-testid="timeline-entry">
              <Icon size={16} aria-hidden className="entry-icon" />
              <div className="entry-body">
                <div className="entry-text">{entry.description}</div>
                {showAbout && <About entry={entry} />}
                {entry.follow_up_date && (
                  <label className={entry.done ? "follow-up follow-up-done" : "follow-up"}>
                    <Checkbox.Root
                      className="checkbox"
                      checked={entry.done}
                      onCheckedChange={(checked) => toggleDone(entry, checked === true)}
                      aria-label={entry.done ? "Mark not done" : "Mark done"}
                    >
                      <Checkbox.Indicator>
                        <Check size={12} aria-hidden />
                      </Checkbox.Indicator>
                    </Checkbox.Root>
                    Follow up <span className="mono">{date(entry.follow_up_date)}</span>
                    {entry.done && <span className="muted"> · done</span>}
                  </label>
                )}
              </div>
              <div className="entry-side">
                <time className="entry-when" dateTime={entry.occurred_at}>
                  {relativeDateTime(entry.occurred_at)}
                </time>
                <div className="row-actions">
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="Edit activity"
                    onClick={() => setEditing(entry)}
                  >
                    <Pencil size={14} aria-hidden />
                  </button>
                  <button
                    type="button"
                    className="icon-btn danger"
                    aria-label="Delete activity"
                    onClick={() => setDeleting(entry)}
                  >
                    <Trash2 size={14} aria-hidden />
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)} title="Edit activity">
        {editing && (
          <LogActivityForm
            editing={editing}
            onSubmit={async (body) => {
              await onEdit(editing.id, body);
              toast("Activity saved");
            }}
            onDone={() => setEditing(null)}
          />
        )}
      </Dialog>

      <Dialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete activity"
        width={440}
      >
        <p className="confirm-lead">Delete this activity? This can't be undone.</p>
        {deleting && <p className="muted">{deleting.description}</p>}
        <div className="dialog-actions">
          <button type="button" className="btn btn-secondary" onClick={() => setDeleting(null)}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger" onClick={confirmDelete} disabled={busy}>
            Delete activity
          </button>
        </div>
      </Dialog>
    </>
  );
}
