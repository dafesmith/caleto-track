import { ratelimit } from "@/lib/upstash";

/**
 * Caleto: guessing limits for password-protected links.
 *
 * - Every wrong value counts, wherever it comes from (?pw=, the saved
 *   cookie, or the password form), and is counted atomically.
 * - Strict cap per link and visitor IP: 30 wrong in 10 minutes. Then that
 *   visitor is refused, even with the right password, so guessing gains
 *   nothing; other visitors are unaffected.
 * - Backstop per link: 300 wrong in 10 minutes from all IPs together
 *   (guessing spread over many addresses). Then the link refuses everyone
 *   for the rest of the window.
 *
 * Our server sits behind Caddy, which replaces X-Forwarded-For with the
 * real client address, so the first entry is the visitor's IP.
 */
const PER_IP = 30;
const PER_LINK = 300;
const WINDOW = "10 m" as const;

const ipKey = (linkId: string, ip: string) => `caleto:link-pw:${linkId}:${ip}`;
const linkKey = (linkId: string) => `caleto:link-pw:${linkId}`;

export function clientIp(headers: Headers) {
  return (
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip") ||
    "unknown"
  );
}

export async function checkLinkPassword({
  linkId,
  ip,
  given,
  real,
}: {
  linkId: string;
  ip: string;
  given: string | null | undefined;
  real: string | null | undefined;
}): Promise<{ ok: boolean; blocked: boolean }> {
  if (!given) return { ok: false, blocked: false };

  if (!!real && given === real) {
    const [a, b] = await Promise.all([
      ratelimit(PER_IP, WINDOW).getRemaining(ipKey(linkId, ip)),
      ratelimit(PER_LINK, WINDOW).getRemaining(linkKey(linkId)),
    ]);
    const blocked = a.remaining <= 0 || b.remaining <= 0;
    return { ok: !blocked, blocked };
  }

  // Count against the visitor's own cap first. Once a visitor is capped,
  // their guesses stop counting toward the shared per-link budget, so one
  // address can add at most PER_IP guesses to it per window.
  const perIp = await ratelimit(PER_IP, WINDOW).limit(ipKey(linkId, ip));
  if (!perIp.success) return { ok: false, blocked: true };
  const perLink = await ratelimit(PER_LINK, WINDOW).limit(linkKey(linkId));
  return { ok: false, blocked: !perLink.success };
}
