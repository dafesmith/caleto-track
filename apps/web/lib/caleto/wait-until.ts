import { waitUntil as vercelWaitUntil } from "@vercel/functions";

/**
 * Caleto: `waitUntil` from @vercel/functions does nothing off Vercel, and a
 * Prisma query only runs once something calls `.then` on it, so background
 * work (usage counters, webhooks, audit logs) silently never happened.
 * Off Vercel, start the work ourselves and log any error.
 */
export function waitUntil(promise: Promise<unknown>): void {
  if (process.env.VERCEL === "1") {
    vercelWaitUntil(promise);
    return;
  }
  Promise.resolve(promise).catch((error) => {
    console.error("[waitUntil] background task failed:", error);
  });
}
