import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Pencil, Trash2 } from "lucide-react";
import { money, percent } from "../../lib/format";
import { isOpen } from "../../lib/stages";
import { FlagBadge, StageBadge } from "../../components/Badge";
import { ConfirmDeleteDialog } from "../../components/ConfirmDeleteDialog";
import { toast } from "../../components/Toasts";
import { ActivityPanel } from "../activities/ActivityPanel";
import { Figure } from "../organizations/OrganizationPage";
import { CloseDate, DealFlags } from "./DealsPage";
import { DealForm } from "./DealForm";
import { describeDealImpact, useDeal, useDealChanges, type DealImpact } from "./api";
import { LoadError } from "../../components/LoadError";

export function DealPage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const deal = useDeal(id);
  const { remove } = useDealChanges();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (deal.isError) return <LoadError error={deal.error} />;
  if (!deal.data) return <p className="muted">Loading…</p>;
  const d = deal.data;

  return (
    <>
      <div className="record-head">
        <div className="record-title">
          <div className="record-kind">Deal</div>
          <h1 className="page-title">{d.name}</h1>
          <div className="record-facts">
            <StageBadge stage={d.stage} />
            <DealFlags deal={d} />
            {d.organization_id !== null && (
              <Link to={`/organizations/${d.organization_id}`}>{d.organization_name}</Link>
            )}
          </div>
        </div>
        <div className="actions">
          <button type="button" className="btn btn-secondary" onClick={() => setEditing(true)}>
            <Pencil size={15} aria-hidden />
            Edit
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => setDeleting(true)}>
            <Trash2 size={15} aria-hidden />
            Delete
          </button>
        </div>
      </div>

      <div className="record-grid">
        <div className="record-left">
          <section className="panel figures" aria-label="Figures">
            <Figure label="Value" value={money(d.value)} testId="figure-value" />
            <Figure label="Probability" value={percent(d.probability)} testId="figure-probability" />
            <Figure label="Expected" value={isOpen(d.stage) ? money(d.expected) : "Closed"} testId="figure-expected" />
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2>Details</h2>
            </div>
            <dl className="details">
              <dt>Stage</dt>
              <dd>
                <StageBadge stage={d.stage} />
              </dd>
              <dt>Close date</dt>
              <dd data-testid="deal-close-date">
                <CloseDate deal={d} />
              </dd>
              <dt>Organization</dt>
              <dd>
                {d.organization_id !== null ? (
                  <Link to={`/organizations/${d.organization_id}`}>{d.organization_name}</Link>
                ) : (
                  <FlagBadge>Needs organization</FlagBadge>
                )}
              </dd>
              <dt>Main contact</dt>
              <dd data-testid="deal-contact">
                {d.main_contact_id !== null ? (
                  <Link to={`/contacts/${d.main_contact_id}`}>{d.main_contact_name}</Link>
                ) : (
                  <FlagBadge>Needs contact</FlagBadge>
                )}
              </dd>
            </dl>
          </section>
        </div>

        <ActivityPanel owner={{ kind: "deals", id }} target={{ deal_id: id }} />
      </div>

      <DealForm open={editing} onOpenChange={setEditing} deal={d} />
      {deleting && (
        <ConfirmDeleteDialog<DealImpact>
          open
          onOpenChange={setDeleting}
          title="Delete deal"
          name={d.name}
          impactPath={`/api/deals/${id}/delete-impact`}
          describe={describeDealImpact}
          onConfirm={async () => {
            await remove.mutateAsync(id);
            toast("Deal deleted");
            navigate("/deals");
          }}
        />
      )}
    </>
  );
}
