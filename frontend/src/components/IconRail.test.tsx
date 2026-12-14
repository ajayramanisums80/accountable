import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { IconRail } from "./IconRail";

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <IconRail />
    </MemoryRouter>,
  );
}

describe("IconRail", () => {
  it("shows the five sections in order", () => {
    renderAt("/");
    const nav = screen.getByRole("navigation", { name: "Sections" });
    const names = within(nav)
      .getAllByRole("link")
      .slice(1)
      .map((link) => link.getAttribute("aria-label"));
    expect(names).toEqual(["Dashboard", "Organizations", "Contacts", "Deals", "Pipeline"]);
    const labels = within(nav)
      .getAllByRole("link")
      .slice(1)
      .map((link) => link.textContent);
    expect(labels).toEqual(["Dashboard", "Orgs", "Contacts", "Deals", "Pipeline"]);
  });

  it("marks the current section", () => {
    renderAt("/contacts/3");
    expect(screen.getByRole("link", { name: "Contacts" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Contacts" })).toHaveClass("active");
    expect(screen.getByRole("link", { name: "Dashboard" })).not.toHaveClass("active");
  });

  it("marks only the dashboard on the home page", () => {
    renderAt("/");
    const active = screen.getAllByRole("link").filter((link) => link.classList.contains("active"));
    expect(active.map((link) => link.getAttribute("aria-label"))).toEqual(["Dashboard"]);
  });

  it("shows Organizations in full as a tooltip on Orgs", async () => {
    renderAt("/");
    await userEvent.hover(screen.getByRole("link", { name: "Organizations" }));
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Organizations");
  });
});
