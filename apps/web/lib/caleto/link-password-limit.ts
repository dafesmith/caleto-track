import { ratelimit } from "@/lib/upstash";

// Caleto: wrong passwords on a protected link are capped per link
// (30 per 10 minutes). While the cap is reached, even the right password
// is refused, so guessing gains nothing.
const MAX_WRONG = 30;
const WINDOW = "10 m" as const;
const key = (linkId: string) => `caleto:link-pw:${linkId}`;

export async function isLinkPasswordBlocked(linkId: string) {
  const { remaining } = await ratelimit(MAX_WRONG, WINDOW).getRemaining(
    key(linkId),
  );
  return remaining <= 0;
}

export async function recordWrongLinkPassword(linkId: string) {
  await ratelimit(MAX_WRONG, WINDOW).limit(key(linkId));
}
