import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ColumnDef } from "@tanstack/react-table";
import { describe, expect, it, vi } from "vitest";

import { DataTable } from "../components/DataTable";

interface Row {
  id: number;
  name: string;
  amount: number;
}

const columns: ColumnDef<Row, unknown>[] = [
  { accessorKey: "name", header: "Name" },
  { accessorKey: "amount", header: "Amount" },
];

function Harness({ rows }: { rows: Row[] }) {
  const [search, setSearch] = useState("");
  const filtered = rows.filter((r) =>
    r.name.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <DataTable
      data={filtered}
      columns={columns}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search items"
      onClearFilters={() => setSearch("")}
      emptyTitle="No items yet"
      emptyDescription="Create an item first."
      noResultsTitle="No matching items"
      clearLabel="Clear search"
    />
  );
}

describe("DataTable", () => {
  it("sorts columns and shows clear-search empty state on zero hits", async () => {
    const user = userEvent.setup();
    render(
      <Harness
        rows={[
          { id: 1, name: "Zeta", amount: 100 },
          { id: 2, name: "Alpha", amount: 300 },
        ]}
      />,
    );

    const nameSort = screen.getByRole("button", { name: /Name/i });
    await user.click(nameSort);
    const cells = screen.getAllByRole("cell");
    expect(cells[0]).toHaveTextContent("Alpha");

    const searchInput = screen.getByPlaceholderText("Search items");
    await user.type(searchInput, "nope");
    expect(screen.getByText("No matching items")).toBeInTheDocument();

    const clearBtn = screen.getByRole("button", { name: "Clear search" });
    await user.click(clearBtn);
    expect(screen.getByText("Zeta")).toBeInTheDocument();
  });

  it("renders initial empty state when unfiltered dataset is empty", () => {
    render(
      <DataTable
        data={[]}
        columns={columns}
        searchValue=""
        onSearchChange={vi.fn()}
        searchPlaceholder="Search"
        emptyTitle="No organizations yet"
        emptyDescription="Add your first organization."
        emptyAction={<button type="button">Add organization</button>}
      />,
    );
    expect(screen.getByText("No organizations yet")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Add organization" }),
    ).toBeInTheDocument();
  });
});
