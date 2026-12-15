import { afterEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { mockApi, renderWithProviders } from "../../test/render";
import { OrganizationForm } from "./OrganizationForm";

const organizations = [
  { id: 1, name: "Bluejay", industry: "Software", website: null, notes: null },
  { id: 2, name: "Copperleaf", industry: "Hospitality", website: null, notes: null },
  { id: 3, name: "Kestrel", industry: "Software", website: null, notes: null },
  { id: 4, name: "Plain", industry: null, website: null, notes: null },
];

afterEach(() => vi.unstubAllGlobals());

function setup() {
  const calls = mockApi({
    "GET /api/organizations": { body: organizations },
    "POST /api/organizations": (body) => ({ status: 201, body: { id: 9, ...(body as object) } }),
  });
  renderWithProviders(<OrganizationForm open onOpenChange={() => {}} />);
  return calls;
}

describe("OrganizationForm", () => {
  it("offers the industries already in use", async () => {
    setup();
    await waitFor(() => {
      const options = [...screen.getByTestId("industry-options").querySelectorAll("option")].map((o) => o.value);
      expect(options).toEqual(["Hospitality", "Software"]);
    });
  });

  it("refuses a bad website with its message", async () => {
    const calls = setup();
    await userEvent.type(screen.getByLabelText(/Name/), "Acme");
    await userEvent.type(screen.getByLabelText("Website"), "not a site");
    await userEvent.click(screen.getByRole("button", { name: "Save organization" }));
    expect(await screen.findByText("Enter a web address such as acme.com")).toBeInTheDocument();
    expect(calls.some((c) => c.method === "POST")).toBe(false);
  });

  it("accepts acme.com", async () => {
    const calls = setup();
    await userEvent.type(screen.getByLabelText(/Name/), "Acme");
    await userEvent.type(screen.getByLabelText("Website"), "acme.com");
    await userEvent.click(screen.getByRole("button", { name: "Save organization" }));
    await waitFor(() =>
      expect(calls.find((c) => c.method === "POST")?.body).toEqual({
        name: "Acme",
        website: "acme.com",
        industry: null,
        notes: null,
      }),
    );
  });

  it("needs a name", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Save organization" }));
    expect(await screen.findByText("Enter a name")).toBeInTheDocument();
  });
});
