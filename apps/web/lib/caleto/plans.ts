/**
 * Caleto Track plans (owner approved 22 Dec 2026).
 *
 * The internal plan keys stay Dub's ("free", "pro", "business",
 * "advanced") because the code checks them in ~100 places; people see the
 * Caleto names below. Stripe prices are found by lookup key
 * `${key}_${period}`, e.g. "pro_monthly" = Creator monthly.
 */
export type CaletoPaidPlanKey = "pro" | "business" | "advanced";
export type CaletoPlanKey = "free" | CaletoPaidPlanKey;
export type CaletoPlanPeriod = "monthly" | "yearly";

export const CALETO_PLANS: Record<
  CaletoPlanKey,
  {
    name: string;
    price: { monthly: number; yearly: number }; // yearly = per month, billed yearly
    limits: {
      usageLimit: number; // clicks a month
      linksLimit: number; // new links a month
      domainsLimit: number;
      usersLimit: number;
      tagsLimit: number;
      foldersLimit: number;
      aiLimit: number;
    };
  }
> = {
  free: {
    name: "Free",
    price: { monthly: 0, yearly: 0 },
    limits: {
      usageLimit: 1_000,
      linksLimit: 25,
      domainsLimit: 1,
      usersLimit: 1,
      tagsLimit: 5,
      foldersLimit: 0,
      aiLimit: 10,
    },
  },
  pro: {
    name: "Creator",
    price: { monthly: 15, yearly: 12 },
    limits: {
      usageLimit: 25_000,
      linksLimit: 500,
      domainsLimit: 3,
      usersLimit: 2,
      tagsLimit: 25,
      foldersLimit: 3,
      aiLimit: 1_000,
    },
  },
  business: {
    name: "Brand",
    price: { monthly: 49, yearly: 39 },
    limits: {
      usageLimit: 150_000,
      linksLimit: 5_000,
      domainsLimit: 10,
      usersLimit: 5,
      tagsLimit: 1_000,
      foldersLimit: 20,
      aiLimit: 1_000,
    },
  },
  advanced: {
    name: "Agency",
    price: { monthly: 149, yearly: 119 },
    limits: {
      usageLimit: 750_000,
      linksLimit: 25_000,
      domainsLimit: 50,
      usersLimit: 15,
      tagsLimit: 1_000,
      foldersLimit: 50,
      aiLimit: 1_000,
    },
  },
};

export const CALETO_PAID_PLAN_KEYS: CaletoPaidPlanKey[] = [
  "pro",
  "business",
  "advanced",
];

/** Name people see for an internal plan key ("business" -> "Brand"). */
export function caletoPlanName(plan?: string | null) {
  const key = (plan || "free").toLowerCase().split(" ")[0] as CaletoPlanKey;
  return CALETO_PLANS[key]?.name ?? "Free";
}

/** Stripe price lookup key, e.g. ("pro", "monthly") -> "pro_monthly". */
export function caletoLookupKey(
  plan: CaletoPaidPlanKey,
  period: CaletoPlanPeriod,
) {
  return `${plan}_${period}`;
}

/** Reverse of caletoLookupKey; null for anything that isn't ours. */
export function parseCaletoLookupKey(
  lookupKey?: string | null,
): { plan: CaletoPaidPlanKey; period: CaletoPlanPeriod } | null {
  const m = /^(pro|business|advanced)_(monthly|yearly)$/.exec(lookupKey || "");
  return m
    ? { plan: m[1] as CaletoPaidPlanKey, period: m[2] as CaletoPlanPeriod }
    : null;
}
