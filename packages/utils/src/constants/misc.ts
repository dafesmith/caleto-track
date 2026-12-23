import { BRAND } from "./brand";
export const DEFAULT_LINK_PROPS: any = {
  key: "",
  url: "",
  domain: "",
  archived: false,
  tags: [], // note: removing this breaks the link builder
  webhookIds: [], // note: removing this breaks the link builder

  title: null,
  description: null,
  image: null,
  video: null,
  trackConversion: false,
  proxy: false,
  rewrite: false,
  expiresAt: null,
  password: null,
  ios: null,
  android: null,
  doIndex: false,

  clicks: 0,
  userId: "",
};

// Caleto: link icons come from our own server (app/api/caleto/favicon),
// which fetches the site's own favicon. Dub used Google's favicon service,
// which saw every viewer's IP and every link's destination. The name is
// kept so Dub's code keeps working.
export const GOOGLE_FAVICON_URL = `${BRAND.appUrl}/api/caleto/favicon?domain=`;

// Caleto: our own avatar images (app/api/og/avatar), not Dub's server.
export const OG_AVATAR_URL = `${BRAND.apiUrl}/og/avatar/`;

export const DEFAULT_PAGINATION_LIMIT = 100;

export const TWO_WEEKS_IN_SECONDS = 60 * 60 * 24 * 14;

export const DUB_FOUNDING_DATE = new Date("2022-09-22T00:00:00.000Z");

export const INFINITY_NUMBER = 1000000000;
