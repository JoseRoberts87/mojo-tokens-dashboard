import { DatabricksEmbed } from "./DatabricksEmbed";

// Hard-coded for now — promote to env vars when wiring to a different
// workspace. The embed token is minted server-side on each request.
const DASHBOARD = {
  instanceUrl: "https://dbc-5e71dd07-3f14.cloud.databricks.com",
  workspaceId: "7474657236510673",
  dashboardId: "01f15487cc101709b676c4034182e920",
};

export default function Home() {
  return (
    <div className="flex h-dvh flex-col">
      <header className="border-b border-foreground/10 px-6 py-3">
        <h1 className="text-sm font-semibold uppercase tracking-wider text-foreground/70">
          Databricks dashboard
        </h1>
        <p className="mt-1 text-xs text-foreground/50">
          Embedded AI/BI dashboard. Token is minted server-side via OAuth M2M
          on each request.
        </p>
      </header>
      <main className="flex-1 p-4">
        <DatabricksEmbed
          instanceUrl={DASHBOARD.instanceUrl}
          workspaceId={DASHBOARD.workspaceId}
          dashboardId={DASHBOARD.dashboardId}
        />
      </main>
    </div>
  );
}
