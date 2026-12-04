import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "../api";
import { DealDetailPage } from "../pages/DealDetailPage";
import { PipelinePage } from "../pages/PipelinePage";
import type { Deal, DealDetail } from "../types";

const dealOne: Deal = {
  id: 1,
  name: "Initial Deal",
  organization_id: 1,
  organization_name: "Northstar",
  main_contact_id: 1,
  main_contact_name: "Elena Vance",
  stage: "New",
  value: 10000,
  probability: 10,
  expected_revenue: 1000,
  close_date: "2027-02-01",
  is_overdue: false,
  position: 0,
  activities_count: 0,
  created_at: "2026-12-01T00:00:00",
  updated_at: "2026-12-01T00:00:00",
};

const dealTwo: Deal = {
  ...dealOne,
  id: 2,
  name: "Second Deal",
};

function DealSwitcher() {
  const navigate = useNavigate();
  return (
    <>
      <button type="button" onClick={() => navigate("/deals/2")}>
        Go second deal
      </button>
      <button type="button" onClick={() => navigate("/deals/999")}>
        Go missing deal
      </button>
    </>
  );
}

describe("Detail navigation & Pipeline error preservation", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("clears stale detail data when navigating to a missing deal ID", async () => {
    const user = userEvent.setup();
    vi.spyOn(api.organizations, "list").mockResolvedValue([]);
    vi.spyOn(api.contacts, "list").mockResolvedValue([]);
    vi.spyOn(api.deals, "get").mockImplementation(async (id) => {
      if (id === 1 || id === 2) {
        const detail: DealDetail = {
          deal: id === 1 ? dealOne : dealTwo,
          organization: null,
          main_contact: null,
          timeline: [],
        };
        return detail;
      }
      throw new Error("Deal not found.");
    });

    render(
      <MemoryRouter initialEntries={["/deals/1"]}>
        <DealSwitcher />
        <Routes>
          <Route path="/deals/:id" element={<DealDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", { name: "Initial Deal" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Edit" }));
    expect(
      screen.getByRole("dialog", { name: "Edit deal" }),
    ).toBeInTheDocument();

    // Navigating to deal 2 closes the open Edit modal instead of leaking it across records
    await user.click(screen.getByRole("button", { name: "Go second deal" }));
    expect(
      await screen.findByRole("heading", { name: "Second Deal" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Go missing deal" }));

    expect(await screen.findByText("Deal not found.")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Second Deal" }),
    ).not.toBeInTheDocument();
  });

  it("preserves error state cleanly when pipeline load runs cleanly on mount", async () => {
    vi.spyOn(api.deals, "list").mockResolvedValue([dealOne]);
    vi.spyOn(api.organizations, "list").mockResolvedValue([]);
    vi.spyOn(api.contacts, "list").mockResolvedValue([]);

    render(
      <MemoryRouter>
        <PipelinePage />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Initial Deal")).toBeInTheDocument();
    const addBtn = screen.getByRole("button", { name: "Add deal to New" });
    await waitFor(() => {
      expect(addBtn).toBeDisabled();
    });
  });
});
