import { MemoryRouter } from "react-router-dom";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "../api";
import { DashboardPage } from "../pages/DashboardPage";
import type { DashboardData } from "../types";

const populatedDashboard: DashboardData = {
  today: "2026-12-03",
  kpis: {
    open_pipeline_value: 125000,
    open_deals_count: 4,
    expected_revenue: 62500,
    won_last_12_months_value: 240000,
    won_last_12_months_count: 3,
    open_follow_ups_count: 2,
    overdue_follow_ups_count: 1,
  },
  stage_funnel: [
    { stage: "New", count: 1, value: 20000 },
    { stage: "Qualified", count: 1, value: 30000 },
    { stage: "Proposal", count: 1, value: 35000 },
    { stage: "Negotiation", count: 1, value: 40000 },
    { stage: "Won", count: 3, value: 240000 },
  ],
  monthly_won: [
    { month: "2026-01", label: "Jan", revenue_won: 0, deals_won: 0 },
    { month: "2026-12", label: "Dec", revenue_won: 240000, deals_won: 3 },
  ],
  open_follow_ups: [
    {
      id: 99,
      kind: "call",
      contact_id: 2,
      contact_name: "Elena Vance",
      deal_id: 8,
      deal_name: "Northstar Pilot",
      description: "Call back on procurement",
      occurred_at: "2026-12-01T10:00:00",
      follow_up_date: "2026-12-02",
      follow_up_done: false,
      is_follow_up_overdue: true,
      is_system: false,
      source_label: null,
      created_at: "2026-12-01T10:00:00",
      updated_at: "2026-12-01T10:00:00",
    },
  ],
  recent_activity: [
    {
      id: 100,
      kind: "stage_change",
      contact_id: null,
      contact_name: null,
      deal_id: 8,
      deal_name: "Northstar Pilot",
      description: "Moved from Proposal to Negotiation",
      occurred_at: "2026-12-03T09:00:00",
      follow_up_date: null,
      follow_up_done: false,
      is_follow_up_overdue: false,
      is_system: true,
      source_label: null,
      created_at: "2026-12-03T09:00:00",
      updated_at: "2026-12-03T09:00:00",
    },
  ],
};

describe("DashboardPage", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders symmetric Bento KPIs, Won stage funnel, overdue follow-up, and completes follow-up", async () => {
    const user = userEvent.setup();
    vi.spyOn(api, "dashboard").mockResolvedValue(populatedDashboard);
    const updateSpy = vi.spyOn(api.activities, "update").mockResolvedValue({
      ...populatedDashboard.open_follow_ups[0],
      follow_up_done: true,
    });

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText("$125,000")).toBeInTheDocument();
    expect(screen.getByText("$62,500")).toBeInTheDocument();
    // Funnel covers New, Qualified, Proposal, Negotiation, Won
    for (const stage of [
      "New",
      "Qualified",
      "Proposal",
      "Negotiation",
      "Won",
    ]) {
      expect(screen.getByText(stage)).toBeInTheDocument();
    }
    expect(screen.getAllByText("1 overdue").length).toBeGreaterThanOrEqual(1);

    await user.click(
      screen.getByRole("button", {
        name: /Mark follow-up done: Call back on procurement/i,
      }),
    );
    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(99, { follow_up_done: true });
    });
  });

  it("renders clear empty states with links when dashboard has zero data", async () => {
    vi.spyOn(api, "dashboard").mockResolvedValue({
      today: "2026-12-03",
      kpis: {
        open_pipeline_value: 0,
        open_deals_count: 0,
        expected_revenue: 0,
        won_last_12_months_value: 0,
        won_last_12_months_count: 0,
        open_follow_ups_count: 0,
        overdue_follow_ups_count: 0,
      },
      stage_funnel: [
        { stage: "New", count: 0, value: 0 },
        { stage: "Qualified", count: 0, value: 0 },
        { stage: "Proposal", count: 0, value: 0 },
        { stage: "Negotiation", count: 0, value: 0 },
        { stage: "Won", count: 0, value: 0 },
      ],
      monthly_won: [],
      open_follow_ups: [],
      recent_activity: [],
    });

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );

    expect(
      await screen.findByText("No won deals in the last 12 months"),
    ).toBeInTheDocument();
    expect(screen.getByText("No open follow-ups")).toBeInTheDocument();
    expect(screen.getByText("No recent activity yet")).toBeInTheDocument();
  });
});
