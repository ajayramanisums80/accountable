import { afterEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { mockApi, renderWithProviders } from "../../test/render";
import { ContactForm } from "./ContactForm";

afterEach(() => vi.unstubAllGlobals());

const organizations = [{ id: 1, name: "Acme", industry: null, website: null, notes: null }];

describe("ContactForm", () => {
  it("marks name, email and organization as required, with their messages", async () => {
    mockApi({ "GET /api/organizations": { body: organizations } });
    renderWithProviders(<ContactForm open onOpenChange={() => {}} />);
    await userEvent.click(await screen.findByRole("button", { name: "Save contact" }));
    expect(await screen.findByText("Enter a name")).toBeInTheDocument();
    expect(screen.getByText("Enter an email address")).toBeInTheDocument();
    expect(screen.getByText("Pick an organization")).toBeInTheDocument();
  });

  it("starts as a Lead", async () => {
    mockApi({ "GET /api/organizations": { body: organizations } });
    renderWithProviders(<ContactForm open onOpenChange={() => {}} />);
    expect(await screen.findByLabelText("Status")).toHaveValue("lead");
  });

  it("shows the duplicate email message with a link to the existing contact", async () => {
    mockApi({
      "GET /api/organizations": { body: organizations },
      "POST /api/contacts": {
        status: 409,
        body: {
          message: "Jane Doe already uses this email.",
          details: { reason: "duplicate_email", contact_id: 7, contact_name: "Jane Doe" },
        },
      },
    });
    renderWithProviders(<ContactForm open onOpenChange={() => {}} />);
    await screen.findByRole("option", { name: "Acme" });
    await userEvent.type(screen.getByLabelText(/Name/), "J");
    await userEvent.type(screen.getByLabelText(/Email/), "JANE@acme.com");
    await userEvent.selectOptions(screen.getByLabelText(/Organization/), "1");
    await userEvent.click(screen.getByRole("button", { name: "Save contact" }));
    expect(await screen.findByText("Jane Doe already uses this email.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open Jane Doe" })).toHaveAttribute("href", "/contacts/7");
  });

  it("asks before moving a contact away from open deals, and sends confirm_move when confirmed", async () => {
    const calls = mockApi({
      "GET /api/organizations": {
        body: [...organizations, { id: 2, name: "Other", industry: null, website: null, notes: null }],
      },
      "PUT /api/contacts/5": (body) =>
        (body as { confirm_move?: boolean }).confirm_move
          ? { body: { id: 5, ...(body as object) } }
          : {
              status: 409,
              body: {
                message: "Jane is the main contact on 1 open deal at Acme.",
                details: { reason: "move", deals: [{ id: 3, name: "Big order", stage: "proposal", value: 5000 }] },
              },
            },
    });
    const contact = {
      id: 5,
      name: "Jane",
      email: "jane@acme.com",
      phone: null,
      job_title: null,
      organization_id: 1,
      organization_name: "Acme",
      status: "lead" as const,
      last_activity: null,
      created_at: "",
      updated_at: "",
    };
    renderWithProviders(<ContactForm open onOpenChange={() => {}} contact={contact} />);
    await screen.findByRole("option", { name: "Other" });
    await userEvent.selectOptions(screen.getByLabelText(/Organization/), "2");
    await userEvent.click(screen.getByRole("button", { name: "Save contact" }));
    const dialog = await screen.findByRole("dialog", { name: "Move to another organization" });
    expect(within(dialog).getByText("Big order")).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Move and clear" }));
    await waitFor(() =>
      expect(calls.filter((c) => c.method === "PUT").at(-1)?.body).toMatchObject({ confirm_move: true }),
    );
  });
});
