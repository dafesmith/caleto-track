// Caleto: where customers point their own domains. The defaults are Vercel's
// (right if Caleto Track is hosted on Vercel); set these to your own server's
// address when hosting elsewhere.
export const DUB_CUSTOM_DOMAIN_A_RECORD =
  process.env.NEXT_PUBLIC_CALETO_DOMAIN_IP || "76.76.21.21";
export const DUB_CUSTOM_DOMAIN_CNAME =
  process.env.NEXT_PUBLIC_CALETO_DOMAIN_CNAME || "cname.vercel-dns.com";
export const DOMAIN_CONNECT_PROVIDER_ID = "dub.co";
export const DOMAIN_CONNECT_KEY_HOST = "_dck1";
export const DEFAULT_DC_SERVICE_APEX = "links-apex";
export const DEFAULT_DC_SERVICE_SUBDOMAIN = "links-subdomain";
export const DEFAULT_DC_SERVICE_EMAIL = "email";
