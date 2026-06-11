import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { ALLOWED_DOMAIN, isAllowedProfile } from "@/lib/domain";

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
    // Gate sign-in to verified @mojotech.com Workspace accounts.
    signIn({ profile }) {
      return isAllowedProfile(profile);
    },
  },
});
