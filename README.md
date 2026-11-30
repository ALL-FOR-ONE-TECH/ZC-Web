# ZC-Web — Zero-Channel Website & GitHub Sponsors D1 Relay

Official landing page and **Cloudflare D1 Maintenance Sponsor** tracker for **Zero-Channel**.

- **Frontend**: Static HTML/CSS/JS in `public/` (deploy to Cloudflare Pages or GitHub Pages)
- **Backend**: Cloudflare Worker + D1 (`worker/index.js`, `schema.sql`, `wrangler.toml`)
- **Automated Sponsor Sync**: Receives GitHub Sponsors webhooks (`POST /api/webhooks/github-sponsors`), verifies the HMAC-SHA256 `X-Hub-Signature-256` signature, and upserts sponsors into Cloudflare D1 automatically.

---

## 1. Deploy the Cloudflare D1 Database & Worker

Install Wrangler and log in:

```bash
npm install -g wrangler
wrangler login
```

Create the D1 database:

```bash
wrangler d1 create zc-sponsors-db
```

Copy the returned `database_id` into `wrangler.toml`, then apply `schema.sql`:

```bash
wrangler d1 execute zc-sponsors-db --remote --file=./schema.sql
```

Set your GitHub Sponsors webhook secret (generate any strong random string):

```bash
wrangler secret put GITHUB_SPONSORS_WEBHOOK_SECRET
```

Deploy the Worker:

```bash
wrangler deploy
```

Note your deployed Worker URL (for example `https://zc-web-sponsors.<your-subdomain>.workers.dev`).

---

## 2. Deploy the Frontend (`public/`)

### Option A: Cloudflare Pages (Recommended)

1. Push this repo (`ZC-Web`) to GitHub.
2. In **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**, select `karthikeyanV2K/ZC-Web`.
3. Set:
   - **Build command**: *(leave empty)*
   - **Build output directory**: `public`
4. If your Worker is on a `.workers.dev` URL rather than a custom route on the same domain, set `window.ZC_SPONSOR_API` in `public/index.html` to your Worker URL (and optionally restrict `ALLOWED_ORIGIN` in `wrangler.toml` to your Pages URL).

### Option B: GitHub Pages

1. Enable GitHub Pages from your repository settings (or deploy `public/`).
2. Set `window.ZC_SPONSOR_API` in `public/index.html` to your deployed Cloudflare Worker URL.

---

## 3. Connect GitHub Sponsors Webhook (Zero Manual Work)

1. Enable **GitHub Sponsors** at `https://github.com/sponsors/karthikeyanV2K` and link your personal payout account.
2. In your **GitHub Sponsors Dashboard → Webhooks → Add webhook**:
   - **Payload URL**: `https://<your-worker-url>/api/webhooks/github-sponsors`
   - **Content type**: `application/json`
   - **Secret**: the exact same secret you saved with `wrangler secret put GITHUB_SPONSORS_WEBHOOK_SECRET`
   - **Events**: `Sponsorship`
3. Click **Add webhook** — GitHub sends a `ping` event, and your Worker replies `{ "ok": true, "pong": true }`. Every new, edited, or cancelled sponsorship now updates D1 and appears live on your webpage automatically.

---

## API Endpoints

- `GET /api/health` — Worker health check
- `GET /api/sponsors` — Returns `{ monthly_goal_cents, monthly_funded_cents, sponsor_count, sponsors }`
- `POST /api/webhooks/github-sponsors` — Verifies `X-Hub-Signature-256` and syncs `sponsorship` events into D1
