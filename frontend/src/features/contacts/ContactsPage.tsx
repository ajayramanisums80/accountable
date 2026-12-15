import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Plus } from "lucide-react";
import { DataTable, type Column } from "../../components/DataTable";
import { ConfirmDeleteDialog } from "../../components/ConfirmDeleteDialog";
import { FlagBadge, StatusBadge } from "../../components/Badge";
import { toast } from "../../components/Toasts";
import { LastActivity } from "../organizations/OrganizationsPage";
import { ContactForm } from "./ContactForm";
import {
  STATUSES,
  describeContactImpact,
  useContactChanges,
  useContacts,
  type Contact,
  type ContactImpact,
} from "./api";
import { LoadError } from "../../components/LoadError";

export function ContactsPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const contacts = useContacts();
  const { remove } = useContactChanges();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [deleting, setDeleting] = useState<Contact | null>(null);
  const status = params.get("status") ?? "";

  const columns = useMemo<Column<Contact>[]>(
    () => [
      {
        id: "name",
        header: "Name",
        value: (c) => c.name,
        searchable: true,
        cell: (c) => (
          <span className="name-cell">
            <span className="cell-name">{c.name}</span>
            {c.organization_id === null && <FlagBadge>Needs organization</FlagBadge>}
          </span>
        ),
      },
      { id: "organization", header: "Organization", value: (c) => c.organization_name, searchable: true },
      { id: "job_title", header: "Job title", value: (c) => c.job_title, searchable: true },
      { id: "email", header: "Email", value: (c) => c.email, searchable: true },
      {
        id: "phone",
        header: "Phone",
        value: (c) => c.phone,
        searchable: true,
        cell: (c) => <span className="mono">{c.phone}</span>,
      },
      {
        id: "status",
        header: "Status",
        value: (c) => STATUSES.findIndex((s) => s.key === c.status),
        cell: (c) => <StatusBadge status={c.status} />,
      },
      {
        id: "last_activity",
        header: "Last activity",
        value: (c) => c.last_activity,
        cell: (c) => <LastActivity value={c.last_activity} />,
      },
    ],
    [],
  );

  const rows = useMemo(
    () => (contacts.data ?? []).filter((c) => !status || c.status === status),
    [contacts.data, status],
  );

  function setStatus(value: string) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set("status", value);
        else next.delete("status");
        return next;
      },
      { replace: true },
    );
  }

  return (
    <>
      <div className="page-head">
        <h1 className="page-title">Contacts</h1>
        <button type="button" className="btn" onClick={() => setAdding(true)}>
          <Plus size={16} aria-hidden />
          New contact
        </button>
      </div>

      <LoadError error={contacts.error} />
      {contacts.data && (
        <DataTable
          rows={rows}
          columns={columns}
          rowId={(c) => c.id}
          rowLabel={(c) => c.name}
          onOpen={(c) => navigate(`/contacts/${c.id}`)}
          onEdit={setEditing}
          onDelete={setDeleting}
          defaultSort={{ id: "name" }}
          noun={{ one: "contact", many: "contacts" }}
          filtersActive={status !== ""}
          filterParams={["status"]}
          filters={
            <select
              className="filter-select"
              aria-label="Status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.name}
                </option>
              ))}
            </select>
          }
        />
      )}

      <ContactForm open={adding} onOpenChange={setAdding} />
      <ContactForm
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        contact={editing ?? undefined}
      />
      {deleting && (
        <ConfirmDeleteDialog<ContactImpact>
          open
          onOpenChange={(open) => !open && setDeleting(null)}
          title="Delete contact"
          name={deleting.name}
          impactPath={`/api/contacts/${deleting.id}/delete-impact`}
          describe={describeContactImpact}
          onConfirm={async () => {
            await remove.mutateAsync(deleting.id);
            toast("Contact deleted");
          }}
        />
      )}
    </>
  );
}
