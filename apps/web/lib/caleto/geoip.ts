import { readFileSync } from "fs";
import { CountryResponse, Reader } from "mmdb-lib";

/**
 * Caleto: visitor country from a local IP-to-country file, for servers that
 * are not behind Cloudflare or Vercel (which send the country themselves).
 *
 * Data: "IP to Country Lite" by DB-IP (https://db-ip.com), CC BY 4.0, which
 * needs a link back to DB-IP where the results are shown (the Analytics
 * page has it). The file path comes from CALETO_GEOIP_DB; without it,
 * lookups return null. The server refreshes the file monthly.
 */

let reader: Reader<CountryResponse> | null | undefined;
let loadedAt = 0;
const RELOAD_MS = 24 * 60 * 60 * 1000; // pick up the monthly refresh

function getReader() {
  const path = process.env.CALETO_GEOIP_DB;
  if (!path) return null;
  if (reader === undefined || Date.now() - loadedAt > RELOAD_MS) {
    loadedAt = Date.now();
    try {
      reader = new Reader<CountryResponse>(readFileSync(path));
    } catch (error) {
      console.error("[geoip] could not load the country file:", error);
      reader = reader ?? null; // keep the old copy if a reload fails
    }
  }
  return reader;
}

export function lookupCountry(
  ip: string | null | undefined,
): { country: string; continent?: string } | null {
  if (!ip) return null;
  try {
    const record = getReader()?.get(ip.trim());
    const country = record?.country?.iso_code;
    if (!country) return null;
    return { country, continent: record?.continent?.code };
  } catch {
    return null; // not a valid IP address
  }
}
