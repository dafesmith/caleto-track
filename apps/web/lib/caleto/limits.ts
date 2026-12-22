import { CALETO_PLANS } from "./plans";

// Caleto: every new workspace starts on the Free plan; paid plans come from
// Stripe (see lib/caleto/plans.ts and app/api/stripe/webhook).
// Caleto staff can still raise a client's limits by hand.
export const CALETO_WORKSPACE_LIMITS = {
  plan: "free",
  ...CALETO_PLANS.free.limits,
};

// How many workspaces one person may own (set CALETO_MAX_WORKSPACES_PER_USER
// to change it).
export const CALETO_MAX_WORKSPACES_PER_USER = Number(
  process.env.CALETO_MAX_WORKSPACES_PER_USER || 10,
);
