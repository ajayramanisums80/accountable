import { MemoryRouter, Route, Routes } from "react-router-dom";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "../api";
import { ContactDetailPage } from "../pages/ContactDetailPage";
import { DealDetailPage } from "../pages/DealDetailPage";
import { OrganizationDetailPage } from "../pages/OrganizationDetailPage";
import type { Activity, Contact, Deal, Organization } from "../types";

const sampleOrg: Organization = {
  id: 1,
  name: "Northstar Mfg",
  website: "https://northstar.example",
  industry: "Manufacturing",
  notes: "Enterprise automation customer",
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
  status: "customer",
  deals_count: 1,
  activities_count: 1,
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
  activities_count: 1,
  created_at: "2026-01-01T00:00:00",
  updated_at: "2026-01-01T00:00:00",
};

const manualActivity: Activity = {
  id: 30,
  kind: "call",
  contact_id: 10,
  contact_name: "Elena Vance",
  deal_id: 20,
  deal_name: "Northstar Expansion",
  description: "Confirmed Q2 budget approval",
  occurred_at: "2026-12-02T10:00:00",
  follow_up_date: "2026-12-10",
  follow_up_done: false,
  is_follow_up_overdue: false,
  is_system: false,
  source_label: "Deal: Northstar Expansion",
  created_at: "2026-12-02T10:00:00",
  updated_at: "2026-12-02T10:00:00",
};

describe("Detail pages behavior", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders OrganizationDetailPage with rolled-up timeline, edits org, adds contact/deal, toggles activity, and deletes org", async () => {
    const user = userEvent.setup();
    vi.spyOn(api.organizations, "get").mockResolvedValue({
      organization: sampleOrg,
      contacts: [sampleContact],
      deals: [sampleDeal],
      timeline: [manualActivity],
    });
    vi.spyOn(api.organizations, "list").mockResolvedValue([sampleOrg]);
    vi.spyOn(api.contacts, "list").mockResolvedValue([sampleContact]);
    const updateOrgSpy = vi
      .spyOn(api.organizations, "update")
      .mockResolvedValue(sampleOrg);
    const createContactSpy = vi
      .spyOn(api.contacts, "create")
      .mockResolvedValue(sampleContact);
    const updateActSpy = vi
      .spyOn(api.activities, "update")
      .mockResolvedValue({ ...manualActivity, follow_up_done: true });
    const removeOrgSpy = vi
      .spyOn(api.organizations, "remove")
      .mockResolvedValue({
        deleted_id: 1,
        unlinked_contacts: 1,
        unlinked_deals: 1,
      });

    render(
      <MemoryRouter initialEntries={["/organizations/1"]}>
        <Routes>
          <Route
            path="/organizations/:id"
            element={<OrganizationDetailPage />}
          />
          <Route
            path="/organizations"
            element={<div>Organizations home</div>}
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", { name: "Northstar Mfg" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Enterprise automation customer"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Confirmed Q2 budget approval"),
    ).toBeInTheDocument();
    expect(screen.getByText("Overdue")).toBeInTheDocument();

    // Edit organization
    await user.click(screen.getAllByRole("button", { name: "Edit" })[0]);
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => {
      expect(updateOrgSpy).toHaveBeenCalledWith(1, expect.any(Object));
    });

    // Quick add contact pre-fills this organization
    await user.click(screen.getByRole("button", { name: "Add contact" }));
    await user.type(screen.getByLabelText("Name *"), "Marcus Reed");
    await user.type(
      screen.getByLabelText("Email *"),
      "marcus@northstar.example",
    );
    await user.click(screen.getByRole("button", { name: "Create contact" }));
    await waitFor(() => {
      expect(createContactSpy).toHaveBeenCalledWith(
        expect.objectContaining({ organization_id: 1 }),
      );
    });

    // Toggle follow-up in rolled-up timeline
    await user.click(screen.getByRole("checkbox"));
    await waitFor(() => {
      expect(updateActSpy).toHaveBeenCalledWith(30, { follow_up_done: true });
    });

    // Delete organization shows exact unlink message and navigates
    await user.click(screen.getAllByRole("button", { name: "Delete" })[0]);
    expect(
      screen.getByText(
        "Deleting this organization will unlink 1 contact(s) and 1 deal(s) (they will remain without an organization).",
      ),
    ).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Delete" }).at(-1)!);
    await waitFor(() => {
      expect(removeOrgSpy).toHaveBeenCalledWith(1);
    });
    expect(await screen.findByText("Organizations home")).toBeInTheDocument();
  });

  it("adds deal and edits/deletes manual activity on OrganizationDetailPage", async () => {
    const user = userEvent.setup();
    vi.spyOn(api.organizations, "get").mockResolvedValue({
      organization: sampleOrg,
      contacts: [sampleContact],
      deals: [sampleDeal],
      timeline: [manualActivity],
    });
    vi.spyOn(api.organizations, "list").mockResolvedValue([sampleOrg]);
    vi.spyOn(api.contacts, "list").mockResolvedValue([sampleContact]);
    const createDealSpy = vi
      .spyOn(api.deals, "create")
      .mockResolvedValue(sampleDeal);
    const updateActSpy = vi
      .spyOn(api.activities, "update")
      .mockResolvedValue(manualActivity);
    const removeActSpy = vi
      .spyOn(api.activities, "remove")
      .mockResolvedValue({ deleted_id: 30 });

    render(
      <MemoryRouter initialEntries={["/organizations/1"]}>
        <Routes>
          <Route
            path="/organizations/:id"
            element={<OrganizationDetailPage />}
          />
        </Routes>
      </MemoryRouter>,
    );

    await screen.findByRole("heading", { name: "Northstar Mfg" });
    await user.click(screen.getByRole("button", { name: "Add deal" }));
    await user.type(screen.getByLabelText("Deal name *"), "Add-on Pack");
    await user.selectOptions(screen.getByLabelText("Main contact *"), "10");
    await user.type(screen.getByLabelText("Value (USD) *"), "5000");
    await user.click(screen.getByRole("button", { name: "Create deal" }));
    await waitFor(() => expect(createDealSpy).toHaveBeenCalled());

    await user.click(screen.getAllByRole("button", { name: "Edit" })[1]);
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(updateActSpy).toHaveBeenCalled());

    await user.click(screen.getAllByRole("button", { name: "Delete" })[1]);
    await user.click(screen.getAllByRole("button", { name: "Delete" }).at(-1)!);
    await waitFor(() => expect(removeActSpy).toHaveBeenCalledWith(30));
  });

  it("renders ContactDetailPage, logs activity, edits contact, and deletes contact", async () => {
    const user = userEvent.setup();
    vi.spyOn(api.contacts, "get").mockResolvedValue({
      contact: sampleContact,
      organization: sampleOrg,
      deals: [sampleDeal],
      timeline: [manualActivity],
    });
    vi.spyOn(api.organizations, "list").mockResolvedValue([sampleOrg]);
    const updateContactSpy = vi
      .spyOn(api.contacts, "update")
      .mockResolvedValue(sampleContact);
    const createActivitySpy = vi
      .spyOn(api.activities, "create")
      .mockResolvedValue(manualActivity);
    const removeContactSpy = vi
      .spyOn(api.contacts, "remove")
      .mockResolvedValue({
        deleted_id: 10,
        deleted_activities: 1,
        unlinked_deals: 1,
      });

    render(
      <MemoryRouter initialEntries={["/contacts/10"]}>
        <Routes>
          <Route path="/contacts/:id" element={<ContactDetailPage />} />
          <Route path="/contacts" element={<div>Contacts home</div>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", { name: "Elena Vance" }),
    ).toBeInTheDocument();
    expect(screen.getByText("VP Operations")).toBeInTheDocument();

    // Edit contact
    await user.click(screen.getAllByRole("button", { name: "Edit" })[0]);
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => {
      expect(updateContactSpy).toHaveBeenCalledWith(10, expect.any(Object));
    });

    // Log new activity
    await user.click(screen.getByRole("button", { name: "Log activity" }));
    const activityDialog = screen.getByRole("dialog", { name: "Log activity" });
    await user.type(
      within(activityDialog).getByLabelText("Description *"),
      "Sent pricing sheet",
    );
    await user.click(
      within(activityDialog).getByRole("button", { name: "Log activity" }),
    );
    await waitFor(() => {
      expect(createActivitySpy).toHaveBeenCalledWith(
        expect.objectContaining({
          contact_id: 10,
          description: "Sent pricing sheet",
        }),
      );
    });

    // Toggle follow-up and edit/delete activity
    const toggleActSpy = vi
      .spyOn(api.activities, "update")
      .mockResolvedValue({ ...manualActivity, follow_up_done: true });
    await user.click(screen.getByRole("checkbox"));
    await waitFor(() =>
      expect(toggleActSpy).toHaveBeenCalledWith(30, { follow_up_done: true }),
    );

    await user.click(screen.getAllByRole("button", { name: "Edit" })[1]);
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(toggleActSpy).toHaveBeenCalledTimes(2));

    const removeActSpy = vi
      .spyOn(api.activities, "remove")
      .mockResolvedValue({ deleted_id: 30 });
    await user.click(screen.getAllByRole("button", { name: "Delete" })[1]);
    await user.click(screen.getAllByRole("button", { name: "Delete" }).at(-1)!);
    await waitFor(() => expect(removeActSpy).toHaveBeenCalledWith(30));

    // Delete contact
    await user.click(screen.getAllByRole("button", { name: "Delete" })[0]);
    expect(
      screen.getByText(
        "Deleting this contact will permanently delete 1 activity/activities and unlink them from 1 deal(s).",
      ),
    ).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Delete" }).at(-1)!);
    await waitFor(() => {
      expect(removeContactSpy).toHaveBeenCalledWith(10);
    });
    expect(await screen.findByText("Contacts home")).toBeInTheDocument();
  });

  it("renders DealDetailPage, handles invalid ID, edits deal, deletes activity, and deletes deal", async () => {
    const user = userEvent.setup();
    vi.spyOn(api.deals, "get").mockResolvedValue({
      deal: sampleDeal,
      organization: sampleOrg,
      main_contact: sampleContact,
      timeline: [manualActivity],
    });
    vi.spyOn(api.organizations, "list").mockResolvedValue([sampleOrg]);
    vi.spyOn(api.contacts, "list").mockResolvedValue([sampleContact]);
    const updateDealSpy = vi
      .spyOn(api.deals, "update")
      .mockResolvedValue(sampleDeal);
    const removeActSpy = vi
      .spyOn(api.activities, "remove")
      .mockResolvedValue({ deleted_id: 30 });
    const removeDealSpy = vi.spyOn(api.deals, "remove").mockResolvedValue({
      deleted_id: 20,
      deleted_activities: 1,
    });

    render(
      <MemoryRouter initialEntries={["/deals/20"]}>
        <Routes>
          <Route path="/deals/:id" element={<DealDetailPage />} />
          <Route path="/deals" element={<div>Deals home</div>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("heading", { name: "Northstar Expansion" }),
    ).toBeInTheDocument();
    expect(screen.getByText("$12,500")).toBeInTheDocument();

    // Edit deal
    await user.click(screen.getAllByRole("button", { name: "Edit" })[0]);
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => {
      expect(updateDealSpy).toHaveBeenCalledWith(20, expect.any(Object));
    });

    // Delete activity in timeline
    await user.click(screen.getAllByRole("button", { name: "Delete" })[1]);
    expect(
      screen.getByText("Deleting this activity will remove it permanently."),
    ).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Delete" }).at(-1)!);
    await waitFor(() => {
      expect(removeActSpy).toHaveBeenCalledWith(30);
    });

    // Delete deal
    await user.click(screen.getAllByRole("button", { name: "Delete" })[0]);
    expect(
      screen.getByText(
        "Deleting this deal will permanently delete 1 activity/activities.",
      ),
    ).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Delete" }).at(-1)!);
    await waitFor(() => {
      expect(removeDealSpy).toHaveBeenCalledWith(20);
    });
    expect(await screen.findByText("Deals home")).toBeInTheDocument();
  });

  it("shows not found state immediately for non-numeric detail route IDs", async () => {
    const getOrgSpy = vi.spyOn(api.organizations, "get");
    const getContactSpy = vi.spyOn(api.contacts, "get");
    const getDealSpy = vi.spyOn(api.deals, "get");

    render(
      <MemoryRouter initialEntries={["/organizations/not-an-id"]}>
        <Routes>
          <Route
            path="/organizations/:id"
            element={<OrganizationDetailPage />}
          />
          <Route path="/contacts/:id" element={<ContactDetailPage />} />
          <Route path="/deals/:id" element={<DealDetailPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText("Organization not found.")).toBeInTheDocument();
    expect(getOrgSpy).not.toHaveBeenCalled();
    expect(getContactSpy).not.toHaveBeenCalled();
    expect(getDealSpy).not.toHaveBeenCalled();
  });
});
