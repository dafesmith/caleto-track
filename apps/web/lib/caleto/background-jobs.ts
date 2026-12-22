import { DubApiError } from "@/lib/api/errors";

/**
 * Caleto: some features hand their work to QStash (Upstash's job queue).
 * Our server has no QStash, so those jobs can never run. Call this at the
 * start of such a request so it is refused cleanly, before anything in the
 * database changes, instead of failing halfway with a 500.
 */
export function assertBackgroundJobsAvailable(feature: string) {
  if (!process.env.QSTASH_TOKEN) {
    throw new DubApiError({
      code: "bad_request",
      message: `${feature} isn't available yet on Caleto Track. Contact support if you need it.`,
    });
  }
}
