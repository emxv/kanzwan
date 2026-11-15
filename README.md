<p align="center">
  <img src="public/logo/kanzwan-logo-dark.png" alt="Kanzwan logo" width="280" />
</p>

<h1 align="right" dir="rtl">كنزوان (Kanzwan)</h1>

<div align="center">

منصة تجارة إلكترونية تجريبية تتكون من صفحة رئيسية ، كتالوج منتجات ، سلة تسوق ، صفحة دفع
ببوابة دفع وهمية ، ولوحة تحكم للإدارة. صُمم هذا المشروع لمساعدة المختبرين على
التطبيق وممارسة مهاراتهم في الاختبار والأتمتة بشكل عملي.

بالإضافة إلى كونه متجرًا تجريبيًا ، تم إنشاء هذا المشروع بشكل أساسي ليكون ساحة تدريب
على أتمتة الاختبارات باستخدام Playwright حيث ستجد تنوّع في مُحدِّدات العناصر
(locators) ، وأنماط تفاعل حقيقية (البحث ، تصفية النتائج ، الإطارات المضمّنة iframes، وShadow DOM) ، وحالات
غير متزامنة (async) لاختبارها ، وكلها متاحة لديك ضمن عملية التسوق وتصفح المنتجات
والإدارة للموقع.

راجع ملف
[PLAYWRIGHT_TESTING_GUIDE.md](docs/PLAYWRIGHT_TESTING_GUIDE.md) للاطلاع على
التفاصيل الكاملة لما يمكن التدرب عليه ، ومكان وجوده ، وأي الأجزاء تعمل دون أي
إعداد مقابل ما يحتاج إلى وضع قاعدة بيانات فعلية (live-DB mode).

يمكنك أيضًا الإطلاع على قسم [Running a live database locally](#running-a-live-database-locally) للإستفادة من المشروع على جهازك الشخصي والوصول للوحة التحكم الرئيسية Admin Dashboard والإدارة الكاملة للمنتجات وطلبات العملاء ومميزات أخرى.

</div>

> [!WARNING]
> ⚠️ تنبيه: أرجو أن تستخدم «كنزوان» فيما يُرضي اللّٰه سبحانه وتعالى ، وانا ابرّأ إلى اللّٰه من كلّ استخدامٍ فيه معصية أو ما يُغضبه.

<div align="center">

A demo e-commerce platform made up of a landing page, product catalog, cart,
checkout with a dummy payment gateway, and an admin dashboard. Built to help
testers apply and practice their testing and automation skills hands-on.

Beyond being a demo storefront, this project is mainly built to be a
practice ground for test automation using Playwright, where you'll find a
variety of element locators, real interaction patterns (search, filters,
drag-and-drop, focus traps, native dialogs, iframes, Shadow DOM), and async
states worth testing, all available to you within the shopping, product
browsing, and admin flows.

See [PLAYWRIGHT_TESTING_GUIDE.md](docs/PLAYWRIGHT_TESTING_GUIDE.md) for the full
breakdown of what to practice, where to find it, and which pieces work
with zero setup vs. which need live-DB mode.

You can also check out the
[Running a live database locally](#running-a-live-database-locally) section
to run the project on your own machine and get access to the full Admin
Dashboard, with complete management of products, customer orders, and
other features.

</div>

## Table of Contents

- [Disclaimer](#disclaimer)
- [Screenshots](docs/SCREENSHOTS.md)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Quick start](#quick-start)
- [Connecting a real database](#connecting-a-real-database)
- [Running a live database locally](#running-a-live-database-locally)
- [Scripts](#scripts)
- [Project structure highlights](#project-structure-highlights)
- [Testing & quality](#testing--quality)
- [License](#license)

## Disclaimer

**No real products, no real payments.** See [Terms & Conditions](src/messages/en.json)
(`terms` key) and [Privacy Policy](src/messages/en.json) (`privacy` key) for
the full disclaimer, shown in-app at `/terms` and `/privacy`.

## Screenshots

A visual tour of the storefront in both desktop and mobile (English and
Arabic/RTL), plus the full admin dashboard. See
[SCREENSHOTS.md](docs/SCREENSHOTS.md).

## Features

**Storefront** (`/en`, `/ar`; full RTL in Arabic, including mirrored icons
and layout)
- Landing page with configurable banners/sections, category grid, and
  featured products (admin-orderable when a database is connected)
- Product listing by category, product detail pages with an image gallery
- Cart (Zustand, client-only; nothing cart-related touches the server until
  checkout) with a 9-item cap
- Currency switcher: EGP / SAR / QAR, converted from a single SAR base rate
  everywhere prices appear, so nothing can drift out of sync
- Checkout: delivery zone/fee resolved from country + city (all 27 Egyptian
  governorates, 24 major Saudi cities, all 8 Qatari municipalities), a
  duplicate order summary above and below the form with live fee
  recalculation as the customer edits delivery or card details, card-type
  detection with an inline Visa/Mastercard icon, auto-formatted card
  number/expiry/CVV inputs, and country↔currency sync with an on-page notice
  when either one updates the other
- Dummy payment gateway: deterministic success/decline simulation with a
  configurable per-network surcharge (Visa 5% / Mastercard 3%), waived for
  Makkah/Madinah/Qatar
- Checkout works identically with or without a live database (see
  "Runs with zero setup" below)

**Admin dashboard** (`/admin`, English-only, LTR, session-gated)
- Product, category, and landing-page (banners/section ordering) CRUD with
  image uploads
- Order list with a max-orders kill switch and automatic 7-day order
  retention (Netlify Scheduled Function or a `CRON_SECRET`-gated API route)
- Currency-rate management (the live SAR→EGP / SAR→QAR rates used
  storefront-wide)
- Single hardcoded admin account (iron-session + bcrypt), 3-strikes lockout

**Runs with zero setup, degrades gracefully with a database**
The storefront ships with 14 hardcoded default products and 3 default
categories, so it's fully browsable, including a complete checkout, with
no database connected at all: a "limited mode" banner shows, and a
completed order isn't recorded anywhere but the customer still sees a normal
"Payment Successful" page. Only the admin dashboard genuinely requires a
live database, since there's no static admin account to fall back to. Every
database-touching call site is wrapped in a timeout + circuit breaker
(`src/lib/with-timeout.ts`) so an unreachable database degrades in
~100-200ms per page instead of hanging.

## Tech stack

- **Next.js** (App Router) + TypeScript + Tailwind CSS
- **Prisma** + PostgreSQL: provider-agnostic, deployed on Supabase, see
  `prisma/schema.prisma`
- **S3-compatible object storage** for product/category images: provider-
  agnostic (Supabase Storage, R2, S3, ...), see `src/lib/object-storage.ts`
- **next-intl** for AR/EN i18n and RTL
- **Zustand** for client-side cart/currency state (nothing cart-related is
  stored server-side)
- **iron-session** + **bcryptjs** for admin auth (single hardcoded admin
  account, 3-strikes lockout)
- **Vitest** for unit tests
- Deployed on **Netlify**; source lives on [GitHub](https://github.com/emxv/kanzwan)

## Quick start

Works immediately with zero setup: the storefront ships with 14 hardcoded
default products and 3 default categories, so there's a populated catalog
without a database:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) (redirects to `/en`; try
`/ar` for the Arabic/RTL layout). Admin dashboard is at `/admin/login`, but
requires a database (see below).

**Trying the payment simulation:** every default product succeeds at
checkout except **Portable USB-C Monitor** and **Magnetic Speed Cube**,
which always decline; the deterministic outcome is set per-product
(`paymentOutcome` in `src/data/default-products.ts`), not based on the card
number entered. **Smart Water Bottle** is the one default product seeded as
out of stock (`quantity: 0`), for testing that state. **Standing Desk
Converter** is seeded low (`quantity: 3`) so the product page's "Only N
left!" low-stock message is discoverable. **Blank Desk
Notepad** always uses a randomized 200–3000ms Add to Cart delay
(`demoFlaky` in the same file) regardless of the site-wide "simulate flaky
network" footer toggle, a stable target for practicing wait strategies. See
[PLAYWRIGHT_TESTING_GUIDE.md](docs/PLAYWRIGHT_TESTING_GUIDE.md) for the full
breakdown of every pattern like this built into the app.

## Connecting a real database

The storefront (browsing, cart, and checkout) works fully without a
database: it falls back to the 12 static products, shows a "limited mode"
banner (fewer products visible), and checkout still completes normally,
it just isn't recorded anywhere. Only the **admin dashboard** (login/CRUD/
order history) genuinely requires a database. To enable it:

1. Copy `.env.example` to `.env` and fill in your Postgres provider's
   connection strings, your S3-compatible storage provider's keys, a
   generated `SESSION_SECRET`, and the admin seed credentials. Any Postgres
   provider and any S3-compatible storage provider work; Supabase covers
   both in one place, which is what DEPLOYMENT.md walks through, but nothing
   in the app is tied to it.
2. `npm run prisma:migrate`
3. `npm run db:seed`

Full walkthrough (Supabase project setup as a worked example, Netlify
deployment, environment variables, order-retention cron): see
[DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Running a live database locally

Want to see the admin dashboard actually logged in and working, not just
the "limited mode" storefront, without signing up for Supabase or
installing Docker? `npm run db:local` starts a real, local Postgres
instance (via [`embedded-postgres`](https://www.npmjs.com/package/embedded-postgres),
an actual Postgres binary, not a mock) with data that persists between runs
in `.local-db/` (gitignored: never committed, never deployed).

In one terminal:

```bash
npm run db:local
```

It prints a `DATABASE_URL` / `DIRECT_URL` pair. Paste both into your `.env`,
then in a second terminal:

```bash
npm run prisma:migrate
npm run db:seed
npm run dev
```

Sign in at `/admin/login` with the `ADMIN_SEED_USERNAME` / `ADMIN_SEED_PASSWORD`
you set in `.env` (`prisma/seed.ts` falls back to `admin` / `ChangeMe123!`
if you leave them unset; fine for a throwaway local database, not for
anything beyond your own machine).

Safe to run over and over, on any OS:

- **Already running in another terminal?** It detects the existing instance
  on the same port and reuses it instead of erroring.
- **Port already used by something unrelated?** It fails with a clear
  message instead of a raw Postgres error, and tells you to retry with
  `LOCAL_DB_PORT=<port> npm run db:local`.
- **Closed the terminal without Ctrl+C?** The next `npm run db:local` still
  starts cleanly: Postgres recovers from an unclean shutdown on its own.
- Data persists across restarts (stop it, start it again anytime, nothing
  is lost); delete `.local-db/` to start over from empty.
- Purely local: nothing here touches Netlify, Supabase, or any deployed
  environment.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run start` | Serve a production build |
| `npm run lint` | Lint the codebase |
| `npm test` | Run unit tests (Vitest) |
| `npm run test:watch` | Run unit tests in watch mode |
| `npm run prisma:migrate` | Run Prisma migrations |
| `npm run db:seed` | Seed the database (admin user, sample data) |
| `npm run db:local` | Start a real, persistent local Postgres, no Docker, no cloud (see [above](#running-a-live-database-locally)) |
| `npm run images:optimize` | Resize/recompress images dropped into `public/products/` |
| `npm run placeholders:generate` | Regenerate the placeholder product/category/hero art |

## Project structure highlights

- `src/app/[locale]/`: storefront, localized (AR/EN)
- `src/app/admin/`: admin dashboard (English-only, session-gated)
- `src/data/`: the static default catalog (14 products, 3 categories)
- `src/lib/`: shared business logic: currency conversion, cart store,
  payment simulation, delivery zones/fees, catalog data access
- `src/messages/`: AR/EN translation strings (kept in lockstep)
- `prisma/schema.prisma`: data model

## Testing & quality

```bash
npm test          # Vitest unit tests
npm run lint       # ESLint
npx tsc --noEmit   # Type check
```

## License

Source-available under a license with acceptable-use restrictions
(no ads, no affiliate/sponsored content, no stock or promotional imagery
of people, no sexual/exploitative content), not a standard OSI-approved
open-source license. See [LICENSE.md](LICENSE.md) for the full terms.
Some product/category images are third-party (Unsplash/AI-generated) and
aren't covered by that license; see
[THIRD_PARTY_ASSETS.md](docs/THIRD_PARTY_ASSETS.md).

---

[Report bugs, share feedback and suggestions](https://github.com/emxv/kanzwan/issues)

Crafted by: [عماد محمد](https://www.linkedin.com/in/emadm1/)
