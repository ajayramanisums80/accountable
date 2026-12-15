import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { Plus } from "lucide-react";
import { date, money } from "../../lib/format";
import { DataTable, type Column } from "../../components/DataTable";
import { ConfirmDeleteDialog } from "../../components/ConfirmDeleteDialog";
import { toast } from "../../components/Toasts";
import { LoadError } from "../../components/LoadError";
import { OrganizationForm } from "./OrganizationForm";
import {
  describeOrganizationImpact,
  useOrganizationChanges,
  useOrganizations,
  websiteHref,
  type OrganizationImpact,
  type OrganizationRow,
} from "./api";

export function WebsiteLink({ website }: { website: string }) {
  return (
    <a href={websiteHref(website)} target="_blank" rel="noreferrer" onClick={(event) => event.stopPropagation()}>
      {website.replace(/^https?:\/\//i, "")}
    </a>
  );
}

export function LastActivity({ value }: { value: string | null }) {
  return value ? <span className="mono">{date(value)}</span> : <span className="muted">None yet</span>;
}

export function OrganizationsPage() {
  const navigate = useNavigate();
  const organizations = useOrganizations();
  const { remove } = useOrganizationChanges();
  const [editing, setEditing] = useState<OrganizationRow | null>(null);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<OrganizationRow | null>(null);

  const columns = useMemo<Column<OrganizationRow>[]>(
    () => [
      {
        id: "name",
        header: "Name",
        value: (o) => o.name,
        searchable: true,
        cell: (o) => <span className="cell-name">{o.name}</span>,
      },
      { id: "industry", header: "Industry", value: (o) => o.industry, searchable: true },
      {
        id: "website",
        header: "Website",
        value: (o) => o.website,
        searchable: true,
        cell: (o) => (o.website ? <WebsiteLink website={o.website} /> : null),
      },
      {
        id: "contacts",
        header: "Contacts",
        value: (o) => o.contact_count,
        align: "right",
        cell: (o) => <span className="mono">{o.contact_count}</span>,
      },
      {
        id: "open_deals",
        header: "Open deals",
        value: (o) => o.open_deal_count,
        align: "right",
        cell: (o) => <span className="mono">{o.open_deal_count}</span>,
      },
      {
        id: "open_pipeline",
        header: "Open pipeline",
        value: (o) => o.open_pipeline,
        align: "right",
        cell: (o) => <span className="mono">{money(o.open_pipeline)}</span>,
      },
      {
        id: "last_activity",
        header: "Last activity",
        value: (o) => o.last_activity,
        cell: (o) => <LastActivity value={o.last_activity} />,
      },
    ],
    [],
  );

  return (
    <>
      <div className="page-head">
        <h1 className="page-title">Organizations</h1>
        <button type="button" className="btn" onClick={() => setAdding(true)}>
          <Plus size={16} aria-hidden />
          New organization
        </button>
      </div>

      <LoadError error={organizations.error} />
      {organizations.data && (
        <DataTable
          rows={organizations.data}
          columns={columns}
          rowId={(o) => o.id}
          rowLabel={(o) => o.name}
          onOpen={(o) => navigate(`/organizations/${o.id}`)}
          onEdit={setEditing}
          onDelete={setDeleting}
          defaultSort={{ id: "name" }}
          noun={{ one: "organization", many: "organizations" }}
        />
      )}

      <OrganizationForm open={adding} onOpenChange={setAdding} />
      <OrganizationForm
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        organization={editing ?? undefined}
      />
      {deleting && (
        <ConfirmDeleteDialog<OrganizationImpact>
          open
          onOpenChange={(open) => !open && setDeleting(null)}
          title="Delete organization"
          name={deleting.name}
          impactPath={`/api/organizations/${deleting.id}/delete-impact`}
          describe={describeOrganizationImpact}
          onConfirm={async () => {
            await remove.mutateAsync(deleting.id);
            toast("Organization deleted");
          }}
        />
      )}
    </>
  );
}
