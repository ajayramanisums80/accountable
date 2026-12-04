import { MemoryRouter } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ActivityTimeline } from "../components/ActivityTimeline";
import type { Activity } from "../types";

const sampleActivities: Activity[] = [
  {
    id: 1,
    kind: "stage_change",
    contact_id: null,
    contact_name: null,
    deal_id: 5,
    deal_name: "Harborline Hub",
    description: "Moved from Proposal to Negotiation",
    occurred_at: "2026-12-03T10:00:00",
    follow_up_date: null,
    follow_up_done: false,
    is_follow_up_overdue: false,
    is_system: true,
    source_label: "Deal: Harborline Hub",
    created_at: "2026-12-03T10:00:00",
    updated_at: "2026-12-03T10:00:00",
  },
  {
    id: 2,
    kind: "call",
    contact_id: 3,
    contact_name: "Hannah Abbott",
    deal_id: null,
    deal_name: null,
    description: "Reviewed security terms",
    occurred_at: "2026-12-02T14:00:00",
    follow_up_date: "2026-12-01",
    follow_up_done: false,
    is_follow_up_overdue: true,
    is_system: false,
    source_label: "Contact: Hannah Abbott",
    created_at: "2026-12-02T14:00:00",
    updated_at: "2026-12-02T14:00:00",
  },
];

describe("ActivityTimeline", () => {
  it("renders edit/delete/toggle on manual entries, hides controls on system stage_change entries, and renders source chips", () => {
    render(
      <MemoryRouter>
        <ActivityTimeline
          activities={sampleActivities}
          showSourceChip
          onToggleFollowUp={vi.fn()}
          onEdit={vi.fn()}
          onDelete={vi.fn()}
        />
      </MemoryRouter>,
    );

    expect(
      screen.getByText("Moved from Proposal to Negotiation"),
    ).toBeInTheDocument();
    expect(screen.getByText("Reviewed security terms")).toBeInTheDocument();
    expect(screen.getByText("Deal: Harborline Hub")).toBeInTheDocument();
    expect(screen.getByText("Contact: Hannah Abbott")).toBeInTheDocument();

    // Only one Edit button, one Delete button, and one checkbox (from manual entry #2)
    expect(screen.getAllByRole("button", { name: "Edit" })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: "Delete" })).toHaveLength(1);
    expect(screen.getAllByRole("checkbox")).toHaveLength(1);
  });
});
