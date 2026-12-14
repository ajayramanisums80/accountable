import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LogActivityForm } from "./LogActivityForm";

describe("LogActivityForm", () => {
  it("starts when it happened as now and won't take a time later than now", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<LogActivityForm target={{ contact_id: 1 }} onSubmit={onSubmit} />);
    const when = screen.getByLabelText(/When it happened/) as HTMLInputElement;
    expect(when.value).toBe("2026-12-14T10:00");
    expect(when.max).toBe("2026-12-14T10:00");
    await userEvent.type(screen.getByLabelText(/Description/), "Called");
    fireEvent.change(when, { target: { value: "2026-12-15T09:00" } });
    await userEvent.click(screen.getByRole("button", { name: "Log activity" }));
    expect(await screen.findByText("When it happened can't be later than now")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("logs on its target with the picked type", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<LogActivityForm target={{ deal_id: 4 }} onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole("button", { name: "Call" }));
    await userEvent.type(screen.getByLabelText(/Description/), "Talked pricing");
    await userEvent.click(screen.getByRole("button", { name: "Log activity" }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        kind: "call",
        description: "Talked pricing",
        occurred_at: "2026-12-14T10:00",
        follow_up_date: null,
        done: false,
        deal_id: 4,
      }),
    );
  });

  it("shows Done only once there's a follow-up date", async () => {
    render(<LogActivityForm target={{ contact_id: 1 }} onSubmit={vi.fn()} />);
    expect(screen.queryByLabelText("Done")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Follow-up date"), { target: { value: "2026-12-16" } });
    expect(await screen.findByLabelText("Done")).toBeInTheDocument();
  });

  it("on an organization's page, lists its contacts and deals in About and needs one", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <LogActivityForm
        about={[
          { value: "contact:3", label: "Jane Doe", group: "Contacts" },
          { value: "deal:8", label: "Big order", group: "Deals" },
        ]}
        onSubmit={onSubmit}
      />,
    );
    const about = screen.getByLabelText(/About/);
    expect([...about.querySelectorAll("optgroup")].map((g) => g.label)).toEqual(["Contacts", "Deals"]);
    await userEvent.type(screen.getByLabelText(/Description/), "Met them");
    await userEvent.click(screen.getByRole("button", { name: "Log activity" }));
    expect(await screen.findByText("Pick a contact or deal")).toBeInTheDocument();
    await userEvent.selectOptions(about, "deal:8");
    await userEvent.click(screen.getByRole("button", { name: "Log activity" }));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ deal_id: 8 })));
  });
});
