/**
 * Caleto brand settings — the ONE place to change the name, tagline,
 * domains, contact details and colours of Caleto's client dashboard
 * (what agencies/clients get when they are onboarded).
 *
 * This app is based on Dub (https://dub.co), licensed AGPLv3.
 * See LICENSE.md and NOTICE.md at the repo root.
 *
 * Renaming the product later:
 *   1. Change `name` / `tagline` below (logos, page titles, metadata,
 *      email footers read from here).
 *   2. Run `node scripts/caleto/rename.mjs "Caleto" "New Name"` from
 *      the repo root to update the plain UI sentences that were swapped
 *      from "Dub" to the product name.
 */
export const BRAND = {
  /** Full product name, shown in titles, emails and UI copy. */
  name: "Caleto",
  /** Shown after the name in page titles: "Caleto — Campaign links". */
  tagline: "Campaign links",
  /** Short name, e.g. for the PWA manifest / tight spaces. */
  shortName: "Caleto",
  /** Company that runs this instance. */
  company: "Caleto",
  /** One-line description used in meta tags. */
  description:
    "Caleto client dashboard: tracked links for your clips and campaigns. See clicks, countries and devices in one place.",
  /** Placeholder: where the app will be hosted. */
  domain: "track.caleto.ai",
  /** Domain used for short links (e.g. go.caleto.com/clip-1). Set NEXT_PUBLIC_CALETO_SHORT_DOMAIN to change it without editing code. */
  shortDomain: process.env.NEXT_PUBLIC_CALETO_SHORT_DOMAIN || "go.caleto.com",
  appUrl: process.env.NEXT_PUBLIC_APP_URL || "https://track.caleto.ai",
  /** Where the public API is served (API keys, QR codes). Override with NEXT_PUBLIC_API_URL. */
  apiUrl: process.env.NEXT_PUBLIC_API_URL || "https://api.track.caleto.ai",
  /** Company website. */
  websiteUrl: "https://caleto.com",
  /** Placeholder help / docs pages (not built yet). */
  helpUrl: "https://caleto.com/track/help",
  docsUrl: "https://caleto.com/track/docs",
  contactUrl: "https://caleto.com/contact",
  /** Legal pages (drafts for the owner's lawyer, hosted on caleto.ai). */
  termsUrl: "https://caleto.ai/terms/",
  privacyUrl: "https://caleto.ai/privacy/",
  /** Placeholder addresses — replace before going live. */
  supportEmail: "support@caleto.com",
  senderEmail: "track@caleto.com",
  /** Source code offer required by AGPLv3 §13 (link to OUR fork once public). */
  sourceCodeUrl: "https://github.com/dafesmith/caleto-track",
  upstream: { name: "Dub", url: "https://dub.co", license: "AGPL-3.0" },
  colors: {
    /** Caleto orange (from caleto.com campaigns stylesheet). */
    accent: "#FF4D18",
    accentHover: "#E63F0D",
    /** Clean white UI; orange is the only accent. */
    background: "#FFFFFF",
    surface: "#FAFAFA",
    border: "#E5E5E5",
    text: "#0B0B0D",
    textMuted: "#737373",
  },
  fonts: {
    body: "Manrope",
    display: "Funnel Display",
  },
  /**
   * Client login. Order = order on the login page; the first is the main
   * button. "google" only shows when GOOGLE_CLIENT_ID and
   * GOOGLE_CLIENT_SECRET are set (see CALETO-TRACK.md → "Turn on Google
   * login"); email + password is the backup. Options: google, github,
   * email (magic code), password. SAML is not available in this build.
   */
  auth: {
    methods: ["google", "email", "password"],
  },
  /** Served from apps/web/public. */
  logoUrl: "/caleto/logo.svg",
  wordmarkUrl: "/caleto/wordmark.svg",
  faviconUrl: "/caleto/favicon.svg",
} as const;
