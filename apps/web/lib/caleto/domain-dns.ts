import {
  DUB_CUSTOM_DOMAIN_A_RECORD,
  DUB_CUSTOM_DOMAIN_CNAME,
} from "@/lib/domain-connect/constants";
import { promises as dns } from "dns";

/**
 * Caleto: true when the domain's DNS points at our server, either by a CNAME
 * to DUB_CUSTOM_DOMAIN_CNAME or an A record to DUB_CUSTOM_DOMAIN_A_RECORD.
 */
export async function caletoDomainPointsHere(domain: string) {
  const [cnames, ips] = await Promise.all([
    dns.resolveCname(domain).catch(() => [] as string[]),
    dns.resolve4(domain).catch(() => [] as string[]),
  ]);
  const target = DUB_CUSTOM_DOMAIN_CNAME.toLowerCase().replace(/\.$/, "");
  return (
    cnames.some((c) => c.toLowerCase().replace(/\.$/, "") === target) ||
    ips.includes(DUB_CUSTOM_DOMAIN_A_RECORD)
  );
}
