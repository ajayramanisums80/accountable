import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { date, money } from "../../lib/format";
import { StageBadge, StatusBadge } from "../../components/Badge";
import { ConfirmDeleteDialog } from "../../components/ConfirmDeleteDialog";
import { EmptyState } from "../../components/EmptyState";
import { toast } from "../../components/Toasts";
import { ActivityPanel } from "../activities/ActivityPanel";
import type { AboutOption } from "../activities/LogActivityForm";
import { ContactForm } from "../contacts/ContactForm";
import { DealForm } from "../deals/DealForm";
import { OrganizationForm } from "./OrganizationForm";
import { WebsiteLink } from "./OrganizationsPage";
import { describeOrganizationImpact, useOrganization, useOrganizationChanges, type OrganizationImpact } from "./api";
import { LoadError } from "../../components/LoadError";

export function OrganizationPage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const organization = useOrganization(id);
  const { remove } = useOrganizationChanges();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [addingContact, setAddingContact] = useState(false);
  const [addingDeal, setAddingDeal] = useState(false);

  const about = useMemo<AboutOption[]>(() => {
    const data = organization.data;
    if (!data) return [];
    return [
      ...data.contacts.map((c) => ({ value: `contact:${c.id}`, label: c.name, group: "Contacts" as const })),
      ...data.deals.map((d) => ({ value: `deal:${d.id}`, label: d.name, group: "Deals" as const })),
    ];
  }, [organization.data]);

  if (organization.isError) return <LoadError error={organization.error} />;
  if (!organization.data) return <p className="muted">Loading…</p>;
  const org = organization.data;

  return (
    <>
      <div className="record-head">
        <div className="record-title">
          <div className="record-kind">Organization</div>
          <h1 className="page-title">{org.name}</h1>
          <div className="record-facts">
            {org.industry && <span>{org.industry}</span>}
            {org.website && <WebsiteLink website={org.website} />}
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
            <Figure label="Contacts" value={String(org.figures.contact_count)} testId="figure-contacts" />
            <Figure label="Open deals" value={String(org.figures.open_deal_count)} testId="figure-open-deals" />
            <Figure label="Open pipeline" value={money(org.figures.open_pipeline)} testId="figure-open-pipeline" />
            <Figure label="Revenue won" value={money(org.figures.revenue_won)} testId="figure-revenue-won" />
          </section>

          <section className="panel">
            <div className="panel-head">
              <h2>Details</h2>
            </div>
            <dl className="details">
              <dt>Industry</dt>
              <dd>{org.industry ?? <span className="muted">Not set</span>}</dd>
              <dt>Website</dt>
              <dd>{org.website ? <WebsiteLink website={org.website} /> : <span className="muted">Not set</span>}</dd>
              <dt>Notes</dt>
              <dd className="notes">{org.notes ?? <span className="muted">No notes</span>}</dd>
            </dl>
          </section>

          <section className="panel" aria-label="Contacts">
            <div className="panel-head">
              <h2>Contacts</h2>
              <button type="button" className="btn btn-secondary btn-small" onClick={() => setAddingContact(true)}>
                <Plus size={15} aria-hidden />
                Add contact
              </button>
            </div>
            {org.contacts.length === 0 ? (
              <EmptyState>No contacts yet</EmptyState>
            ) : (
              <ul className="linked-list" data-testid="org-contacts">
                {org.contacts.map((c) => (
                  <li key={c.id}>
                    <Link to={`/contacts/${c.id}`} className="linked-row">
                      <span>
                        <span className="cell-name">{c.name}</span>
                        {c.job_title && <span className="cell-sub"> · {c.job_title}</span>}
                      </span>
                      <StatusBadge status={c.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="panel" aria-label="Deals">
            <div className="panel-head">
              <h2>Deals</h2>
              <button type="button" className="btn btn-secondary btn-small" onClick={() => setAddingDeal(true)}>
                <Plus size={15} aria-hidden />
                Add deal
              </button>
            </div>
            {org.deals.length === 0 ? (
              <EmptyState>No deals yet</EmptyState>
            ) : (
              <ul className="linked-list" data-testid="org-deals">
                {org.deals.map((d) => (
                  <li key={d.id}>
                    <Link to={`/deals/${d.id}`} className="linked-row">
                      <span>
                        <span className="cell-name">{d.name}</span>
                        <span className="cell-sub mono"> · {date(d.close_date)}</span>
                      </span>
                      <span className="linked-side">
                        <span className="mono">{money(d.value)}</span>
                        <StageBadge stage={d.stage} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <ActivityPanel owner={{ kind: "organizations", id }} about={about} />
      </div>

      <OrganizationForm open={editing} onOpenChange={setEditing} organization={org} />
      <ContactForm open={addingContact} onOpenChange={setAddingContact} organizationId={id} />
      <DealForm open={addingDeal} onOpenChange={setAddingDeal} initial={{ organizationId: id }} />
      {deleting && (
        <ConfirmDeleteDialog<OrganizationImpact>
          open
          onOpenChange={setDeleting}
          title="Delete organization"
          name={org.name}
          impactPath={`/api/organizations/${id}/delete-impact`}
          describe={describeOrganizationImpact}
          onConfirm={async () => {
            await remove.mutateAsync(id);
            toast("Organization deleted");
            navigate("/organizations");
          }}
        />
      )}
    </>
  );
}

export function Figure({ label, value, testId }: { label: string; value: string; testId?: string }) {
  return (
    <div className="figure">
      <div className="figure-label">{label}</div>
      <div className="figure-value mono" data-testid={testId}>
        {value}
      </div>
    </div>
  );
}
