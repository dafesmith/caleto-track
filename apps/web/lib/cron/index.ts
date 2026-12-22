import { Client } from "@upstash/qstash";

// Caleto: with no QSTASH_TOKEN (our server) the client would still send
// every job, webhook bodies and signatures included, to Upstash, which
// refuses it. Point it at a closed local port instead, so the call fails
// on this machine and nothing leaves the server.
export const QSTASH_BASE_URL = process.env.QSTASH_TOKEN
  ? process.env.QSTASH_URL || "https://qstash-us-east-1.upstash.io"
  : "http://127.0.0.1:9";

export const qstash = new Client({
  baseUrl: QSTASH_BASE_URL,
  token: process.env.QSTASH_TOKEN || "",
  ...(process.env.VERCEL_ENV === "preview" && {
    headers: {
      "x-vercel-protection-bypass":
        process.env.VERCEL_AUTOMATION_BYPASS_SECRET || "",
    },
  }),
});

// This is a special client only used for publishWebhookEventToQStash
// (to avoid forwarding the Vercel automation bypass secret to third party webhook receivers)
export const qstashWithoutBypass = new Client({
  baseUrl: QSTASH_BASE_URL,
  token: process.env.QSTASH_TOKEN || "",
});

// Default batch size for cron jobs that process records in batches
export const CRON_BATCH_SIZE = 100;

// 250 is generally the best size limit for Prisma updateMany operations
export const PRISMA_UPDATEMANY_LIMIT = 250;
