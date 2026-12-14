import { useMemo, type ReactNode } from "react";
import { useSearchParams } from "react-router";
import {
  createSortedRowModel,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, Pencil, Search, Trash2 } from "lucide-react";
import { compareValues, isEmpty, type Sortable } from "../lib/sort";

// A table with a search box, sortable headings, a row count, edit and delete
// on each row, and empty states. Search and sort are kept in the URL (q, sort
// and dir), so they survive a refresh and the back button.

export type Column<T> = {
  id: string;
  header: string;
  // The value used to sort and, for text columns, to search.
  value: (row: T) => Sortable;
  cell?: (row: T) => ReactNode;
  align?: "right";
  searchable?: boolean;
};

type Props<T> = {
  rows: T[];
  columns: Column<T>[];
  rowId: (row: T) => string | number;
  rowLabel: (row: T) => string;
  onOpen: (row: T) => void;
  onEdit: (row: T) => void;
  onDelete: (row: T) => void;
  defaultSort: { id: string; desc?: boolean };
  noun: { one: string; many: string };
  // Filters shown beside the search box, such as a status picker.
  filters?: ReactNode;
  filtersActive?: boolean;
  // URL parameters the filters use, cleared along with the search.
  filterParams?: string[];
  rowClassName?: (row: T) => string | undefined;
};

const features = tableFeatures({ rowSortingFeature, sortedRowModel: createSortedRowModel() });

function matches<T>(row: T, columns: Column<T>[], query: string): boolean {
  if (!query) return true;
  const needle = query.toLowerCase();
  return columns.some((column) => {
    if (!column.searchable) return false;
    const value = column.value(row);
    return !isEmpty(value) && String(value).toLowerCase().includes(needle);
  });
}

export function DataTable<T extends Record<string, any>>({
  rows,
  columns,
  rowId,
  rowLabel,
  onOpen,
  onEdit,
  onDelete,
  defaultSort,
  noun,
  filters,
  filtersActive = false,
  filterParams = [],
  rowClassName,
}: Props<T>) {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const sortId = columns.some((c) => c.id === params.get("sort")) ? params.get("sort")! : defaultSort.id;
  const desc = params.has("sort") ? params.get("dir") === "desc" : Boolean(defaultSort.desc);
  const sorting: SortingState = useMemo(() => [{ id: sortId, desc }], [sortId, desc]);

  const filtered = useMemo(() => rows.filter((row) => matches(row, columns, query)), [rows, columns, query]);

  const columnDefs = useMemo(
    () =>
      columns.map((column) => ({
        id: column.id,
        accessorFn: (row: T) => {
          const value = column.value(row);
          return isEmpty(value) ? undefined : value;
        },
        sortUndefined: "last" as const,
        sortFn: (a: { getValue: (id: string) => unknown }, b: { getValue: (id: string) => unknown }, id: string) =>
          compareValues(a.getValue(id) as Sortable, b.getValue(id) as Sortable),
      })),
    [columns],
  );

  const table = useTable({
    features,
    columns: columnDefs as never,
    data: filtered,
    state: { sorting },
    getRowId: (row: T) => String(rowId(row)),
  });

  function update(changes: Record<string, string | null>) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        for (const [key, value] of Object.entries(changes)) {
          if (value === null || value === "") next.delete(key);
          else next.set(key, value);
        }
        return next;
      },
      { replace: true },
    );
  }

  function toggleSort(id: string) {
    if (id === sortId) update({ sort: id, dir: desc ? "asc" : "desc" });
    else update({ sort: id, dir: "asc" });
  }

  // One update for the search and the filters: two in a row would each start
  // from the same URL, and the second would undo the first.
  function clearSearch() {
    update(Object.fromEntries(["q", ...filterParams].map((key) => [key, null])));
  }

  const sortedRows = table.getRowModel().rows.map((row) => row.original as T);
  const count = filtered.length;
  const searching = query !== "" || filtersActive;

  return (
    <div className="panel table-panel">
      <div className="table-toolbar">
        <label className="search">
          <Search size={16} aria-hidden />
          <input
            type="search"
            placeholder={`Search ${noun.many}`}
            aria-label={`Search ${noun.many}`}
            value={query}
            onChange={(event) => update({ q: event.target.value })}
          />
        </label>
        {filters}
        <span className="row-count mono" data-testid="row-count">
          {count} {count === 1 ? noun.one : noun.many}
        </span>
      </div>

      {count === 0 ? (
        <div className="empty" data-testid="table-empty">
          {searching ? (
            <>
              <p>No {noun.many} match your search.</p>
              <button type="button" className="link-btn" onClick={clearSearch}>
                Clear search
              </button>
            </>
          ) : (
            <p>No {noun.many} yet.</p>
          )}
        </div>
      ) : (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                {columns.map((column) => {
                  const active = column.id === sortId;
                  return (
                    <th
                      key={column.id}
                      className={column.align === "right" ? "right" : undefined}
                      aria-sort={active ? (desc ? "descending" : "ascending") : "none"}
                    >
                      <button type="button" className="sort-btn" onClick={() => toggleSort(column.id)}>
                        {column.header}
                        {active && (desc ? <ArrowDown size={13} aria-hidden /> : <ArrowUp size={13} aria-hidden />)}
                      </button>
                    </th>
                  );
                })}
                <th className="actions-col">
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedRows.map((row) => (
                <tr
                  key={rowId(row)}
                  data-testid="table-row"
                  className={rowClassName?.(row)}
                  tabIndex={0}
                  onClick={() => onOpen(row)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && event.target === event.currentTarget) onOpen(row);
                  }}
                >
                  {columns.map((column) => (
                    <td key={column.id} className={column.align === "right" ? "right" : undefined}>
                      {column.cell ? column.cell(row) : (column.value(row) ?? "")}
                    </td>
                  ))}
                  <td className="actions-col">
                    <div className="row-actions">
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Edit ${rowLabel(row)}`}
                        onClick={(event) => {
                          event.stopPropagation();
                          onEdit(row);
                        }}
                      >
                        <Pencil size={15} aria-hidden />
                      </button>
                      <button
                        type="button"
                        className="icon-btn danger"
                        aria-label={`Delete ${rowLabel(row)}`}
                        onClick={(event) => {
                          event.stopPropagation();
                          onDelete(row);
                        }}
                      >
                        <Trash2 size={15} aria-hidden />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
