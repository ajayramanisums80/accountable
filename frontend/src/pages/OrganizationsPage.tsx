import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { ColumnDef } from "@tanstack/react-table";

import { api } from "../api";
import { DataTable } from "../components/DataTable";
import { OrganizationModal } from "../components/FormModals";
import { Layout } from "../components/Layout";
import { ConfirmDeleteModal } from "../components/ui";
import type { Organization } from "../types";
import { formatCurrency, isAbortError, isSafeHttpUrl } from "../utils";

export function OrganizationsPage() {
  const [rows, setRows] = useState<Organization[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Organization | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Organization | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const loadSeqRef = useRef(0);

  const load = useCallback(async (q: string, signal?: AbortSignal) => {
    const seq = ++loadSeqRef.current;
    try {
      const list = await api.organizations.list(q, signal);
      if (loadSeqRef.current !== seq) return;
      setRows(list);
      setError(null);
      setLoading(false);
    } catch (err) {
      if (isAbortError(err) || loadSeqRef.current !== seq) return;
      setError(
        err instanceof Error ? err.message : "Could not load organizations.",
      );
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const seq = ++loadSeqRef.current;
    void api.organizations
      .list(search, controller.signal)
      .then((list) => {
        if (!active || loadSeqRef.current !== seq) return;
        setRows(list);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active || isAbortError(err) || loadSeqRef.current !== seq) return;
        setError(
          err instanceof Error ? err.message : "Could not load organizations.",
        );
        setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [search]);

  const columns = useMemo<ColumnDef<Organization, unknown>[]>(
    () => [
      {
        accessorKey: "name",
        header: "Name",
        cell: ({ row }) => (
          <Link
            to={`/organizations/${row.original.id}`}
            className="entity-link"
          >
            {row.original.name}
          </Link>
        ),
      },
      {
        accessorKey: "industry",
        header: "Industry",
        cell: ({ row }) => row.original.industry || "—",
      },
      {
        accessorKey: "website",
        header: "Website",
        cell: ({ row }) =>
          isSafeHttpUrl(row.original.website) ? (
            <a
              href={row.original.website!}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-link"
            >
              {row.original.website}
            </a>
          ) : (
            "—"
          ),
      },
      {
        accessorKey: "contacts_count",
        header: "Contacts",
        cell: ({ row }) => (
          <span className="mono">{row.original.contacts_count}</span>
        ),
      },
      {
        accessorKey: "open_deals_value",
        header: "Open deals",
        cell: ({ row }) => (
          <span className="mono">
            {row.original.open_deals_count} (
            {formatCurrency(row.original.open_deals_value)})
          </span>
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
        >
          Add organization
        </button>
      }
    >
      <div className="page-head">
        <div>
          <h1 className="page-title">Organizations</h1>
          <p className="page-subtitle">
            Accounts, contacts, and open revenue across companies
          </p>
        </div>
      </div>

      {error ? <div className="error-banner">{error}</div> : null}

      {loading ? (
        <div className="card">Loading organizations...</div>
      ) : (
        <DataTable
          data={rows}
          columns={columns}
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search organizations by name, industry, website, or notes"
          onClearFilters={() => setSearch("")}
          emptyTitle="No organizations yet"
          emptyDescription="Add your first organization to group contacts and deals."
          emptyAction={
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setCreating(true)}
            >
              Add organization
            </button>
          }
          noResultsTitle="No matching organizations"
          clearLabel="Clear search"
        />
      )}

      {creating ? (
        <OrganizationModal
          onClose={() => setCreating(false)}
          onSave={async (input) => {
            await api.organizations.create(input);
            await load(search);
          }}
        />
      ) : null}

      {editing ? (
        <OrganizationModal
          initial={editing}
          onClose={() => setEditing(null)}
          onSave={async (input) => {
            await api.organizations.update(editing.id, input);
            await load(search);
          }}
        />
      ) : null}

      {deleting ? (
        <ConfirmDeleteModal
          title={`Delete ${deleting.name}`}
          message={`Deleting this organization will unlink ${deleting.contacts_count} contact(s) and ${deleting.deals_count} deal(s) (they will remain without an organization).`}
          busy={deleteBusy}
          error={deleteError}
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            setDeleteBusy(true);
            setDeleteError(null);
            try {
              await api.organizations.remove(deleting.id);
              setDeleting(null);
              await load(search);
            } catch (err) {
              setDeleteError(
                err instanceof Error
                  ? err.message
                  : "Could not delete organization.",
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
