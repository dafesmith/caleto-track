import { getSession } from "@/lib/auth/utils";
import { ratelimit } from "@/lib/upstash";

/**
 * Caleto: the AI helper server actions (analytics filters, CSV column
 * mapping) can be called by anyone who knows the action id. Require a
 * signed-in user and cap each user at 20 calls a minute, so no one can
 * run up our AI bill.
 */
export async function assertAiActionAllowed(name: string) {
  const session = await getSession();
  const userId = session?.user?.id;
  if (!userId) {
    throw new Error("Unauthorized");
  }
  const { success } = await ratelimit(20, "1 m").limit(
    `caleto:ai-action:${name}:${userId}`,
  );
  if (!success) {
    throw new Error("Too many requests. Please try again in a minute.");
  }
}
