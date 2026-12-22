// Caleto has no paid plans: every workspace gets these limits when it is created.
export const CALETO_WORKSPACE_LIMITS = {
  // Dub's "business" plan unlocks every link/domain option and the Viewer
  // role (for clients). Conversion tracking stays off (lib/plan-capabilities).
  plan: "business",
  usageLimit: 100_000_000, // clicks per month
  linksLimit: 1_000_000, // links per month
  domainsLimit: 100,
  tagsLimit: 1_000,
  foldersLimit: 100,
  usersLimit: 100,
  aiLimit: 1_000,
} as const;

// How many workspaces one person may own (set CALETO_MAX_WORKSPACES_PER_USER
// to change it).
export const CALETO_MAX_WORKSPACES_PER_USER = Number(
  process.env.CALETO_MAX_WORKSPACES_PER_USER || 10,
);
