// Caleto: Stripe billing webhook, with the database, Redis and Stripe API
// mocked. Signatures are real (Stripe's own test-header helper).
import Stripe from "stripe";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const SECRET = "whsec_test_caleto";
process.env.STRIPE_WEBHOOK_SECRET = SECRET;

type Ws = Record<string, any> & { id: string; stripeId: string | null };
const db = vi.hoisted(() => ({
  workspaces: [] as any[],
  failNextUpdate: false,
}));
const stripeState = vi.hoisted(() => ({ subs: [] as any[] }));
const redisStore = vi.hoisted(() => new Map<string, string>());

vi.mock("@/lib/prisma", () => ({
  prisma: {
    project: {
      findUnique: vi.fn(async ({ where }: any) => {
        const w = db.workspaces.find((x) =>
          where.id ? x.id === where.id : x.stripeId === where.stripeId,
        );
        return w ? { ...w } : null;
      }),
      update: vi.fn(async ({ where, data }: any) => {
        if (db.failNextUpdate) {
          db.failNextUpdate = false;
          throw new Error("database down");
        }
        const w = db.workspaces.find((x) => x.id === where.id);
        Object.assign(w, data);
        return w;
      }),
    },
  },
}));

vi.mock("@/lib/upstash", () => ({
  redis: {
    set: vi.fn(async (k: string, v: string, opts?: { nx?: boolean }) => {
      if (opts?.nx && redisStore.has(k)) return null;
      redisStore.set(k, v);
      return "OK";
    }),
    get: vi.fn(async (k: string) => redisStore.get(k) ?? null),
    del: vi.fn(async (k: string) => (redisStore.delete(k) ? 1 : 0)),
  },
}));

vi.mock("@/lib/stripe", async () => {
  const { default: RealStripe } = await import("stripe");
  const real = new RealStripe("sk_test_dummy");
  return {
    stripe: {
      webhooks: real.webhooks,
      subscriptions: {
        list: vi.fn(async ({ customer }: any) => ({
          data: stripeState.subs.filter((s) => s.customer === customer),
        })),
      },
    },
  };
});

let POST: (req: Request) => Promise<Response>;
beforeAll(async () => {
  ({ POST } = await import("../../app/api/stripe/webhook/route"));
});
const signer = new Stripe("sk_test_dummy").webhooks;

let n = 0;
function event(type: string, object: any, id = `evt_${++n}`) {
  return { id, object: "event", type, data: { object } };
}
async function send(evt: any, secret = SECRET) {
  const payload = JSON.stringify(evt);
  const header = signer.generateTestHeaderString({ payload, secret });
  const res = await POST(
    new Request("http://x/api/stripe/webhook", {
      method: "POST",
      headers: { "stripe-signature": header },
      body: payload,
    }),
  );
  return { status: res.status, body: await res.json().catch(() => null) };
}
function sub(
  lookup: string,
  status = "active",
  extra: Record<string, any> = {},
) {
  return {
    id: `sub_${lookup}`,
    customer: "cus_1",
    status,
    created: 1_800_000_000 + n,
    cancel_at_period_end: false,
    cancel_at: null,
    canceled_at: null,
    trial_end: null,
    items: {
      data: [
        { price: { lookup_key: lookup }, current_period_end: 1_900_000_000 },
      ],
    },
    ...extra,
  };
}
const ws = (): Ws => db.workspaces[0];
const checkout = (wsId = "ws_a", cus = "cus_1") =>
  event("checkout.session.completed", {
    mode: "subscription",
    customer: cus,
    client_reference_id: wsId,
    metadata: { workspaceId: wsId },
  });

beforeEach(() => {
  redisStore.clear();
  stripeState.subs = [];
  db.failNextUpdate = false;
  db.workspaces = [
    {
      id: "ws_a",
      stripeId: null,
      plan: "free",
      linksLimit: 25,
      usageLimit: 1000,
      paymentFailedAt: null,
    },
    { id: "ws_b", stripeId: "cus_other", plan: "free" },
  ];
});

describe("Caleto Stripe webhook", () => {
  it("refuses a bad signature", async () => {
    const r = await send(checkout(), "whsec_wrong");
    expect(r.status).toBe(400);
    expect(ws().plan).toBe("free");
  });

  it("checkout links the customer and sets Creator limits", async () => {
    stripeState.subs = [sub("pro_monthly")];
    const r = await send(checkout());
    expect(r.status).toBe(200);
    expect(ws()).toMatchObject({
      stripeId: "cus_1",
      plan: "pro",
      planPeriod: "monthly",
      linksLimit: 500,
      usageLimit: 25_000,
      domainsLimit: 3,
      usersLimit: 2,
    });
  });

  it("handles a repeated event only once", async () => {
    stripeState.subs = [sub("business_yearly")];
    const evt = checkout();
    expect((await send(evt)).body.duplicate).toBeUndefined();
    ws().plan = "tampered";
    const again = await send(evt);
    expect(again.body.duplicate).toBe(true);
    expect(ws().plan).toBe("tampered"); // second copy did nothing
  });

  it("an old event arriving late can't undo a cancel", async () => {
    stripeState.subs = [sub("pro_monthly")];
    await send(checkout());
    stripeState.subs = [sub("pro_monthly", "canceled")]; // now cancelled
    // a late copy of an earlier "updated" event, still showing active
    await send(
      event("customer.subscription.updated", sub("pro_monthly", "active")),
    );
    expect(ws()).toMatchObject({ plan: "free", linksLimit: 25 });
    expect(ws().subscriptionCanceledAt).toBeInstanceOf(Date);
  });

  it("an event that arrives before checkout is linked is safe", async () => {
    stripeState.subs = [sub("advanced_monthly")];
    const early = await send(
      event("customer.subscription.created", sub("advanced_monthly")),
    );
    expect(early.body.skipped).toBeDefined();
    expect(ws().plan).toBe("free");
    await send(checkout());
    expect(ws()).toMatchObject({ plan: "advanced", linksLimit: 25_000 });
  });

  it("a failure returns 500 and Stripe's retry works", async () => {
    stripeState.subs = [sub("pro_yearly")];
    const evt = checkout();
    db.failNextUpdate = true;
    expect((await send(evt)).status).toBe(500);
    const retry = await send(evt);
    expect(retry.status).toBe(200);
    expect(ws()).toMatchObject({ plan: "pro", planPeriod: "yearly" });
  });

  it("a failed payment keeps the plan and flags it; paying clears it", async () => {
    stripeState.subs = [sub("pro_monthly")];
    await send(checkout());
    stripeState.subs = [sub("pro_monthly", "past_due")];
    await send(event("invoice.payment_failed", { customer: "cus_1" }));
    expect(ws().plan).toBe("pro");
    expect(ws().paymentFailedAt).toBeInstanceOf(Date);
    stripeState.subs = [sub("pro_monthly")];
    await send(event("invoice.paid", { customer: "cus_1" }));
    expect(ws().paymentFailedAt).toBeNull();
  });

  it("cancel at period end keeps the plan until it ends", async () => {
    stripeState.subs = [sub("business_monthly")];
    await send(checkout());
    stripeState.subs = [
      sub("business_monthly", "active", { cancel_at_period_end: true }),
    ];
    await send(event("customer.subscription.updated", stripeState.subs[0]));
    expect(ws().plan).toBe("business");
    expect(ws().subscriptionCanceledAt).toBeInstanceOf(Date);
    stripeState.subs = [sub("business_monthly", "canceled")];
    await send(event("customer.subscription.deleted", stripeState.subs[0]));
    expect(ws()).toMatchObject({ plan: "free", usersLimit: 1 });
  });

  it("won't attach a customer that belongs to another workspace", async () => {
    stripeState.subs = [sub("pro_monthly")];
    const r = await send(checkout("ws_a", "cus_other"));
    expect(r.status).toBe(200);
    expect(ws()).toMatchObject({ stripeId: null, plan: "free" });
  });

  it("a copy that arrives while the first is still running is retried, not dropped", async () => {
    stripeState.subs = [sub("pro_monthly")];
    const evt = checkout();
    redisStore.set(`caleto:stripe:event:${evt.id}`, "processing");
    expect((await send(evt)).status).toBe(409);
    expect(ws().plan).toBe("free");
    redisStore.delete(`caleto:stripe:event:${evt.id}`); // marker ran out
    expect((await send(evt)).status).toBe(200);
    expect(ws().plan).toBe("pro");
  });

  it("two syncs for one customer can't run at once", async () => {
    stripeState.subs = [sub("pro_monthly")];
    await send(checkout());
    redisStore.set("caleto:stripe:sync:cus_1", "someone-else");
    stripeState.subs = [sub("advanced_monthly")];
    const evt = event("customer.subscription.updated", stripeState.subs[0]);
    expect((await send(evt)).status).toBe(500); // Stripe will retry
    expect(ws().plan).toBe("pro");
    redisStore.delete("caleto:stripe:sync:cus_1");
    expect((await send(evt)).status).toBe(200);
    expect(ws().plan).toBe("advanced");
  });

  it("ignores prices that aren't Caleto plans", async () => {
    stripeState.subs = [sub("something_else")];
    await send(checkout());
    expect(ws().plan).toBe("free");
  });
});
