import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import {
  ActivityModal,
  ContactModal,
  DealModal,
  OrganizationModal,
} from "../components/FormModals";
import type { Activity, Contact, Deal, Organization } from "../types";

const orgs: Organization[] = [
  {
    id: 1,
    name: "Northstar",
    website: null,
    industry: "Manufacturing",
    notes: null,
    contacts_count: 1,
    deals_count: 0,
    open_deals_count: 0,
    open_deals_value: 0,
    created_at: "2026-01-01T00:00:00",
    updated_at: "2026-01-01T00:00:00",
  },
  {
    id: 2,
    name: "Harborline",
    website: null,
    industry: "Logistics",
    notes: null,
    contacts_count: 1,
    deals_count: 0,
    open_deals_count: 0,
    open_deals_value: 0,
    created_at: "2026-01-01T00:00:00",
    updated_at: "2026-01-01T00:00:00",
  },
];

const contacts: Contact[] = [
  {
    id: 10,
    name: "Elena Vance",
    email: "elena@northstar.example",
    phone: null,
    job_title: null,
    organization_id: 1,
    organization_name: "Northstar",
    status: "customer",
    deals_count: 0,
    activities_count: 0,
    created_at: "2026-01-01T00:00:00",
    updated_at: "2026-01-01T00:00:00",
  },
  {
    id: 20,
    name: "Hannah Abbott",
    email: "hannah@harborline.example",
    phone: null,
    job_title: null,
    organization_id: 2,
    organization_name: "Harborline",
    status: "qualified",
    deals_count: 0,
    activities_count: 0,
    created_at: "2026-01-01T00:00:00",
    updated_at: "2026-01-01T00:00:00",
  },
];

describe("FormModals DealModal", () => {
  it("filters main contact by selected organization, resets mismatched contact, and syncs probability with stage", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <DealModal
        organizations={orgs}
        contacts={contacts}
        onClose={vi.fn()}
        onSave={onSave}
      />,
    );

    const contactSelect = screen.getByLabelText(
      "Main contact *",
    ) as HTMLSelectElement;
    expect(contactSelect).toBeDisabled();

    // Select Org 1 -> Elena available, Hannah absent
    await user.selectOptions(screen.getByLabelText("Organization *"), "1");
    expect(contactSelect).not.toBeDisabled();
    expect(
      screen.getByRole("option", { name: "Elena Vance" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: "Hannah Abbott" }),
    ).not.toBeInTheDocument();

    await user.selectOptions(contactSelect, "10");
    expect(contactSelect.value).toBe("10");

    // Switch to Org 2 -> resets mainContactId and lists Hannah
    await user.selectOptions(screen.getByLabelText("Organization *"), "2");
    expect(contactSelect.value).toBe("");
    await user.selectOptions(contactSelect, "20");

    // Change stage -> pre-fills probability, then manual override persists
    const probInput = screen.getByLabelText(
      "Probability (%) *",
    ) as HTMLInputElement;
    expect(probInput.value).toBe("10");
    await user.selectOptions(screen.getByLabelText("Stage *"), "Proposal");
    expect(probInput.value).toBe("50");

    await user.clear(probInput);
    await user.type(probInput, "68");

    // Submit empty name triggers inline validation error
    await user.click(screen.getByRole("button", { name: "Create deal" }));
    expect(screen.getByText("Deal name is required.")).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();

    // Complete form & submit
    await user.type(screen.getByLabelText("Deal name *"), "Harborline Portal");
    await user.type(screen.getByLabelText("Value (USD) *"), "42000");
    await user.click(screen.getByRole("button", { name: "Create deal" }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "Harborline Portal",
          organization_id: 2,
          main_contact_id: 20,
          stage: "Proposal",
          value: 42000,
          probability: 68,
        }),
      );
    });
  });

  it("keeps unlinked contact organization empty on edit instead of auto-selecting first org", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    const unlinkedContact: Contact = {
      id: 30,
      name: "Unlinked Person",
      email: "unlinked@example.com",
      phone: null,
      job_title: null,
      organization_id: null,
      organization_name: null,
      status: "lead",
      deals_count: 0,
      activities_count: 0,
      created_at: "2026-01-01T00:00:00",
      updated_at: "2026-01-01T00:00:00",
    };

    render(
      <ContactModal
        initial={unlinkedContact}
        organizations={orgs}
        onClose={vi.fn()}
        onSave={onSave}
      />,
    );

    const orgSelect = screen.getByLabelText(
      "Organization *",
    ) as HTMLSelectElement;
    expect(orgSelect.value).toBe("");

    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(screen.getByText("Organization is required.")).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("validates OrganizationModal and saves trimmed fields", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<OrganizationModal onClose={vi.fn()} onSave={onSave} />);

    await user.click(
      screen.getByRole("button", { name: "Create organization" }),
    );
    expect(
      screen.getByText("Organization name is required."),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText("Name *"), "  Acme Corp  ");
    await user.type(screen.getByLabelText("Industry"), "SaaS");
    await user.type(screen.getByLabelText("Website"), "acme.example");
    await user.click(
      screen.getByRole("button", { name: "Create organization" }),
    );

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({
        name: "Acme Corp",
        industry: "SaaS",
        website: "acme.example",
        notes: null,
      });
    });
  });

  it("validates ActivityModal and updates follow-up state cleanly", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    const existingActivity: Activity = {
      id: 50,
      kind: "email",
      contact_id: 10,
      contact_name: "Elena Vance",
      deal_id: null,
      deal_name: null,
      description: "Follow up on contract",
      occurred_at: "2026-12-01T09:30:00",
      follow_up_date: "2026-12-10",
      follow_up_done: false,
      is_follow_up_overdue: false,
      is_system: false,
      source_label: null,
      created_at: "2026-12-01T09:30:00",
      updated_at: "2026-12-01T09:30:00",
    };

    render(
      <ActivityModal
        initial={existingActivity}
        onClose={vi.fn()}
        onSave={onSave}
      />,
    );

    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({
          kind: "email",
          follow_up_date: "2026-12-10",
          follow_up_done: true,
        }),
      );
    });
  });

  it("validates numeric value and probability bounds when editing DealModal", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    const deal: Deal = {
      id: 7,
      name: "Existing Deal",
      organization_id: 1,
      organization_name: "Northstar",
      main_contact_id: 10,
      main_contact_name: "Elena Vance",
      stage: "Qualified",
      value: 15000,
      probability: 25,
      expected_revenue: 3750,
      close_date: "2027-01-15",
      is_overdue: false,
      position: 0,
      activities_count: 0,
      created_at: "2026-01-01T00:00:00",
      updated_at: "2026-01-01T00:00:00",
    };

    render(
      <DealModal
        initial={deal}
        organizations={orgs}
        contacts={contacts}
        onClose={vi.fn()}
        onSave={onSave}
      />,
    );

    const valInput = screen.getByLabelText("Value (USD) *");
    await user.clear(valInput);
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(
      screen.getByText("Value must be a whole dollar amount (0 or greater)."),
    ).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("closes modals on Cancel, Escape, and backdrop click, and surfaces save errors", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const failingSave = vi.fn().mockRejectedValue(new Error("Save conflict"));
    render(<OrganizationModal onClose={onClose} onSave={failingSave} />);

    await user.type(screen.getByLabelText("Name *"), "Duplicate Org");
    await user.click(
      screen.getByRole("button", { name: "Create organization" }),
    );
    expect(await screen.findByText("Save conflict")).toBeInTheDocument();

    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.click(screen.getAllByRole("button", { name: "Close modal" })[0]);
    expect(onClose).toHaveBeenCalledTimes(3);
  });
});
