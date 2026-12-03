import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { api } from "../api";
import { ActivityTimeline } from "../components/ActivityTimeline";
import { ActivityModal, DealModal } from "../components/FormModals";
import { Layout } from "../components/Layout";
import { ConfirmDeleteModal, StageBadge } from "../components/ui";
import type { Activity, Contact, DealDetail, Organization } from "../types";
import { formatCurrency, formatPercent } from "../utils";

export function DealDetailPage() {
  const { id } = useParams();
  const dealId = Number(id);
  const navigate = useNavigate();

  const [detail, setDetail] = useState<DealDetail | null>(null);
  const [allOrgs, setAllOrgs] = useState<Organization[]>([]);
  const [allContacts, setAllContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingDeal, setEditingDeal] = useState(false);
  const [deletingDeal, setDeletingDeal] = useState(false);
  const [loggingActivity, setLoggingActivity] = useState(false);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [deletingActivity, setDeletingActivity] = useState<Activity | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [dealDetail, orgs, contacts] = await Promise.all([
        api.deals.get(dealId),
        api.organizations.list(),
        api.contacts.list(),
      ]);
      setDetail(dealDetail);
      setAllOrgs(orgs);
      setAllContacts(contacts);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load deal.");
    } finally {
      setLoading(false);
    }
  }, [dealId]);

  useEffect(() => {
    void load();
  }, [load]);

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
            {deal.is_overdue ? <span className="pill pill-alert">Overdue</span> : null}
          </div>
        </div>
        <div className="row-actions">
          <button type="button" className="btn btn-secondary" onClick={() => setEditingDeal(true)}>
            Edit
          </button>
          <button type="button" className="btn btn-danger" onClick={() => setDeletingDeal(true)}>
            Delete
          </button>
        </div>
      </div>

      {error ? <div className="error-banner">{error}</div> : null}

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
            <div className="meta-val mono">{formatCurrency(deal.expected_revenue)}</div>
          </div>
          <div className="meta-tile">
            <div className="meta-label">Close date</div>
            <div
              className="meta-val mono"
              style={{ color: deal.is_overdue ? "var(--raspberry)" : undefined }}
            >
              {deal.close_date}
            </div>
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

      {editingDeal ? (
        <DealModal
          initial={deal}
          organizations={allOrgs}
          contacts={allContacts}
          onClose={() => setEditingDeal(false)}
          onSave={async (input) => {
            await api.deals.update(dealId, input);
            await load();
          }}
        />
      ) : null}

      {deletingDeal ? (
        <ConfirmDeleteModal
          title={`Delete ${deal.name}`}
          message={`Deleting this deal will permanently delete ${timeline.length} activity/activities.`}
          busy={busy}
          onCancel={() => setDeletingDeal(false)}
          onConfirm={async () => {
            setBusy(true);
            try {
              await api.deals.remove(dealId);
              navigate("/deals");
            } finally {
              setBusy(false);
            }
          }}
        />
      ) : null}

      {loggingActivity ? (
        <ActivityModal
          dealId={dealId}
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
