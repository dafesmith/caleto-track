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
