# Deployment

Kanzwan runs fine locally with zero setup — the 12 static default products
and 3 static categories are hardcoded, so `npm run dev` works out of the box.
This guide walks through wiring up a real backend using Supabase (Postgres +
S3-compatible storage) and deploying to Netlify, but nothing in the app is
Supabase-specific: the database is accessed through Prisma over a plain
`DATABASE_URL`, and storage through the standard S3 API (see
`src/lib/object-storage.ts`), so any Postgres provider (Neon, Railway, RDS,
...) and any S3-compatible storage provider (R2, S3, MinIO, ...) work the
same way — just point `.env` at that provider's connection details instead.

## 1. Create the Supabase project

1. Create a new project at [supabase.com](https://supabase.com) (free tier
   is enough for this demo).
2. **Database connection strings** — Project Settings → Database →
   Connection string:
   - Copy the **pooled** connection (port `6543`, `?pgbouncer=true`) into
     `DATABASE_URL`.
   - Copy the **direct** connection (port `5432`) into `DIRECT_URL`. Prisma
     Migrate needs the direct connection because DDL statements don't work
     reliably through a transaction-mode pooler.
3. **Storage buckets** — Storage → New bucket. Create two **public** buckets:
   - `product-images`
   - `category-banners`

   (Names must match `STORAGE_BUCKET_PRODUCTS` / `STORAGE_BUCKET_BANNERS` in
   your `.env` — the defaults above already match.) Public buckets are fine
   here since product/banner images aren't sensitive; uploads are still
   gated by the admin auth + server-side validation in
   `src/lib/image-validation.server.ts`.
4. **S3 credentials** — Project Settings → Storage → S3 Connection:
   - Copy the endpoint URL into `STORAGE_ENDPOINT` and the region into
     `STORAGE_REGION`.
   - Under S3 Access Keys, create a new key pair and copy it into
     `STORAGE_ACCESS_KEY_ID` / `STORAGE_SECRET_ACCESS_KEY`. These are
     server-only — never expose them to the client (never prefix them
     `NEXT_PUBLIC_`).
   - Set `STORAGE_PUBLIC_URL_PRODUCTS` / `STORAGE_PUBLIC_URL_BANNERS` to
     `https://<project-ref>.supabase.co/storage/v1/object/public/<bucket-name>`
     for each bucket — see `.env.example` for the exact format.

## 2. Run migrations and seed the database

With `DATABASE_URL` / `DIRECT_URL` set in `.env`:

```bash
npm run prisma:migrate   # creates the schema on your Supabase database
npm run db:seed          # admin user, settings, currency rates, sample data
```

The seed script creates the single admin user from `ADMIN_SEED_USERNAME` /
`ADMIN_SEED_PASSWORD` in `.env`. Pick a real password before running it —
there's no "change password" flow yet, so this is the account you'll use
going forward (you can always update `passwordHash` directly in the
database later if needed).

## 3. Deploy to Netlify

1. Push this repo to GitHub.
2. In Netlify: **Add new site → Import an existing project**, connect the
   GitHub repo. Netlify auto-detects `netlify.toml`, which sets the build
   command and the `@netlify/plugin-nextjs` plugin — no manual build config
   needed.
3. **Environment variables** — Site settings → Environment variables. Add
   everything from `.env.example` with your real values:
   `DATABASE_URL`, `DIRECT_URL`, `STORAGE_ENDPOINT`, `STORAGE_REGION`,
   `STORAGE_ACCESS_KEY_ID`, `STORAGE_SECRET_ACCESS_KEY`,
   `STORAGE_BUCKET_PRODUCTS`, `STORAGE_BUCKET_BANNERS`,
   `STORAGE_PUBLIC_URL_PRODUCTS`, `STORAGE_PUBLIC_URL_BANNERS`,
   `SESSION_SECRET`, `ADMIN_SEED_USERNAME`, `ADMIN_SEED_PASSWORD`,
   `CRON_SECRET`.
   - `SESSION_SECRET` and `CRON_SECRET`: generate with
     `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
     — use a **different** value than your local `.env`.
4. Deploy. Every push to the connected branch redeploys automatically.

GitHub remains the source-control home; Netlify is only the live deployment
target — GitHub Pages isn't viable here since it can't run the admin
dashboard, API routes, or DB-backed checkout.

## 4. Order retention (auto-cleanup)

Orders older than 7 days are deleted automatically to keep demo storage
bounded (`src/lib/order-retention.ts`). Two ways to trigger it — pick one:

- **Netlify Scheduled Function (recommended, zero extra setup):**
  `netlify/functions/cleanup-orders.ts` is a Netlify Scheduled Function that
  runs daily on its own once deployed — Netlify reads its `schedule` export
  automatically. Nothing else to configure.
- **External cron / manual trigger:** `POST /api/cron/cleanup-orders` with
  header `Authorization: Bearer <CRON_SECRET>` runs the same cleanup. Use
  this if you're not on Netlify, or want a second, hosting-agnostic trigger
  (e.g. from cron-job.org or a GitHub Actions scheduled workflow).

## Notes

- If the database is unreachable (paused free-tier project, outage, wrong
  provider, etc.), the storefront automatically falls back to the 12 static
  products / 3 static categories bundled in `src/data/`. No action needed.
- Checkout itself is **not** disabled by a database outage. Card validation
  and the deterministic success/decline simulation both run entirely
  in-process, so a customer still completes checkout and sees the normal
  "Payment Successful" page — the order just isn't written anywhere (no
  database to write to). The confirmation page is built from data the
  checkout form stashes in `sessionStorage` for that one case; see
  `src/lib/checkout-actions.ts` and `src/lib/ephemeral-order.ts`. The only
  thing an outage *does* disable is the admin dashboard (which is
  inherently DB-backed) and the admin-configured max-orders cap (which
  can't be enforced if the order count can't be read — it just doesn't
  apply while the database is down).
- Never commit `.env` — only `.env.example` (with placeholder values) is
  tracked.
