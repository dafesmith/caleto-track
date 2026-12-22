import { prisma } from "@/lib/prisma";
import { isDubDomain } from "@dub/utils";
import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Caleto: Caddy's on-demand TLS "ask" check. Caddy calls
 * http://caleto-track-web:3000/api/caleto/tls-check?token=<secret>&domain=<name> before
 * getting an HTTPS certificate for a client's own domain; only domains
 * added in a Track workspace and verified get one (200), anything else is refused (404).
 * Caddy must pass the shared secret CALETO_TLS_ASK_TOKEN as ?token=…; the
 * Host header is not trusted, since visitors can set it. Without the
 * secret set, the check refuses everything.
 */
function tokenMatches(given: string | null) {
  const expected = process.env.CALETO_TLS_ASK_TOKEN;
  if (!expected || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  if (!tokenMatches(params.get("token"))) {
    return new NextResponse("Not found", { status: 404 });
  }

  const domain = (params.get("domain") ?? "")
    .trim()
    .toLowerCase()
    .replace(/\.$/, "");
  if (!domain || domain.length > 253 || isDubDomain(domain)) {
    return new NextResponse("Not allowed", { status: 404 });
  }

  const record = await prisma.domain.findUnique({
    where: { slug: domain },
    select: { projectId: true, archived: true, verified: true },
  });
  // Only domains whose DNS already proved they point here (verified).
  if (!record?.projectId || !record.verified || record.archived) {
    return new NextResponse("Not allowed", { status: 404 });
  }
  return new NextResponse("OK", { status: 200 });
}
