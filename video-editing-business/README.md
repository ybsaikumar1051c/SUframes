# SUframes - Video Editing Agency Website

A full-stack, fully responsive website for a professional video editing business, with a public marketing site, a customer request tracker and a complete admin panel.

| Layer    | Technology                                   | Hosting            |
|----------|----------------------------------------------|--------------------|
| Frontend | React + Vite + Tailwind CSS                  | **Vercel**         |
| Backend  | Cloudflare Workers + Hono (plain JS, ESM)    | **Cloudflare**     |
| Database | PostgreSQL                                   | **Neon**           |
| Media    | Image/video storage and delivery             | **Cloudinary**     |
| Email    | Transactional email (optional)               | **Resend**         |

---

## Features

**Public website**
- Animated hero with CTA buttons, stats counters and WhatsApp quick contact
- Services (12 by default) with detail pages at `/services/<slug>`
- Portfolio with category filters and video player (16:9, 9:16, 1:1, 4:5)
- Pricing packages grouped by service (popular badge, discounts, "Starting at")
- How it works, Why choose us, Testimonials, About, Contact
- Enquiry form with file attachments (up to 3 files, 4 MB each), honeypot and rate limiting
- **Request tracking** at `/track`: customers enter their tracking code + email to see status, order details, delivery link, and edit their request while it is still `new`/`contacted`
- SEO: meta tags, Open Graph image, `robots.txt`, `sitemap.xml`, web manifest
- Privacy Policy (`/privacy-policy`) and Terms (`/terms`) editable from admin

**Admin panel** (`/admin`)
- Secure login, forgot/reset password, profile and password change
- Dashboard: enquiries, orders, revenue, outstanding amounts, charts, upcoming deadlines
- Manage website settings (texts, contact info, SEO, section headings, how it works, stats...)
- Social links, Services, Pricing (incl. global currency change), Video categories, Portfolio (upload + reorder), Testimonials
- Enquiries (status, notes, convert to order) and Orders (payments, deadlines, status history, delivery link)
- Media uploads directly from the browser to Cloudinary (signed)

---

## Project structure

```
video-editing-business/
├── backend/                 Cloudflare Worker API (Hono)
│   ├── src/index.js         App entry: CORS, security headers, error handling, /api routes
│   ├── src/lib/             db, security (PBKDF2/JWT), rate limit, cloudinary, email, serializers
│   ├── src/routes/          auth, settings, services, pricing, portfolio, enquiries, orders, ...
│   ├── scripts/             db-init, db-seed, create-admin (Node scripts)
│   ├── wrangler.toml        Worker config + non-secret [vars]
│   └── .dev.vars            Local secrets (gitignored)
├── frontend/                React + Vite app
│   ├── src/                 pages, components, admin panel, API client
│   ├── public/              favicon, og-image, robots.txt, sitemap.xml, manifest
│   └── vercel.json          SPA rewrites
├── database/
│   ├── schema.sql           All tables (idempotent)
│   └── seed.sql             Sample content (idempotent)
├── docker-compose.yml       Optional local stack (Postgres + API + frontend)
├── .env.example             Documented template of every variable
└── CONTRACT.md              Internal API/data contract
```

---

## Prerequisites

- **Node.js 18+** (20 recommended) and npm
- A free **Neon** account (PostgreSQL) - https://neon.tech
- A free **Cloudflare** account - https://dash.cloudflare.com
- A free **Vercel** account - https://vercel.com
- A free **Cloudinary** account (for admin uploads) - https://cloudinary.com
- Optional: **Resend** account for emails - https://resend.com

---

## Local setup

### 1. Database (Neon)
1. Create a Neon project (any region close to you).
2. Open **Connect**, enable **Pooled connection**, and copy the connection string. It looks like
   `postgresql://USER:PASSWORD@ep-xxxx-pooler.region.aws.neon.tech/neondb?sslmode=require`.
3. Paste it as `DATABASE_URL` in `backend/.dev.vars` (the file already exists with placeholders; template in `.env.example`).

### 2. Backend (Cloudflare Worker, port 8787)
```bash
cd backend
npm install
npm run db:init        # creates tables from database/schema.sql
npm run db:seed        # loads sample content from database/seed.sql
npm run create-admin -- --email you@example.com --password 'YourStrongPassword'
npm run dev            # wrangler dev -> http://localhost:8787/api/health
```
Instead of `create-admin` you can rely on the **auto-bootstrap**: if the `admins` table is empty and `ADMIN_EMAIL` + `ADMIN_PASSWORD` are set, the first login with those credentials creates the admin. Change the password immediately afterwards.

### 3. Frontend (Vite, port 5173)
```bash
cd frontend
npm install
npm run dev            # http://localhost:5173
```
Leave `VITE_API_URL` empty in `frontend/.env` - Vite proxies `/api` to `http://localhost:8787`.

Open http://localhost:5173 for the site and http://localhost:5173/admin/login for the admin panel.

### Docker alternative
Runs local Postgres (schema + seed loaded automatically), the Worker via `wrangler dev`, and Vite:
```bash
cp .env.example .env     # adjust values (a filled .env already exists locally)
docker compose up
```
- Frontend: http://localhost:5173  - API: http://localhost:8787/api - Postgres: localhost:5432
- The admin is bootstrapped from `ADMIN_EMAIL` / `ADMIN_PASSWORD` on first login.
- To re-run the SQL init scripts, remove the volume: `docker compose down -v`.

### Cloudinary setup (media uploads)
Workers have no filesystem, so portfolio videos, thumbnails, service images and logos are stored on Cloudinary.
1. Create a Cloudinary account; from the dashboard copy **Cloud name**, **API key**, **API secret**.
2. Put them in `backend/.dev.vars` (local) and as Worker secrets (production).
3. Without these, uploads return **503 "Media uploads are not configured"**; you can still paste external URLs.

---

## Deployment

> Order: deploy the **backend first** (to get its URL), then the **frontend**, then point the backend's CORS at the frontend domain.

### Backend -> Cloudflare Workers
```bash
cd backend
npx wrangler login
```
1. Edit `[vars]` in `backend/wrangler.toml` (`FRONTEND_URL`, `CORS_ORIGINS`, `JWT_EXPIRE_MINUTES`, `MAIL_FROM`).
2. Set each secret (you will be prompted for the value):
   ```bash
   npx wrangler secret put DATABASE_URL
   npx wrangler secret put JWT_SECRET
   npx wrangler secret put ADMIN_EMAIL
   npx wrangler secret put ADMIN_PASSWORD
   npx wrangler secret put CLOUDINARY_CLOUD_NAME
   npx wrangler secret put CLOUDINARY_API_KEY
   npx wrangler secret put CLOUDINARY_API_SECRET
   npx wrangler secret put RESEND_API_KEY        # optional
   npx wrangler secret put ADMIN_NOTIFY_EMAIL    # optional
   ```
   Generate a JWT secret with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
3. Deploy:
   ```bash
   npm run deploy
   ```
4. Note the URL, e.g. `https://suframes-api.<your-subdomain>.workers.dev`. Check `https://suframes-api.<your-subdomain>.workers.dev/api/health`.
5. Make sure the Neon database is initialized (`npm run db:init && npm run db:seed` from your machine, using the same `DATABASE_URL`).

**Optional - Hyperdrive:** for faster pooled connections, create one with
`npx wrangler hyperdrive create suframes-db --connection-string="<neon url>"` and uncomment the `[[hyperdrive]]` block in `wrangler.toml` with the returned id. The API uses it automatically when the `HYPERDRIVE` binding exists.

### Frontend -> Vercel
1. In Vercel: **Add New -> Project -> Import** the GitHub repo `ybsaikumar1051c/SUframes`.
2. **Root Directory:** `video-editing-business/frontend`
3. **Framework preset:** Vite (build `npm run build`, output `dist`).
4. **Environment variable:** `VITE_API_URL = https://suframes-api.<your-subdomain>.workers.dev/api`
5. Deploy. `vercel.json` already rewrites all routes to `index.html` for client-side routing.

### Connect the two
1. Set the Worker's `FRONTEND_URL` and `CORS_ORIGINS` to your Vercel domain (e.g. `https://suframes.vercel.app`; multiple origins comma-separated) in `wrangler.toml` `[vars]`.
2. Redeploy the Worker: `npm run deploy`.
3. Replace `https://suframes.vercel.app` in `frontend/public/robots.txt` and `frontend/public/sitemap.xml` with your real domain, then push (Vercel redeploys automatically).

---

## Admin guide

- Login: `/admin/login` (forgot password: `/admin/forgot-password`, reset link valid 30 minutes)
- Modules: **Dashboard, Enquiries, Orders, Services, Pricing, Portfolio, Categories, Testimonials, Website Settings, Social Links, Profile**
- Typical flow: new enquiry arrives -> set status `contacted` / `quotation_sent` -> **Convert to order** -> track payments, deadline and status -> add delivery link -> mark `completed` / `delivered`.
- Change the currency for all prices at once from **Pricing -> Currency**.

## Customer request tracking

After submitting an enquiry the customer gets a tracking code like `SUF-7K3P9Q`. At `/track` (or `/track?code=SUF-7K3P9Q`) they enter the code + their email to see:
- a status timeline (new -> contacted -> quotation sent -> in progress -> completed),
- order info (deadline, amounts) and the delivery link once completed,
- an edit form for their requirements while the request is still `new` or `contacted`.

---

## Security notes

- **Passwords:** PBKDF2-SHA256 (100,000 iterations, random 16-byte salt) via WebCrypto with constant-time comparison. bcrypt is impractical on Workers because of CPU time limits.
- **Sessions:** HS256 JWTs signed with `JWT_SECRET`; each admin has a `token_version`, bumped on logout/password change to invalidate all existing tokens.
- **Rate limits** on login, enquiries and tracking endpoints; honeypot field against bots.
- **SQL injection safe:** all queries use parameterized tagged templates (postgres.js).
- **Uploads validated** by type and size (SVG rejected); enquiry attachments limited to 3 x 4 MB.
- Secure headers and strict CORS allow-list. Secrets live only in `.dev.vars` / Worker secrets - never commit them (`.gitignore` covers `.env*` and `.dev.vars`).

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| **CORS error** in browser | Add the exact frontend origin (scheme + domain, no trailing slash) to `CORS_ORIGINS` and redeploy the Worker. |
| **DB connection fails** | Use the Neon *pooled* URL with `?sslmode=require`. For local Docker Postgres use `sslmode=disable`. |
| **Upload returns 503** | Cloudinary secrets are missing - set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`. |
| **"Exceeded CPU limit" on Workers** | The free plan allows ~10 ms CPU per request; heavy work (large uploads through the Worker) can exceed it. Use direct signed uploads (default) or the Workers Paid plan. |
| **Frontend calls wrong API** | `VITE_API_URL` is baked in at build time - change it in Vercel and redeploy. |
| **404 on page refresh** | Make sure Vercel Root Directory is `video-editing-business/frontend` so `vercel.json` is used. |
| **Can't log in as admin** | Run `npm run create-admin`, or make sure `ADMIN_EMAIL`/`ADMIN_PASSWORD` are set and the admins table is empty for auto-bootstrap. |
| **Emails not sent** | Set `RESEND_API_KEY` and a verified `MAIL_FROM`; otherwise links/notifications are written to the Worker logs (`npx wrangler tail`). |
