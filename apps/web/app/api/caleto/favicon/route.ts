import { safeFetchNode } from "@/lib/api/safe-fetch-node";
import { clientIp } from "@/lib/caleto/link-password-limit";
import { ratelimit } from "@/lib/upstash";
import { NextRequest } from "next/server";

export const runtime = "nodejs";

/**
 * Caleto: GET /api/caleto/favicon?domain=example.com
 *
 * Returns the site's own /favicon.ico, fetched by our server, so viewers'
 * browsers never contact Google (Dub used google.com/s2/favicons). Falls
 * back to a plain globe icon. Only images, at most 100 KB, through
 * safeFetchNode (no internal addresses), cached for a day.
 */
const MAX_BYTES = 100 * 1024;
const DOMAIN_RE =
  /^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

const GLOBE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#a3a3a3" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/></svg>`;

const ALLOWED_TYPES = new Set([
  "image/x-icon",
  "image/vnd.microsoft.icon",
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
]);

const cacheHeaders = {
  "Cache-Control": "public, max-age=86400, s-maxage=86400",
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy":
    "default-src 'none'; style-src 'unsafe-inline'; sandbox",
};

function globe() {
  return new Response(GLOBE, {
    headers: { ...cacheHeaders, "Content-Type": "image/svg+xml" },
  });
}

/**
 * Reads the body with a size cap and its own deadline (safeFetchNode's
 * timeout ends when the headers arrive). Returns null when the body is
 * too big or too slow, and stops reading straight away.
 */
async function readCapped(res: Response): Promise<Uint8Array | null> {
  const declared = Number(res.headers.get("content-length") || 0);
  if (declared > MAX_BYTES || !res.body) {
    await res.body?.cancel().catch(() => {});
    return null;
  }
  const reader = res.body.getReader();
  const timer = setTimeout(() => reader.cancel().catch(() => {}), 4000);
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BYTES) {
        await reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
  if (total === 0) return null;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return out;
}

function hostFrom(value: string | null) {
  if (!value) return null;
  let host = value.trim().toLowerCase();
  try {
    if (host.includes("://")) host = new URL(host).hostname;
  } catch {
    return null;
  }
  host = host.split("/")[0].split(":")[0].replace(/\.$/, "");
  return DOMAIN_RE.test(host) ? host : null;
}

export async function GET(req: NextRequest) {
  const host = hostFrom(
    req.nextUrl.searchParams.get("domain") ||
      req.nextUrl.searchParams.get("domain_url"),
  );
  if (!host) return globe();

  const { success } = await ratelimit(300, "1 m").limit(
    `caleto:favicon:${clientIp(req.headers)}`,
  );
  if (!success) return globe();

  try {
    const res = await safeFetchNode(`https://${host}/favicon.ico`, undefined, {
      timeoutMs: 4000,
    });
    // Only plain picture formats, matched exactly. Never SVG or HTML,
    // which could run script on our own address.
    const type = (res.headers.get("content-type") || "")
      .split(";")[0]
      .trim()
      .toLowerCase();
    if (!res.ok || !ALLOWED_TYPES.has(type)) return globe();
    const buf = await readCapped(res);
    if (!buf || buf.byteLength === 0) return globe();
    return new Response(buf, {
      headers: { ...cacheHeaders, "Content-Type": type },
    });
  } catch {
    return globe();
  }
}
