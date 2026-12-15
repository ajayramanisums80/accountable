import { Dialog } from "../../components/Dialog";
import { StageBadge } from "../../components/Badge";
import { money } from "../../lib/format";
import type { MoveDeal } from "./api";

// Shown when saving a contact who is the main contact on open deals at the
// organization they're leaving. Confirming clears them from those deals.
type Props = {
  open: boolean;
  message: string;
  deals: MoveDeal[];
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ContactMoveDialog({ open, message, deals, busy, onConfirm, onCancel }: Props) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onCancel()} title="Move to another organization" width={480}>
      <p className="confirm-lead">{message}</p>
      <p className="muted">
        Moving them clears them as main contact on these deals, which will then need a new contact:
      </p>
      <ul className="move-deals" data-testid="move-deals">
        {deals.map((deal) => (
          <li key={deal.id}>
            <span className="cell-name">{deal.name}</span>
            <StageBadge stage={deal.stage} />
            <span className="mono">{money(deal.value)}</span>
          </li>
        ))}
      </ul>
      <div className="dialog-actions">
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="btn" onClick={onConfirm} disabled={busy}>
          Move and clear
        </button>
      </div>
    </Dialog>
  );
}
