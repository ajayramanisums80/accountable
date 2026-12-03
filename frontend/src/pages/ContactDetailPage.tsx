import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { api } from "../api";
import { ActivityTimeline } from "../components/ActivityTimeline";
import { ActivityModal, ContactModal } from "../components/FormModals";
import { Layout } from "../components/Layout";
import {
  ConfirmDeleteModal,
  ContactStatusBadge,
  EmptyState,
  StageBadge,
} from "../components/ui";
import type { Activity, ContactDetail, Organization } from "../types";
import { formatCurrency } from "../utils";

export function ContactDetailPage() {
  const { id } = useParams();
  const contactId = Number(id);
  const navigate = useNavigate();

  const [detail, setDetail] = useState<ContactDetail | null>(null);
  const [allOrgs, setAllOrgs] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingContact, setEditingContact] = useState(false);
  const [deletingContact, setDeletingContact] = useState(false);
  const [loggingActivity, setLoggingActivity] = useState(false);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [deletingActivity, setDeletingActivity] = useState<Activity | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [contactDetail, orgs] = await Promise.all([
        api.contacts.get(contactId),
        api.organizations.list(),
      ]);
      setDetail(contactDetail);
      setAllOrgs(orgs);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load contact.");
    } finally {
      setLoading(false);
    }
  }, [contactId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !detail) {
    return (
      <Layout>
        <div className="card">Loading contact...</div>
      </Layout>
    );
  }

  if (!detail) {
    return (
      <Layout>
        <div className="error-banner">{error || "Contact not found."}</div>
        <Link to="/contacts" className="btn btn-secondary">
          Back to contacts
        </Link>
      </Layout>
    );
  }

  const { contact, organization, deals, timeline } = detail;

  return (
    <Layout>
      <div className="page-head">
        <div>
          <div style={{ marginBottom: 6 }}>
            <Link to="/contacts" className="inline-link">
              Contacts
            </Link>
            {" / "}
            <span>{contact.name}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <h1 className="page-title">{contact.name}</h1>
            <ContactStatusBadge status={contact.status} />
          </div>
          {contact.job_title ? <p className="page-subtitle">{contact.job_title}</p> : null}
        </div>
        <div className="row-actions">
          <button type="button" className="btn btn-secondary" onClick={() => setEditingContact(true)}>
            Edit
          </button>
          <button type="button" className="btn btn-danger" onClick={() => setDeletingContact(true)}>
            Delete
          </button>
        </div>
      </div>

      {error ? <div className="error-banner">{error}</div> : null}

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="meta-grid" style={{ marginTop: 0 }}>
          <div className="meta-tile">
            <div className="meta-label">Email</div>
            <div className="meta-val">{contact.email}</div>
          </div>
          <div className="meta-tile">
            <div className="meta-label">Phone</div>
            <div className="meta-val mono">{contact.phone || "—"}</div>
          </div>
          <div className="meta-tile">
            <div className="meta-label">Organization</div>
            <div className="meta-val">
              {organization ? (
                <Link to={`/organizations/${organization.id}`} className="inline-link">
                  {organization.name}
                </Link>
              ) : (
                <span style={{ color: "var(--ink-subtle)" }}>Unassigned</span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="detail-grid">
        <section className="card">
          <div className="section-head">
            <h2 className="section-title">Linked deals</h2>
          </div>
          {deals.length === 0 ? (
            <EmptyState
              title="No linked deals"
              description="Deals with this contact as main contact appear here."
            />
          ) : (
            <div className="fu-list">
              {deals.map((d) => (
                <div key={d.id} className={`fu-row${d.is_overdue ? " overdue" : ""}`}>
                  <div>
                    <Link to={`/deals/${d.id}`} className="entity-link">
                      {d.name}
                    </Link>
                    <div className="fu-meta mono">
                      Close {d.close_date} · {d.probability}%
                    </div>
                  </div>
                  <div className="row-actions" style={{ alignItems: "center" }}>
                    {d.is_overdue ? <span className="pill pill-alert">Overdue</span> : null}
                    <StageBadge stage={d.stage} />
                    <span className="mono" style={{ fontWeight: 600 }}>
                      {formatCurrency(d.value)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card">
          <div className="section-head">
            <h2 className="section-title">Activity timeline</h2>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setLoggingActivity(true)}
            >
              Log activity
            </button>
          </div>
          <ActivityTimeline
            activities={timeline}
            onToggleFollowUp={async (act) => {
              await api.activities.update(act.id, { follow_up_done: !act.follow_up_done });
              await load();
            }}
            onEdit={(act) => setEditingActivity(act)}
            onDelete={(act) => setDeletingActivity(act)}
            emptyAction={
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => setLoggingActivity(true)}
              >
                Log activity
              </button>
            }
          />
        </section>
      </div>

      {editingContact ? (
        <ContactModal
          initial={contact}
          organizations={allOrgs}
          onClose={() => setEditingContact(false)}
          onSave={async (input) => {
            await api.contacts.update(contactId, input);
            await load();
          }}
        />
      ) : null}

      {deletingContact ? (
        <ConfirmDeleteModal
          title={`Delete ${contact.name}`}
          message={`Deleting this contact will permanently delete ${timeline.length} activity/activities and unlink them from ${deals.length} deal(s).`}
          busy={busy}
          onCancel={() => setDeletingContact(false)}
          onConfirm={async () => {
            setBusy(true);
            try {
              await api.contacts.remove(contactId);
              navigate("/contacts");
            } finally {
              setBusy(false);
            }
          }}
        />
      ) : null}

      {loggingActivity ? (
        <ActivityModal
          contactId={contactId}
          onClose={() => setLoggingActivity(false)}
          onSave={async (input) => {
            await api.activities.create(input);
            await load();
          }}
        />
      ) : null}

      {editingActivity ? (
        <ActivityModal
          initial={editingActivity}
          onClose={() => setEditingActivity(null)}
          onSave={async (input) => {
            await api.activities.update(editingActivity.id, input);
            await load();
          }}
        />
      ) : null}

      {deletingActivity ? (
        <ConfirmDeleteModal
          title="Delete activity"
          message="Deleting this activity will remove it permanently."
          busy={busy}
          onCancel={() => setDeletingActivity(null)}
          onConfirm={async () => {
            setBusy(true);
            try {
              await api.activities.remove(deletingActivity.id);
              setDeletingActivity(null);
              await load();
            } finally {
              setBusy(false);
            }
          }}
        />
      ) : null}
    </Layout>
  );
}
