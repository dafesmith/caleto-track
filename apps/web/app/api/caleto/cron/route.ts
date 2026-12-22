import { checkCaletoDomain } from "@/lib/caleto/domain-dns";
import { prisma } from "@/lib/prisma";
import { isDubDomain } from "@dub/utils";
import { getFirstAndLastDay } from "@dub/utils/src/functions/datetime/get-first-and-last-day";
import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const DOMAINS_PER_RUN = 50;

function authorized(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/**
 * Caleto's scheduled job (Dub's own cron jobs are commercial code we don't
 * ship). Call it every hour with `Authorization: Bearer $CRON_SECRET`:
 * - resets each workspace's monthly usage when its monthly cycle starts
 * - re-checks verified custom domains and switches off any whose DNS no
 *   longer points at us or lost its ownership TXT record
 * Safe to call more often: both steps only change what is due.
 */
export async function GET(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 1. Monthly usage reset
  const workspaces = await prisma.project.findMany({
    select: { id: true, billingCycleStart: true, usageLastChecked: true },
  });
  const due = workspaces.filter(
    (w) =>
      w.usageLastChecked < getFirstAndLastDay(w.billingCycleStart).firstDay,
  );
  for (const w of due) {
    await prisma.project.update({
      where: { id: w.id },
      data: {
        usage: 0,
        linksUsage: 0,
        aiUsage: 0,
        usageLastChecked: new Date(),
      },
    });
  }

  // 2. Re-check verified custom domains (oldest check first)
  const domains = await prisma.domain.findMany({
    where: { verified: true, projectId: { not: null } },
    select: { id: true, slug: true },
    orderBy: { lastChecked: "asc" },
    take: DOMAINS_PER_RUN * 2,
  });
  const toCheck = domains
    .filter((d) => !isDubDomain(d.slug))
    .slice(0, DOMAINS_PER_RUN);

  let unverified = 0;
  for (const d of toCheck) {
    const { pointsHere, ownershipProven, transientError } =
      await checkCaletoDomain(d.slug, d.id);
    const stillValid = pointsHere && ownershipProven;
    if (!stillValid && !transientError) unverified++;
    await prisma.domain.update({
      where: { id: d.id },
      data: {
        lastChecked: new Date(),
        ...(!stillValid && !transientError && { verified: false }),
      },
    });
  }

  return NextResponse.json({
    usageReset: due.length,
    domainsChecked: toCheck.length,
    domainsUnverified: unverified,
  });
}
