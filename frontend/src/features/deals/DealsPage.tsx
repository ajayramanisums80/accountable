import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Plus } from "lucide-react";
import { date, money, percent } from "../../lib/format";
import { STAGES, STAGE_KEYS, isOpen, type StageKey } from "../../lib/stages";
import { DataTable, type Column } from "../../components/DataTable";
import { ConfirmDeleteDialog } from "../../components/ConfirmDeleteDialog";
import { FlagBadge, LateBadge, StageBadge } from "../../components/Badge";
import { toast } from "../../components/Toasts";
import { DealForm } from "./DealForm";
import { describeDealImpact, useDealChanges, useDeals, type Deal, type DealImpact } from "./api";
import { LoadError } from "../../components/LoadError";

type State = "open" | "closed" | "all";
const STATES: { key: State; label: string }[] = [
  { key: "open", label: "Open" },
  { key: "closed", label: "Closed" },
  { key: "all", label: "All" },
];

export function DealFlags({ deal }: { deal: Pick<Deal, "needs_organization" | "needs_contact"> }) {
  return (
    <>
      {deal.needs_organization && <FlagBadge>Needs organization</FlagBadge>}
      {deal.needs_contact && <FlagBadge>Needs contact</FlagBadge>}
    </>
  );
}

export function CloseDate({ deal }: { deal: Pick<Deal, "close_date" | "late"> }) {
  return (
    <span className="close-cell">
      <span className={deal.late ? "mono late-date" : "mono"}>{date(deal.close_date)}</span>
      {deal.late && <LateBadge />}
    </span>
  );
}

export function DealsPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const deals = useDeals();
  const { remove } = useDealChanges();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Deal | null>(null);
  const [deleting, setDeleting] = useState<Deal | null>(null);

  const stageParam = params.get("stage") ?? "";
  const stageFilter = (STAGE_KEYS as string[]).includes(stageParam) ? (stageParam as StageKey) : null;
  const stateParam = params.get("state");
  // A closed stage filter shows closed deals, so the default switch follows it.
  const state: State =
    stateParam === "closed" || stateParam === "all" || stateParam === "open"
      ? stateParam
      : stageFilter && !isOpen(stageFilter)
        ? "closed"
        : "open";

  const columns = useMemo<Column<Deal>[]>(
    () => [
      {
        id: "name",
        header: "Name",
        value: (d) => d.name,
        searchable: true,
        cell: (d) => (
          <span className="name-cell">
            <span className="cell-name">{d.name}</span>
            <DealFlags deal={d} />
          </span>
        ),
      },
      { id: "organization", header: "Organization", value: (d) => d.organization_name, searchable: true },
      { id: "contact", header: "Main contact", value: (d) => d.main_contact_name, searchable: true },
      {
        id: "stage",
        header: "Stage",
        value: (d) => STAGE_KEYS.indexOf(d.stage),
        cell: (d) => <StageBadge stage={d.stage} />,
      },
      {
        id: "value",
        header: "Value",
        value: (d) => d.value,
        align: "right",
        cell: (d) => <span className="mono">{money(d.value)}</span>,
      },
      {
        id: "probability",
        header: "Probability",
        value: (d) => d.probability,
        align: "right",
        cell: (d) => <span className="mono">{percent(d.probability)}</span>,
      },
      {
        id: "expected",
        header: "Expected",
        value: (d) => (isOpen(d.stage) ? d.expected : null),
        align: "right",
        cell: (d) => (isOpen(d.stage) ? <span className="mono">{money(d.expected)}</span> : null),
      },
      { id: "close_date", header: "Close date", value: (d) => d.close_date, cell: (d) => <CloseDate deal={d} /> },
    ],
    [],
  );

  const rows = useMemo(
    () =>
      (deals.data ?? []).filter((d) => {
        if (stageFilter && d.stage !== stageFilter) return false;
        if (state === "open") return isOpen(d.stage);
        if (state === "closed") return !isOpen(d.stage);
        return true;
      }),
    [deals.data, stageFilter, state],
  );

  function setParam(key: string, value: string | null) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );
  }

  return (
    <>
      <div className="page-head">
        <h1 className="page-title">Deals</h1>
        <button type="button" className="btn" onClick={() => setAdding(true)}>
          <Plus size={16} aria-hidden />
          New deal
        </button>
      </div>

      <LoadError error={deals.error} />
      {deals.data && (
        <DataTable
          rows={rows}
          columns={columns}
          rowId={(d) => d.id}
          rowLabel={(d) => d.name}
          onOpen={(d) => navigate(`/deals/${d.id}`)}
          onEdit={setEditing}
          onDelete={setDeleting}
          defaultSort={{ id: "close_date" }}
          noun={{ one: "deal", many: "deals" }}
          filtersActive={stageFilter !== null || state !== "open"}
          filterParams={["stage", "state"]}
          filters={
            <>
              <select
                className="filter-select"
                aria-label="Stage"
                value={stageFilter ?? ""}
                onChange={(event) => setParam("stage", event.target.value || null)}
              >
                <option value="">All stages</option>
                {STAGES.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.name}
                  </option>
                ))}
              </select>
              <div className="segmented" role="group" aria-label="Open or closed">
                {STATES.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    aria-pressed={state === s.key}
                    onClick={() => setParam("state", s.key)}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </>
          }
        />
      )}

      <DealForm open={adding} onOpenChange={setAdding} />
      <DealForm
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        deal={editing ?? undefined}
      />
      {deleting && (
        <ConfirmDeleteDialog<DealImpact>
          open
          onOpenChange={(open) => !open && setDeleting(null)}
          title="Delete deal"
          name={deleting.name}
          impactPath={`/api/deals/${deleting.id}/delete-impact`}
          describe={describeDealImpact}
          onConfirm={async () => {
            await remove.mutateAsync(deleting.id);
            toast("Deal deleted");
          }}
        />
      )}
    </>
  );
}
