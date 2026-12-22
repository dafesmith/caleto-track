import "server-only";

import { BRAND } from "@dub/utils";

export type CaletoLoginMethod = "google" | "github" | "email" | "password";

/**
 * Login methods to show, from BRAND.auth.methods, minus any OAuth provider
 * whose credentials are not set in the environment (so a client never sees
 * a Google button that cannot work). Credentials are read from env only.
 */
export function getEnabledLoginMethods(): CaletoLoginMethod[] {
  const configured: Record<CaletoLoginMethod, boolean> = {
    google: Boolean(
      process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
    ),
    github: Boolean(
      process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET,
    ),
    email: true,
    password: true,
  };
  return (BRAND.auth.methods as readonly string[]).filter(
    (m): m is CaletoLoginMethod =>
      m in configured && configured[m as CaletoLoginMethod],
  );
}
