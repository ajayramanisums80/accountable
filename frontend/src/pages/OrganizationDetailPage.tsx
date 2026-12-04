import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { api } from "../api";
import { ActivityTimeline } from "../components/ActivityTimeline";
import {
  ActivityModal,
  ContactModal,
  DealModal,
  OrganizationModal,
} from "../components/FormModals";
import { Layout } from "../components/Layout";
import {
  ConfirmDeleteModal,
  ContactStatusBadge,
  EmptyState,
  StageBadge,
} from "../components/ui";
import type {
  Activity,
  Contact,
  Organization,
  OrganizationDetail,
} from "../types";
import {
  formatCurrency,
  isAbortError,
  isSafeHttpUrl,
  parsePositiveId,
} from "../utils";

export function OrganizationDetailPage() {
  const { id } = useParams();
  return <OrganizationDetailContent key={id ?? ""} id={id} />;
}

function OrganizationDetailContent({ id }: { id: string | undefined }) {
  const orgId = parsePositiveId(id);
  const navigate = useNavigate();

  const [detail, setDetail] = useState<OrganizationDetail | null>(null);
  const [allOrgs, setAllOrgs] = useState<Organization[]>([]);
  const [allContacts, setAllContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(orgId !== null);
  const [error, setError] = useState<string | null>(null);

  const [editingOrg, setEditingOrg] = useState(false);
  const [deletingOrg, setDeletingOrg] = useState(false);
  const [addingContact, setAddingContact] = useState(false);
  const [addingDeal, setAddingDeal] = useState(false);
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
      if (orgId === null) {
        setDetail(null);
        setError(null);
        setLoading(false);
        return;
      }
      try {
        const [orgDetail, orgs, contacts] = await Promise.all([
          api.organizations.get(orgId, signal),
          api.organizations.list(undefined, signal),
          api.contacts.list(undefined, signal),
        ]);
        if (loadSeqRef.current !== seq) return;
        setDetail(orgDetail);
        setAllOrgs(orgs);
        setAllContacts(contacts);
        setError(null);
        setLoading(false);
      } catch (err) {
        if (isAbortError(err) || loadSeqRef.current !== seq) return;
        setError(
          err instanceof Error ? err.message : "Could not load organization.",
        );
        setLoading(false);
      }
    },
    [orgId],
  );

  useEffect(() => {
    if (orgId === null) return;
    let active = true;
    const controller = new AbortController();
    const seq = ++loadSeqRef.current;
    void Promise.all([
      api.organizations.get(orgId, controller.signal),
      api.organizations.list(undefined, controller.signal),
      api.contacts.list(undefined, controller.signal),
    ])
      .then(([orgDetail, orgs, contacts]) => {
        if (!active || loadSeqRef.current !== seq) return;
        setDetail(orgDetail);
        setAllOrgs(orgs);
        setAllContacts(contacts);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active || isAbortError(err) || loadSeqRef.current !== seq) return;
        setError(
          err instanceof Error ? err.message : "Could not load organization.",
        );
        setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [orgId]);

  if (loading && !detail) {
    return (
      <Layout>
        <div className="card">Loading organization...</div>
      </Layout>
    );
  }

  if (!detail) {
    return (
      <Layout>
        <div className="error-banner">{error || "Organization not found."}</div>
        <Link to="/organizations" className="btn btn-secondary">
          Back to organizations
        </Link>
      </Layout>
    );
  }

  const { organization, contacts, deals, timeline } = detail;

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
            <Link to="/organizations" className="inline-link">
              Organizations
            </Link>
            {" / "}
            <span>{organization.name}</span>
          </div>
          <h1 className="page-title">{organization.name}</h1>
          {organization.industry ? (
            <p className="page-subtitle">{organization.industry}</p>
          ) : null}
        </div>
        <div className="row-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setEditingOrg(true)}
          >
            Edit
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => {
              setDeleteError(null);
              setDeletingOrg(true);
            }}
          >
            Delete
          </button>
        </div>
      </div>

      {error ? <div className="error-banner">{error}</div> : null}

      <OrganizationSummaryCard
        organization={organization}
        contactsCount={contacts.length}
      />

      <div className="detail-grid">
        <div className="detail-stack">
          <OrganizationContactsCard
            contacts={contacts}
            onAddContact={() => setAddingContact(true)}
          />
          <OrganizationDealsCard
            deals={deals}
            hasContacts={contacts.length > 0}
            onAddDeal={() => setAddingDeal(true)}
          />
        </div>

        <section className="card">
          <div className="section-head">
            <h2 className="section-title">Rolled-up activity timeline</h2>
          </div>
          <ActivityTimeline
            activities={timeline}
            showSourceChip
            onToggleFollowUp={handleToggleFollowUp}
            onEdit={(act) => setEditingActivity(act)}
            onDelete={(act) => {
              setDeleteError(null);
              setDeletingActivity(act);
            }}
          />
        </section>
      </div>

      <OrganizationDetailModals
        orgId={orgId}
        detail={detail}
        allOrgs={allOrgs}
        allContacts={allContacts}
        editingOrg={editingOrg}
        deletingOrg={deletingOrg}
        addingContact={addingContact}
        addingDeal={addingDeal}
        editingActivity={editingActivity}
        deletingActivity={deletingActivity}
        busy={busy}
        deleteError={deleteError}
        setEditingOrg={setEditingOrg}
        setDeletingOrg={setDeletingOrg}
        setAddingContact={setAddingContact}
        setAddingDeal={setAddingDeal}
        setEditingActivity={setEditingActivity}
        setDeletingActivity={setDeletingActivity}
        setBusy={setBusy}
        setDeleteError={setDeleteError}
        onReload={() => load()}
        onDeleted={() => navigate("/organizations")}
      />
    </Layout>
  );
}

function OrganizationSummaryCard({
  organization,
  contactsCount,
}: {
  organization: Organization;
  contactsCount: number;
}) {
  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="meta-grid" style={{ marginTop: 0 }}>
        <div className="meta-tile">
          <div className="meta-label">Website</div>
          <div className="meta-val">
            {isSafeHttpUrl(organization.website) ? (
              <a
                href={organization.website!}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-link"
              >
                {organization.website}
              </a>
            ) : (
              "—"
            )}
          </div>
        </div>
        <div className="meta-tile">
          <div className="meta-label">Contacts</div>
          <div className="meta-val mono">{contactsCount}</div>
        </div>
        <div className="meta-tile">
          <div className="meta-label">Open deals value</div>
          <div className="meta-val mono">
            {formatCurrency(organization.open_deals_value)}
          </div>
        </div>
      </div>
      {organization.notes ? (
        <p style={{ margin: "14px 0 0", color: "var(--ink-muted)" }}>
          {organization.notes}
        </p>
      ) : null}
    </div>
  );
}

function OrganizationContactsCard({
  contacts,
  onAddContact,
}: {
  contacts: Contact[];
  onAddContact: () => void;
}) {
  return (
    <section className="card">
      <div className="section-head">
        <h2 className="section-title">Contacts</h2>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={onAddContact}
        >
          Add contact
        </button>
      </div>
      {contacts.length === 0 ? (
        <EmptyState
          title="No contacts linked"
          description="Add a contact directly to this organization."
        />
      ) : (
        <div className="fu-list">
          {contacts.map((c) => (
            <div key={c.id} className="fu-row">
              <div>
                <Link to={`/contacts/${c.id}`} className="entity-link">
                  {c.name}
                </Link>
                <div className="fu-meta">
                  {c.job_title ? `${c.job_title} · ` : ""}
                  {c.email}
                </div>
              </div>
              <ContactStatusBadge status={c.status} />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function OrganizationDealsCard({
  deals,
  hasContacts,
  onAddDeal,
}: {
  deals: OrganizationDetail["deals"];
  hasContacts: boolean;
  onAddDeal: () => void;
}) {
  return (
    <section className="card">
      <div className="section-head">
        <h2 className="section-title">Deals</h2>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={onAddDeal}
          disabled={!hasContacts}
          title={!hasContacts ? "Add a contact first" : undefined}
        >
          Add deal
        </button>
      </div>
      {deals.length === 0 ? (
        <EmptyState
          title="No deals linked"
          description={
            hasContacts
              ? "Create a deal linked to this organization."
              : "Add a contact first, then create a deal for this organization."
          }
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

function OrganizationDetailModals({
  orgId,
  detail,
  allOrgs,
  allContacts,
  editingOrg,
  deletingOrg,
  addingContact,
  addingDeal,
  editingActivity,
  deletingActivity,
  busy,
  deleteError,
  setEditingOrg,
  setDeletingOrg,
  setAddingContact,
  setAddingDeal,
  setEditingActivity,
  setDeletingActivity,
  setBusy,
  setDeleteError,
  onReload,
  onDeleted,
}: {
  orgId: number | null;
  detail: OrganizationDetail;
  allOrgs: Organization[];
  allContacts: Contact[];
  editingOrg: boolean;
  deletingOrg: boolean;
  addingContact: boolean;
  addingDeal: boolean;
  editingActivity: Activity | null;
  deletingActivity: Activity | null;
  busy: boolean;
  deleteError: string | null;
  setEditingOrg: (v: boolean) => void;
  setDeletingOrg: (v: boolean) => void;
  setAddingContact: (v: boolean) => void;
  setAddingDeal: (v: boolean) => void;
  setEditingActivity: (v: Activity | null) => void;
  setDeletingActivity: (v: Activity | null) => void;
  setBusy: (v: boolean) => void;
  setDeleteError: (v: string | null) => void;
  onReload: () => Promise<void>;
  onDeleted: () => void;
}) {
  const { organization, contacts, deals } = detail;

  async function confirmDeleteOrg() {
    if (orgId === null) return;
    setBusy(true);
    setDeleteError(null);
    try {
      await api.organizations.remove(orgId);
      onDeleted();
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Could not delete organization.",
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
      {editingOrg && orgId !== null ? (
        <OrganizationModal
          initial={organization}
          onClose={() => setEditingOrg(false)}
          onSave={async (input) => {
            await api.organizations.update(orgId, input);
            await onReload();
          }}
        />
      ) : null}

      {deletingOrg && orgId !== null ? (
        <ConfirmDeleteModal
          title={`Delete ${organization.name}`}
          message={`Deleting this organization will unlink ${contacts.length} contact(s) and ${deals.length} deal(s) (they will remain without an organization).`}
          busy={busy}
          error={deleteError}
          onCancel={() => {
            setDeleteError(null);
            setDeletingOrg(false);
          }}
          onConfirm={confirmDeleteOrg}
        />
      ) : null}

      {addingContact ? (
        <ContactModal
          defaultOrganizationId={orgId}
          organizations={allOrgs}
          onClose={() => setAddingContact(false)}
          onSave={async (input) => {
            await api.contacts.create(input);
            await onReload();
          }}
        />
      ) : null}

      {addingDeal ? (
        <DealModal
          defaultOrganizationId={orgId}
          organizations={allOrgs}
          contacts={allContacts}
          onClose={() => setAddingDeal(false)}
          onSave={async (input) => {
            await api.deals.create(input);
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
