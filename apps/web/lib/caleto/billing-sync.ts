import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { redis } from "@/lib/upstash";
import Stripe from "stripe";
import { CALETO_PLANS, parseCaletoLookupKey } from "./plans";

// Subscriptions that give a workspace its paid plan. "past_due" keeps the
// plan while Stripe retries the card; "unpaid"/"canceled" fall back to Free.
const PAID_STATUSES: Stripe.Subscription.Status[] = [
  "active",
  "trialing",
  "past_due",
];

/**
 * Caleto: set a workspace's plan and limits from what Stripe says now.
 * Always re-reads the customer's subscriptions, so it is safe to run for
 * any event, any number of times, in any order.
 */
export async function syncWorkspaceBilling(customerId: string) {
  // One sync per customer at a time, held across the Stripe read and the
  // database write, so a slower sync can't write older data over a newer
  // one. If it's busy we throw; the webhook answers 500 and Stripe retries.
  const lock = `caleto:stripe:sync:${customerId}`;
  const token = crypto.randomUUID();
  if (!(await redis.set(lock, token, { nx: true, ex: 60 }))) {
    throw new Error(`billing sync already running for ${customerId}`);
  }
  try {
    return await syncWorkspaceBillingLocked(customerId);
  } finally {
    if ((await redis.get<string>(lock)) === token) await redis.del(lock);
  }
}

async function syncWorkspaceBillingLocked(customerId: string) {
  const workspace = await prisma.project.findUnique({
    where: { stripeId: customerId },
    select: { id: true, plan: true, paymentFailedAt: true },
  });
  if (!workspace) return { skipped: "no workspace for this customer" };

  const { data: subs } = await stripe.subscriptions.list({
    customer: customerId,
    status: "all",
    limit: 20,
  });
  const current = subs
    .filter((s) => PAID_STATUSES.includes(s.status))
    .sort((a, b) => b.created - a.created)[0];

  if (!current) {
    await prisma.project.update({
      where: { id: workspace.id },
      data: {
        plan: "free",
        planTier: 1,
        planPeriod: null,
        ...CALETO_PLANS.free.limits,
        billingCycleEndsAt: null,
        paymentFailedAt: null,
        ...(workspace.plan !== "free" && {
          subscriptionCanceledAt: new Date(),
        }),
      },
    });
    return { workspaceId: workspace.id, plan: "free" };
  }

  const item = current.items.data[0];
  const parsed = parseCaletoLookupKey(item?.price.lookup_key);
  if (!parsed) {
    console.error(
      `[billing] subscription ${current.id} uses a price that isn't a Caleto plan`,
    );
    return { skipped: "unknown price" };
  }

  const pastDue = current.status === "past_due";
  const cancelling = current.cancel_at_period_end || !!current.cancel_at;

  await prisma.project.update({
    where: { id: workspace.id },
    data: {
      plan: parsed.plan,
      planTier: 1,
      planPeriod: parsed.period,
      ...CALETO_PLANS[parsed.plan].limits,
      billingCycleEndsAt: item.current_period_end
        ? new Date(item.current_period_end * 1000)
        : null,
      trialEndsAt: current.trial_end
        ? new Date(current.trial_end * 1000)
        : null,
      subscriptionCanceledAt: cancelling
        ? new Date(
            (current.canceled_at ?? Math.floor(Date.now() / 1000)) * 1000,
          )
        : null,
      paymentFailedAt: pastDue ? workspace.paymentFailedAt ?? new Date() : null,
    },
  });

  return {
    workspaceId: workspace.id,
    plan: parsed.plan,
    period: parsed.period,
    status: current.status,
  };
}
