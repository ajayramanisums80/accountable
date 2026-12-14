import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Pencil, Trash2 } from "lucide-react";
import { date, money } from "../../lib/format";
import { FlagBadge, StageBadge, StatusBadge } from "../../components/Badge";
import { ConfirmDeleteDialog } from "../../components/ConfirmDeleteDialog";
import { EmptyState } from "../../components/EmptyState";
import { toast } from "../../components/Toasts";
import { ActivityPanel } from "../activities/ActivityPanel";
import { ContactForm } from "./ContactForm";
import { describeContactImpact, useContact, useContactChanges, type ContactImpact } from "./api";
import { LoadError } from "../../components/LoadError";

export function ContactPage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const contact = useContact(id);
  const { remove } = useContactChanges();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (contact.isError) return <LoadError error={contact.error} />;
  if (!contact.data) return <p className="muted">Loading…</p>;
  const c = contact.data;

  return (
    <>
      <div className="record-head">
        <div className="record-title">
          <div className="record-kind">Contact</div>
          <h1 className="page-title">{c.name}</h1>
          <div className="record-facts">
            <StatusBadge status={c.status} />
            {c.organization_id === null && <FlagBadge>Needs organization</FlagBadge>}
            {c.job_title && <span>{c.job_title}</span>}
            {c.organization_id !== null && (
              <Link to={`/organizations/${c.organization_id}`}>{c.organization_name}</Link>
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
          <section className="panel">
            <div className="panel-head">
              <h2>Details</h2>
            </div>
            <dl className="details">
              <dt>Email</dt>
              <dd>
                <a href={`mailto:${c.email}`}>{c.email}</a>
              </dd>
              <dt>Phone</dt>
              <dd className="mono">{c.phone ?? <span className="muted">Not set</span>}</dd>
              <dt>Job title</dt>
              <dd>{c.job_title ?? <span className="muted">Not set</span>}</dd>
              <dt>Organization</dt>
              <dd data-testid="contact-organization">
                {c.organization_id !== null ? (
                  <Link to={`/organizations/${c.organization_id}`}>{c.organization_name}</Link>
                ) : (
                  <FlagBadge>Needs organization</FlagBadge>
                )}
              </dd>
              <dt>Status</dt>
              <dd>
                <StatusBadge status={c.status} />
              </dd>
            </dl>
          </section>

          <section className="panel" aria-label="Deals">
            <div className="panel-head">
              <h2>Deals they're main contact on</h2>
            </div>
            {c.deals.length === 0 ? (
              <EmptyState>No deals yet</EmptyState>
            ) : (
              <ul className="linked-list" data-testid="contact-deals">
                {c.deals.map((d) => (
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

        <ActivityPanel owner={{ kind: "contacts", id }} target={{ contact_id: id }} />
      </div>

      <ContactForm open={editing} onOpenChange={setEditing} contact={c} />
      {deleting && (
        <ConfirmDeleteDialog<ContactImpact>
          open
          onOpenChange={setDeleting}
          title="Delete contact"
          name={c.name}
          impactPath={`/api/contacts/${id}/delete-impact`}
          describe={describeContactImpact}
          onConfirm={async () => {
            await remove.mutateAsync(id);
            toast("Contact deleted");
            navigate("/contacts");
          }}
        />
      )}
    </>
  );
}
