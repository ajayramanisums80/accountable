import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { ColumnDef } from "@tanstack/react-table";

import { api } from "../api";
import { DataTable } from "../components/DataTable";
import { DealModal } from "../components/FormModals";
import { Layout } from "../components/Layout";
import { ConfirmDeleteModal, StageBadge } from "../components/ui";
import type { Contact, Deal, Organization } from "../types";
import { formatCurrency, formatPercent, isAbortError } from "../utils";

export function DealsPage() {
  const [rows, setRows] = useState<Deal[]>([]);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Deal | null>(null);
  const [deleting, setDeleting] = useState<Deal | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const loadSeqRef = useRef(0);

  const load = useCallback(async (q: string, signal?: AbortSignal) => {
    const seq = ++loadSeqRef.current;
    try {
      const [dealList, orgList, contactList] = await Promise.all([
        api.deals.list({ search: q }, signal),
        api.organizations.list(undefined, signal),
        api.contacts.list(undefined, signal),
      ]);
      if (loadSeqRef.current !== seq) return;
      setRows(dealList);
      setOrganizations(orgList);
      setContacts(contactList);
      setError(null);
      setLoading(false);
    } catch (err) {
      if (isAbortError(err) || loadSeqRef.current !== seq) return;
      setError(err instanceof Error ? err.message : "Could not load deals.");
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const seq = ++loadSeqRef.current;
    void Promise.all([
      api.deals.list({ search }, controller.signal),
      api.organizations.list(undefined, controller.signal),
      api.contacts.list(undefined, controller.signal),
    ])
      .then(([dealList, orgList, contactList]) => {
        if (!active || loadSeqRef.current !== seq) return;
        setRows(dealList);
        setOrganizations(orgList);
        setContacts(contactList);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active || isAbortError(err) || loadSeqRef.current !== seq) return;
        setError(err instanceof Error ? err.message : "Could not load deals.");
        setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [search]);

  const columns = useMemo<ColumnDef<Deal, unknown>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Name",
        cell: ({ row }) => (
          <Link to={`/deals/${row.original.id}`} className="entity-link">
            {row.original.name}
          </Link>
        ),
      },
      {
        accessorKey: "organization_name",
        header: "Organization",
        cell: ({ row }) =>
          row.original.organization_id && row.original.organization_name ? (
            <Link
              to={`/organizations/${row.original.organization_id}`}
              className="inline-link"
            >
              {row.original.organization_name}
            </Link>
          ) : (
            <span style={{ color: "var(--ink-subtle)" }}>Unassigned</span>
          ),
      },
      {
        accessorKey: "main_contact_name",
        header: "Main contact",
        cell: ({ row }) =>
          row.original.main_contact_id && row.original.main_contact_name ? (
            <Link
              to={`/contacts/${row.original.main_contact_id}`}
              className="inline-link"
            >
              {row.original.main_contact_name}
            </Link>
          ) : (
            <span style={{ color: "var(--ink-subtle)" }}>Unassigned</span>
          ),
      },
      {
        accessorKey: "stage",
        header: "Stage",
        cell: ({ row }) => <StageBadge stage={row.original.stage} />,
      },
      {
        accessorKey: "value",
        header: "Value",
        cell: ({ row }) => (
          <span className="mono" style={{ fontWeight: 600 }}>
            {formatCurrency(row.original.value)}
          </span>
        ),
      },
      {
        accessorKey: "probability",
        header: "Probability",
        cell: ({ row }) => (
          <span className="mono">
            {formatPercent(row.original.probability)}
          </span>
        ),
      },
      {
        accessorKey: "close_date",
        header: "Close date",
        cell: ({ row }) => (
          <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span
              className="mono"
              style={{
                color: row.original.is_overdue
                  ? "var(--overdue-text)"
                  : undefined,
                fontWeight: row.original.is_overdue ? 700 : undefined,
              }}
            >
              {row.original.close_date}
            </span>
            {row.original.is_overdue ? (
              <span className="pill pill-alert">Overdue</span>
            ) : null}
          </div>
        ),
      },
      {
        id: "actions",
        header: "Actions",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="row-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setEditing(row.original)}
            >
              Edit
            </button>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => {
                setDeleteError(null);
                setDeleting(row.original);
              }}
            >
              Delete
            </button>
          </div>
        ),
      },
    ],
    [],
  );

  const canCreate = organizations.length > 0 && contacts.length > 0;

  return (
    <Layout
      headerAction={
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setCreating(true)}
          disabled={!canCreate}
        >
          Add deal
        </button>
      }
    >
      <div className="page-head">
        <div>
          <h1 className="page-title">Deals</h1>
          <p className="page-subtitle">
            Revenue opportunities, weighted forecast, and close dates
          </p>
        </div>
      </div>

      {error ? <div className="error-banner">{error}</div> : null}

      {loading ? (
        <div className="card">Loading deals...</div>
      ) : (
        <DataTable
          data={rows}
          columns={columns}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search deals by name, organization, contact, or stage"
          onClearFilters={() => setSearch("")}
          emptyTitle="No deals yet"
          emptyDescription={
            canCreate
              ? "Add your first deal to start forecasting revenue."
              : "Create an organization and contact before adding deals."
          }
          emptyAction={
            canCreate ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setCreating(true)}
              >
                Add deal
              </button>
            ) : null
          }
          noResultsTitle="No matching deals"
          clearLabel="Clear search"
        />
      )}

      {creating ? (
        <DealModal
          organizations={organizations}
          contacts={contacts}
          onClose={() => setCreating(false)}
          onSave={async (input) => {
            await api.deals.create(input);
            await load(search);
          }}
        />
      ) : null}

      {editing ? (
        <DealModal
          initial={editing}
          organizations={organizations}
          contacts={contacts}
          onClose={() => setEditing(null)}
          onSave={async (input) => {
            await api.deals.update(editing.id, input);
            await load(search);
          }}
        />
      ) : null}

      {deleting ? (
        <ConfirmDeleteModal
          title={`Delete ${deleting.name}`}
          message={`Deleting this deal will permanently delete ${deleting.activities_count} activity/activities.`}
          busy={deleteBusy}
          error={deleteError}
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            setDeleteBusy(true);
            setDeleteError(null);
            try {
              await api.deals.remove(deleting.id);
              setDeleting(null);
              await load(search);
            } catch (err) {
              setDeleteError(
                err instanceof Error ? err.message : "Could not delete deal.",
              );
            } finally {
              setDeleteBusy(false);
            }
          }}
        />
      ) : null}
    </Layout>
  );
}
