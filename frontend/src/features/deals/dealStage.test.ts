import { describe, expect, it } from "vitest";
import { contactMustBeCleared, newDealFields, pickStage, typeCloseDate, typeProbability } from "./dealStage";

const TODAY = "2026-12-14";

describe("deal form stage logic", () => {
  it("fills in the stage's probability when a stage is picked", () => {
    const fields = pickStage(newDealFields("new", TODAY), "proposal", TODAY);
    expect(fields.probability).toBe("50");
    expect(newDealFields("negotiation", TODAY).probability).toBe("75");
  });

  it("fills in today's close date for Won or Lost, and keeps it otherwise", () => {
    const start = { ...newDealFields("new", TODAY), close_date: "2027-03-01" };
    expect(pickStage(start, "won", TODAY).close_date).toBe(TODAY);
    expect(pickStage(start, "lost", TODAY).close_date).toBe(TODAY);
    expect(pickStage(start, "qualified", TODAY).close_date).toBe("2027-03-01");
    expect(newDealFields("won", TODAY).close_date).toBe(TODAY);
  });

  it("keeps a value typed after picking, and sets the typed flag", () => {
    let fields = pickStage(newDealFields("new", TODAY), "qualified", TODAY);
    fields = typeProbability(fields, "40");
    fields = typeCloseDate(fields, "2027-02-02");
    expect(fields).toMatchObject({
      probability: "40",
      probabilityTyped: true,
      close_date: "2027-02-02",
      closeDateTyped: true,
    });
  });

  it("resets anything not typed since when another stage is picked", () => {
    let fields = typeProbability(pickStage(newDealFields("new", TODAY), "qualified", TODAY), "40");
    fields = pickStage(fields, "won", TODAY);
    expect(fields).toMatchObject({
      probability: "100",
      probabilityTyped: false,
      close_date: TODAY,
      closeDateTyped: false,
    });
  });

  it("clears the contact when a closed deal is reopened and its contact works elsewhere", () => {
    expect(
      contactMustBeCleared({ savedStage: "won", newStage: "negotiation", organizationId: 1, contactOrganizationId: 2 }),
    ).toBe(true);
    expect(
      contactMustBeCleared({ savedStage: "lost", newStage: "new", organizationId: 1, contactOrganizationId: null }),
    ).toBe(true);
    expect(
      contactMustBeCleared({ savedStage: "won", newStage: "negotiation", organizationId: 1, contactOrganizationId: 1 }),
    ).toBe(false);
    expect(
      contactMustBeCleared({
        savedStage: "proposal",
        newStage: "negotiation",
        organizationId: 1,
        contactOrganizationId: 2,
      }),
    ).toBe(false);
    expect(
      contactMustBeCleared({ savedStage: "won", newStage: "lost", organizationId: 1, contactOrganizationId: 2 }),
    ).toBe(false);
    expect(
      contactMustBeCleared({ savedStage: undefined, newStage: "new", organizationId: 1, contactOrganizationId: 2 }),
    ).toBe(false);
  });
});
