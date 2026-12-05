import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { api } from "../api";
import { ActivityTimeline } from "../components/ActivityTimeline";
import { ActivityModal, DealModal } from "../components/FormModals";
import { Layout } from "../components/Layout";
import { ConfirmDeleteModal, StageBadge } from "../components/ui";
import type { Activity, Contact, DealDetail, Organization } from "../types";
import {
  formatCurrency,
  formatPercent,
  isAbortError,
  parsePositiveId,
} from "../utils";

export function DealDetailPage() {
  const { id } = useParams();
  return <DealDetailContent key={id ?? ""} id={id} />;
}

function DealDetailContent({ id }: { id: string | undefined }) {
  const dealId = parsePositiveId(id);
  const navigate = useNavigate();

  const [detail, setDetail] = useState<DealDetail | null>(null);
  const [allOrgs, setAllOrgs] = useState<Organization[]>([]);
  const [allContacts, setAllContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(dealId !== null);
  const [error, setError] = useState<string | null>(null);

  const [editingDeal, setEditingDeal] = useState(false);
  const [deletingDeal, setDeletingDeal] = useState(false);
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
      if (dealId === null) {
        setDetail(null);
        setError(null);
        setLoading(false);
        return;
      }
      try {
        const [dealDetail, orgs, contacts] = await Promise.all([
          api.deals.get(dealId, signal),
          api.organizations.list(undefined, signal),
          api.contacts.list(undefined, signal),
        ]);
        if (loadSeqRef.current !== seq) return;
        setDetail(dealDetail);
        setAllOrgs(orgs);
        setAllContacts(contacts);
        setError(null);
        setLoading(false);
      } catch (err) {
        if (isAbortError(err) || loadSeqRef.current !== seq) return;
        setError(err instanceof Error ? err.message : "Could not load deal.");
        setLoading(false);
      }
    },
    [dealId],
  );

  useEffect(() => {
    if (dealId === null) return;
    let active = true;
    const controller = new AbortController();
    const seq = ++loadSeqRef.current;
    void Promise.all([
      api.deals.get(dealId, controller.signal),
      api.organizations.list(undefined, controller.signal),
      api.contacts.list(undefined, controller.signal),
    ])
      .then(([dealDetail, orgs, contacts]) => {
        if (!active || loadSeqRef.current !== seq) return;
        setDetail(dealDetail);
        setAllOrgs(orgs);
        setAllContacts(contacts);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active || isAbortError(err) || loadSeqRef.current !== seq) return;
        setError(err instanceof Error ? err.message : "Could not load deal.");
        setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [dealId]);

  if (loading && !detail) {
    return (
      <Layout>
        <div className="card">Loading deal...</div>
      </Layout>
    );
  }

  if (!detail) {
    return (
      <Layout>
        <div className="error-banner">{error || "Deal not found."}</div>
        <Link to="/deals" className="btn btn-secondary">
          Back to deals
        </Link>
      </Layout>
    );
  }

  const { deal, organization, main_contact: mainContact, timeline } = detail;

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
            <Link to="/deals" className="inline-link">
              Deals
            </Link>
            {" / "}
            <span>{deal.name}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <h1 className="page-title">{deal.name}</h1>
            <StageBadge stage={deal.stage} />
            {deal.is_overdue ? (
              <span className="pill pill-alert">Overdue</span>
            ) : null}
          </div>
        </div>
        <div className="row-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setEditingDeal(true)}
          >
            Edit
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => {
              setDeleteError(null);
              setDeletingDeal(true);
            }}
          >
            Delete
          </button>
        </div>
      </div>

      {error ? <div className="error-banner">{error}</div> : null}

      <DealSummaryCard
        deal={deal}
        organization={organization}
        mainContact={mainContact}
      />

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

      <DealDetailModals
        dealId={dealId}
        detail={detail}
        allOrgs={allOrgs}
        allContacts={allContacts}
        editingDeal={editingDeal}
        deletingDeal={deletingDeal}
        loggingActivity={loggingActivity}
        editingActivity={editingActivity}
        deletingActivity={deletingActivity}
        busy={busy}
        deleteError={deleteError}
        setEditingDeal={setEditingDeal}
        setDeletingDeal={setDeletingDeal}
        setLoggingActivity={setLoggingActivity}
        setEditingActivity={setEditingActivity}
        setDeletingActivity={setDeletingActivity}
        setBusy={setBusy}
        setDeleteError={setDeleteError}
        onReload={() => load()}
        onDeleted={() => navigate("/deals")}
      />
    </Layout>
  );
}

function DealSummaryCard({
  deal,
  organization,
  mainContact,
}: {
  deal: DealDetail["deal"];
  organization: DealDetail["organization"];
  mainContact: DealDetail["main_contact"];
}) {
  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="meta-grid" style={{ marginTop: 0 }}>
        <div className="meta-tile">
          <div className="meta-label">Value</div>
          <div className="meta-val mono">{formatCurrency(deal.value)}</div>
        </div>
        <div className="meta-tile">
          <div className="meta-label">Probability</div>
          <div className="meta-val mono">{formatPercent(deal.probability)}</div>
        </div>
        <div className="meta-tile">
          <div className="meta-label">Expected revenue</div>
          <div className="meta-val mono">
            {formatCurrency(deal.expected_revenue)}
          </div>
        </div>
        <div className="meta-tile">
          <div className="meta-label">Close date</div>
          <div
            className="meta-val mono"
            style={{
              color: deal.is_overdue ? "var(--overdue-text)" : undefined,
            }}
          >
            {deal.close_date}
          </div>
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
        <div className="meta-tile">
          <div className="meta-label">Main contact</div>
          <div className="meta-val">
            {mainContact ? (
              <Link to={`/contacts/${mainContact.id}`} className="inline-link">
                {mainContact.name}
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

function DealDetailModals({
  dealId,
  detail,
  allOrgs,
  allContacts,
  editingDeal,
  deletingDeal,
  loggingActivity,
  editingActivity,
  deletingActivity,
  busy,
  deleteError,
  setEditingDeal,
  setDeletingDeal,
  setLoggingActivity,
  setEditingActivity,
  setDeletingActivity,
  setBusy,
  setDeleteError,
  onReload,
  onDeleted,
}: {
  dealId: number | null;
  detail: DealDetail;
  allOrgs: Organization[];
  allContacts: Contact[];
  editingDeal: boolean;
  deletingDeal: boolean;
  loggingActivity: boolean;
  editingActivity: Activity | null;
  deletingActivity: Activity | null;
  busy: boolean;
  deleteError: string | null;
  setEditingDeal: (v: boolean) => void;
  setDeletingDeal: (v: boolean) => void;
  setLoggingActivity: (v: boolean) => void;
  setEditingActivity: (v: Activity | null) => void;
  setDeletingActivity: (v: Activity | null) => void;
  setBusy: (v: boolean) => void;
  setDeleteError: (v: string | null) => void;
  onReload: () => Promise<void>;
  onDeleted: () => void;
}) {
  const { deal, timeline } = detail;

  async function confirmDeleteDeal() {
    if (dealId === null) return;
    setBusy(true);
    setDeleteError(null);
    try {
      await api.deals.remove(dealId);
      onDeleted();
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Could not delete deal.",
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
      {editingDeal && dealId !== null ? (
        <DealModal
          initial={deal}
          organizations={allOrgs}
          contacts={allContacts}
          onClose={() => setEditingDeal(false)}
          onSave={async (input) => {
            await api.deals.update(dealId, input);
            await onReload();
          }}
        />
      ) : null}

      {deletingDeal && dealId !== null ? (
        <ConfirmDeleteModal
          title={`Delete ${deal.name}`}
          message={`Deleting this deal will permanently delete ${timeline.length} activity/activities.`}
          busy={busy}
          error={deleteError}
          onCancel={() => {
            setDeleteError(null);
            setDeletingDeal(false);
          }}
          onConfirm={confirmDeleteDeal}
        />
      ) : null}

      {loggingActivity && dealId !== null ? (
        <ActivityModal
          dealId={dealId}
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
