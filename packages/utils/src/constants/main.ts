import { BRAND } from "./brand";

// Caleto: our own short-link domain, set in brand.ts
export const SHORT_DOMAIN = BRAND.shortDomain;

// Caleto: our own app and API addresses come from brand.ts (or the
// NEXT_PUBLIC_APP_URL / NEXT_PUBLIC_API_URL env vars), not Dub's.
const isLocalDev =
  !process.env.NEXT_PUBLIC_APP_URL &&
  process.env.NEXT_PUBLIC_VERCEL_ENV !== "production" &&
  process.env.NEXT_PUBLIC_VERCEL_ENV !== "preview";
const hostOf = (url: string) =>
  url.replace(/^https?:\/\//, "").replace(/\/.*$/, "");

export const API_HOSTNAMES = new Set([
  hostOf(BRAND.apiUrl),
  `api.${SHORT_DOMAIN}`,
  "api.localhost:8888",
  "api.localhost",
]);

export const API_DOMAIN = isLocalDev
  ? "http://api.localhost:8888"
  : process.env.NEXT_PUBLIC_VERCEL_ENV === "preview" &&
      !process.env.NEXT_PUBLIC_API_URL
    ? `https://${process.env.NEXT_PUBLIC_VERCEL_URL}/api`
    : BRAND.apiUrl;

export const APP_DOMAIN = isLocalDev
  ? "http://localhost:8888"
  : process.env.NEXT_PUBLIC_VERCEL_ENV === "preview" &&
      !process.env.NEXT_PUBLIC_APP_URL
    ? `https://${process.env.NEXT_PUBLIC_VERCEL_URL}`
    : BRAND.appUrl;

export const APP_DOMAIN_WITH_NGROK = isLocalDev
  ? process.env.NEXT_PUBLIC_NGROK_URL || "http://localhost:8888"
  : APP_DOMAIN;

export const isAppHostname = (hostname: string) => {
  if (
    process.env.NEXT_PUBLIC_VERCEL_ENV === "preview" &&
    hostname === process.env.NEXT_PUBLIC_VERCEL_URL
  ) {
    return true;
  }
  return new Set([hostOf(BRAND.appUrl), "localhost:8888", "localhost"]).has(
    hostname,
  );
};

// Caleto: served by this app (APP_DOMAIN is BRAND.appUrl in production)
export const DUB_LOGO = `${APP_DOMAIN}/caleto/logo.png`;
export const DUB_LOGO_SQUARE = `${APP_DOMAIN}/caleto/logo.png`;
export const DUB_QR_LOGO = `${APP_DOMAIN}/caleto/logo.png`;
export const DUB_WORDMARK = `${APP_DOMAIN}/caleto/wordmark.png`;
export const DUB_THUMBNAIL = `${APP_DOMAIN}/caleto/wordmark.png`;

export const DUB_WORKSPACE_ID = "cl7pj5kq4006835rbjlt2ofka";
export const ACME_WORKSPACE_ID = "clrei1gld0002vs9mzn93p8ik";
export const LEGAL_WORKSPACE_ID = "clrflia0j0000vs7sqfhz9c7q";
export const LEGAL_USER_ID = "clqei1lgc0000vsnzi01pbf47";

// Caleto: our own storage address; never Dub's (dubassets.com). Uploads
// need STORAGE_BASE_URL and storage keys on the server.
export const R2_URL =
  process.env.STORAGE_BASE_URL || `${BRAND.appUrl}/_storage`;
