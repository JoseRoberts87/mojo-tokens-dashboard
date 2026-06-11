/** Only Google Workspace accounts in this domain may sign in. */
export const ALLOWED_DOMAIN = "mojotech.com";

/** True if an email belongs to the allowed Workspace domain. */
export function isAllowedEmail(email: string | null | undefined): boolean {
  return (
    typeof email === "string" &&
    email.toLowerCase().endsWith(`@${ALLOWED_DOMAIN}`)
  );
}

/**
 * True for a verified Google Workspace profile in the allowed domain.
 *
 * `hd` (hosted domain) is present only for Workspace accounts and is part of
 * Google's signed ID token, so it is trustworthy once NextAuth has verified
 * the signature. A consumer Gmail account has no `hd`, so it fails here.
 */
export function isAllowedProfile(
  profile: { hd?: unknown; email_verified?: unknown } | null | undefined,
): boolean {
  return profile?.hd === ALLOWED_DOMAIN && profile?.email_verified === true;
}
