import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router";
import { DataTable, type Column } from "./DataTable";

type Org = { id: number; name: string; industry: string | null; deals: number; last: string | null };

const rows: Org[] = [
  { id: 1, name: "Bluejay Software", industry: "Software", deals: 2, last: "2026-12-10T09:00:00" },
  { id: 2, name: "Acme", industry: null, deals: 10, last: null },
  { id: 3, name: "Copperleaf Hotels", industry: "Hospitality", deals: 1, last: "2026-11-01T09:00:00" },
];

const columns: Column<Org>[] = [
  { id: "name", header: "Name", value: (r) => r.name, searchable: true },
  { id: "industry", header: "Industry", value: (r) => r.industry, searchable: true },
  { id: "deals", header: "Open deals", value: (r) => r.deals, align: "right" },
  { id: "last", header: "Last activity", value: (r) => r.last },
];

// Shows the address's query string, so tests can read what the table put there.
function Where() {
  return <output data-testid="where">{useLocation().search}</output>;
}

function where(): string {
  return screen.getByTestId("where").textContent ?? "";
}

function setup(initial = "/", extra: Partial<Parameters<typeof DataTable<Org>>[0]> = {}) {
  const handlers = { onOpen: vi.fn(), onEdit: vi.fn(), onDelete: vi.fn() };
  render(
    <MemoryRouter initialEntries={[initial]}>
      <DataTable
        rows={rows}
        columns={columns}
        rowId={(r) => r.id}
        rowLabel={(r) => r.name}
        defaultSort={{ id: "name" }}
        noun={{ one: "organization", many: "organizations" }}
        {...handlers}
        {...extra}
      />
      <Where />
    </MemoryRouter>,
  );
  return handlers;
}

function names() {
  return screen.getAllByTestId("table-row").map((row) => within(row).getAllByRole("cell")[0]!.textContent);
}

describe("DataTable", () => {
  it("sorts by the default column and shows the row count", () => {
    setup();
    expect(names()).toEqual(["Acme", "Bluejay Software", "Copperleaf Hotels"]);
    expect(screen.getByTestId("row-count")).toHaveTextContent("3 organizations");
  });

  it("searches any text column as you type, and keeps the search in the URL", async () => {
    setup();
    await userEvent.type(screen.getByRole("searchbox", { name: "Search organizations" }), "hosp");
    expect(names()).toEqual(["Copperleaf Hotels"]);
    expect(screen.getByTestId("row-count")).toHaveTextContent("1 organization");
    expect(where()).toContain("q=hosp");
  });

  it("sorts on a heading click, and the other way on a second click", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Open deals" }));
    expect(names()).toEqual(["Copperleaf Hotels", "Bluejay Software", "Acme"]);
    expect(where()).toContain("sort=deals");
    await userEvent.click(screen.getByRole("button", { name: /Open deals/ }));
    expect(names()).toEqual(["Acme", "Bluejay Software", "Copperleaf Hotels"]);
    expect(where()).toContain("dir=desc");
  });

  it("keeps empty values last in both directions", async () => {
    setup("/?sort=last&dir=asc");
    expect(names()).toEqual(["Copperleaf Hotels", "Bluejay Software", "Acme"]);
    await userEvent.click(screen.getByRole("button", { name: /Last activity/ }));
    expect(names()).toEqual(["Bluejay Software", "Copperleaf Hotels", "Acme"]);
  });

  it("reads search and sort from the URL", () => {
    setup("/?q=o&sort=name&dir=desc");
    expect(names()).toEqual(["Copperleaf Hotels", "Bluejay Software"]);
  });

  it("shows the empty state, and its clear link clears the search and filters in one go", async () => {
    setup("/?q=zzz&status=lead", { filterParams: ["status"], filtersActive: true });
    expect(screen.getByTestId("table-empty")).toHaveTextContent("No organizations match your search.");
    await userEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(names()).toHaveLength(3);
    expect(where()).not.toContain("q=");
    expect(where()).not.toContain("status=");
  });

  it("opens a row on click, and edits or deletes without opening it", async () => {
    const handlers = setup();
    await userEvent.click(screen.getByText("Acme"));
    expect(handlers.onOpen).toHaveBeenCalledWith(rows[1]);
    await userEvent.click(screen.getByRole("button", { name: "Edit Bluejay Software" }));
    expect(handlers.onEdit).toHaveBeenCalledWith(rows[0]);
    await userEvent.click(screen.getByRole("button", { name: "Delete Copperleaf Hotels" }));
    expect(handlers.onDelete).toHaveBeenCalledWith(rows[2]);
    expect(handlers.onOpen).toHaveBeenCalledTimes(1);
  });

  it("says so when there are no records at all", () => {
    render(
      <MemoryRouter>
        <DataTable
          rows={[] as Org[]}
          columns={columns}
          rowId={(r) => r.id}
          rowLabel={(r) => r.name}
          defaultSort={{ id: "name" }}
          noun={{ one: "organization", many: "organizations" }}
          onOpen={vi.fn()}
          onEdit={vi.fn()}
          onDelete={vi.fn()}
        />
      </MemoryRouter>,
    );
    expect(screen.getByTestId("table-empty")).toHaveTextContent("No organizations yet.");
  });
});
