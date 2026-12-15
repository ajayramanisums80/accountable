import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, errorMessage } from "../lib/api";
import { Dialog } from "./Dialog";

// Asks before deleting, and says what will happen, with the counts from the
// feature's delete-impact route.
type Props<Impact> = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  name: string;
  impactPath: string;
  describe: (impact: Impact) => string[];
  onConfirm: () => Promise<void>;
};

export function ConfirmDeleteDialog<Impact>({
  open,
  onOpenChange,
  title,
  name,
  impactPath,
  describe,
  onConfirm,
}: Props<Impact>) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const impact = useQuery({
    queryKey: ["delete-impact", impactPath],
    queryFn: () => api<Impact>(impactPath),
    enabled: open,
    staleTime: 0,
    gcTime: 0,
  });

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
      onOpenChange(false);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setError(null);
        onOpenChange(next);
      }}
      title={title}
      width={460}
    >
      <p className="confirm-lead">
        Delete <strong>{name}</strong>? This can't be undone.
      </p>
      {impact.data && (
        <ul className="impact" data-testid="delete-impact">
          {describe(impact.data).map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
      {impact.isLoading && <p className="muted">Checking what this affects…</p>}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="dialog-actions">
        <button type="button" className="btn btn-secondary" onClick={() => onOpenChange(false)}>
          Cancel
        </button>
        <button type="button" className="btn btn-danger" onClick={confirm} disabled={busy || !impact.data}>
          {title}
        </button>
      </div>
    </Dialog>
  );
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}
