/**
 * Caleto Track brand settings — the ONE place to change the product's
 * name, domains, contact details and colours.
 *
 * Caleto Track is based on Dub (https://dub.co), licensed AGPLv3.
 * See LICENSE.md and NOTICE.md at the repo root.
 *
 * Renaming the product later:
 *   1. Change `name` / `shortName` below (logos, page titles, metadata,
 *      email footers read from here).
 *   2. Run `node scripts/caleto/rename.mjs "Caleto Track" "New Name"` from
 *      the repo root to update the plain UI sentences that were swapped
 *      from "Dub" to the product name.
 */
export const BRAND = {
  /** Full product name, shown in titles, emails and UI copy. */
  name: "Caleto Track",
  /** Short name, e.g. for the PWA manifest / tight spaces. */
  shortName: "Track",
  /** Company that runs this instance. */
  company: "Caleto",
  /** One-line description used in meta tags. */
  description:
    "Caleto Track: tracked short links for clips and campaigns. See clicks, countries, devices and sales in one place.",
  /** Placeholder: where the app will be hosted. */
  domain: "track.caleto.com",
  appUrl: "https://track.caleto.com",
  /** Company website. */
  websiteUrl: "https://caleto.com",
  /** Placeholder help / docs pages (not built yet). */
  helpUrl: "https://caleto.com/track/help",
  docsUrl: "https://caleto.com/track/docs",
  contactUrl: "https://caleto.com/contact",
  /** Placeholder addresses — replace before going live. */
  supportEmail: "support@caleto.com",
  senderEmail: "track@caleto.com",
  /** Source code offer required by AGPLv3 §13 (link to OUR fork once public). */
  sourceCodeUrl: "https://github.com/dubinc/dub",
  upstream: { name: "Dub", url: "https://dub.co", license: "AGPL-3.0" },
  colors: {
    /** Caleto orange (from caleto.com campaigns stylesheet). */
    accent: "#FF4D18",
    accentHover: "#E63F0D",
    /** Near-black page background. */
    background: "#0B0B0D",
    surface: "#141417",
    border: "#26262B",
    text: "#FFFFFF",
    textMuted: "#A3A3AD",
  },
  fonts: {
    body: "Manrope",
    display: "Funnel Display",
  },
  /** Served from apps/web/public. */
  logoUrl: "/caleto/logo.svg",
  wordmarkUrl: "/caleto/wordmark.svg",
  faviconUrl: "/caleto/favicon.svg",
} as const;
