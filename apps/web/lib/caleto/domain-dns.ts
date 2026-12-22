import {
  DUB_CUSTOM_DOMAIN_A_RECORD,
  DUB_CUSTOM_DOMAIN_CNAME,
} from "@/lib/domain-connect/constants";
import { createHmac } from "crypto";
import { promises as dnsPromises } from "dns";

// Short timeouts so an unresponsive nameserver fails fast (counted as "not
// definite") instead of stalling the hourly domain re-check.
const dns = new dnsPromises.Resolver({ timeout: 3000, tries: 2 });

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
  // Each lookup reports whether its answer is definite: records found, or
  // "no such record". A timeout or server failure is not definite.
  const lookup = async <T>(p: Promise<T[]>) => {
    try {
      return { records: await p, definite: true };
    } catch (error) {
      const code = (error as NodeJS.ErrnoException)?.code;
      return {
        records: [] as T[],
        definite: code === "ENOTFOUND" || code === "ENODATA",
      };
    }
  };
  const [cname, a, txtLookup] = await Promise.all([
    lookup(dns.resolveCname(domain)),
    lookup(dns.resolve4(domain)),
    lookup(dns.resolveTxt(txt.domain)),
  ]);
  const target = normalize(DUB_CUSTOM_DOMAIN_CNAME);
  const pointsHere =
    cname.records.some((c) => normalize(c) === target) ||
    a.records.includes(DUB_CUSTOM_DOMAIN_A_RECORD);
  const ownershipProven = txtLookup.records.some(
    (r) => r.join("") === txt.value,
  );
  // Definitely invalid: the TXT answer is definite and lacks our proof, or
  // both address answers are definite and neither points here.
  const definitelyInvalid =
    (txtLookup.definite && !ownershipProven) ||
    (cname.definite && a.definite && !pointsHere);
  return { pointsHere, ownershipProven, txt, definitelyInvalid };
}
