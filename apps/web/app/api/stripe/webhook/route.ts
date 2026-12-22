import { syncWorkspaceBilling } from "@/lib/caleto/billing-sync";
import { prisma } from "@/lib/prisma";
import { stripe } from "@/lib/stripe";
import { redis } from "@/lib/upstash";
import { NextResponse } from "next/server";
import Stripe from "stripe";

export const dynamic = "force-dynamic";

const HANDLED = new Set<Stripe.Event.Type>([
  "checkout.session.completed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
  "invoice.paid",
  "invoice.payment_failed",
]);

/**
 * Caleto: Stripe webhook for Track plans (written for Caleto; Dub's own
 * webhook was in its commercial folder).
 *
 * - The signature is checked on the raw body (STRIPE_WEBHOOK_SECRET).
 * - Each event id is handled once: marked "processing" while it runs and
 *   "done" only after it succeeded, so a failure or crash lets Stripe retry.
 * - The plan is never taken from the event itself: we re-read the
 *   customer's subscriptions from Stripe and set the workspace from that,
 *   so events that arrive late or out of order can't undo newer changes.
 */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = req.headers.get("stripe-signature");
  if (!secret || !signature) {
    return new NextResponse("Webhook not configured", { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await req.text(), signature, secret);
  } catch {
    return new NextResponse("Invalid signature", { status: 400 });
  }

  if (!HANDLED.has(event.type)) {
    return NextResponse.json({ received: true, ignored: event.type });
  }

  // "processing" for a few minutes while we work on it, "done" for a week
  // after it succeeded. A crash leaves only the short "processing" marker,
  // so Stripe's retry still gets through after it runs out.
  const marker = `caleto:stripe:event:${event.id}`;
  const claimed = await redis.set(marker, "processing", {
    nx: true,
    ex: 5 * 60,
  });
  if (!claimed) {
    const state = await redis.get<string>(marker);
    if (state === "done") {
      return NextResponse.json({ received: true, duplicate: true });
    }
    // Another copy is being handled right now: ask Stripe to retry later.
    return new NextResponse("Event is being processed", { status: 409 });
  }

  try {
    const result = await handleEvent(event);
    await redis.set(marker, "done", { ex: 60 * 60 * 24 * 7 });
    return NextResponse.json({ received: true, ...result });
  } catch (error) {
    await redis.del(marker); // let Stripe's retry run it again
    console.error("[stripe webhook]", event.type, event.id, error);
    return new NextResponse("Webhook handling failed", { status: 500 });
  }
}

async function handleEvent(event: Stripe.Event) {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.mode !== "subscription")
        return { skipped: "not a subscription" };
      const customerId = idOf(session.customer);
      const workspaceId =
        session.client_reference_id || session.metadata?.workspaceId || null;
      if (!customerId || !workspaceId) return { skipped: "missing ids" };

      // Link the Stripe customer to the workspace that started checkout,
      // unless that customer already belongs to a different workspace.
      const owner = await prisma.project.findUnique({
        where: { stripeId: customerId },
        select: { id: true },
      });
      if (owner && owner.id !== workspaceId) {
        console.error(
          `[stripe webhook] customer ${customerId} belongs to another workspace`,
        );
        return { skipped: "customer belongs to another workspace" };
      }
      const workspace = await prisma.project.findUnique({
        where: { id: workspaceId },
        select: { id: true, stripeId: true },
      });
      if (!workspace) return { skipped: "unknown workspace" };
      if (workspace.stripeId && workspace.stripeId !== customerId) {
        console.error(
          `[stripe webhook] workspace ${workspaceId} has a different customer`,
        );
        return { skipped: "workspace has a different customer" };
      }
      if (!workspace.stripeId) {
        await prisma.project.update({
          where: { id: workspaceId },
          data: { stripeId: customerId },
        });
      }
      return syncWorkspaceBilling(customerId);
    }

    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      return syncWorkspaceBilling(idOf(sub.customer)!);
    }

    case "invoice.paid":
    case "invoice.payment_failed": {
      const invoice = event.data.object as Stripe.Invoice;
      const customerId = idOf(invoice.customer);
      if (!customerId) return { skipped: "no customer" };
      // The subscription's status (past_due or not) decides; see billing-sync.
      return syncWorkspaceBilling(customerId);
    }
  }
  return { skipped: "unhandled" };
}

function idOf(x: string | { id: string } | null | undefined) {
  return typeof x === "string" ? x : x?.id ?? null;
}
