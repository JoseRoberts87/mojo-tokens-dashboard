import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

/** Only Google Workspace accounts in this domain may sign in. */
export const ALLOWED_DOMAIN = "mojotech.com";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Google({
      authorization: {
        params: {
          // Pre-filters the Google account chooser to the workspace domain.
          // This is a UX hint only — the real gate is the `hd` claim verified
          // server-side in the signIn callback below.
          hd: ALLOWED_DOMAIN,
          prompt: "select_account",
        },
      },
    }),
  ],
  pages: {
    signIn: "/signin",
  },
  callbacks: {
    // Gate sign-in to verified @mojotech.com Workspace accounts. The `hd`
    // (hosted domain) claim is present only for Workspace accounts in that
    // domain and is part of Google's signed ID token, so it is trustworthy
    // here — NextAuth has already verified the token signature.
    signIn({ profile }) {
      const p = profile as
        | { hd?: string; email_verified?: boolean }
        | undefined;
      return p?.hd === ALLOWED_DOMAIN && p?.email_verified === true;
    },
  },
});

/** True if an email belongs to the allowed Workspace domain. */
export function isAllowedEmail(email: string | null | undefined): boolean {
  return (
    typeof email === "string" &&
    email.toLowerCase().endsWith(`@${ALLOWED_DOMAIN}`)
  );
}
