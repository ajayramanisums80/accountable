import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, ServerDownError, api, isServerDown } from "./api";

function respond(status: number, body: unknown, contentType = "application/json") {
  return vi
    .fn()
    .mockResolvedValue(
      new Response(body === null ? null : JSON.stringify(body), { status, headers: { "content-type": contentType } }),
    );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("api", () => {
  it("returns the JSON of a good answer and sends JSON bodies", async () => {
    const fetchMock = respond(200, { id: 1 });
    vi.stubGlobal("fetch", fetchMock);
    await expect(api("/api/things", { method: "POST", body: { name: "x" } })).resolves.toEqual({ id: 1 });
    const [, init] = fetchMock.mock.calls[0]!;
    expect(init.method).toBe("POST");
    expect(init.body).toBe('{"name":"x"}');
    expect(init.headers).toEqual({ "Content-Type": "application/json" });
  });

  it("reads a 422 into field messages", async () => {
    vi.stubGlobal(
      "fetch",
      respond(422, { message: "Some fields need fixing.", fields: { email: "Enter an email address" } }),
    );
    const error = (await api("/api/contacts").catch((e) => e)) as ApiError;
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(422);
    expect(error.fields).toEqual({ email: "Enter an email address" });
  });

  it("keeps a 409's details", async () => {
    const details = { reason: "duplicate_email", contact_id: 3, contact_name: "Jane Doe" };
    vi.stubGlobal("fetch", respond(409, { message: "Jane Doe already uses this email.", details }));
    const error = (await api("/api/contacts").catch((e) => e)) as ApiError;
    expect(error.status).toBe(409);
    expect(error.message).toBe("Jane Doe already uses this email.");
    expect(error.details).toEqual(details);
  });

  it("gives the server isn't running state when the connection fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    const error = (await api("/api/health").catch((e) => e)) as ServerDownError;
    expect(error).toBeInstanceOf(ServerDownError);
    expect(error.message).toBe("Accountable's server isn't running. Start it with npm run dev, then refresh.");
    expect(isServerDown()).toBe(true);
  });

  it("treats the dev server's proxy error as the server being down, and recovers", async () => {
    vi.stubGlobal("fetch", respond(500, null, "text/plain"));
    await expect(api("/api/health")).rejects.toBeInstanceOf(ServerDownError);
    expect(isServerDown()).toBe(true);
    vi.stubGlobal("fetch", respond(200, { status: "ok" }));
    await api("/api/health");
    expect(isServerDown()).toBe(false);
  });

  it("shows the server's message for an unexpected error, without saying the server is down", async () => {
    const message = "Something went wrong on the server, and nothing was saved. Try again.";
    vi.stubGlobal("fetch", respond(500, { message, details: {} }));
    const error = (await api("/api/deals", { method: "POST", body: {} }).catch((e) => e)) as ApiError;
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(500);
    expect(error.message).toBe(message);
    expect(isServerDown()).toBe(false);
  });

  it("returns nothing for a 204", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    await expect(api("/api/deals/1", { method: "DELETE" })).resolves.toBeUndefined();
  });
});
