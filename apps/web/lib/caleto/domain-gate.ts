import { conn } from "@/lib/planetscale/connection";

/**
 * Caleto: is this custom domain verified right now? Uncached on purpose:
 * a stale "yes" after a rename, delete or failed re-check would let an
 * unverified domain serve links.
 */
export async function isCaletoDomainVerified(domain: string) {
  const { rows } =
    (await conn.execute<{ verified: number }>(
      "SELECT verified FROM Domain WHERE slug = ? LIMIT 1",
      [domain],
    )) || {};
  return Array.isArray(rows) && rows.length > 0 && Boolean(rows[0].verified);
}
