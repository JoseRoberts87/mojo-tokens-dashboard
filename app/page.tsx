import { redirect } from "next/navigation";
import { auth, signOut } from "@/auth";
import { DatabricksEmbed } from "./DatabricksEmbed";

// Hard-coded for now — promote to env vars when wiring to a different
// workspace. The embed token is minted server-side on each request.
const DASHBOARD = {
  instanceUrl: "https://dbc-5e71dd07-3f14.cloud.databricks.com",
  workspaceId: "7474657236510673",
  dashboardId: "01f15487cc101709b676c4034182e920",
};

export default async function Home() {
  const session = await auth();
  if (!session?.user) redirect("/signin");

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center justify-between gap-4 border-b border-foreground/10 px-6 py-3">
        <div>
          <h1 className="text-sm font-semibold uppercase tracking-wider text-foreground/70">
            MojoTokens AI Usage
          </h1>
          <p className="mt-1 text-xs text-foreground/50">
            Embedded AI/BI dashboard. Access restricted to MojoTech accounts.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3 text-xs text-foreground/60">
          <span className="hidden sm:inline">{session.user.email}</span>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/signin" });
            }}
          >
            <button
              type="submit"
              className="rounded-md border border-foreground/15 px-3 py-1.5 font-medium transition-colors hover:bg-foreground/[0.04]"
            >
              Sign out
            </button>
          </form>
        </div>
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
