import { LOCALHOST_IP, hashStringSHA256 } from "@dub/utils";
import { ipAddress } from "@vercel/functions";
import { userAgent } from "next/server";

/**
 * Combine IP + UA to create a unique identifier for the user (for deduplication)
 */
export async function getIdentityHash(req: Request) {
  // Caleto: behind Cloudflare (off Vercel) the visitor IP is in cf-connecting-ip.
  // Only trust it when the server is reachable through Cloudflare alone.
  const ip =
    (process.env.VERCEL === "1" ? ipAddress(req) : undefined) ||
    req.headers.get("cf-connecting-ip") ||
    ipAddress(req) ||
    LOCALHOST_IP;
  const ua = userAgent(req);
  return await hashStringSHA256(`${ip}-${ua.ua}`);
}
