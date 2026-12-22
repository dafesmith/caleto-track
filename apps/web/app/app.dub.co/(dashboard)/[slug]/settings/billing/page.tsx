"use client";

// Caleto: our own Plan & billing page (Stripe-hosted Checkout and Customer
// Portal; the plan itself is set by the Stripe webhook).
import {
  CALETO_PLANS,
  CaletoPaidPlanKey,
  CaletoPlanKey,
  CaletoPlanPeriod,
  caletoPlanName,
} from "@/lib/caleto/plans";
import useWorkspace from "@/lib/swr/use-workspace";
import { PageContent } from "@/ui/layout/page-content";
import { PageWidthWrapper } from "@/ui/layout/page-width-wrapper";
import { Button } from "@dub/ui";
import { APP_DOMAIN, cn, nFormatter } from "@dub/utils";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

const PLAN_ORDER: CaletoPlanKey[] = ["free", "pro", "business", "advanced"];

export default function BillingSettings() {
  const workspace = useWorkspace();
  const {
    id,
    slug,
    plan,
    planPeriod,
    usage,
    usageLimit,
    linksUsage,
    linksLimit,
    domainsLimit,
    usersLimit,
    stripeId,
    billingCycleEndsAt,
    subscriptionCanceledAt,
    paymentFailedAt,
    isOwner,
    mutate,
  } = workspace;
  const searchParams = useSearchParams();
  const [period, setPeriod] = useState<CaletoPlanPeriod>("monthly");
  const [busy, setBusy] = useState<string | null>(null);

  const currentKey =
    ((plan || "free").split(" ")[0] as CaletoPlanKey) || "free";
  const isPaid = currentKey !== "free";

  // Coming back from Checkout: the webhook may land a moment later.
  useEffect(() => {
    if (searchParams.get("upgraded") !== "true") return;
    toast.success("Thanks! Your plan will update in a moment.");
    const timers = [2000, 5000, 10000].map((ms) =>
      setTimeout(() => mutate(), ms),
    );
    return () => timers.forEach(clearTimeout);
  }, [searchParams, mutate]);

  async function go(path: string, body?: object, key?: string) {
    setBusy(key || path);
    try {
      const res = await fetch(`/api/workspaces/${id}/billing/${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) {
        throw new Error(
          data?.error?.message || "Something went wrong. Please try again.",
        );
      }
      window.location.href = data.url;
    } catch (e) {
      toast.error((e as Error).message);
      setBusy(null);
    }
  }

  const upgrade = (key: CaletoPaidPlanKey) =>
    go(
      "upgrade",
      { plan: key, period, baseUrl: `${APP_DOMAIN}/${slug}/settings/billing` },
      key,
    );

  return (
    <PageContent title="Plan & billing">
      <PageWidthWrapper className="mb-8 grid gap-6">
        {paymentFailedAt && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            Your last payment didn't go through. Please update your card in{" "}
            <b>Manage billing</b> to keep your plan.
          </div>
        )}

        <div className="rounded-xl border border-neutral-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-neutral-500">Current plan</p>
              <p className="text-xl font-semibold text-neutral-900">
                {caletoPlanName(plan)}
                {isPaid && planPeriod && (
                  <span className="ml-2 text-sm font-normal text-neutral-500">
                    billed {planPeriod}
                  </span>
                )}
              </p>
              {isPaid && billingCycleEndsAt && (
                <p className="mt-1 text-sm text-neutral-500">
                  {subscriptionCanceledAt ? "Ends on " : "Renews on "}
                  {new Date(billingCycleEndsAt).toLocaleDateString()}
                  {subscriptionCanceledAt && " (then back to Free)"}
                </p>
              )}
            </div>
            {stripeId && isOwner && (
              <Button
                text="Manage billing"
                variant="secondary"
                className="w-fit"
                loading={busy === "manage"}
                onClick={() => go("manage", undefined, "manage")}
              />
            )}
          </div>
          <div className="mt-5 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
            <Usage label="Clicks this month" used={usage} limit={usageLimit} />
            <Usage
              label="New links this month"
              used={linksUsage}
              limit={linksLimit}
            />
            <Usage label="Own domains" limit={domainsLimit} />
            <Usage label="Team members" limit={usersLimit} />
          </div>
        </div>

        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-neutral-900">Plans</h2>
          <div className="flex rounded-lg border border-neutral-200 p-0.5 text-sm">
            {(["monthly", "yearly"] as const).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={cn(
                  "rounded-md px-3 py-1",
                  period === p
                    ? "bg-neutral-900 text-white"
                    : "text-neutral-600",
                )}
              >
                {p === "monthly" ? "Monthly" : "Yearly (save 20%)"}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PLAN_ORDER.map((key) => {
            const p = CALETO_PLANS[key];
            const isCurrent = key === currentKey;
            return (
              <div
                key={key}
                className={cn(
                  "flex flex-col rounded-xl border bg-white p-5",
                  isCurrent ? "border-neutral-900" : "border-neutral-200",
                )}
              >
                <p className="font-semibold text-neutral-900">{p.name}</p>
                <p className="mt-2 text-2xl font-semibold">
                  ${p.price[period]}
                  <span className="text-sm font-normal text-neutral-500">
                    /month
                  </span>
                </p>
                {key !== "free" && period === "yearly" && (
                  <p className="text-xs text-neutral-500">billed yearly</p>
                )}
                <ul className="mt-4 grow space-y-1 text-sm text-neutral-600">
                  <li>{nFormatter(p.limits.linksLimit)} new links a month</li>
                  <li>{nFormatter(p.limits.usageLimit)} clicks a month</li>
                  <li>
                    {p.limits.domainsLimit} own domain
                    {p.limits.domainsLimit > 1 && "s"}
                  </li>
                  <li>
                    {p.limits.usersLimit} team member
                    {p.limits.usersLimit > 1 && "s"}
                  </li>
                </ul>
                <div className="mt-4">
                  {isCurrent ? (
                    <Button text="Current plan" variant="secondary" disabled />
                  ) : key === "free" ? (
                    isPaid && stripeId && isOwner ? (
                      <Button
                        text="Cancel in billing"
                        variant="secondary"
                        loading={busy === "manage-free"}
                        onClick={() => go("manage", undefined, "manage-free")}
                      />
                    ) : null
                  ) : isOwner ? (
                    <Button
                      text={
                        PLAN_ORDER.indexOf(key) > PLAN_ORDER.indexOf(currentKey)
                          ? `Upgrade to ${p.name}`
                          : `Switch to ${p.name}`
                      }
                      loading={busy === key}
                      disabled={!!busy && busy !== key}
                      onClick={() => upgrade(key as CaletoPaidPlanKey)}
                    />
                  ) : (
                    <p className="text-xs text-neutral-500">
                      Ask the workspace owner to change the plan.
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-xs text-neutral-500">
          Payments are handled by Stripe. You can change or cancel your plan any
          time in Manage billing; cancelling keeps your plan until the end of
          the paid period.
        </p>
      </PageWidthWrapper>
    </PageContent>
  );
}

function Usage({
  label,
  used,
  limit,
}: {
  label: string;
  used?: number;
  limit?: number;
}) {
  return (
    <div>
      <p className="text-neutral-500">{label}</p>
      <p className="font-medium text-neutral-900">
        {used !== undefined && `${nFormatter(used)} / `}
        {limit !== undefined ? nFormatter(limit) : "–"}
      </p>
    </div>
  );
}
