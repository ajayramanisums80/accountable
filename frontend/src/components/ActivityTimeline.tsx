import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import type { Activity } from "../types";
import { formatTimestamp } from "../utils";
import { ActivityKindBadge, EmptyState, FollowUpBadge } from "./ui";

interface ActivityTimelineProps {
  activities: Activity[];
  showSourceChip?: boolean;
  onToggleFollowUp?: (activity: Activity) => void;
  onEdit?: (activity: Activity) => void;
  onDelete?: (activity: Activity) => void;
  emptyAction?: ReactNode;
}

export function ActivityTimeline({
  activities,
  showSourceChip = false,
  onToggleFollowUp,
  onEdit,
  onDelete,
  emptyAction,
}: ActivityTimelineProps) {
  if (activities.length === 0) {
    return (
      <EmptyState
        title="No activity logged yet"
        description="Log a call, email, or note to build the timeline."
        action={emptyAction}
      />
    );
  }

  return (
    <div className="timeline-list">
      {activities.map((activity) => {
        const isOverdueOpen = Boolean(
          activity.follow_up_date &&
          !activity.follow_up_done &&
          activity.is_follow_up_overdue,
        );
        const itemClass = [
          "timeline-item",
          activity.is_system ? "system" : "",
          isOverdueOpen ? "overdue" : "",
        ]
          .filter(Boolean)
          .join(" ");

        return (
          <article key={activity.id} className={itemClass}>
            <div className="timeline-top">
              <div className="timeline-badges">
                <ActivityKindBadge kind={activity.kind} />
                {showSourceChip && activity.source_label ? (
                  activity.deal_id ? (
                    <Link
                      to={`/deals/${activity.deal_id}`}
                      className="pill pill-neutral"
                    >
                      {activity.source_label}
                    </Link>
                  ) : activity.contact_id ? (
                    <Link
                      to={`/contacts/${activity.contact_id}`}
                      className="pill pill-neutral"
                    >
                      {activity.source_label}
                    </Link>
                  ) : (
                    <span className="pill pill-neutral">
                      {activity.source_label}
                    </span>
                  )
                ) : null}
                {activity.follow_up_date ? (
                  <FollowUpBadge
                    followUpDate={activity.follow_up_date}
                    followUpDone={activity.follow_up_done}
                    isOverdue={activity.is_follow_up_overdue}
                  />
                ) : null}
              </div>

              <span
                className="mono"
                style={{
                  fontSize: 12,
                  color: "var(--ink-muted)",
                  whiteSpace: "nowrap",
                  flexShrink: 0,
                }}
              >
                {formatTimestamp(activity.occurred_at)}
              </span>
            </div>

            <div className="timeline-desc">{activity.description}</div>

            {!activity.is_system ? (
              <div className="timeline-foot">
                <div>
                  {activity.follow_up_date && onToggleFollowUp ? (
                    <label
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={activity.follow_up_done}
                        onChange={() => onToggleFollowUp(activity)}
                      />
                      <span>
                        {activity.follow_up_done
                          ? "Completed"
                          : "Mark follow-up done"}
                      </span>
                    </label>
                  ) : null}
                </div>

                <div className="row-actions">
                  {onEdit ? (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onEdit(activity)}
                    >
                      Edit
                    </button>
                  ) : null}
                  {onDelete ? (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => onDelete(activity)}
                    >
                      Delete
                    </button>
                  ) : null}
                </div>
              </div>
            ) : null}
          </article>
        );
      })}
    </div>
  );
}
