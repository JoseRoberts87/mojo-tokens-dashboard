import { redirect } from "next/navigation";
import { auth, signIn } from "@/auth";
import { ALLOWED_DOMAIN } from "@/lib/domain";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await auth();
  if (session?.user) redirect("/");
  const { error } = await searchParams;

  return (
    <main className="flex h-dvh flex-col items-center justify-center gap-8 px-6 text-center">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">
          MojoTokens AI Usage
        </h1>
        <p className="max-w-sm text-sm text-foreground/60">
          Sign in with your{" "}
          <span className="font-medium">@{ALLOWED_DOMAIN}</span> Google account
          to view the dashboard.
        </p>
      </div>

      {error && (
        <p className="max-w-sm rounded-md border border-red-500/30 bg-red-500/[0.04] px-4 py-2 text-sm text-red-700 dark:text-red-400">
          {error === "AccessDenied"
            ? `That account isn't a @${ALLOWED_DOMAIN} account. Use your MojoTech Google account.`
            : "Sign-in failed. Please try again."}
        </p>
      )}

      <form
        action={async () => {
          "use server";
          await signIn("google", { redirectTo: "/" });
        }}
      >
        <button
          type="submit"
          className="inline-flex h-11 items-center gap-2 rounded-full border border-foreground/15 bg-background px-6 text-sm font-medium transition-colors hover:bg-foreground/[0.04]"
        >
          Sign in with Google
        </button>
      </form>
    </main>
  );
}
