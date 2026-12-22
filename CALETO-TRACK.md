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

**Hidden side effects found while testing (important):**
- **Click counters on links.** The background jobs that copy clicks into each link's "clicks" number and into workspace usage (`(ee)/api/cron/streams/update-click-stats`, `update-workspace-links-usage`, `(ee)/api/cron/usage`) are commercial. In our build the **charts** still work (they read straight from the analytics store), but the small click number next to each link in the list stays at 0 until we write our own simple job. One upside: the free-plan click limit is never counted, so it can't block anyone.
- **Country / city of a click.** Dub reads the visitor's location from **Vercel's** request headers. Anywhere else (a VPS, or this laptop) every click gets the same placeholder location ("US, San Francisco"). **To show real countries off Vercel we must add one small change**: read Cloudflare's `CF-IPCountry` header (free if the short domain goes through Cloudflare) or look the IP up in the free MaxMind GeoLite2 database. Devices, browsers and OS come from the browser itself, so they work anywhere.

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

The API routes behind these (`app/api/domains`, `app/api/workspaces/.../invites`, `app/api/tokens`) are in the open-source part. Only the screens are missing.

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
- **New workspaces start on Dub's "free" plan**: 25 new links a month and 1,000 tracked clicks. On our own server, lift that with one database command:

```sql
UPDATE Project SET plan='business', usageLimit=100000000, linksLimit=10000000,
  domainsLimit=1000, tagsLimit=100000, foldersLimit=1000, usersLimit=1000
WHERE slug='<workspace-slug>';
```

(Open question: make this the default for new workspaces in our fork.)

### What works locally without any accounts
- Sign up and log in by email (code arrives in Mailhog), create a workspace, create and edit links, folders, tags and UTM templates, and short-link redirects.

### What needs a cloud service (and the free or self-host option)
| Needed for | Upstream uses | Free / self-host alternative |
|---|---|---|
| **Click analytics (charts, countries, devices)** | Tinybird (hosted ClickHouse) | **Tinybird Local** Docker image (big download, several GB, so not tried here), or Tinybird's free tier. Without it the redirect still works but **no charts**. |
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
- A server for the app, MySQL and Redis, plus analytics storage (Tinybird cloud or self-hosted ClickHouse / Tinybird Local).
- An SMTP account for login emails.
- HTTPS (Caddy or Traefik in front).
- Note: Dub's own guide says self-hosting means **Vercel** and that **Docker is "not currently supported"**. A Docker/VPS setup works (as here) but isn't officially supported. Expect some fiddling, especially custom domains.

**Server size estimate (one VPS, everything on it):**
| Load | Size | Rough cost |
|---|---|---|
| Test / first few clients (up to about 1M clicks a month) | 2 vCPU, 4 GB RAM, 40 GB disk, with Tinybird's **cloud free tier** for analytics | about €5–10/month (Hetzner CX22/CX32 class) |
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
2. **Missing settings screens** (domains, invites, API keys): we'd build our own simple versions before agencies use it.
3. **Custom domains off Vercel.** Hosting on Vercel (Dub's supported route, free/hobby tier is not for commercial use) or a VPS with manual domain setup?
4. **Analytics storage.** Tinybird cloud free tier (easy, external company holds click data) or self-hosted ClickHouse / Tinybird Local (more server, more upkeep)?
5. **Default plan.** Make every new workspace unlimited in our fork instead of running the SQL above?
6. **Placeholders to replace:** `support@caleto.com`, `track.caleto.com`, `caleto.com/track/help`, `/docs`, `/legal/terms`, `/legal/privacy`, and the sender address in emails.
7. **Images still on Dub's server** (`assets.dub.co/...`): copy them in or replace them.
8. **Guides** in `apps/web/guides/` describe Dub's SDKs and the commercial conversion tracking. Rewrite them or hide them.
9. **Upstream updates.** Pulling in Dub's future fixes will mean merging around our changes. Keeping the brand in one file and the theme in one file keeps that manageable.
10. **Real countries off Vercel** (GeoLite2 or Cloudflare header) and **our own click-counter job**: both small coding jobs, needed before going live on our own server. See section 2.

---

## 8. End-to-end test (local)

Run on the Mac with the local stand-ins (MySQL, Redis, Mailhog in Docker), Node 22, on 22 Dec 2026. Screenshots are in `caleto-shots/` (numbers in brackets). Everything was torn down afterwards (`docker compose ... down -v`, images removed).

| Step | Result | Notes |
|---|---|---|
| Login and sign-up pages | **Pass** | White, orange only on buttons, links and logo, soft orange glow at the top. "Continue with Google" first when Google is set up (01, 04); email only when it isn't. No "Dub" on screen. |
| Phone size (375 px) | **Pass** | Login (02), links list (13) and public share page (12) fit, no sideways scrolling. |
| Log in with email link | **Pass** | Locally the login link is written to the server log instead of emailed (Dub's dev behaviour); opening it logs you in (05). An earlier run tested sign-up with a one-time code by email in Mailhog: subject and body say "Caleto". |
| Workspace | **Pass** | "Caleto Demo Agency" listed and opens. The list shows a "Business" plan badge (Dub's plan names), cosmetic. |
| Create a link | **Pass** (06, 07) | Link created. Leftovers found in the form: a ".link domain" offer (**fixed**, removed), a dub.co example URL (**fixed**), the short domain shows as `dub.sh` (see below), and a "Conversion Tracking" switch (paid Dub feature, does nothing here). |
| Open the link | **Pass** | `/e2e-test` redirects to caleto.com (tested in the browser and with curl). |
| Click recorded | **Partly** | Both clicks reach Redis (`link:click:events` stream, 2 events). Sending them to Tinybird fails (not installed), and the per-link counter stays at **0 clicks**, because the job that updates it was in Dub's paid part (section 2). |
| Analytics page | **Fails without Tinybird** (08) | Shows "An internal server error occurred" and empty charts. Expected: country and device charts need Tinybird. Also shows "Leads" and "Sales" tabs (paid Dub features, always empty). |
| Public share page | **Pass, but empty charts** (09–12) | Share link created and opens without logging in. Caleto header, footer with "Built on Dub (AGPL-3.0) · Source code". Charts empty for the same Tinybird reason. |
| AI features | **Not run** | No Anthropic key (section 11). |

**Still to fix before clients see it**
- **Short domain shows `dub.sh`.** Dub's default short domain is hard-coded. We need our own (e.g. `go.caleto.com`) set as the default, and the "Complete setup → Connect domain" card points to the removed domains page.
- **Analytics needs Tinybird** (or our own ClickHouse), and **our own click-counter job**. Without both, clients see no numbers. This is the biggest gap.
- **QR codes** are made by Dub's server (`api.dub.co/qr`); switch to our own.
- Hide the Leads/Sales tabs and the Conversion Tracking switch.
- Email sender still `noreply@example.com`.

**Fixed during testing:** login page crash on Node 26 (use Node 22); emails not sending (mail address `127.0.0.1`); plan picker, Dub news, ".link" offer and dub.co example URLs removed; multicolour glow changed to orange.

---|---|---|
| Sign-up page, login page | **Pass** | White and clean, orange only on buttons, links and logo. "Continue with Google" first, email below. No "Dub" anywhere on screen. |
| Phone size (375 px wide) | **Pass** for login/sign-up | Fits, no sideways scrolling (`02-login-phone.jpg`). |
| Sign up with email + one-time code | **Pass** (earlier run) | Code email arrived in Mailhog, subject and body say "Caleto", no "Dub". Sender still shows `noreply@example.com`: needs our own sender set on the mail server (open question 6). |
| Onboarding: create workspace | **Pass** (earlier run) | Workspace "Caleto Demo Agency". Dub's plan picker and ".link domain" offer no longer appear. |
| Links dashboard | **Pass** (earlier run) | Loads, Caleto logo and light sidebar (`03-dashboard-light-sidebar.jpg`). |
| Create a link, open it, see the click, share page | **Not run tonight** | Docker Desktop stopped responding during the session (the database runs in Docker). It was being restarted by the CRM session and did not come back in time. |
| Analytics charts (countries, devices) | **Can't pass locally** | Needs **Tinybird** (cloud, or the multi-GB Tinybird Local image, which we did not download). Without it the charts stay empty. Also, off Vercel every click is labelled "San Francisco, US" (see section 2). |
| AI features | **Not run** | No Anthropic key in the keys file (section 11). |

**Fixed during testing:** login page crashed on Node 26 (use Node 22); emails failed to send (mail server address fixed to `127.0.0.1`); the plan-picker step and Dub news feed removed; leftover Dub links and domain text replaced; multicolour glow on login pages changed to a soft Caleto orange.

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

**Not tested tonight:** `/Users/dafe/ai-studio/keys.env` has no Anthropic key in it (it has Gemini, fal, ElevenLabs, Vast, Hugging Face, VEED and Comfy keys). The app's AI only talks to Anthropic, so I couldn't test it. To test: add a line `ANTHROPIC_API_KEY=...` to that file, then I (or you) copy it into `apps/web/.env.local` and restart.

**Model note:** the code asks for `claude-sonnet-4-6` (and `claude-haiku-4-5` for small jobs). Both are still served. Newer ones exist (`claude-sonnet-5-5`, `claude-haiku-5-5`); switching is a one-line change per feature, but it changes Dub's code, so we left it as is.
