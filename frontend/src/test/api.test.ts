import { beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "../api";

describe("api client", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("sends query strings and JSON payloads across all resource endpoints", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(
      async () =>
        ({
          ok: true,
          json: async () => ({}),
        }) as Response,
    );

    await api.dashboard();
    await api.organizations.list("north");
    await api.organizations.get(1);
    await api.organizations.create({
      name: "Northstar",
      website: null,
      industry: null,
      notes: null,
    });
    await api.organizations.update(1, { name: "Northstar Co" });
    await api.organizations.remove(1);

    await api.contacts.list({ status: "all", search: "elena" });
    await api.contacts.list({ status: "customer" });
    await api.contacts.get(2);
    await api.contacts.create({
      name: "Elena",
      email: "elena@example.com",
      phone: null,
      job_title: null,
      organization_id: 1,
      status: "lead",
    });
    await api.contacts.update(2, { status: "customer" });
    await api.contacts.remove(2);

    await api.deals.list({ search: "hub", stage: "Proposal" });
    await api.deals.get(3);
    await api.deals.create({
      name: "Hub",
      organization_id: 1,
      main_contact_id: 2,
      stage: "New",
      value: 1000,
      probability: 10,
      close_date: "2027-01-01",
    });
    await api.deals.update(3, { value: 2000 });
    await api.deals.move(3, "Won", 0);
    await api.deals.remove(3);

    await api.activities.create({
      kind: "call",
      contact_id: 2,
      deal_id: null,
      description: "Intro call",
      occurred_at: "2026-12-01T10:00:00",
      follow_up_date: null,
      follow_up_done: false,
    });
    await api.activities.update(4, { follow_up_done: true });
    await api.activities.remove(4);

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/organizations?search=north",
      expect.any(Object),
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/contacts?search=elena",
      expect.any(Object),
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/contacts?status=customer",
      expect.any(Object),
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/deals?search=hub&stage=Proposal",
      expect.any(Object),
    );
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/deals/3/move",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ stage: "Won", position: 0 }),
      }),
    );
  });

  it("extracts detail strings, validation lists, and status fallback on errors", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce({
        ok: false,
        status: 409,
        json: async () => ({ detail: "Duplicate name" }),
      } as Response)
      .mockResolvedValueOnce({
        ok: false,
        status: 422,
        json: async () => ({ detail: [{ msg: "Field required" }] }),
      } as Response)
      .mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => {
          throw new Error("not json");
        },
      } as unknown as Response);

    await expect(api.dashboard()).rejects.toThrow("Duplicate name");
    await expect(api.dashboard()).rejects.toThrow("Field required");
    await expect(api.dashboard()).rejects.toThrow("Request failed (500)");
  });
});
