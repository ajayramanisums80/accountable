import { MemoryRouter } from "react-router-dom";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "../api";
import App from "../App";
import { ContactsPage } from "../pages/ContactsPage";
import { DealsPage } from "../pages/DealsPage";
import { OrganizationsPage } from "../pages/OrganizationsPage";
import type { Contact, Deal, Organization } from "../types";

const sampleOrg: Organization = {
  id: 1,
  name: "Northstar Mfg",
  website: "https://northstar.example",
  industry: "Manufacturing",
  notes: "Key partner",
  contacts_count: 1,
  deals_count: 1,
  open_deals_count: 1,
  open_deals_value: 25000,
  created_at: "2026-01-01T00:00:00",
  updated_at: "2026-01-01T00:00:00",
};

const sampleContact: Contact = {
  id: 10,
  name: "Elena Vance",
  email: "elena@northstar.example",
  phone: "+1-555-0101",
  job_title: "VP Operations",
  organization_id: 1,
  organization_name: "Northstar Mfg",
  status: "lead",
  deals_count: 1,
  activities_count: 0,
  created_at: "2026-01-01T00:00:00",
  updated_at: "2026-01-01T00:00:00",
};

const sampleDeal: Deal = {
  id: 20,
  name: "Northstar Expansion",
  organization_id: 1,
  organization_name: "Northstar Mfg",
  main_contact_id: 10,
  main_contact_name: "Elena Vance",
  stage: "Proposal",
  value: 25000,
  probability: 50,
  expected_revenue: 12500,
  close_date: "2026-02-01",
  is_overdue: true,
  position: 0,
  activities_count: 2,
  created_at: "2026-01-01T00:00:00",
  updated_at: "2026-01-01T00:00:00",
};

describe("List pages and App router", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders OrganizationsPage, searches, opens create modal, and handles delete confirmation", async () => {
    const user = userEvent.setup();
    const listSpy = vi
      .spyOn(api.organizations, "list")
      .mockResolvedValue([sampleOrg]);
    const removeSpy = vi.spyOn(api.organizations, "remove").mockResolvedValue({
      deleted_id: 1,
      unlinked_contacts: 1,
      unlinked_deals: 1,
    });

    render(
      <MemoryRouter>
        <OrganizationsPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Northstar Mfg")).toBeInTheDocument();
    expect(screen.getByText("1 ($25,000)")).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText(
      /Search organizations by name/i,
    );
    await user.type(searchInput, "North");
    await waitFor(() => {
      expect(listSpy).toHaveBeenCalledWith("North", expect.any(AbortSignal));
    });

    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(
      screen.getByText(
        "Deleting this organization will unlink 1 contact(s) and 1 deal(s) (they will remain without an organization).",
      ),
    ).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Delete" }).at(-1)!);
    await waitFor(() => {
      expect(removeSpy).toHaveBeenCalledWith(1);
    });

    await user.click(screen.getByRole("button", { name: "Add organization" }));
    await user.type(screen.getByLabelText("Name *"), "Harborline");
    const createOrgSpy = vi
      .spyOn(api.organizations, "create")
      .mockResolvedValue(sampleOrg);
    await user.click(
      screen.getByRole("button", { name: "Create organization" }),
    );
    await waitFor(() => expect(createOrgSpy).toHaveBeenCalled());

    await user.click(screen.getAllByRole("button", { name: "Edit" })[0]);
    const updateOrgSpy = vi
      .spyOn(api.organizations, "update")
      .mockResolvedValue(sampleOrg);
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(updateOrgSpy).toHaveBeenCalled());
  });

  it("renders ContactsPage, filters by status, and confirms contact deletion", async () => {
    const user = userEvent.setup();
    const contactsListSpy = vi
      .spyOn(api.contacts, "list")
      .mockResolvedValue([sampleContact]);
    vi.spyOn(api.organizations, "list").mockResolvedValue([sampleOrg]);
    const removeSpy = vi.spyOn(api.contacts, "remove").mockResolvedValue({
      deleted_id: 10,
      deleted_activities: 0,
      unlinked_deals: 1,
    });

    render(
      <MemoryRouter>
        <ContactsPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Elena Vance")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Customer" }));
    await waitFor(() => {
      expect(contactsListSpy).toHaveBeenCalledWith(
        { status: "customer", search: "" },
        expect.any(AbortSignal),
      );
    });

    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(
      screen.getByText(
        "Deleting this contact will permanently delete 0 activity/activities and unlink them from 1 deal(s).",
      ),
    ).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Delete" }).at(-1)!);
    await waitFor(() => {
      expect(removeSpy).toHaveBeenCalledWith(10);
    });

    await user.click(screen.getByRole("button", { name: "Add contact" }));
    await user.type(screen.getByLabelText("Name *"), "Marcus Reed");
    await user.type(screen.getByLabelText("Email *"), "marcus@example.com");
    const createContactSpy = vi
      .spyOn(api.contacts, "create")
      .mockResolvedValue(sampleContact);
    await user.click(screen.getByRole("button", { name: "Create contact" }));
    await waitFor(() => expect(createContactSpy).toHaveBeenCalled());

    await user.click(screen.getAllByRole("button", { name: "Edit" })[0]);
    const updateContactSpy = vi
      .spyOn(api.contacts, "update")
      .mockResolvedValue(sampleContact);
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(updateContactSpy).toHaveBeenCalled());
  });

  it("renders DealsPage with overdue badge and handles deal creation and deletion", async () => {
    const user = userEvent.setup();
    vi.spyOn(api.deals, "list").mockResolvedValue([sampleDeal]);
    vi.spyOn(api.organizations, "list").mockResolvedValue([sampleOrg]);
    vi.spyOn(api.contacts, "list").mockResolvedValue([sampleContact]);
    const createDealSpy = vi
      .spyOn(api.deals, "create")
      .mockResolvedValue(sampleDeal);
    const removeDealSpy = vi.spyOn(api.deals, "remove").mockResolvedValue({
      deleted_id: 20,
      deleted_activities: 2,
    });

    render(
      <MemoryRouter>
        <DealsPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Northstar Expansion")).toBeInTheDocument();
    expect(screen.getByText("Overdue")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Add deal" }));
    await user.type(screen.getByLabelText("Deal name *"), "Renewal Contract");
    await user.selectOptions(screen.getByLabelText("Organization *"), "1");
    await user.selectOptions(screen.getByLabelText("Main contact *"), "10");
    await user.type(screen.getByLabelText("Value (USD) *"), "15000");
    await user.click(screen.getByRole("button", { name: "Create deal" }));
    await waitFor(() => {
      expect(createDealSpy).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Renewal Contract", value: 15000 }),
      );
    });

    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(
      screen.getByText(
        "Deleting this deal will permanently delete 2 activity/activities.",
      ),
    ).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Delete" }).at(-1)!);
    await waitFor(() => {
      expect(removeDealSpy).toHaveBeenCalledWith(20);
    });

    await user.click(screen.getAllByRole("button", { name: "Edit" })[0]);
    const updateDealSpy = vi
      .spyOn(api.deals, "update")
      .mockResolvedValue(sampleDeal);
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() =>
      expect(updateDealSpy).toHaveBeenCalledWith(20, expect.any(Object)),
    );

    const listDealsSpy = vi.spyOn(api.deals, "list").mockResolvedValue([]);
    await user.type(screen.getByPlaceholderText(/Search deals/i), "NoSuchDeal");
    await waitFor(() => expect(listDealsSpy).toHaveBeenCalled());
    await user.click(
      await screen.findByRole("button", { name: "Clear search" }),
    );
  });

  it("renders App root routes cleanly", async () => {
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
      stage_funnel: [],
      monthly_won: [],
      open_follow_ups: [],
      recent_activity: [],
    });

    window.history.pushState({}, "", "/");
    render(<App />);
    expect(
      await screen.findByRole("heading", { name: "Sales overview" }),
    ).toBeInTheDocument();
  });
});
