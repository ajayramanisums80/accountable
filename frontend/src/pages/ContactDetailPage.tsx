import { useCallback, useEffect, useRef, useState } from "react";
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
import { formatCurrency, isAbortError, parsePositiveId } from "../utils";

export function ContactDetailPage() {
  const { id } = useParams();
  return <ContactDetailContent key={id ?? ""} id={id} />;
}

function ContactDetailContent({ id }: { id: string | undefined }) {
  const contactId = parsePositiveId(id);
  const navigate = useNavigate();

  const [detail, setDetail] = useState<ContactDetail | null>(null);
  const [allOrgs, setAllOrgs] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(contactId !== null);
  const [error, setError] = useState<string | null>(null);

  const [editingContact, setEditingContact] = useState(false);
  const [deletingContact, setDeletingContact] = useState(false);
  const [loggingActivity, setLoggingActivity] = useState(false);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [deletingActivity, setDeletingActivity] = useState<Activity | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const loadSeqRef = useRef(0);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      const seq = ++loadSeqRef.current;
      if (contactId === null) {
        setDetail(null);
        setError(null);
        setLoading(false);
        return;
      }
      try {
        const [contactDetail, orgs] = await Promise.all([
          api.contacts.get(contactId, signal),
          api.organizations.list(undefined, signal),
        ]);
        if (loadSeqRef.current !== seq) return;
        setDetail(contactDetail);
        setAllOrgs(orgs);
        setError(null);
        setLoading(false);
      } catch (err) {
        if (isAbortError(err) || loadSeqRef.current !== seq) return;
        setError(
          err instanceof Error ? err.message : "Could not load contact.",
        );
        setLoading(false);
      }
    },
    [contactId],
  );

  useEffect(() => {
    if (contactId === null) return;
    let active = true;
    const controller = new AbortController();
    const seq = ++loadSeqRef.current;
    void Promise.all([
      api.contacts.get(contactId, controller.signal),
      api.organizations.list(undefined, controller.signal),
    ])
      .then(([contactDetail, orgs]) => {
        if (!active || loadSeqRef.current !== seq) return;
        setDetail(contactDetail);
        setAllOrgs(orgs);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active || isAbortError(err) || loadSeqRef.current !== seq) return;
        setError(
          err instanceof Error ? err.message : "Could not load contact.",
        );
        setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [contactId]);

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

  async function handleToggleFollowUp(act: Activity) {
    try {
      setError(null);
      await api.activities.update(act.id, {
        follow_up_done: !act.follow_up_done,
      });
      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update follow-up.",
      );
    }
  }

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
          {contact.job_title ? (
            <p className="page-subtitle">{contact.job_title}</p>
          ) : null}
        </div>
        <div className="row-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setEditingContact(true)}
          >
            Edit
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => {
              setDeleteError(null);
              setDeletingContact(true);
            }}
          >
            Delete
          </button>
        </div>
      </div>

      {error ? <div className="error-banner">{error}</div> : null}

      <ContactSummaryCard contact={contact} organization={organization} />

      <div className="detail-grid">
        <ContactLinkedDealsCard deals={deals} />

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
            onToggleFollowUp={handleToggleFollowUp}
            onEdit={(act) => setEditingActivity(act)}
            onDelete={(act) => {
              setDeleteError(null);
              setDeletingActivity(act);
            }}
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

      <ContactDetailModals
        contactId={contactId}
        detail={detail}
        allOrgs={allOrgs}
        editingContact={editingContact}
        deletingContact={deletingContact}
        loggingActivity={loggingActivity}
        editingActivity={editingActivity}
        deletingActivity={deletingActivity}
        busy={busy}
        deleteError={deleteError}
        setEditingContact={setEditingContact}
        setDeletingContact={setDeletingContact}
        setLoggingActivity={setLoggingActivity}
        setEditingActivity={setEditingActivity}
        setDeletingActivity={setDeletingActivity}
        setBusy={setBusy}
        setDeleteError={setDeleteError}
        onReload={() => load()}
        onDeleted={() => navigate("/contacts")}
      />
    </Layout>
  );
}

function ContactSummaryCard({
  contact,
  organization,
}: {
  contact: ContactDetail["contact"];
  organization: ContactDetail["organization"];
}) {
  return (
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
              <Link
                to={`/organizations/${organization.id}`}
                className="inline-link"
              >
                {organization.name}
              </Link>
            ) : (
              <span style={{ color: "var(--ink-subtle)" }}>Unassigned</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ContactLinkedDealsCard({ deals }: { deals: ContactDetail["deals"] }) {
  return (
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
            <div
              key={d.id}
              className={`fu-row${d.is_overdue ? " overdue" : ""}`}
            >
              <div>
                <Link to={`/deals/${d.id}`} className="entity-link">
                  {d.name}
                </Link>
                <div className="fu-meta mono">
                  Close {d.close_date} · {d.probability}%
                </div>
              </div>
              <div className="row-actions" style={{ alignItems: "center" }}>
                {d.is_overdue ? (
                  <span className="pill pill-alert">Overdue</span>
                ) : null}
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
  );
}

function ContactDetailModals({
  contactId,
  detail,
  allOrgs,
  editingContact,
  deletingContact,
  loggingActivity,
  editingActivity,
  deletingActivity,
  busy,
  deleteError,
  setEditingContact,
  setDeletingContact,
  setLoggingActivity,
  setEditingActivity,
  setDeletingActivity,
  setBusy,
  setDeleteError,
  onReload,
  onDeleted,
}: {
  contactId: number | null;
  detail: ContactDetail;
  allOrgs: Organization[];
  editingContact: boolean;
  deletingContact: boolean;
  loggingActivity: boolean;
  editingActivity: Activity | null;
  deletingActivity: Activity | null;
  busy: boolean;
  deleteError: string | null;
  setEditingContact: (v: boolean) => void;
  setDeletingContact: (v: boolean) => void;
  setLoggingActivity: (v: boolean) => void;
  setEditingActivity: (v: Activity | null) => void;
  setDeletingActivity: (v: Activity | null) => void;
  setBusy: (v: boolean) => void;
  setDeleteError: (v: string | null) => void;
  onReload: () => Promise<void>;
  onDeleted: () => void;
}) {
  const { contact, deals, timeline } = detail;

  async function confirmDeleteContact() {
    if (contactId === null) return;
    setBusy(true);
    setDeleteError(null);
    try {
      await api.contacts.remove(contactId);
      onDeleted();
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Could not delete contact.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function confirmDeleteActivity() {
    if (!deletingActivity) return;
    setBusy(true);
    setDeleteError(null);
    try {
      await api.activities.remove(deletingActivity.id);
      setDeletingActivity(null);
      await onReload();
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Could not delete activity.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {editingContact && contactId !== null ? (
        <ContactModal
          initial={contact}
          organizations={allOrgs}
          onClose={() => setEditingContact(false)}
          onSave={async (input) => {
            await api.contacts.update(contactId, input);
            await onReload();
          }}
        />
      ) : null}

      {deletingContact && contactId !== null ? (
        <ConfirmDeleteModal
          title={`Delete ${contact.name}`}
          message={`Deleting this contact will permanently delete ${timeline.length} activity/activities and unlink them from ${deals.length} deal(s).`}
          busy={busy}
          error={deleteError}
          onCancel={() => {
            setDeleteError(null);
            setDeletingContact(false);
          }}
          onConfirm={confirmDeleteContact}
        />
      ) : null}

      {loggingActivity && contactId !== null ? (
        <ActivityModal
          contactId={contactId}
          onClose={() => setLoggingActivity(false)}
          onSave={async (input) => {
            await api.activities.create(input);
            await onReload();
          }}
        />
      ) : null}

      {editingActivity ? (
        <ActivityModal
          initial={editingActivity}
          onClose={() => setEditingActivity(null)}
          onSave={async (input) => {
            await api.activities.update(editingActivity.id, input);
            await onReload();
          }}
        />
      ) : null}

      {deletingActivity ? (
        <ConfirmDeleteModal
          title="Delete activity"
          message="Deleting this activity will remove it permanently."
          busy={busy}
          error={deleteError}
          onCancel={() => {
            setDeleteError(null);
            setDeletingActivity(null);
          }}
          onConfirm={confirmDeleteActivity}
        />
      ) : null}
    </>
  );
}
