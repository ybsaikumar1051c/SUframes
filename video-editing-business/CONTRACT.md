# Integration Contract (internal, for builders)

Every part of the app is built against this file. Do not deviate from names, paths, or shapes here.
Database columns = `database/schema.sql` (source of truth). JSON fields are snake_case and match column names.

## Deployment targets (affects design)
- **Frontend**: Vercel (static Vite build; `frontend/vercel.json` rewrites all non-file routes to `/index.html`). API base URL from `VITE_API_URL` (e.g. `https://suframes-api.<account>.workers.dev/api`); default `/api` (Vite dev proxy → `http://localhost:8787`, the `wrangler dev` port).
- **Backend**: Cloudflare Workers, Node.js-compatible JS (ES modules), framework **Hono** (Express-style routing). `wrangler.toml` with `compatibility_flags = ["nodejs_compat"]`. Local dev: `npx wrangler dev` (port 8787) reading secrets from `backend/.dev.vars`.
  - DB driver: **postgres.js** (`postgres` npm) over TCP to Neon (`DATABASE_URL` with `sslmode=require`). Create one client per request (`postgres(url, {max: 1, fetch_types: false, prepare: false})`, `ctx.waitUntil(sql.end())`). Always use tagged-template parameterization (no string-concatenated SQL) → SQL injection safe. Optional Hyperdrive binding `HYPERDRIVE` used if present.
  - Password hashing: **PBKDF2-SHA256 via WebCrypto, 100,000 iterations, 16-byte salt**, stored as `pbkdf2$100000$<salt_b64>$<hash_b64>` (bcrypt is too CPU-heavy for Workers' CPU limit). Constant-time compare.
  - JWT: **jose** HS256 with `JWT_SECRET`.
  - No filesystem → **media goes to Cloudinary**. Admin uploads go directly from the browser to Cloudinary using a signature from `POST /api/admin/uploads/signature`. Fallback `POST /api/admin/uploads` (multipart) streams the file to Cloudinary from the Worker (≤ 95 MB). If Cloudinary is not configured, uploads return 503 with a clear message (frontend shows it).
  - Enquiry attachments: Worker uploads them to Cloudinary (folder `enquiries`); if Cloudinary not configured, attachments are skipped (enquiry still saved).
  - Email: HTTP API via **Resend** (`RESEND_API_KEY`, `MAIL_FROM`, `ADMIN_NOTIFY_EMAIL`); if unset, log only (`console.log`).
  - Rate limiting: in-memory sliding window per isolate keyed by `CF-Connecting-IP` (+ optional Cloudflare Rate Limiting binding `RATE_LIMITER` if configured).
  - Initial admin: `npm run create-admin -- --email x --password y` (Node script using DATABASE_URL from `.dev.vars`/env), plus auto-bootstrap: if `admins` is empty and `ADMIN_EMAIL`+`ADMIN_PASSWORD` secrets are set, the first login request creates that admin.
  - DB setup: `npm run db:init` (runs `database/schema.sql`), `npm run db:seed` (runs `database/seed.sql`) — Node scripts using `postgres`.
- **Database**: Neon PostgreSQL. CORS origins from `CORS_ORIGINS` (comma-separated, e.g. `https://suframes.vercel.app,http://localhost:5173`).

## Auth
- `Authorization: Bearer <jwt>` header. JWT (HS256) claims: `sub` (admin id as str), `ver` (admins.token_version), `exp`. Lifetime `JWT_EXPIRE_MINUTES` (default 480).
- Logout and password change increment `token_version` → old tokens rejected (401).
- Frontend stores token in `localStorage` key `vea_admin_token`; on any 401 from an admin endpoint the client clears token and redirects to `/admin/login?expired=1`.
- Errors: FastAPI style `{"detail": "message"}` (validation errors: `detail` is a list; frontend shows first msg).

## Enumerations
- Enquiry status: `new | contacted | quotation_sent | in_progress | completed | cancelled`
- Order status: `pending | in_progress | review | revision | completed | delivered | cancelled`
- Portfolio aspect_ratio: `16:9 | 9:16 | 1:1 | 4:5`
- Social platform: `instagram | youtube | facebook | twitter | linkedin | whatsapp | website | other`

## Object shapes (responses)
All objects include `id`, `created_at`, `updated_at` (ISO strings) unless noted. Numeric money fields are JSON numbers.

- **Service**: id, title, slug, short_description, description, icon, image_url, starting_price, currency, delivery_time, features: string[], sort_order, is_active
- **PricingPackage**: id, service_id, group_name, name, description, price, discount_percent, final_price (computed = price*(1-discount/100), rounded 2), currency, is_starting_price, features: string[], delivery_time, revisions, note, is_popular, is_active, sort_order
- **VideoCategory**: id, name, slug, sort_order, video_count (int, computed)
- **PortfolioVideo**: id, title, description, category_id, category: {id,name,slug}|null, video_url, video_public_id, thumbnail_url, thumbnail_public_id, duration_seconds, aspect_ratio, is_featured, is_active, sort_order
- **Testimonial**: id, customer_name, customer_role, avatar_url, rating, review, is_featured, is_active, sort_order
- **SocialLink**: id, platform, label, url, sort_order, is_active
- **Enquiry**: id, tracking_code, name, email, whatsapp, service_id, service_name, video_duration, requirements, reference_url, expected_delivery (YYYY-MM-DD|null), budget (number|null: amount the customer offers to pay; optional on submit and on tracked edit), attachments: [{url, public_id, name, resource_type}], status, admin_notes, created_at, updated_at
- **Order**: id, enquiry_id, customer_name, customer_email, customer_whatsapp, service_id, service_name, agreed_amount, advance_paid, remaining_amount, currency, deadline, status, delivery_link, admin_notes, created_at, updated_at; detail endpoint adds `history: [{id, old_status, new_status, note, changed_by, created_at}]`
- **Admin profile**: id, email, name, phone, avatar_url, last_login_at, created_at
- **Settings**: flat object of keys (see below). `GET /api/settings` returns `{...settings, "social_links": SocialLink[] (active only, sorted)}`.

### Settings keys (website_settings.key → JSON value)
Strings: `business_name, tagline, logo_url, favicon_url, hero_badge, hero_heading, hero_subtitle, hero_background_url (image or video url), hero_primary_cta, hero_secondary_cta, about_heading, about_content, about_image_url, seo_title, seo_description, og_image_url, whatsapp_number (digits w/ country code, e.g. 919876543210), phone, email, address, working_hours, footer_description, footer_text (copyright line), currency (e.g. INR), currency_symbol (e.g. ₹), pricing_note, privacy_policy (markdown/plain), terms_conditions (markdown/plain), contact_heading, contact_subtitle, whatsapp_message (prefilled text)`
Objects/arrays:
- `section_headings`: `{ services:{title,subtitle}, portfolio:{title,subtitle}, pricing:{title,subtitle}, how_it_works:{title,subtitle}, why_choose_us:{title,subtitle}, testimonials:{title,subtitle}, about:{title,subtitle}, contact:{title,subtitle} }`
- `how_it_works`: `[{title, description, icon}]` (4 items; icon = lucide name)
- `why_choose_us`: `[{title, description, icon}]`
- `stats`: `[{label, value (number), suffix}]` e.g. `{label:"Videos Edited", value:1200, suffix:"+"}`
- `about_points`: `string[]`
Frontend must tolerate any key missing (use sensible defaults).

## Endpoints (prefix `/api`)
Public (no auth):
- `GET /health` → `{status:"ok"}`
- `GET /bootstrap` → `{settings: Settings(with social_links), services: Service[], pricing: PricingPackage[], categories: VideoCategory[], portfolio: PortfolioVideo[], testimonials: Testimonial[]}` — active items only, sorted by sort_order then id. Single call used by the public site.
- `GET /settings`, `GET /services`, `GET /services/{slug}`, `GET /pricing` (?service_id=), `GET /categories`, `GET /portfolio` (?category=slug&featured=true), `GET /testimonials` (?featured=true)
- `POST /enquiries` — **multipart/form-data**: name, email, whatsapp, service_id?, service_name?, video_duration?, requirements, reference_url?, expected_delivery?, files (0..3 files, each ≤ 4 MB; jpg/png/webp/pdf/txt/doc/docx). Rate-limited 5/minute/IP. Honeypot field `website` must be empty. Returns 201 `{id, tracking_code, message}` (tracking_code = `SUF-` + 6 random uppercase alnum chars, unique). Sends admin notification (email via SMTP if configured; always logs).

- **Customer request tracking (no account)**: `POST /enquiries/track` `{tracking_code, email}` → `{tracking_code, name, service_name, video_duration, requirements, reference_url, expected_delivery, status, created_at, updated_at, can_edit (status in new|contacted), order: {status, deadline, delivery_link (only when order status completed|delivered), agreed_amount, advance_paid, remaining_amount, currency} | null}` — 404 "Request not found" if code+email (case-insensitive) mismatch. Rate-limited 10/min/IP.
- `PUT /enquiries/track` `{tracking_code, email, requirements?, reference_url?, expected_delivery?, video_duration?}` → same shape; 409 if not editable. Rate-limited.
- Frontend page `/track` (optional `?code=`): form for code + email, shows status timeline (new → contacted → quotation_sent → in_progress → completed), order info, delivery link, and edit form when can_edit. After enquiry submission, success screen shows tracking code + link to `/track?code=...`.

Admin (Bearer required):
- `POST /admin/login` `{email,password}` → `{access_token, token_type:"bearer", expires_in (seconds), admin: AdminProfile}` (rate-limited 10/min/IP; generic error "Invalid email or password")
- `POST /admin/logout` → `{message}`
- `POST /admin/forgot-password` `{email}` → always `{message}` (emails reset link `${FRONTEND_URL}/admin/reset-password?token=...`, 30 min expiry; logs link if SMTP not configured)
- `POST /admin/reset-password` `{token, password}` → `{message}`
- `GET /admin/profile`, `PUT /admin/profile` `{name?, email?, phone?, avatar_url?}`
- `PUT /admin/profile/password` `{current_password, new_password}` (min 8 chars) → `{message}` and new `{access_token,...}` is NOT returned: frontend logs out and asks to re-login.
- `GET /admin/dashboard` → `{total_enquiries, new_enquiries, pending_orders, completed_orders, total_services, total_portfolio_videos, total_testimonials, total_revenue, outstanding_amount, enquiries_by_status:[{status,count}], orders_by_status:[{status,count}], enquiries_by_month:[{month:"2026-07", count}] (last 6 months), recent_enquiries: Enquiry[5], upcoming_deadlines: Order[5]}`
- Settings: `GET /admin/settings` (all keys, plus social_links incl. inactive), `PUT /admin/settings` body = partial flat object (upsert each key; unknown keys allowed if `^[a-z0-9_]{1,100}$`; `social_links` key ignored) → full settings.
- Social links: `GET /admin/social-links`, `PUT /admin/social-links` body `SocialLink[]` without ids required (replace-all) → list.
- Services: `GET /admin/services` (all), `POST /admin/services`, `PUT /admin/services/{id}` (partial), `DELETE /admin/services/{id}`. slug auto-generated from title if omitted; unique.
- Pricing: `GET /admin/pricing`, `POST /admin/pricing`, `PUT /admin/pricing/{id}` (partial), `DELETE /admin/pricing/{id}`, `PUT /admin/pricing/currency` `{currency, currency_symbol}` → updates all packages + services + settings.
- Categories: `GET /admin/categories`, `POST /admin/categories` `{name, sort_order?}`, `PUT /admin/categories/{id}`, `DELETE /admin/categories/{id}`
- Portfolio: `GET /admin/portfolio`, `POST /admin/portfolio` (JSON: title, description, category_id, video_url, video_public_id, thumbnail_url, thumbnail_public_id, duration_seconds, aspect_ratio, is_featured, is_active), `PUT /admin/portfolio/{id}` (partial), `DELETE /admin/portfolio/{id}` (also deletes Cloudinary assets best-effort), `PUT /admin/portfolio/reorder` `{ids:[...]}` (sets sort_order = index).
- Enquiries: `GET /admin/enquiries?status=&q=&page=1&page_size=20` → `{items: Enquiry[], total, page, page_size}`; `GET /admin/enquiries/{id}`; `PUT /admin/enquiries/{id}` `{status?, admin_notes?}`; `DELETE /admin/enquiries/{id}`; `POST /admin/enquiries/{id}/convert` → creates Order prefilled from enquiry, returns Order.
- Orders: `GET /admin/orders?status=&q=&page=&page_size=` → `{items, total, page, page_size}`; `GET /admin/orders/{id}` (with history); `POST /admin/orders`; `PUT /admin/orders/{id}` (partial; status change writes order_status_history with optional `status_note`); `DELETE /admin/orders/{id}`.
- Testimonials: `GET /admin/testimonials`, `POST`, `PUT /{id}`, `DELETE /{id}`.
- Uploads: `POST /admin/uploads/signature` `{resource_type: "image"|"video", folder?: string}` → `{mode:"cloudinary", cloud_name, api_key, timestamp, signature, folder, upload_url}` or 503 `{detail:"Media uploads are not configured (set CLOUDINARY_* secrets)"}` when Cloudinary unconfigured. `POST /admin/uploads` multipart `file`, form `kind` (`image|video`) → `{url, public_id, resource_type}` (images ≤ 10 MB jpg/png/webp/gif, SVG rejected; videos ≤ 95 MB mp4/webm/mov via Worker; larger videos must use the signed direct upload, which supports up to Cloudinary plan limits).

## Backend module layout (Cloudflare Workers + Hono, plain JavaScript ESM)
```
backend/
  package.json                 deps: hono, postgres, jose, zod ; dev: wrangler. scripts: dev, deploy, db:init, db:seed, create-admin
  wrangler.toml                name="suframes-api", main="src/index.js", compatibility_date="2024-12-01", nodejs_compat, [vars] non-secret config
  .dev.vars.example            local secrets template (DATABASE_URL, JWT_SECRET, ...)
  src/index.js                 Hono app: secure headers, CORS, error handler (zod errors → 422 {detail:[{msg,loc}]}, HttpError → {detail}), mounts routes under /api; export default app
  src/lib/db.js                getSql(c) → postgres client (cached on c, closed via c.executionCtx.waitUntil)
  src/lib/security.js          hashPassword, verifyPassword, createToken(admin, env), requireAdmin middleware (sets c.set('admin', row)), sha256Hex
  src/lib/http.js              class HttpError(status, detail); ok helpers; parsePagination
  src/lib/rateLimit.js         rateLimit({key, limit, windowSec}) middleware
  src/lib/cloudinary.js        cloudinaryEnabled(env), signUpload(env, {resource_type, folder}), uploadFile(env, file, {resource_type, folder}) → {url, public_id, resource_type}, deleteMedia(env, public_id, resource_type)
  src/lib/email.js             sendEmail(env, {to, subject, html}), notifyAdminNewEnquiry(env, enquiry), sendPasswordReset(env, admin, link)
  src/lib/serialize.js         toService(row), toPackage(row) (adds final_price, Numbers), toVideo(row), toTestimonial(row), toEnquiry(row), toOrder(row) — convert NUMERIC strings to numbers, dates to ISO / YYYY-MM-DD
  src/lib/utils.js             slugify(text), pick(obj, keys)
  src/routes/auth.js           export default Hono sub-app (login/logout/forgot/reset/profile/password)
  src/routes/settings.js       settings + social links
  src/routes/uploads.js
  src/routes/dashboard.js
  src/routes/services.js
  src/routes/pricing.js
  src/routes/portfolio.js      categories + portfolio
  src/routes/enquiries.js
  src/routes/orders.js
  src/routes/testimonials.js
  src/routes/public.js         /health, /bootstrap
  scripts/db-init.mjs, scripts/db-seed.mjs, scripts/create-admin.mjs   (Node 18 scripts; read DATABASE_URL from env or .dev.vars)
```
Each `src/routes/*.js` does `const r = new Hono(); ...; export default r;` with full paths relative to `/api` (e.g. `r.get('/services', ...)`, `r.post('/admin/services', requireAdmin, ...)`), and `src/index.js` does `app.route('/api', r)` for each. Validation with **zod** schemas defined inside each route file. Env/bindings accessed via `c.env`.

## Frontend layout (React 18 + Vite 5, Tailwind 3, framer-motion 11, lucide-react, react-router-dom 6, axios, react-helmet-async, recharts, react-hot-toast)
Foundation files (already written — reuse, don't rewrite):
- `src/services/api.js` (axios instance `api`, `getErrorMessage(err)`), `src/services/publicApi.js`, `src/services/adminApi.js`, `src/services/upload.js` (`uploadMedia(file, kind, onProgress)` → `{url, public_id, resource_type}`), `src/services/format.js` (`formatPrice(amount, currency)`, `formatDate`, `statusLabel`)
- `src/context/SiteContext.jsx` (`useSite()` → `{settings, services, pricing, categories, portfolio, testimonials, loading, error, refresh}`), `src/context/AuthContext.jsx` (`useAuth()` → `{admin, token, isAuthenticated, login, logout, refreshProfile, setAdmin}`)
- `src/hooks/usePrefersReducedMotion.js`, `src/hooks/useIsLowEndDevice.js`
- `src/components/ui/`: `Reveal.jsx` (scroll reveal wrapper), `SectionHeading.jsx`, `MagneticButton.jsx`, `GlassCard.jsx`, `Spinner.jsx` (+ `PageLoader`), `DynamicIcon.jsx` (lucide by name)
- `src/admin/components/`: `Modal.jsx`, `ConfirmDialog.jsx`, `FormField.jsx` (Input, Textarea, Select, Toggle, Label), `MediaUpload.jsx`, `PageHeader.jsx`, `StatusBadge.jsx`, `EmptyState.jsx`, `ListEditor.jsx` (edit string[]), `AdminTable.jsx`
- `src/App.jsx` routes; `src/layouts/PublicLayout.jsx`; `src/pages/Home.jsx` (composes sections in order)
Tailwind theme tokens: colors `ink-950 #05050a`, `ink-900 #0a0a12`, `ink-800 #11111c`, `ink-700 #1a1a2a`, `brand-500 #8b5cf6` (violet), `brand-400`, `brand-600`, `accent-500 #3b82f6` (blue), `accent-400`, `glow #a855f7`; utility classes in `src/styles/index.css`: `.glass`, `.glass-strong`, `.text-gradient`, `.btn-primary`, `.btn-secondary`, `.btn-ghost`, `.input`, `.container-x` (max-w-7xl mx-auto px-4 sm:px-6 lg:px-8), `.section-y` (py-20 md:py-28), `.glow-border`, `.card-hover`.
Fonts: "Inter" body, "Space Grotesk" display (`font-display`).
