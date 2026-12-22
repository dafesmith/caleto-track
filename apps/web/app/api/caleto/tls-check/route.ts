import { prisma } from "@/lib/prisma";
import { isDubDomain } from "@dub/utils";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// Hostname the shared Caddy uses to reach this app inside Docker.
const INTERNAL_HOST = "caleto-track-web";

/**
 * Caleto: Caddy's on-demand TLS "ask" check. Caddy calls
 * http://caleto-track-web:3000/api/caleto/tls-check?domain=<name> before
 * getting an HTTPS certificate for a client's own domain; only domains
 * added in a Track workspace get one (200), anything else is refused (404).
 * Answered only on the internal Docker hostname, so it can't be used from
 * outside to list which domains are registered.
 */
export async function GET(req: Request) {
  const host = (req.headers.get("host") ?? "").split(":")[0];
  if (host !== INTERNAL_HOST) {
    return new NextResponse("Not found", { status: 404 });
  }

  const domain = (new URL(req.url).searchParams.get("domain") ?? "")
    .trim()
    .toLowerCase()
    .replace(/\.$/, "");
  if (!domain || domain.length > 253 || isDubDomain(domain)) {
    return new NextResponse("Not allowed", { status: 404 });
  }

  const record = await prisma.domain.findUnique({
    where: { slug: domain },
    select: { projectId: true, archived: true },
  });
  if (!record?.projectId || record.archived) {
    return new NextResponse("Not allowed", { status: 404 });
  }
  return new NextResponse("OK", { status: 200 });
}
