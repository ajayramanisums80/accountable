import { useState, type ReactNode } from "react";
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, Search } from "lucide-react";

import { EmptyState } from "./ui";

interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T, unknown>[];
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder: string;
  filterSlot?: ReactNode;
  hasActiveFilter?: boolean;
  onClearFilters?: () => void;
  emptyTitle: string;
  emptyDescription: string;
  emptyAction?: ReactNode;
  noResultsTitle?: string;
  noResultsDescription?: string;
  clearLabel?: string;
}

export function DataTable<T>({
  data,
  columns,
  searchValue,
  onSearchChange,
  searchPlaceholder,
  filterSlot,
  hasActiveFilter = false,
  onClearFilters,
  emptyTitle,
  emptyDescription,
  emptyAction,
  noResultsTitle = "No matching records",
  noResultsDescription = "Try adjusting your search or filter.",
  clearLabel = "Clear search",
}: DataTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>([]);

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const isFiltered = searchValue.trim().length > 0 || hasActiveFilter;

  return (
    <div className="card">
      <div className="table-toolbar">
        <div className="search-wrap">
          <Search size={15} className="search-icon" aria-hidden="true" />
          <input
            type="search"
            className="input search-input"
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
          />
        </div>
        {filterSlot}
      </div>

      {data.length === 0 ? (
        isFiltered ? (
          <EmptyState
            title={noResultsTitle}
            description={noResultsDescription}
            action={
              onClearFilters ? (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={onClearFilters}
                >
                  {clearLabel}
                </button>
              ) : null
            }
          />
        ) : (
          <EmptyState
            title={emptyTitle}
            description={emptyDescription}
            action={emptyAction}
          />
        )
      ) : (
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    const canSort = header.column.getCanSort();
                    const sorted = header.column.getIsSorted();
                    return (
                      <th key={header.id}>
                        {header.isPlaceholder ? null : canSort ? (
                          <button
                            type="button"
                            className="th-sort-btn"
                            onClick={header.column.getToggleSortingHandler()}
                          >
                            {flexRender(
                              header.column.columnDef.header,
                              header.getContext(),
                            )}
                            {sorted === "asc" ? (
                              <ArrowUp size={13} aria-hidden="true" />
                            ) : sorted === "desc" ? (
                              <ArrowDown size={13} aria-hidden="true" />
                            ) : (
                              <ArrowUpDown
                                size={13}
                                aria-hidden="true"
                                style={{ opacity: 0.45 }}
                              />
                            )}
                          </button>
                        ) : (
                          flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )
                        )}
                      </th>
                    );
                  })}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row) => (
                <tr key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
