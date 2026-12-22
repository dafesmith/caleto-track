export const DEFAULT_REDIRECTS = {
  home: "https://dub.co",
  dub: "https://dub.co",
  signin: "https://app.dub.co/login",
  login: "https://app.dub.co/login",
  register: "https://app.dub.co/register",
  signup: "https://app.dub.co/register",
  app: "https://app.dub.co",
  dashboard: "https://app.dub.co",
  links: "https://app.dub.co/links",
  settings: "https://app.dub.co/settings",
  welcome: "https://app.dub.co/onboarding/welcome",
  discord: "https://twitter.com/dubdotco", // placeholder for now
};

// Caleto: short-link responses say Caleto Track, not Dub.
export const DUB_HEADERS = {
  "x-powered-by": "Caleto Track",
};

export const REDIRECTION_QUERY_PARAM = "redir_url";
