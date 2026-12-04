import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { ColumnDef } from "@tanstack/react-table";

import { api } from "../api";
import { DataTable } from "../components/DataTable";
import { ContactModal } from "../components/FormModals";
import { Layout } from "../components/Layout";
import { ConfirmDeleteModal, ContactStatusBadge } from "../components/ui";
import type { Contact, Organization } from "../types";
import { isAbortError } from "../utils";

const STATUS_FILTERS = [
  { key: "all", label: "All" },
  { key: "lead", label: "Lead" },
  { key: "qualified", label: "Qualified" },
  { key: "customer", label: "Customer" },
] as const;

export function ContactsPage() {
  const [rows, setRows] = useState<Contact[]>([]);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [deleting, setDeleting] = useState<Contact | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const loadSeqRef = useRef(0);

  const load = useCallback(
    async (st: string, q: string, signal?: AbortSignal) => {
      const seq = ++loadSeqRef.current;
      try {
        const [contacts, orgs] = await Promise.all([
          api.contacts.list({ status: st, search: q }, signal),
          api.organizations.list(undefined, signal),
        ]);
        if (loadSeqRef.current !== seq) return;
        setRows(contacts);
        setOrganizations(orgs);
        setError(null);
        setLoading(false);
      } catch (err) {
        if (isAbortError(err) || loadSeqRef.current !== seq) return;
        setError(
          err instanceof Error ? err.message : "Could not load contacts.",
        );
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const seq = ++loadSeqRef.current;
    void Promise.all([
      api.contacts.list({ status: statusFilter, search }, controller.signal),
      api.organizations.list(undefined, controller.signal),
    ])
      .then(([contacts, orgs]) => {
        if (!active || loadSeqRef.current !== seq) return;
        setRows(contacts);
        setOrganizations(orgs);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active || isAbortError(err) || loadSeqRef.current !== seq) return;
        setError(
          err instanceof Error ? err.message : "Could not load contacts.",
        );
        setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [statusFilter, search]);

  const columns = useMemo<ColumnDef<Contact, unknown>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Name",
        cell: ({ row }) => (
          <Link to={`/contacts/${row.original.id}`} className="entity-link">
            {row.original.name}
          </Link>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <ContactStatusBadge status={row.original.status} />,
      },
      {
        accessorKey: "email",
        header: "Email",
      },
      {
        accessorKey: "phone",
        header: "Phone",
        cell: ({ row }) => (
          <span className="mono">{row.original.phone || "—"}</span>
        ),
      },
      {
        accessorKey: "job_title",
        header: "Job title",
        cell: ({ row }) => row.original.job_title || "—",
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

  return (
    <Layout
      headerAction={
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setCreating(true)}
          disabled={organizations.length === 0}
        >
          Add contact
        </button>
      }
    >
      <div className="page-head">
        <div>
          <h1 className="page-title">Contacts</h1>
          <p className="page-subtitle">
            Leads, qualified buyers, and active customers
          </p>
        </div>
      </div>

      {error ? <div className="error-banner">{error}</div> : null}

      {loading ? (
        <div className="card">Loading contacts...</div>
      ) : (
        <DataTable
          data={rows}
          columns={columns}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search contacts by name, email, phone, title, or organization"
          hasActiveFilter={statusFilter !== "all"}
          onClearFilters={() => {
            setStatusFilter("all");
            setSearch("");
          }}
          filterSlot={
            <div
              className="filter-pills"
              role="group"
              aria-label="Filter contacts by status"
            >
              {STATUS_FILTERS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className={`filter-pill${statusFilter === item.key ? " active" : ""}`}
                  onClick={() => setStatusFilter(item.key)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          }
          emptyTitle="No contacts yet"
          emptyDescription={
            organizations.length === 0
              ? "Create an organization first, then add your contacts."
              : "Add a contact to start tracking conversations and deals."
          }
          emptyAction={
            organizations.length > 0 ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setCreating(true)}
              >
                Add contact
              </button>
            ) : (
              <Link to="/organizations" className="btn btn-secondary">
                Go to organizations
              </Link>
            )
          }
          noResultsTitle="No matching contacts"
          clearLabel="Clear filters"
        />
      )}

      {creating ? (
        <ContactModal
          organizations={organizations}
          onClose={() => setCreating(false)}
          onSave={async (input) => {
            await api.contacts.create(input);
            await load(statusFilter, search);
          }}
        />
      ) : null}

      {editing ? (
        <ContactModal
          initial={editing}
          organizations={organizations}
          onClose={() => setEditing(null)}
          onSave={async (input) => {
            await api.contacts.update(editing.id, input);
            await load(statusFilter, search);
          }}
        />
      ) : null}

      {deleting ? (
        <ConfirmDeleteModal
          title={`Delete ${deleting.name}`}
          message={`Deleting this contact will permanently delete ${deleting.activities_count} activity/activities and unlink them from ${deleting.deals_count} deal(s).`}
          busy={deleteBusy}
          error={deleteError}
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            setDeleteBusy(true);
            setDeleteError(null);
            try {
              await api.contacts.remove(deleting.id);
              setDeleting(null);
              await load(statusFilter, search);
            } catch (err) {
              setDeleteError(
                err instanceof Error
                  ? err.message
                  : "Could not delete contact.",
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
