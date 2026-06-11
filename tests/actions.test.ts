import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { Mock } from "vitest";

// Replace the NextAuth instance so these tests don't load next-auth machinery.
// app/actions.ts imports `auth` from here; the real isAllowedEmail (from
// lib/domain) still runs, so the domain gate is exercised for real.
vi.mock("@/auth", () => ({ auth: vi.fn() }));

import { auth } from "@/auth";
import { mintDashboardToken } from "@/app/actions";

const mockAuth = auth as unknown as Mock;

const ALLOWED_SESSION = { user: { email: "dev@mojotech.com" } };

const okJson = (body: unknown) => ({
  ok: true,
  status: 200,
  json: async () => body,
  text: async () => JSON.stringify(body),
});

const failText = (status: number, text: string) => ({
  ok: false,
  status,
  json: async () => ({}),
  text: async () => text,
});

function stubFetch(responses: unknown[]) {
  const fn = vi.fn();
  for (const r of responses) fn.mockResolvedValueOnce(r);
  vi.stubGlobal("fetch", fn);
  return fn;
}

describe("mintDashboardToken", () => {
  beforeEach(() => {
    mockAuth.mockReset();
    process.env.DATABRICKS_CLIENT_ID = "test-client-id";
    process.env.DATABRICKS_CLIENT_SECRET = "test-client-secret";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("rejects when there is no session", async () => {
    mockAuth.mockResolvedValue(null);
    const fetchSpy = stubFetch([]);
    const res = await mintDashboardToken();
    expect(res).toEqual({ ok: false, error: "Not authorized." });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("rejects a non-mojotech session", async () => {
    mockAuth.mockResolvedValue({ user: { email: "intruder@gmail.com" } });
    const fetchSpy = stubFetch([]);
    const res = await mintDashboardToken();
    expect(res).toEqual({ ok: false, error: "Not authorized." });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("errors when Databricks credentials are missing", async () => {
    mockAuth.mockResolvedValue(ALLOWED_SESSION);
    delete process.env.DATABRICKS_CLIENT_ID;
    delete process.env.DATABRICKS_CLIENT_SECRET;
    const fetchSpy = stubFetch([]);
    const res = await mintDashboardToken();
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toMatch(/credentials not configured/i);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("mints a scoped token via the 3-step flow and folds authorization_details", async () => {
    mockAuth.mockResolvedValue(ALLOWED_SESSION);
    const fetchSpy = stubFetch([
      okJson({ access_token: "oauth-token" }),
      okJson({
        authorization_details: [{ type: "workspace_access" }],
        scope: "dashboards.embedding",
        ttl: 3600,
      }),
      okJson({ access_token: "scoped-token" }),
    ]);

    const res = await mintDashboardToken();

    expect(res).toEqual({ ok: true, token: "scoped-token" });
    expect(fetchSpy).toHaveBeenCalledTimes(3);

    // Step 3 must fold step-2 fields back into the token request body.
    const step3 = fetchSpy.mock.calls[2];
    const body = new URLSearchParams(step3[1].body as string);
    expect(body.get("authorization_details")).toBe(
      JSON.stringify([{ type: "workspace_access" }]),
    );
    expect(body.get("scope")).toBe("dashboards.embedding"); // string passthrough
    expect(body.get("ttl")).toBe("3600"); // non-string -> JSON.stringified
    expect(body.get("grant_type")).toBe("client_credentials");
  });

  it("surfaces a step-1 OAuth failure with status and body", async () => {
    mockAuth.mockResolvedValue(ALLOWED_SESSION);
    stubFetch([failText(401, "invalid_client")]);
    const res = await mintDashboardToken();
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toContain("Step 1 (OAuth) failed (401)");
      expect(res.error).toContain("invalid_client");
    }
  });

  it("surfaces a step-2 tokeninfo failure", async () => {
    mockAuth.mockResolvedValue(ALLOWED_SESSION);
    stubFetch([okJson({ access_token: "oauth-token" }), failText(403, "forbidden")]);
    const res = await mintDashboardToken();
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toContain("Step 2 (tokeninfo) failed (403)");
  });
});
