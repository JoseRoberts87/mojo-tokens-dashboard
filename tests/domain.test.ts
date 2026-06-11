import { describe, it, expect } from "vitest";
import {
  ALLOWED_DOMAIN,
  isAllowedEmail,
  isAllowedProfile,
} from "@/lib/domain";

describe("ALLOWED_DOMAIN", () => {
  it("is mojotech.com", () => {
    expect(ALLOWED_DOMAIN).toBe("mojotech.com");
  });
});

describe("isAllowedEmail", () => {
  it("accepts an @mojotech.com address", () => {
    expect(isAllowedEmail("jose@mojotech.com")).toBe(true);
  });

  it("is case-insensitive", () => {
    expect(isAllowedEmail("JOSE@MOJOTECH.COM")).toBe(true);
    expect(isAllowedEmail("Jose@MojoTech.com")).toBe(true);
  });

  it("rejects other domains", () => {
    expect(isAllowedEmail("jose@gmail.com")).toBe(false);
    expect(isAllowedEmail("jose@notmojotech.com")).toBe(false);
  });

  it("rejects look-alike suffixes and subdomains", () => {
    expect(isAllowedEmail("jose@mojotech.com.evil.com")).toBe(false);
    expect(isAllowedEmail("jose@sub.mojotech.com")).toBe(false);
  });

  it("rejects empty, null, and undefined", () => {
    expect(isAllowedEmail("")).toBe(false);
    expect(isAllowedEmail(null)).toBe(false);
    expect(isAllowedEmail(undefined)).toBe(false);
  });
});

describe("isAllowedProfile", () => {
  it("accepts a verified Workspace profile in the domain", () => {
    expect(
      isAllowedProfile({ hd: "mojotech.com", email_verified: true }),
    ).toBe(true);
  });

  it("rejects a profile from another hosted domain", () => {
    expect(isAllowedProfile({ hd: "other.com", email_verified: true })).toBe(
      false,
    );
  });

  it("rejects a profile with no hd (consumer Gmail)", () => {
    expect(isAllowedProfile({ email_verified: true })).toBe(false);
  });

  it("rejects an unverified email even with the right hd", () => {
    expect(
      isAllowedProfile({ hd: "mojotech.com", email_verified: false }),
    ).toBe(false);
  });

  it("rejects null and undefined", () => {
    expect(isAllowedProfile(null)).toBe(false);
    expect(isAllowedProfile(undefined)).toBe(false);
  });
});
