import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { Timeline } from "./Timeline";
import type { Activity } from "./api";

function entry(values: Partial<Activity>): Activity {
  return {
    id: 1,
    kind: "note",
    description: "Talked",
    occurred_at: "2026-12-14T09:00:00",
    follow_up_date: null,
    done: false,
    contact_id: 3,
    contact_name: "Jane Doe",
    deal_id: null,
    deal_name: null,
    from_stage: null,
    to_stage: null,
    auto: false,
    created_at: "",
    updated_at: "",
    ...values,
  };
}

const entries = [
  entry({ id: 1, kind: "call", description: "Called about pricing", follow_up_date: "2026-12-16" }),
  entry({
    id: 2,
    kind: "stage_change",
    description: "Moved from Proposal to Negotiation",
    auto: true,
    contact_id: null,
    contact_name: null,
    deal_id: 8,
    deal_name: "Big order",
  }),
];

function setup(showAbout = false) {
  const handlers = {
    onEdit: vi.fn(),
    onDelete: vi.fn().mockResolvedValue(undefined),
    onSetDone: vi.fn().mockResolvedValue(undefined),
  };
  render(
    <MemoryRouter>
      <Timeline entries={entries} showAbout={showAbout} {...handlers} />
    </MemoryRouter>,
  );
  return handlers;
}

describe("Timeline", () => {
  it("gives logged entries edit, delete and a follow-up checkbox", async () => {
    const handlers = setup();
    const logged = screen.getAllByTestId("timeline-entry")[0]!;
    expect(within(logged).getByRole("button", { name: "Edit activity" })).toBeInTheDocument();
    expect(within(logged).getByRole("button", { name: "Delete activity" })).toBeInTheDocument();
    expect(within(logged).getByText("Today, 9:00 AM")).toBeInTheDocument();
    await userEvent.click(within(logged).getByRole("checkbox", { name: "Mark done" }));
    expect(handlers.onSetDone).toHaveBeenCalledWith(1, true);
  });

  it("gives the app's own entries none of these, and marks them as different", () => {
    setup();
    const auto = screen.getAllByTestId("timeline-entry")[1]!;
    expect(auto).toHaveAttribute("data-entry", "auto");
    expect(within(auto).queryByRole("button")).not.toBeInTheDocument();
    expect(within(auto).queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("names each entry's contact or deal on an organization's timeline", () => {
    setup(true);
    const [logged, auto] = screen.getAllByTestId("timeline-entry");
    expect(within(logged!).getByTestId("entry-about")).toHaveTextContent("Jane Doe");
    expect(within(auto!).getByTestId("entry-about")).toHaveTextContent("Big order");
  });

  it("asks before deleting", async () => {
    const handlers = setup();
    await userEvent.click(screen.getAllByRole("button", { name: "Delete activity" })[0]!);
    const dialog = await screen.findByRole("dialog", { name: "Delete activity" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Delete activity" }));
    expect(handlers.onDelete).toHaveBeenCalledWith(1);
  });

  it("says when there's nothing to show", () => {
    render(<Timeline entries={[]} onEdit={vi.fn()} onDelete={vi.fn()} onSetDone={vi.fn()} />);
    expect(screen.getByText("No activity yet")).toBeInTheDocument();
  });
});
