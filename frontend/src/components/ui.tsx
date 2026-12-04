import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";

import type { ActivityKind, ContactStatus, DealStage } from "../types";
import {
  CONTACT_STATUS_META,
  STAGE_META,
  formatShortDate,
  todayLocalISO,
} from "../utils";

export function StageBadge({ stage }: { stage: DealStage }) {
  const meta = STAGE_META[stage];
  return <span className={`pill ${meta.pillClass}`}>{stage}</span>;
}

export function ContactStatusBadge({ status }: { status: ContactStatus }) {
  const meta = CONTACT_STATUS_META[status];
  return <span className={`pill ${meta.pillClass}`}>{meta.label}</span>;
}

const ACTIVITY_LABELS: Record<
  ActivityKind,
  { label: string; pillClass: string }
> = {
  call: { label: "Call", pillClass: "pill-cerulean" },
  email: { label: "Email", pillClass: "pill-marigold" },
  note: { label: "Note", pillClass: "pill-sea" },
  stage_change: { label: "Stage change", pillClass: "pill-neutral" },
};

export function ActivityKindBadge({ kind }: { kind: ActivityKind }) {
  const meta = ACTIVITY_LABELS[kind];
  return <span className={`pill ${meta.pillClass}`}>{meta.label}</span>;
}

export function FollowUpBadge({
  followUpDate,
  followUpDone,
  isOverdue,
}: {
  followUpDate: string;
  followUpDone: boolean;
  isOverdue?: boolean;
}) {
  if (followUpDone) {
    return (
      <span className="pill pill-sea mono">
        Done ({formatShortDate(followUpDate)})
      </span>
    );
  }
  const today = todayLocalISO();
  if (isOverdue || followUpDate < today) {
    return (
      <span className="pill pill-alert mono">
        Overdue ({formatShortDate(followUpDate)})
      </span>
    );
  }
  if (followUpDate === today) {
    return <span className="pill pill-cerulean mono">Due today</span>;
  }
  return (
    <span className="pill pill-neutral mono">
      Due {formatShortDate(followUpDate)}
    </span>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state" role="status">
      <div className="empty-title">{title}</div>
      <div className="empty-desc">{description}</div>
      {action ? <div style={{ marginTop: 6 }}>{action}</div> : null}
    </div>
  );
}

export function Modal({
  title,
  onClose,
  disableClose = false,
  children,
}: {
  title: string;
  onClose: () => void;
  disableClose?: boolean;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !disableClose) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, disableClose]);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        type="button"
        className="modal-backdrop-dismiss"
        aria-label="Close modal"
        tabIndex={-1}
        disabled={disableClose}
        onClick={() => {
          if (!disableClose) onClose();
        }}
      />
      <div className="modal-card">
        <div className="modal-head">
          <h2 className="modal-title">{title}</h2>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            aria-label="Close modal"
            disabled={disableClose}
            onClick={() => {
              if (!disableClose) onClose();
            }}
          >
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ConfirmDeleteModal({
  title,
  message,
  busy,
  error,
  onCancel,
  onConfirm,
}: {
  title: string;
  message: string;
  busy?: boolean;
  error?: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal title={title} onClose={onCancel} disableClose={Boolean(busy)}>
      <p
        style={{ margin: "0 0 12px", color: "var(--ink-muted)", fontSize: 14 }}
      >
        {message}
      </p>
      {error ? <div className="form-error">{error}</div> : null}
      <div className="modal-actions">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onCancel}
          disabled={busy}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-danger"
          onClick={onConfirm}
          disabled={busy}
        >
          {busy ? "Deleting..." : "Delete"}
        </button>
      </div>
    </Modal>
  );
}
