# Caleto client dashboard (fork of Dub)

Caleto's dashboard for tracked campaign links. Every clip gets a short link
(for example `caleto.com/x`). Clients log in, or open a share link, and see
clicks, countries and devices for their campaign.

**Caleto is based on Dub (dub.co), AGPLv3.** See `NOTICE.md` and `LICENSE.md`.

- Branch: `caleto-track`
- Fork: https://github.com/dafesmith/caleto-track
- Status: **evaluation only.** Nothing is deployed and nothing is paid for.

---

## 1. What was changed

| Area | What we did | Where |
|---|---|---|
| **Brand in one place** | Name "Caleto", tagline "Campaign links", domain placeholder `track.caleto.com`, support email placeholder `support@caleto.com`, colours, fonts and links all live in one file. | `packages/utils/src/constants/brand.ts` |
| **Renaming later** | One command swaps the name in all on-screen text and emails. Licence lines, code and the commercial folders are never touched. | `node scripts/caleto/rename.mjs "Caleto" "New Name"` |
| **Look** | Light and clean: white background, Dub's own neutral greys, and the Caleto orange `#FF4D18` only as the accent (main buttons, links, logo). Fonts Manrope and Funnel Display (same as caleto.com). | `packages/tailwind-config/caleto-theme.ts`, `packages/ui/src/button.tsx` |
| **Logo / favicon** | New "C" mark (orange tile, white C with a tracking dot) plus a text wordmark. SVG, PNG and ICO versions. | `apps/web/public/caleto/`, `apps/web/public/favicon.ico`, `packages/ui/src/logo.tsx`, `wordmark.tsx` |
| **Page titles / meta / OG image** | Titles read `… \| Caleto`, default `Caleto — Campaign links`. No Dub Twitter handle, no Dub favicons. | `packages/utils/src/functions/construct-metadata.ts`, `apps/web/app/manifest.ts` |
| **On-screen text and emails** | About 315 places that said "Dub" now say "Caleto". | rename script |
| **Links** | `dub.co/help`, `/docs`, `/contact`, `/pricing`, `app.dub.co` and `support@dub.co` now point to Caleto placeholders (`caleto.com/track/help` and so on). **These pages don't exist yet.** | UI and email templates |
| **Public pages** | The shared stats page and the page for unknown short links had Dub's website menu and footer. They now have a simple Caleto header and footer. The footer says "Built on Dub (AGPL-3.0) · Source code", which also meets the AGPL source-offer rule. | `apps/web/ui/caleto/public-chrome.tsx` |
| **Privacy** | The login pages loaded Dub's own visitor tracking, which sent your visitors to Dub's servers. Removed. | `(auth-marketing)/layout.tsx` |
| **Dub's own business bits** | Removed the in-app "news" feed of Dub product updates, the paid-plan picker in onboarding (Pro $30 and so on), the "free .link domain" offer (bought through Dub's registrar account), and the logo right-click menu that copied Dub's logo. | onboarding, sidebar |
| **Login options** | "Sign in with Google" first, email as the backup. The order lives in `BRAND.auth.methods`. The Google button only shows once `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set on the server (see section 9). SAML SSO is never shown. | `brand.ts`, `apps/web/lib/caleto/login-methods.ts`, login and register pages |
| **Our own click store** | Clicks are saved in our own MySQL table (`CaletoClick`) instead of Tinybird. Each click also adds 1 to the link's click number and to workspace usage. The analytics page, the public share page and the API read from that table. Set `CALETO_ANALYTICS=tinybird` to switch back to Tinybird. Written from scratch, not copied from Dub's paid code. | `apps/web/lib/caleto/click-store.ts`, `apps/web/prisma/schema/caleto.prisma`, `lib/tinybird/record-click.ts`, `lib/analytics/get-analytics.ts`, `get-events.ts` |
| **Real countries off Vercel** | Behind Cloudflare, the click's country, city and region come from Cloudflare's free visitor-location headers. Turn on "Add visitor location headers" in Cloudflare (Rules → Managed Transforms). | `lib/tinybird/record-click.ts`, `lib/middleware/utils/get-identity-hash.ts` |
| **Our own short domain** | Short links use `go.caleto.com` instead of `dub.sh`. Change it in `brand.ts` (`shortDomain`) or with the `NEXT_PUBLIC_CALETO_SHORT_DOMAIN` setting. Dub's branded domains (chatg.pt, spti.fi, git.new and so on) are removed. | `brand.ts`, `packages/utils/src/constants/main.ts`, `dub-domains.ts` |
| **App and API address** | Come from `brand.ts` (`appUrl`, `apiUrl`) or the `NEXT_PUBLIC_APP_URL` / `NEXT_PUBLIC_API_URL` settings, not `app.dub.co`. | `packages/utils/src/constants/main.ts` |
| **QR codes** | Made by our own server (`/api/qr`) with the Caleto logo in the middle, not by `api.dub.co`. | `transform-link.ts`, `qr-code-design-fields.tsx` |
| **Email sender** | All emails come from `Caleto <track@caleto.com>` (`BRAND.senderEmail`), or the `EMAIL_FROM` setting. Was `noreply@example.com` and Dub's addresses. | `packages/email/src/resend/constants.ts`, `send-via-nodemailer.ts` |
| **Paid Dub features hidden** | Leads/Sales tabs, the funnel view, the "Conversion Tracking" switch, the "Conversion analytics" share setting, "View Events" and the onboarding "Connect domain" step all removed (their pages were in the paid part). | analytics and onboarding screens |
| **Licence** | `LICENSE.md` and every copyright notice kept. `NOTICE.md` added, plus a credit line at the top of `README.md`. | |

Some things still mention Dub on purpose or for now:
- Code names (`@dub/ui`, `DUB_LOGO` and so on). Users never see these, and renaming them would make updating from Dub much harder.
- The integration guides in `apps/web/guides/*.md`. They explain Dub's SDKs and the commercial conversion tracking, so they need rewriting rather than renaming.
- Some images and icons are still loaded from Dub's server (`assets.dub.co/...`). These are generic pictures, not the Dub logo, but they should be self-hosted before going live.

---

## 2. What is disabled: the commercial `(ee)` parts

Dub keeps some features in folders called `(ee)` ("Enterprise Edition"). Those folders are **not** open source: they have a separate commercial licence that forbids self-hosting them without paying Dub. **We deleted both folders from this branch**, so none of that code is in our build:

- `apps/web/app/(ee)/`
- `apps/web/app/app.dub.co/(dashboard)/[slug]/(ee)/`

This is what disappears with them:

| Feature | Notes |
|---|---|
| **Sales / lead (conversion) tracking**: API `/track/lead`, `/track/sale`, `/track/click`, `/track/open`, `/track/visit` | ⚠ This is the "sales" part of the pitch. Clicks, countries and devices **still work**: they are recorded when someone opens a short link, in the open-source part. |
| Events page, Customers page | Menu items hidden. |
| **Workspace settings pages**: General, Billing, Domains, Members, Integrations, Security, API Keys, Logs, Tracking, Webhooks, OAuth Apps, Notifications | Whole "Settings → Workspace" menu hidden. The settings menu now only links to *Account settings*. |
| Domains page (`/links/domains`) | Menu item hidden. Its page was a copy of the commercial one. |
| SAML/SSO, SCIM directory sync, Stripe, Shopify, HubSpot, Google Ads, Singular, AppsFlyer and Cloudflare webhooks, invoices, crons in `(ee)/api/cron` | Gone. |
| "Set up conversion tracking" sidebar button | Hidden. |

**Side effects found while testing, and how they're solved now:**
- **Click counters on links.** The jobs that copied clicks into each link's "clicks" number were commercial. **Solved:** our click store adds 1 to the link and to workspace usage on every click (section 1).
- **Country / city of a click.** Dub reads location from **Vercel's** headers, so elsewhere every click was "US, San Francisco". **Solved for Cloudflare:** we read Cloudflare's visitor-location headers. Without Cloudflare (or on this laptop) clicks still get the placeholder location. Devices, browsers and OS come from the browser itself, so they work anywhere.
- **One click per person per hour.** As in Dub, a repeat click from the same IP and browser within an hour isn't counted again. Behind Cloudflare the real visitor IP is used. ⚠ Only send traffic to the server **through Cloudflare**, otherwise people could fake that header.

The open-source code that used to reach into `(ee)` was fixed:
- `lib/cron/with-cron.ts` now uses our own small helper (`lib/cron/log-and-respond.ts`).
- `api/callback/stripe` was removed.
- The `links/domains` pages that re-exported the commercial page were removed.
- Two tests that only tested `(ee)` code were removed.

The type check passes with zero errors after these changes.

**What this means in practice:** before agencies can use the dashboard on their own, we'd need to write our **own simple pages** (open source, from scratch, without copying the `(ee)` code) for:
1. adding a custom domain,
2. inviting a client or teammate to a workspace,
3. creating an API key, if we want the SDK automation in section 6.

The API routes behind these (`app/api/domains`, `app/api/workspaces/.../invites`, `app/api/tokens`) are in the open-source part.

**Done (22 Dec):** we now have our own simple settings pages, written from scratch on top of the open-source popups: **General** (name, address, logo, delete), **Domains** (add, DNS instructions, check), **People** (invite, pending invites, remove) and **API keys** (create, delete). They live in `app/app.dub.co/(dashboard)/[slug]/settings/`. Off Vercel, a custom domain counts as verified only when its DNS points at `NEXT_PUBLIC_CALETO_DOMAIN_CNAME` or `NEXT_PUBLIC_CALETO_DOMAIN_IP` **and** it has a TXT record at `_caleto.<domain>` with a code unique to the workspace that added it (`lib/caleto/domain-dns.ts`). Until then its short links show "Link Not Found", so nobody can take over a domain someone else pointed at Caleto. One person can own up to 10 workspaces (`CALETO_MAX_WORKSPACES_PER_USER`). New API keys start with `caleto_`.

---

## 3. How to run it locally (Mac)

You need Docker Desktop and **Node 22**. Node 26 crashes on startup, and this Mac has Node 22 at `~/.nvm/versions/node/v22.22.0`.

```bash
cd apps/web
docker compose -f docker-compose.caleto.yml -p caleto-track up -d   # MySQL, PlanetScale sim, Redis + Upstash bridge, Mailhog
cp .env.example .env    # then fill in the local values: see docker-compose.caleto.yml
pnpm install && pnpm build:packages   # from the repo root
pnpm prisma:generate && pnpm prisma:push
PATH=$HOME/.nvm/versions/node/v22.22.0/bin:$PATH npx next dev --turbopack --port 8888
```

- App: http://localhost:8888
- Emails (sign-up codes): http://localhost:8025
- In `.env` use `SMTP_HOST=127.0.0.1` (not `localhost`) and `UPSTASH_REDIS_REST_URL=http://localhost:8079` with the token from the compose file.
- **New workspaces get Caleto's limits automatically** (`lib/caleto/limits.ts`): 100M clicks and 1M links a month, 100 domains and 100 people. They are put on Dub's "business" plan internally, which unlocks every link option and the **Viewer** role for clients. No plan name or badge is shown anywhere, and conversion tracking stays off (`lib/plan-capabilities.ts`).

### What works locally without any accounts
- Sign up and log in by email (code arrives in Mailhog), create a workspace, create and edit links, folders, tags and UTM templates, and short-link redirects.
- Click counting, analytics charts (countries, cities, devices, browsers, sources) and the public share page, all from MySQL. No Tinybird needed.
- Short links open at `http://dub.localhost:8888/<key>` locally (they're shown as `go.caleto.com/<key>`).

### What needs a cloud service (and the free or self-host option)
| Needed for | Upstream uses | Free / self-host alternative |
|---|---|---|
| **Click analytics (charts, countries, devices)** | Tinybird (hosted ClickHouse) | ✅ **Not needed any more:** our click store uses the same MySQL. Fine for many millions of clicks; if it ever gets slow, switch to Tinybird with `CALETO_ANALYTICS=tinybird`. |
| Cache and redirects | Upstash Redis | ✅ Plain Redis + `serverless-redis-http` bridge, already in our compose file |
| Background jobs (imports, exports, webhooks) | Upstash QStash | Upstash's free local QStash dev server, or QStash's free tier |
| Database | PlanetScale | ✅ Plain MySQL 8 + `ps-http-sim`, already in our compose file. In production any MySQL works (Dub suggests Railway). |
| Email | Resend | ✅ Any SMTP (Mailhog locally; Brevo/Mailgun/your mail host free tiers in production) |
| **Custom domains** (`caleto.com/x`, client domains) | **Vercel Domains API** | ⚠ Code calls Vercel directly. Off Vercel you add domains by hand (DNS + reverse proxy) or we change that code. |
| Logos / images upload | Cloudflare R2 / S3 | R2 free tier, or MinIO self-hosted |
| Admin flags / blocklists | Vercel Edge Config | Optional; the app runs without it |
| Google/GitHub login | OAuth apps | Free to create |

---

## 4. End-to-end test results

See section 8 at the end (filled in after the local test run). Screenshots are in `caleto-shots/`.

---

## 5. Hosting it for agencies

**How clients see their numbers. Two options, both built in:**
1. **A workspace per client.** Each client (or agency) gets their own workspace. Caleto creates the links there, and the client logs in and sees only their own links and stats. Needs: the invite screen (see section 2) and the free-plan limit lifted for each workspace.
2. **A public share link.** In Analytics you can make a public "share" link for one link or a whole folder. The client opens it without logging in and sees clicks, countries and devices on a Caleto-branded page. This is the quickest way to show proof of campaign value. One workspace per agency, one folder per client, one share link per folder.

**What a live setup needs:**
- A domain for the app (for example `track.caleto.com`) and one for short links (for example `go.caleto.com`, or `caleto.com/x` through a redirect rule on the WordPress site).
- A server for the app, MySQL and Redis. Analytics live in the same MySQL, so no separate analytics service is needed.
- An SMTP account for login emails.
- HTTPS (Caddy or Traefik in front).
- Note: Dub's own guide says self-hosting means **Vercel** and that **Docker is "not currently supported"**. A Docker/VPS setup works (as here) but isn't officially supported. Expect some fiddling, especially custom domains.

**Server size estimate (one VPS, everything on it):**
| Load | Size | Rough cost |
|---|---|---|
| Test / first few clients (up to about 1M clicks a month) | 2 vCPU, 4 GB RAM, 40 GB disk, everything on one machine (analytics in MySQL) | about €5–10/month (Hetzner CX22/CX32 class) |
| Everything self-hosted, including ClickHouse for analytics | 4 vCPU, 8 GB RAM, 80 GB disk | about €15–20/month |
| Busy (10M+ clicks a month) | Split the database and analytics onto separate machines, or use the managed services | — |

The Next.js app itself needs about 1 GB RAM. Analytics (ClickHouse) is the heavy part.

---

## 6. Do we need the MCP / SDK?

Based on Dub's docs (self-hosting guide, API reference, SDK READMEs, MCP page). Full notes with sources are in the shared notes folder (`dub-docs-research.md`).

**What they are, in plain words**
- **API:** the app's "remote control". Other programs can create links and read stats with a secret key, without clicking in the dashboard.
- **SDK:** ready-made code libraries (TypeScript, Python, Go, Ruby, PHP) that make using the API easier. They are thin wrappers, and each one can be pointed at **our own server** (`serverURL` / `server_url` / `setServerURL`).
- **MCP server:** lets an AI assistant like Claude use the app directly: "make a link for this clip", "how did client X's links do this week?"
- **Client analytics script (`@dub/analytics`):** a small script on a client's website that ties signups and sales back to the link that brought the visitor.

**Answers**

| | Need it? | Why |
|---|---|---|
| **SDK / API** | **YES** | The link and analytics endpoints are in the open-source part we kept. A small WordPress snippet (PHP `wp_remote_post` to `/links/upsert`, key stored in `wp-config.php`) or a Python/TS script in the clipping workflow can create **one tracked link per clip automatically**, so nobody makes links by hand. There's no official Dub WordPress plugin for this; we'd write a short one. Needs the "API Keys" screen we still have to build (section 2), or a key created once by hand. |
| **Dub's MCP server** | **NO** | Dub's MCP runs only on dub.co and logs in with dub.co accounts. It can't be pointed at our server. |
| **Our own small MCP (later)** | **Maybe later** | A small 3–4-tool MCP on top of our API (create link, list links, get stats) would let Claude make links and write client reports. Worth it once the dashboard is live, not before. |
| **Client analytics script** | **NO** | Clicks, countries and devices are recorded on our server when the link is opened, without any script. The script is only for sales/signup tracking, and that part is commercial and removed. |

---

## 7. Open questions

1. **Sales tracking.** It's commercial in Dub. Do we (a) show clicks only, (b) pay Dub for an enterprise licence, or (c) build our own simple "sale" counter later (from scratch, not copied)?
2. ~~Missing settings screens~~: done (General, Domains, People, API keys).
3. **Custom domains off Vercel.** Hosting on Vercel (Dub's supported route, free/hobby tier is not for commercial use) or a VPS with manual domain setup?
4. **Analytics storage.** ✅ Decided for now: our own MySQL click store (no outside company holds click data). Revisit only if it gets slow at very high volume.
5. **Default plan.** Clicks now count towards the free plan's 1,000 limit. Make every new workspace unlimited in our fork instead of running the SQL above?
6. **Placeholders to replace:** `support@caleto.com`, `track.caleto.com`, `go.caleto.com`, `api.track.caleto.com`, `caleto.com/track/help`, `/docs`, `/legal/terms`, `/legal/privacy`, and the sender `track@caleto.com` (the mail service must be allowed to send from it).
7. **Images still on Dub's server** (`assets.dub.co/...`): copy them in or replace them.
8. **Guides** in `apps/web/guides/` describe Dub's SDKs and the commercial conversion tracking. Rewrite them or hide them.
9. **Upstream updates.** Pulling in Dub's future fixes will mean merging around our changes. Keeping the brand in one file and the theme in one file keeps that manageable.
10. ✅ **Real countries off Vercel** and **click counter**: done (Cloudflare headers, our click store). Without Cloudflare, countries stay "US" until we add the free GeoLite2 lookup.
11. ~~"Upgrade plan" button~~: hidden.
12. ~~"Links 0 of 1M" counter~~: now counts new links straight away.
13. A short link whose name starts with `caleto/` (e.g. `go.caleto.com/caleto/x`) won't work, because that path is kept for our logo files.

---

## 8. End-to-end test (local)

Last run on the Mac on 22 Dec 2026 (second run of the day), with the local stand-ins (MySQL, Redis, Mailhog in Docker) and Node 22. No Tinybird. Screenshots are in `caleto-shots/` (numbers in brackets). Everything was torn down afterwards (`docker compose ... down -v`, images removed).

| Step | Result | Notes |
|---|---|---|
| Sign up with email + password + code | **Pass** | Code email arrived in Mailhog **from "Caleto <track@caleto.com>"**, subject "Caleto: OTP to verify your account". |
| Onboarding | **Pass** | Welcome text now "Create campaign links, track every click, and share results with your clients". The custom-domain step is skipped. "Complete setup" has no broken "Connect domain" or "Explore events" card. |
| Workspace | **Pass** | Stays on the plan it was created with, so no "Business" badge. Limits lifted with the SQL in section 3. |
| Create a link | **Pass** | Short domain shows **go.caleto.com**. No Conversion Tracking switch. Bug found and **fixed**: every destination was rejected ("only for the domains ."), because our domain was treated like Dub's partner domains. |
| Open the link | **Pass** | `go.caleto.com/spring-clips` → 302 to caleto.com (tested locally as `dub.localhost:8888/spring-clips`). |
| Clicks counted | **Pass** | 12 test clicks sent, as if from 6 cities in 4 countries (UK, US, Germany, Nigeria) on iPhone, Android and Mac, coming from TikTok, Instagram, YouTube and direct. 7 counted, which is correct: in the first round all clicks shared this laptop's IP, so only one per browser counted. After the Cloudflare IP fix, each visitor counted once and a repeat within the hour was ignored. The link list shows **7 clicks**. |
| Analytics page | **Pass** (14, 15, 16) | 7 clicks, hourly chart, top link, sources (TikTok 3, Instagram 2, YouTube 1, direct 1), countries, cities ("London, England"), devices (5 mobile, 2 desktop). Only the Clicks tab, no Leads/Sales. Two bugs found and **fixed**: a time-zone mix-up that showed 0, and cities showing "London, undefined". |
| QR code | **Pass** (17) | Made by our own server with the Caleto logo. The API returns our own QR address. Bug **fixed**: the logo files needed a login to load, so emails and QR codes couldn't show them. |
| Public share page | **Pass** (18, 19) | Opens without logging in and now shows the real numbers (7 clicks, chart, countries, devices), also on a phone. No "Conversion analytics" switch in the share settings. |
| Server log | **Clean** | No Tinybird errors, no click errors. |
| AI features | **Pass** (22 Dec) | Title/slug writing, analytics AI search and CSV column matching all tested with a real key (section 11). |

Earlier screenshots (01–13) are from the first run that day: login and sign-up pages (01, 04), phone size (02, 13), dashboard (03, 05), link form (06, 07), the old analytics error without Tinybird (08), and the share page before the click store (09–12).

**Changed after the test (security review), type-checked but not re-run against the database:** analytics only show clicks for links the workspace still owns, and a transferred link's old click details are deleted (its count already reset to 0). Each saved click gets its own server-made ID, and counters only go up when the click was actually saved. Run the test again before going live.

**Still not done**
- Countries are only real behind Cloudflare (or after adding GeoLite2). Locally every click without Cloudflare headers is "US".
- The Anthropic key was pasted in chat: rotate it in the Claude Console after testing.
- Hosting: not set up (needs your go-ahead; see section 5).

**Fixed and tested 22 Dec (third run):** Upgrade button hidden; settings pages (General rename, Domains add + DNS card, People invite as Viewer with the email arriving from track@caleto.com, API keys created and used to make a link through the API); links counter counts; new workspaces get Caleto limits; clicks still counted after the changes.

---

## 9. Turn on Google login

Google is the main login; email (a one-time code by email, or a password) stays as the backup. The app already supports Google, so this is setup only, no code. You do this once, in your own Google account.

**Step by step**

1. Go to **console.cloud.google.com** and create a project, for example "Caleto Login". (Free.)
2. Open **APIs & Services → OAuth consent screen**.
   - User type: **External**.
   - App name: **Caleto**. Support email: yours. Logo: `apps/web/public/caleto/logo-512.png`.
   - Authorised domain: `caleto.com`.
   - Scopes: only the basic ones (`email`, `profile`, `openid`). These need no Google review.
   - Click **Publish app** so any client can sign in, not only test users.
3. Open **APIs & Services → Credentials → Create credentials → OAuth client ID**.
   - Application type: **Web application**. Name: "Caleto Track".
   - **Authorised JavaScript origins:** `https://track.caleto.com` (and `http://localhost:8888` for local testing).
   - **Authorised redirect URIs:** `https://track.caleto.com/api/auth/callback/google` (and `http://localhost:8888/api/auth/callback/google` for local testing).
   - Click **Create**. Copy the **Client ID** and **Client secret**.
4. Put them on the server as environment variables (never in the code or in git):
   ```
   GOOGLE_CLIENT_ID=...apps.googleusercontent.com
   GOOGLE_CLIENT_SECRET=...
   NEXTAUTH_URL=https://track.caleto.com
   ```
5. Restart the app. The login and sign-up pages now show **Continue with Google** at the top, with email underneath.

**Change the order or turn a method off:** edit `auth.methods` in `packages/utils/src/constants/brand.ts` (for example `["google", "email"]` drops the password option). Google only ever shows when the two env vars are set, so a missing setup never shows a broken button.

**Tested locally:** with dummy Google values set, the login and sign-up pages show "Continue with Google" first and email underneath (screenshots `01`, `02`, `04` in `caleto-shots/`). Email sign-up with a one-time code worked in the earlier run (see section 8). A real Google sign-in needs the real client from step 3, which only you can create.

### Google login or AWS Cognito?

| | Google login (above) | AWS Cognito |
|---|---|---|
| Cost | Free | Free up to about 10,000 users a month, then pay per user |
| Setup | 10 minutes, no code | AWS account, user pool, app client, hosted login page; this app would need a Cognito provider added (small code change) |
| Who can log in | Anyone with a Google account (most clients) | Anyone you add: Google, email/password, Microsoft and others behind one login page |
| Where user data lives | Your database | In AWS, plus your database |
| Good for | Now: simple, clients already have Google | Later, if you want one login page for several apps (see section 10) |

**Recommendation:** Google login now. Look at Cognito only if you later want one login page shared by several tools.

---

## 10. One login for both tools (Caleto Track + Caleto CRM)

The CRM is Twenty (in `/Users/dafe/repos/twenty`). I only read its code, nothing was changed there.

**What each app supports today**

| | Caleto Track (this app) | Caleto CRM (Twenty) |
|---|---|---|
| Google login | Yes, free (section 9) | Yes, free (`AUTH_GOOGLE_*` settings) |
| Email login | Yes | Yes |
| Company login (OIDC / SAML) | Only in Dub's paid part, removed here | Only in Twenty's paid "Enterprise" part |

**The options**

1. **The same Google login in both (recommended now).** One Google Cloud project, one consent screen called "Caleto". Either one OAuth client with both apps' redirect URLs, or two clients in the same project. Clients sign in to each tool with the same Google account. If they're already signed in to Google, the second tool is one click, no password.
   - Redirect URL for the CRM: `https://crm.caleto.com/auth/google/redirect` (Twenty's `AUTH_GOOGLE_CALLBACK_URL`).
   - Each app still keeps its own session, so signing out of one doesn't sign you out of the other.
2. **Shared cookies on `*.caleto.com`.** Not workable. The two apps use different login systems (NextAuth here, Twenty's own tokens there), so neither can read the other's cookie. Making them share would mean rewriting the login code in both, and it would break every upstream update.
3. **A shared login server (Authentik or Keycloak, self-hosted, free; or AWS Cognito).** One Caleto login page for everything. Conflicts:
   - Both apps only accept an outside login server through their **paid enterprise** features (Dub's SAML/OIDC part, Twenty's SSO). Using it needs a licence from both, or our own code for a generic OIDC login in each app.
   - Adding a generic OIDC login here is a small job (NextAuth supports it). In Twenty it means changing enterprise-licensed code, which we may not do without their licence.
   - Another server to run and keep secure (Authentik needs about 2 GB RAM).
4. **Login in front of both (oauth2-proxy / Authentik "forward auth").** One login gate in front of both sites. But each app still asks for its own login behind the gate, so clients log in twice. Only useful as an extra lock, not as single sign-on.

**Recommendation:** use option 1 now (same Google, same consent screen, "Caleto" branding). It's free, needs no code and no licence, and in practice means clients log in with one Google account and one click. Revisit option 3 only if you need sign-out everywhere at once or non-Google company logins; then price the Twenty Enterprise licence against writing an OIDC login for Twenty.

**Done tonight:** the research and this plan. Not done: nothing was switched on in the CRM (that's the caleto-crm session's code), and no Google client exists yet (only you can create it).

---

## 11. AI features

**What the app has** (all use Anthropic's Claude through `ANTHROPIC_API_KEY`):

| Feature | Where in the app | Needs besides the key |
|---|---|---|
| AI link titles and descriptions (preview card) | Link builder → preview "Generate" | nothing |
| AI short-link name suggestion | Link builder → short link "✨" | nothing |
| AI tag suggestion | Link builder → tags | nothing |
| AI analytics filters ("clicks from Germany last week") | Analytics → filter box | nothing |
| AI CSV import column mapping | Import links from CSV | nothing |
| Support chat bot | Help button | Dub's help-docs search (Upstash Vector) and Dub's support desk (Plain). Not usable for us without our own docs index. Leave off. |
| Malicious link check | Runs when links are made | Vercel AI Gateway key and a custom model. Leave off; Google Safe Browsing is a free alternative. |

**To turn them on:** add `ANTHROPIC_API_KEY=...` to the server's environment (locally: `apps/web/.env.local`, which git ignores). Nothing else to switch on: the features appear by themselves. A usage limit per workspace applies (`aiLimit`, raised with the same SQL as the link limits in section 3).

**Tested 22 Dec with a real key** (kept only in `keys.env` and the gitignored `apps/web/.env.local`):
- AI writing (titles, descriptions, short-link names, tags) through `/api/ai/completion`: works.
- Analytics "Ask AI" search: "clicks from the UK on desktop" became Country = GB and Device = Desktop. It was broken: Anthropic's strict JSON mode rejects Dub's filter list ("too many optional parameters", then "Schema is too complex"). Fixed by using the AI library's tool mode (`structuredOutputMode: "jsonTool"`) and leaving out filters nobody describes in words.
- CSV import: the AI matched Short Link, Destination, "Campaign Name" → Title and "Labels" → Tags correctly. Same fix applied.
- AI usage now counts (it stayed at 0 before; see below).

**Background work off Vercel (fixed 22 Dec):** Dub runs side jobs with `waitUntil` from `@vercel/functions`, which does nothing outside Vercel. Database updates handed to it never started, so usage counters, webhooks, audit logs and similar silently didn't happen. All 56 uses now go through `lib/caleto/wait-until.ts`, which starts the job itself when not on Vercel.

**Model note:** the code asks for `claude-sonnet-4-6` (and `claude-haiku-4-5` for small jobs). Both are still served. Newer ones exist (`claude-sonnet-5-5`, `claude-haiku-5-5`); switching is a one-line change per feature, but it changes Dub's code, so we left it as is.

---

## 12. Production readiness (22 Dec)

### Use-case test: 41 of 41 pass
Run against the **production build** (`next build` + `next start`), not the dev server. The script tests through the API and the short-link domain:

| Area | Checked |
|---|---|
| Links | create, read, update, search, delete; duplicate name and bad URL rejected; short link is `go.caleto.com/...`; QR is ours |
| Clicks | counted; same visitor once per hour; bots redirect but aren't counted; query/UTM tags passed on; country and total analytics |
| Special links | password page, expired link → its expiry URL, archived link, preview page (`+`), bulk create, QR image |
| Organising | tags, folders, UTM templates; deleting a folder or tag cleans up its links |
| Custom domains | add, unverified domain serves nothing, TXT ownership record shown, deleting a domain deletes its links |
| Security | no/bad API key refused, scheduled job needs its secret, background-job and webhook endpoints refuse unsigned calls |

Plus a burst test: 20 different visitors at once → 20 clicks counted.

### Bugs found and fixed while testing
- **Clicks lost under load.** The database bridge shared one connection between all visitors; with 20 at once only 4 were saved. Each query now gets its own (`lib/planetscale/connection.ts`).
- **Password-protected links and the link-preview page crashed** (error 500) in the production build. Both now run on the normal Node runtime.
- **Background jobs never ran without QStash** (a paid Upstash service): folder, tag and domain clean-up and the welcome email. They now run inside the app when QStash isn't set (`lib/jobs/index.ts`).
- **Those jobs then failed on Tinybird** (Dub's paid analytics). Tinybird is now switched off in one place (`lib/tinybird/client.ts`) unless `CALETO_ANALYTICS=tinybird`.
- **Background tasks off Vercel** never started (usage counters, logs). Fixed with `lib/caleto/wait-until.ts`.
- **Security:** the background-job and webhook endpoints skipped their signature check on any non-Vercel server. They now skip it only in local development.
- **Production build failed** without an Upstash Vector key (Dub's help-chat search). It now loads only when used.
- **No scheduled jobs existed.** Dub's 11 jobs are commercial code we don't ship. New `/api/caleto/cron`: resets monthly usage on each workspace's cycle day and re-checks verified custom domains every hour, switching off any that no longer point at us (after 3 days if DNS keeps failing).
- The malware link check (needs Vercel's AI gateway) is skipped instead of erroring on every link.

### Known limits (not needed for launch)
- **Outgoing webhooks** (sending click events to other apps) need QStash, and there is no screen for them.
- **Countries** are only real behind Cloudflare (it adds the visitor's country).
- **Help chat** answers from Dub's docs, so it stays off.

### Go-live checklist (needs your OK: it costs money)
1. **Server:** one VPS, 2 vCPU / 4 GB (Hetzner CX22-class, about €5–10/month). Install Docker and Node 22.
2. **Database etc.:** run `apps/web/docker-compose.caleto.yml` on the server (MySQL, Redis, the HTTP bridges). Change the MySQL password from the local one.
3. **App:** `pnpm install`, `pnpm --filter web build`, then keep `next start` running (systemd or pm2).
4. **Domains + HTTPS:** put `track.caleto.com` (app) and `go.caleto.com` (short links) on Cloudflare, proxied, pointing at the server. Cloudflare gives HTTPS and visitor countries.
5. **Settings** (`.env` on the server, never in git):
   - `NEXTAUTH_SECRET`, `CRON_SECRET`, `ENCRYPTION_KEY`: new random values
   - `NEXTAUTH_URL` / `NEXT_PUBLIC_APP_DOMAIN`: the real app address
   - `DATABASE_URL`, `PLANETSCALE_DATABASE_URL`, `UPSTASH_REDIS_REST_URL` / `_TOKEN`: the server's own services
   - `SMTP_*`: a real mail account (login codes and invites); remove `SMTP_ALLOW_SELF_SIGNED`
   - `GOOGLE_CLIENT_ID` / `_SECRET`: for Google login (section 9)
   - `ANTHROPIC_API_KEY`: a **new** key (the test key was pasted in chat)
   - `NEXT_PUBLIC_CALETO_DOMAIN_CNAME` / `_IP`: where clients point their own domains
   - Leave out `QSTASH_*`, `TINYBIRD_*`, `UPSTASH_VECTOR_*`
6. **Scheduled job:** an hourly server cron line:
   `0 * * * * curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://track.caleto.com/api/caleto/cron`
7. **Backups:** a daily `mysqldump` copied off the server.
8. **Smoke test:** sign up, create a link, click it from a phone, check it shows in Analytics.

### Go-live plan (drafted 22 Dec, waiting for the owner's choices)

**Monthly cost: about €8–15**
| Item | What for | Cost |
|---|---|---|
| Hetzner cloud server, 2 vCPU / 4 GB | App, database, Redis | about €5–10/month (Hetzner changed prices in 2026: confirm at checkout) |
| Hetzner backups | Daily copy of the whole server | +20% of the server price |
| Cloudflare (free plan) | HTTPS, visitor countries, protection | free |
| Resend (free plan) | Login and invite emails | free up to 3,000 a month (100 a day) |
| Anthropic API | AI writing and search | pay per use; a few euros a month at our volume |

**Who does what**
1. **Owner (paid sign-ups, about 30 minutes):** create the Hetzner account and one server (Ubuntu); create a Cloudflare account and add caleto.com; create a Resend account; make a new Anthropic key.
2. **Owner:** give Claude SSH access to that server (it adds a key; no passwords in chat).
3. **Claude (about half a day):** install Docker and the app, set the secrets, HTTPS, the hourly job, daily database backups, and run the 41 tests against the live server.
4. **Owner + Claude:** point `track.caleto.com` and `go.caleto.com` at the server in Cloudflare; Claude checks the WordPress site still works.
5. **Owner:** test it on a phone, then invite the first client.

**Risk to watch:** moving caleto.com's DNS to Cloudflare also moves the WordPress site's records. Copy every existing record first (Cloudflare does this automatically on sign-up) and check the website and email still work before switching.

**Decided 22 Dec:** clients log in at **track.caleto.com**; short links stay on **go.caleto.com**.

**DNS check (22 Dec, read only):** caleto.com is registered at GoDaddy and its DNS is at GoDaddy. The website runs on an AWS server. Email runs on Google Workspace: 5 MX records, plus SPF and Google, Pinterest and recovery TXT records.

**Recommendation: keep DNS at GoDaddy and add two records** (`track` and `go`, both pointing at the new server). This doesn't touch the website or email. HTTPS comes from the server itself (Caddy, free). Visitor countries then come from a free IP-to-country list on the server instead of Cloudflare; that's a small code change to make before launch. Moving everything to Cloudflare would add attack protection, but any record missed in the move could break company email, so it's better as a separate, later step.

## 13. Live server (since 22 Dec)

- **Where:** AWS Lightsail `caleto-apps` (3.130.29.32, Ohio), shared with the Caleto CRM. Dashboard **https://track.caleto.ai** (API `api.track.caleto.ai`, Route 53); short links **go.caleto.com** (GoDaddy A record).
- **On the server:** `~/caleto-track` holds the compose file (MySQL, PlanetScale bridge, Redis, Redis bridge, app; about 1.5 GB in all), `.env` (secrets, mode 600), `src/` (code), `build.sh`, `backup.sh` (03:15 nightly, 14 days kept in `~/backups`) and `cron.sh` (hourly job). `~/proxy` is the shared Caddy (HTTPS); its `caleto_track_upstream` snippet sets the real visitor IP and drops fakeable Cloudflare headers.
- **Email:** Resend, from `Caleto Track <login@caleto.ai>`.
- **Deploying:** commit, then `scripts/caleto/deploy.sh` (builds on the Mac, copies the result). Don't build on the server: its CPU is throttled after short bursts.
- **Not done yet:**
  - **Visitor countries** show as "Unknown" until we add a free IP-to-country list, or put go.caleto.com behind Cloudflare.
  - **Clients' own domains** need on-demand HTTPS in Caddy before they work.

### 13.x Visitor countries and clients' own domains (22 Dec 2026)

- **Countries:** DB-IP "IP to Country Lite" (free, CC BY 4.0; credited on the
  Analytics locations card) at `~/caleto-track/geoip/country.mmdb`, mounted
  read-only into the web container as `/geoip`, path in `.env`
  (`CALETO_GEOIP_DB`). `geoip-update.sh` refreshes it on the 3rd of each month
  (cron `30 4 3 * *`).
- **HTTPS for clients' own domains:** Caddy has one global on-demand TLS
  "ask" check, owned by the CRM (`http://localhost:9123` block). Track added
  lines to that block: names that are not `*.crm.caleto.ai` are passed to
  Track's `/api/caleto/tls-check`, which needs `CALETO_TLS_ASK_TOKEN` (in
  `.env`; also in the Caddyfile) and answers yes only for domains added **and
  verified** in a Track workspace. A catch-all `https://` block at the end of
  the Caddyfile serves those domains. Keep it last.
- `~/caleto-track/sql.sh` runs SQL from stdin against the Track database.

## 14. Plans and Stripe billing (test mode, 22 Dec 2026)

Plans (owner approved). Internal keys stay Dub's; people see the Caleto names.

| Plan (key) | Price | Links/mo | Clicks/mo | Domains | Users |
|---|---|---|---|---|---|
| Free (`free`) | $0 | 25 | 1,000 | 1 | 1 |
| Creator (`pro`) | $15/mo or $12/mo yearly | 500 | 25,000 | 3 | 2 |
| Brand (`business`) | $49/mo or $39/mo yearly | 5,000 | 150,000 | 10 | 5 |
| Agency (`advanced`) | $149/mo or $119/mo yearly | 25,000 | 750,000 | 50 | 15 |

- Plans and limits: `apps/web/lib/caleto/plans.ts`. New workspaces start on Free.
- Page: Settings → Plan & billing (`/[slug]/settings/billing`). `/[slug]/upgrade` redirects there.
- Upgrade: Stripe-hosted Checkout (`/api/workspaces/[id]/billing/upgrade`), prices found by lookup key `${plan}_${period}`.
- Manage billing: Stripe Customer Portal (`/billing/manage`).
- Webhook: `POST /api/stripe/webhook` (`app/api/stripe/webhook/route.ts`). Events: checkout.session.completed, customer.subscription.created/updated/deleted, invoice.paid, invoice.payment_failed. It checks the signature, handles each event once, and always re-reads the subscription from Stripe (`lib/caleto/billing-sync.ts`), so late or repeated events are safe.

Stripe test sandbox `acct_1UpY0bIupG5TdCn6` ("Caleto sandbox"), test mode only:

| Product | Product ID | Monthly (lookup key) | Yearly (lookup key) |
|---|---|---|---|
| Caleto Track Creator | prod_VrKFyTZzn3ScmT | price_1Upbb7IupG5TdCn6Xe8WqcoK (`pro_monthly`) | price_1Upbb7IupG5TdCn6einKIRjJ (`pro_yearly`) |
| Caleto Track Brand | prod_VrKFYPQtzdREY8 | price_1Upbb8IupG5TdCn62KB634iF (`business_monthly`) | price_1Upbb9IupG5TdCn6dcNWIs9y (`business_yearly`) |
| Caleto Track Agency | prod_VrKF7lzmy5KW2e | price_1Upbb9IupG5TdCn6tY2krj9X (`advanced_monthly`) | price_1UpbbAIupG5TdCn6x005jN1d (`advanced_yearly`) |

- Tax code on all products: txcd_10103001 (SaaS, business use). Prices are tax-exclusive; automatic tax is off until there is a tax registration.
- Portal configuration: bpc_1UpbbKIupG5TdCn6WWE9Fxe4 (the sandbox default): switch between the six prices, update card, invoices, cancel at period end. Set `STRIPE_PORTAL_CONFIGURATION_ID` only to use a different one.
- Still needed (owner, in keys.env and then the server .env): `STRIPE_SECRET_KEY` (sk_test_…), `STRIPE_WEBHOOK_SECRET` (from a webhook endpoint pointing to https://track.caleto.ai/api/stripe/webhook).
