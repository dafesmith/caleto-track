import {
  DUB_CUSTOM_DOMAIN_A_RECORD,
  DUB_CUSTOM_DOMAIN_CNAME,
} from "@/lib/domain-connect/constants";
import { createHmac } from "crypto";
import { promises as dns } from "dns";

const normalize = (s: string) => s.toLowerCase().replace(/\.$/, "");

/** The TXT record a workspace must add to prove it owns a domain. */
export function caletoDomainTxtRecord(domain: string, domainId: string) {
  const secret = process.env.NEXTAUTH_SECRET || "caleto";
  const proof = createHmac("sha256", secret)
    .update(`${domainId}:${normalize(domain)}`)
    .digest("hex")
    .slice(0, 32);
  return {
    type: "TXT",
    domain: `_caleto.${normalize(domain)}`,
    value: `caleto-verify=${proof}`,
  };
}

/**
 * Caleto: off Vercel, a domain counts as verified only when
 * 1. its DNS points at our server (CNAME to DUB_CUSTOM_DOMAIN_CNAME or an
 *    A record to DUB_CUSTOM_DOMAIN_A_RECORD), and
 * 2. it has the TXT record unique to the domain record that added it, so a
 *    workspace can't claim a domain someone else pointed at Caleto.
 */
export async function checkCaletoDomain(domain: string, domainId: string) {
  const txt = caletoDomainTxtRecord(domain, domainId);
  // "no such record" answers are definite; anything else (timeout, server
  // failure) is transient and must not switch a working domain off.
  let transientError = false;
  const lookup = <T>(p: Promise<T[]>) =>
    p.catch((error: NodeJS.ErrnoException) => {
      if (error?.code !== "ENOTFOUND" && error?.code !== "ENODATA") {
        transientError = true;
      }
      return [] as T[];
    });
  const [cnames, ips, txtRecords] = await Promise.all([
    lookup(dns.resolveCname(domain)),
    lookup(dns.resolve4(domain)),
    lookup(dns.resolveTxt(txt.domain)),
  ]);
  const target = normalize(DUB_CUSTOM_DOMAIN_CNAME);
  const pointsHere =
    cnames.some((c) => normalize(c) === target) ||
    ips.includes(DUB_CUSTOM_DOMAIN_A_RECORD);
  const ownershipProven = txtRecords.some((r) => r.join("") === txt.value);
  return { pointsHere, ownershipProven, txt, transientError };
}
