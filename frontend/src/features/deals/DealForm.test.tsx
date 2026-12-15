import { afterEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { mockApi, renderWithProviders } from "../../test/render";
import { DealForm } from "./DealForm";
import type { Deal } from "./api";

afterEach(() => vi.unstubAllGlobals());

const organizations = [
  { id: 1, name: "Acme", industry: null, website: null, notes: null },
  { id: 2, name: "Other Co", industry: null, website: null, notes: null },
];
const contacts = [
  { id: 10, name: "Jane at Acme", organization_id: 1 },
  { id: 11, name: "Bob at Acme", organization_id: 1 },
  { id: 20, name: "Olga at Other", organization_id: 2 },
];

function api(extra = {}) {
  return mockApi({
    "GET /api/organizations": { body: organizations },
    "GET /api/contacts": { body: contacts },
    "POST /api/deals": (body) => ({ status: 201, body: { id: 99, ...(body as object) } }),
    ...extra,
  });
}

function contactOptions() {
  return within(screen.getByLabelText(/Main contact/))
    .getAllByRole("option")
    .map((o) => o.textContent);
}

const wonDeal: Deal = {
  id: 5,
  name: "Old win",
  organization_id: 1,
  organization_name: "Acme",
  main_contact_id: 20,
  main_contact_name: "Olga at Other",
  stage: "won",
  value: 9000,
  probability: 100,
  expected: 0,
  close_date: "2026-11-02",
  position: 0,
  late: false,
  late_days: 0,
  needs_organization: false,
  needs_contact: false,
  created_at: "",
  updated_at: "",
};

describe("DealForm", () => {
  it("offers only contacts at the chosen organization", async () => {
    api();
    renderWithProviders(<DealForm open onOpenChange={() => {}} />);
    await screen.findByRole("option", { name: "Acme" });
    await waitFor(() => expect(contactOptions()).toEqual(["Choose an organization first"]));
    await userEvent.selectOptions(screen.getByLabelText(/Organization/), "1");
    expect(contactOptions()).toEqual(["Choose a main contact", "Bob at Acme", "Jane at Acme"]);
  });

  it("clears the contact when the organization changes", async () => {
    api();
    renderWithProviders(<DealForm open onOpenChange={() => {}} initial={{ organizationId: 1 }} />);
    await screen.findByRole("option", { name: "Jane at Acme" });
    await userEvent.selectOptions(screen.getByLabelText(/Main contact/), "10");
    await userEvent.selectOptions(screen.getByLabelText(/Organization/), "2");
    expect(screen.getByLabelText(/Main contact/)).toHaveValue("");
    expect(contactOptions()).toEqual(["Choose a main contact", "Olga at Other"]);
  });

  it("shows a $ in front of the value", async () => {
    api();
    renderWithProviders(<DealForm open onOpenChange={() => {}} />);
    const box = (await screen.findByLabelText(/Value/)).closest(".money-input")!;
    expect(box.textContent).toContain("$");
  });

  it("starts at the stage it's added in, with its probability and close date", async () => {
    api();
    renderWithProviders(<DealForm open onOpenChange={() => {}} initial={{ stage: "won" }} />);
    expect(await screen.findByLabelText("Stage")).toHaveValue("won");
    expect(screen.getByLabelText(/Probability/)).toHaveValue("100");
    expect(screen.getByLabelText(/Close date/)).toHaveValue("2026-12-14");
  });

  it("asks for a new contact when a closed deal goes back to an open stage after its contact moved", async () => {
    api();
    renderWithProviders(<DealForm open onOpenChange={() => {}} deal={wonDeal} />);
    await screen.findByRole("option", { name: "Olga at Other" });
    expect(screen.getByLabelText(/Main contact/)).toHaveValue("20");
    await userEvent.selectOptions(screen.getByLabelText("Stage"), "negotiation");
    expect(screen.getByLabelText(/Main contact/)).toHaveValue("");
    expect(screen.getByTestId("contact-cleared")).toHaveTextContent("Olga at Other no longer works at Acme");
    await userEvent.click(screen.getByRole("button", { name: "Save deal" }));
    expect(await screen.findByText("Pick a main contact")).toBeInTheDocument();
  });

  it("sends the typed flags and the value in whole dollars", async () => {
    const calls = api();
    renderWithProviders(<DealForm open onOpenChange={() => {}} initial={{ organizationId: 1 }} />);
    await screen.findByRole("option", { name: "Jane at Acme" });
    await userEvent.type(screen.getByLabelText(/Name/), "Big order");
    await userEvent.selectOptions(screen.getByLabelText(/Main contact/), "10");
    await userEvent.type(screen.getByLabelText(/Value/), "$12,500");
    await userEvent.selectOptions(screen.getByLabelText("Stage"), "proposal");
    await userEvent.clear(screen.getByLabelText(/Probability/));
    await userEvent.type(screen.getByLabelText(/Probability/), "60");
    await userEvent.type(screen.getByLabelText(/Close date/), "2027-02-01");
    await userEvent.click(screen.getByRole("button", { name: "Save deal" }));
    await waitFor(() =>
      expect(calls.find((c) => c.method === "POST")?.body).toEqual({
        name: "Big order",
        organization_id: 1,
        main_contact_id: 10,
        stage: "proposal",
        value: 12500,
        probability: 60,
        close_date: "2027-02-01",
        probability_typed: true,
        close_date_typed: true,
      }),
    );
  });

  it("refuses a value with cents", async () => {
    api();
    renderWithProviders(<DealForm open onOpenChange={() => {}} />);
    await userEvent.type(await screen.findByLabelText(/Value/), "12.50");
    await userEvent.click(screen.getByRole("button", { name: "Save deal" }));
    expect(await screen.findByText("Enter a whole number of dollars, such as 12500")).toBeInTheDocument();
  });

  it.each(["1,000,000,000,001", "10,000,000,000,000,000"])(
    "refuses %s as over a trillion dollars, as the backend does",
    async (typed) => {
      api();
      renderWithProviders(<DealForm open onOpenChange={() => {}} />);
      await userEvent.type(await screen.findByLabelText(/Value/), typed);
      await userEvent.click(screen.getByRole("button", { name: "Save deal" }));
      expect(await screen.findByText("Enter a value up to $1,000,000,000,000")).toBeInTheDocument();
      expect(screen.queryByText("Enter a whole number of dollars, such as 12500")).not.toBeInTheDocument();
    },
  );
});
