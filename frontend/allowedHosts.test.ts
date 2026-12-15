import { describe, expect, it } from "vitest";
import { viteAllowedHosts } from "./allowedHosts";

describe("viteAllowedHosts", () => {
  it("is empty when nothing is set, so Vite answers to localhost only", () => {
    expect(viteAllowedHosts(undefined)).toEqual([]);
    expect(viteAllowedHosts(" , ")).toEqual([]);
  });

  it("reads names, lower case, and turns *.example.com into Vite's .example.com", () => {
    expect(viteAllowedHosts(" CRM.example.com, *.example.org ,crm.example.com")).toEqual([
      "crm.example.com",
      ".example.org",
    ]);
  });

  it.each([
    "*",
    "https://crm.example.com",
    "crm.example.com:443",
    "crm.example.com/",
    "*crm.example.com",
    "a.*.example.com",
  ])("refuses %s, as the backend does", (value) => {
    expect(() => viteAllowedHosts(value)).toThrow("ACCOUNTABLE_ALLOWED_HOSTS");
  });
});
