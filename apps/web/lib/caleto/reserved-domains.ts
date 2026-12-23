import { BRAND, isDubDomain } from "@dub/utils";

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return "";
  }
};

// Caleto: our own addresses. No workspace may add these (or anything under
// our own apex domains) as a custom domain; otherwise someone could take
// over the shared short domain or pose as us.
const RESERVED_APEXES = ["caleto.com", "caleto.ai"];

export function isReservedCaletoDomain(domain: string) {
  const d = domain.trim().toLowerCase().replace(/\.$/, "");
  if (!d) return false;
  if (isDubDomain(d)) return true;
  const own = [
    BRAND.shortDomain,
    BRAND.domain,
    hostOf(BRAND.appUrl),
    hostOf(BRAND.apiUrl),
    hostOf(BRAND.websiteUrl),
  ]
    .filter(Boolean)
    .map((h) => h.toLowerCase());
  if (own.includes(d)) return true;
  return RESERVED_APEXES.some((apex) => d === apex || d.endsWith(`.${apex}`));
}
