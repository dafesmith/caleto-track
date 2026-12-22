import { checkCaletoDomain } from "@/lib/caleto/domain-dns";
import { prisma } from "@/lib/prisma";
import { isDubDomain } from "@dub/utils";
import { getFirstAndLastDay } from "@dub/utils/src/functions/datetime/get-first-and-last-day";
import { timingSafeEqual } from "crypto";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const DOMAINS_PER_RUN = 50;
const CHECK_CONCURRENCY = 10;
const UNCONFIRMED_GRACE_MS = 72 * 60 * 60 * 1000; // 3 days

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
 *   longer points at us or lost its ownership TXT record (after 3 days if
 *   DNS keeps failing instead of answering)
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

  // 2. Re-check verified custom domains.
  // - lastChecked = last time the domain was confirmed valid; it drives the
  //   3-day grace period for domains whose DNS can't be checked.
  // - updatedAt is bumped on every attempt, whatever the outcome, and the
  //   rest of the queue is ordered by it, so failing domains go to the back
  //   and can't keep healthy ones from being re-checked.
  // A domain that is definitely invalid is switched off at once; one that
  // can't be checked is switched off once unconfirmed for 3 days.
  // Overdue domains (unconfirmed past the grace period) always go first,
  // ordered by lastChecked, which only this job and a real DNS check
  // change. updatedAt also moves when a member edits the domain, so on its
  // own it could be used to dodge re-checks; overdue domains are either
  // confirmed or switched off here, so the dodge lasts 3 days at most.
  const select = { id: true, slug: true, lastChecked: true };
  const baseWhere = { verified: true, projectId: { not: null } };
  const overdueBefore = new Date(Date.now() - UNCONFIRMED_GRACE_MS);
  const overdue = await prisma.domain.findMany({
    where: { ...baseWhere, lastChecked: { lt: overdueBefore } },
    select,
    orderBy: { lastChecked: "asc" },
    take: DOMAINS_PER_RUN * 2,
  });
  const rotation = await prisma.domain.findMany({
    where: { ...baseWhere, lastChecked: { gte: overdueBefore } },
    select,
    orderBy: { updatedAt: "asc" },
    take: DOMAINS_PER_RUN * 2,
  });
  const toCheck = [...overdue, ...rotation]
    .filter((d) => !isDubDomain(d.slug))
    .slice(0, DOMAINS_PER_RUN);

  let unverified = 0;
  const checkOne = async (d: (typeof toCheck)[number]) => {
    const now = new Date();
    const { pointsHere, ownershipProven, definitelyInvalid } =
      await checkCaletoDomain(d.slug, d.id);
    if (pointsHere && ownershipProven) {
      await prisma.domain.update({
        where: { id: d.id },
        data: { lastChecked: now, updatedAt: now },
      });
      return;
    }
    const graceExpired =
      now.getTime() - d.lastChecked.getTime() > UNCONFIRMED_GRACE_MS;
    const switchOff = definitelyInvalid || graceExpired;
    if (switchOff) unverified++;
    await prisma.domain.update({
      where: { id: d.id },
      data: { updatedAt: now, ...(switchOff ? { verified: false } : {}) },
    });
  };
  // a few at a time, so one slow nameserver can't hold up the run
  for (let i = 0; i < toCheck.length; i += CHECK_CONCURRENCY) {
    await Promise.all(toCheck.slice(i, i + CHECK_CONCURRENCY).map(checkOne));
  }

  return NextResponse.json({
    usageReset: due.length,
    domainsChecked: toCheck.length,
    domainsUnverified: unverified,
  });
}
