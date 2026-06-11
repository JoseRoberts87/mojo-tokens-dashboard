"use server";

import { auth } from "@/auth";
import { isAllowedEmail } from "@/lib/domain";

// Dashboard config — matches app/page.tsx. Promote to env vars when wiring
// to a different workspace.
const HOST = "https://dbc-5e71dd07-3f14.cloud.databricks.com";
const DASHBOARD_ID = "01f15487cc101709b676c4034182e920";

// No viewer auth: every embed is minted against the same static external
// viewer. external_viewer_id is just the audit-log identifier (no PII);
// external_value surfaces as __aibi_external_value in dashboard SQL if you
// ever want to filter per-viewer.
const EXTERNAL_VIEWER_ID = "dashboard-embed";

export type MintResult =
  | { ok: true; token: string }
  | { ok: false; error: string };

/**
 * Mint an embed token for the external-embed flow.
 *
 * Three-step exchange (per Databricks docs):
 *   1. POST /oidc/v1/token with client_credentials → broad workspace OAuth token
 *   2. GET  /api/2.0/lakeview/dashboards/{id}/published/tokeninfo
 *      with that OAuth token + external_viewer_id + external_value
 *      → token-info response containing `authorization_details`
 *   3. POST /oidc/v1/token again with all the params from step 2 (including
 *      the JSON-stringified authorization_details) → scoped access token.
 *      THIS is what the SDK accepts.
 *
 * Workspace admin must also add this app's origin (e.g. http://localhost:3000)
 * to the dashboard embedding allowlist in Databricks settings, or the SDK will
 * refuse to render even with a valid token.
 */
export async function mintDashboardToken(): Promise<MintResult> {
  // Gate: only a verified @mojotech.com session may mint a token. Server
  // actions are callable directly, so this re-check — not just the page-level
  // redirect — is the real authorization boundary.
  const session = await auth();
  if (!isAllowedEmail(session?.user?.email)) {
    return { ok: false, error: "Not authorized." };
  }

  const clientId = process.env.DATABRICKS_CLIENT_ID;
  const clientSecret = process.env.DATABRICKS_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return {
      ok: false,
      error:
        "Databricks OAuth credentials not configured (DATABRICKS_CLIENT_ID and/or DATABRICKS_CLIENT_SECRET missing).",
    };
  }
  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString(
    "base64",
  );

  // Step 1: workspace-wide OAuth token
  const oauthRes = await fetch(`${HOST}/oidc/v1/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${basicAuth}`,
    },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      scope: "all-apis",
    }).toString(),
    cache: "no-store",
  });
  if (!oauthRes.ok) {
    const body = await oauthRes.text();
    return {
      ok: false,
      error: `Step 1 (OAuth) failed (${oauthRes.status}): ${body.slice(0, 300)}`,
    };
  }
  const { access_token: oauthToken } = (await oauthRes.json()) as {
    access_token: string;
  };

  // Step 2: token info for the external viewer.
  const tokenInfoUrl = new URL(
    `${HOST}/api/2.0/lakeview/dashboards/${DASHBOARD_ID}/published/tokeninfo`,
  );
  tokenInfoUrl.searchParams.set("external_viewer_id", EXTERNAL_VIEWER_ID);
  tokenInfoUrl.searchParams.set("external_value", EXTERNAL_VIEWER_ID);

  const tokenInfoRes = await fetch(tokenInfoUrl, {
    headers: { Authorization: `Bearer ${oauthToken}` },
    cache: "no-store",
  });
  if (!tokenInfoRes.ok) {
    const body = await tokenInfoRes.text();
    return {
      ok: false,
      error: `Step 2 (tokeninfo) failed (${tokenInfoRes.status}): ${body.slice(0, 300)}`,
    };
  }
  const tokenInfo = (await tokenInfoRes.json()) as Record<string, unknown>;

  // Step 3: re-mint the OAuth token with the per-viewer authorization_details
  // (and any other params returned in step 2) folded back into the request.
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(tokenInfo)) {
    if (key === "authorization_details") {
      params.set(key, JSON.stringify(value));
    } else if (typeof value === "string") {
      params.set(key, value);
    } else if (value !== null && value !== undefined) {
      params.set(key, JSON.stringify(value));
    }
  }
  params.set("grant_type", "client_credentials");

  const scopedRes = await fetch(`${HOST}/oidc/v1/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${basicAuth}`,
    },
    body: params.toString(),
    cache: "no-store",
  });
  if (!scopedRes.ok) {
    const body = await scopedRes.text();
    return {
      ok: false,
      error: `Step 3 (scoped token) failed (${scopedRes.status}): ${body.slice(0, 300)}`,
    };
  }
  const { access_token } = (await scopedRes.json()) as { access_token: string };
  return { ok: true, token: access_token };
}
