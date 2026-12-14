import { LoadError } from "../../components/LoadError";
import { toast } from "../../components/Toasts";
import { LogActivityForm, type AboutOption } from "./LogActivityForm";
import { Timeline } from "./Timeline";
import { useActivityChanges, useTimeline, type TimelineOwner } from "./api";

// The right-hand column of a record page: "Log activity" at the top, then the timeline.
type Props = {
  owner: TimelineOwner;
  target?: { contact_id?: number; deal_id?: number };
  about?: AboutOption[];
};

export function ActivityPanel({ owner, target, about }: Props) {
  const timeline = useTimeline(owner);
  const changes = useActivityChanges();

  return (
    <section className="panel activity-panel" aria-label="Timeline">
      <div className="panel-head">
        <h2>Timeline</h2>
      </div>
      <LogActivityForm
        target={target}
        about={about}
        onSubmit={async (body) => {
          await changes.log.mutateAsync(body);
          toast("Activity logged");
        }}
      />
      <div className="timeline-wrap">
        {timeline.isError ? (
          <LoadError error={timeline.error} />
        ) : timeline.data ? (
          <Timeline
            entries={timeline.data}
            showAbout={owner.kind === "organizations"}
            onEdit={(id, body) => changes.edit.mutateAsync({ id, body })}
            onDelete={(id) => changes.remove.mutateAsync(id)}
            onSetDone={(id, done) => changes.setDone.mutateAsync({ id, done })}
          />
        ) : (
          <p className="muted">Loading…</p>
        )}
      </div>
    </section>
  );
}
