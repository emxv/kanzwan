# Playwright Testing Guide

Kanzwan is a working e-commerce demo *and* a deliberate practice ground for
Playwright test automation. Every pattern below lives inside the real
shopping/admin journey — there's no separate "demo" page to hunt for. This
guide documents what's here, where to find it, what Playwright concept it's
meant to exercise, and which selectors to reach for.

Entries are grouped under two headings:

- **Works with zero setup** — `npm install && npm run dev`, nothing else.
- **Requires live-DB mode** — the admin dashboard has no static fallback
  (unlike the storefront), so anything under `/admin` needs a real Postgres
  first. Run `npm run db:local` (see the [README](../README.md#running-a-live-database-locally)
  for the no-Docker, no-cloud-account local setup), then
  `npm run prisma:migrate && npm run db:seed`, sign in at `/admin/login`.

## Index

- [Works with zero setup (static frontend)](#works-with-zero-setup-static-frontend)
  - [Locators](#locators)
  - [Actions](#actions)
  - [Assertion-worthy states](#assertion-worthy-states)
  - [API testing](#api-testing)
  - [Controlled flakiness (optional — off by default)](#controlled-flakiness-optional--off-by-default)
- [Requires live-DB mode (Postgres + admin dashboard)](#requires-live-db-mode-postgres--admin-dashboard)

---

## Works with zero setup (static frontend)

### Locators

**`data-testid`, deliberately on some elements and not others** — a curated
subset, so you have to reach for the right tool for each element rather than
defaulting to `data-testid` everywhere:

| Selector | Where | Notes |
| --- | --- | --- |
| `[data-testid="product-card"]` | Every product card | **Repeated** across a grid on purpose — scope with `.filter()` (by text) or `.nth()` |
| `[data-testid="add-to-cart-button"]` | `AddToCartButton` | Same button slot whether it reads "Add to Cart" or "Remove from Cart"; also repeated across grids |
| `[data-testid="cart-item"]` / `[data-testid="cart-item-remove"]` | `/cart` | One row per cart line |
| `[data-testid="cart-badge"]` | Header cart link | |
| `[data-testid="checkout-submit"]` | `/checkout` "Place Order" button | |
| `[data-testid="toast"]` | Toast/snackbar (see below) | |
| `[data-testid="rating-widget"]` | Product detail page | Light-DOM host of the Shadow DOM rating widget — see below |
| `[data-testid="flaky-mode-toggle"]` | Footer checkbox | |

**Everything else is deliberately *not* tagged** — nav links, footer links,
the theme toggle, the language switcher, Dropdown options — these are real
practice for `getByRole`/`getByText` instead:

- **`getByRole` + accessible name only**: `getByRole("button", { name: /switch to (dark|light) mode/i })`
  (theme toggle, has `aria-pressed`), `getByRole("link", { name: "About Us" })`
  (nav — plain semantic `<a>`/`<Link>`, no testid), `getByRole("button", { name: /go to cart/i })`
  (the floating cart button — accessible name includes the live item count).
- **`getByText` only**: footer links (`getByRole("link", { name: "GitHub" })`
  also works since it's a real link, but the About/Contact page bodies and
  every empty-state message are plain text with no other hook).
- **Repeated/ambiguous, needs scoping**: a category grid has multiple
  `[data-testid="add-to-cart-button"]` elements that *all* say "Add to Cart"
  — you must scope to a specific `[data-testid="product-card"]` (by its text)
  first, or use `.nth(n)`, to click the right one.
- **CSS/XPath-only, no semantic hook** — inside the Shadow DOM rating
  widget's shadow root, the 5 individual star `<span>` icons have no
  `role`/accessible name/testid at all (only the aggregate host element
  carries `aria-label`, e.g. "4.3 out of 5 stars (128 reviews)"). Finding
  the 4th star specifically needs `page.locator("kanzwan-rating").locator(".star").nth(3)`
  — a genuine "locator priority" lesson: reach for the aggregate accessible
  name first, and only fall back to CSS child-position when there's truly
  nothing else, exactly like the real widget forces you to here.

**iframe** — `/checkout`'s "Terms and Conditions" / "Privacy Policy" links
open an in-page modal with the content in a same-origin `<iframe>` instead
of navigating away (so an in-progress checkout form isn't lost — the same
reason real checkout flows do this). Use `page.frameLocator("iframe")` to
reach content inside; the iframe's `title` attribute matches the visible
link text.
- **Where**: `src/components/storefront/checkout-form.tsx` (trigger buttons)
  + `src/components/info-modal.tsx` (the modal/iframe itself).

**Shadow DOM** — the star-rating widget on every product detail page
(`/product/[id]`) is a real native custom element (`<kanzwan-rating>`,
`attachShadow({mode: "open"})`) — the realistic pattern of an embedded
third-party review widget, isolated from the host page's styles. Playwright
pierces *open* shadow roots automatically with normal CSS locators, so
`page.locator("kanzwan-rating").locator(".star.filled")` works with no
special ceremony (no `frameLocator`-style API needed — that's iframes only).
- **Where**: `src/components/storefront/rating-widget.tsx`, used from
  `src/app/[locale]/product/[id]/page.tsx`.

### Actions

**Keyboard-only paths**
- `Dropdown` (currency/quantity/country/city pickers everywhere): Arrow
  keys to move, Enter/Space to select, Escape to close, outside-click to
  close. `src/components/storefront/dropdown.tsx`.
- The header search box is a full ARIA combobox: type to open results,
  Arrow keys to move through them, Enter to go to the highlighted product,
  Escape to close. `src/components/storefront/search-box.tsx`.
- **Focus trap in modals**: both `ConfirmDialog` (remove-from-cart, admin
  delete) and `CartOnboardingPopup` now really trap Tab/Shift+Tab inside
  themselves and restore focus to whatever triggered them on close — verify
  by tabbing forward from the last focusable element and confirming focus
  wraps to the first, rather than escaping to the page behind.
  `src/lib/use-focus-trap.ts`.
- Every form submits on Enter from a text field (native HTML behavior,
  nothing custom needed) — try it on `/checkout`.

**Hover-triggered UI** — the header's "Categories" link opens a flyout
listing every category on `onMouseEnter`, and *also* on keyboard focus (so
it's not mouse-only) — `page.getByRole("link", { name: "Categories" }).hover()`
then `page.getByRole("menuitem", { name: "..." })`.
`src/components/storefront/categories-flyout.tsx`.

**Native browser dialog** — `/checkout` arms a real `beforeunload` warning
once you've touched any field (blurred it at least once), which is the one
dialog type browsers force to stay native (can't be reskinned — contrast
with the app's own `ConfirmDialog`, used deliberately everywhere else for
delete/remove confirmations). Fill a field, blur it, then trigger a
navigation away/reload and handle it with `page.on("dialog", dialog => ...)`
(Playwright's Dialog API explicitly supports `type() === "beforeunload"`).
`src/components/storefront/checkout-form.tsx`.

**Checkboxes / radio group** — the category product grid
(`/category/[id]`) has an "In stock only" checkbox and a 3-option "Sort by"
radio group (Featured / Price ↑ / Price ↓). `src/components/storefront/product-grid.tsx`.

**Autocomplete/typeahead** — the header search box filters the static
catalog client-side as you type (debounced, see the loading state below).
Selecting a result or pressing Enter on the highlighted one navigates
straight to that product. Try a query with no matches for the empty state.
`src/components/storefront/search-box.tsx`.

**Load more / pagination** — `/category/[id]` shows 4 products at a time;
"Load More" reveals the next batch after a short simulated delay. Page size
is deliberately small so the button is actually exercised even against this
demo's small catalog. `src/components/storefront/product-grid.tsx`.

### Assertion-worthy states

**Loading skeletons with a real delay** — the search box shows a
`Skeleton` placeholder for ~300ms before results appear; "Load More" shows
skeleton cards for ~500ms before the next batch renders. Both are real
`setTimeout`s, not instant — assert with an auto-retrying locator
(`await expect(page.getByRole("option").first()).toBeVisible()`), not a
fixed wait. `src/components/storefront/skeleton.tsx`.

**Dynamic counters** — the header cart badge (pre-existing) updates the
moment an item is added/removed; product detail pages now also show
"Only {n} left!" when a product's stock is low (≤ 5) — **Standing Desk
Converter** is seeded at `quantity: 3` specifically so this is always
discoverable (same reasoning as Smart Water Bottle's `quantity: 0` for the
out-of-stock state). `src/app/[locale]/product/[id]/page.tsx`.

**Deterministic payment outcomes** — every default product succeeds at
checkout except **Portable USB-C Monitor** and **Magnetic Speed Cube**,
which always decline; the outcome is a fixed `paymentOutcome` per product
(`src/data/default-products.ts`), not based on the card number entered —
stable, repeatable targets for testing the decline path without relying on
the card-number simulation rules.

**Toast/snackbar, auto-dismissing** — adding or removing a cart item shows
a toast (`[data-testid="toast"]`, `role="status"`) that auto-dismisses
after 3s, or dismisses immediately on click. `src/lib/toast-store.ts` +
`src/components/toast.tsx`.

**Client-side *and* simulated server-side validation** (pre-existing,
worth knowing about) — checkout's contact/card fields validate live as you
type/blur (`src/lib/contact-validation.ts`, `src/lib/payment.ts`) *and* are
re-validated authoritatively server-side on submit
(`src/lib/checkout-actions.ts`) — tamper with client state (e.g. via
`page.evaluate`) and submit to see the server-side error path specifically.

**Empty states** — pre-existing: empty cart, empty checkout, a category
with no products. New: a category filtered down to zero matches
("No products match your filters" — distinct from the true empty-category
message) and a search with no matches ("No products found").

**Present in the DOM but visually hidden** — a real "Skip to main content"
link is the very first element in `<body>`, `sr-only` until it receives
keyboard focus (`focus:not-sr-only`). Press Tab once on page load: it
becomes visible, and Enter jumps focus to `#main-content`. Compare
`toBeInTheDocument()`-equivalent existence vs. `toBeVisible()` here — it's
in the DOM the whole time, visible only sometimes.
`src/app/[locale]/layout.tsx`. (Also pre-existing: the floating cart
button and scroll-to-top button use `opacity-0`/`pointer-events-none`
rather than unmounting when inactive — same lesson, different mechanism.)

### API testing

Alongside the storefront pages, Kanzwan exposes a small **plain JSON API** at
`/api/products` and `/api/categories` — a real HTTP surface for
request-level testing with Playwright's [`request` fixture](https://playwright.dev/docs/api-testing)
(or `APIRequestContext`), separate from anything you'd assert through `page`.
It reads from the same static/DB-merged catalog as the storefront
(`src/lib/catalog.ts`) — no separate data source, no separate live-DB
requirement, and no locale prefix (catalog items already carry both
`nameAr`/`nameEn` fields, so one response serves both languages).

**Deliberately not used by the storefront pages themselves.** The
product/category pages call the same `src/lib/catalog.ts` functions
directly rather than fetching their own `/api/...` routes — routing a
page's own render through its own Route Handler would add a second network
hop for no functional benefit (both paths end up calling the same
`catalog.ts` code), and on a serverless host — this app deploys to Netlify
— that's a second function invocation per page view, not just added
latency. So loading `/product/[id]` in a browser and calling
`/api/products/[id]` are two independent ways to reach the same catalog
data, not the same request observed twice.

> Worth knowing if you inspected a page's Network tab and found something
> that *looked* API-shaped but wasn't fully readable: Next.js's App Router
> also streams an internal React Server Components ("RSC") payload for
> client-side navigations and hydration. That's a framework transport
> format, not a public API — don't build tests against it. `/api/products`
> and `/api/categories` below are the actual, stable, documented JSON
> surface for this app.

| Endpoint | Query params | Success | Errors |
| --- | --- | --- | --- |
| `GET /api/products` | `category` (id), `inStock=true`, `sort=default\|price_asc\|price_desc` | `200` `{ products, count, dbUnavailable }` | `400` `{ error }` on an unrecognized `sort` value |
| `GET /api/products/:id` | — | `200` `{ product }` (includes `rating`/`reviewCount`, the same values shown by the product page's rating widget) | `404` `{ error }` for an unknown id |
| `GET /api/categories` | — | `200` `{ categories, count, dbUnavailable }` | — |
| `GET /api/categories/:id` | — | `200` `{ category }` | `404` `{ error }` for an unknown id |

Things worth writing assertions for:
- **Status codes**: `200` on a match, `404` on an unknown id (note: an
  *unknown `category` filter value* on `/api/products` is not an error —
  it's a valid query that legitimately matches zero products, so it still
  returns `200` with an empty `products` array; only the id-path routes
  404).
- **Response shape**: every product/category object matches
  `CatalogProduct`/`CatalogCategory` (`src/lib/catalog-types.ts`) —
  bilingual name/description fields, numeric prices, `stockStatus`,
  `isStatic`.
- **`count` vs. array length**: `count` always equals `products.length` /
  `categories.length` — a cheap, always-checkable consistency assertion.
- **Filtering/sorting behavior**: `?inStock=true` excludes every
  out-of-stock item (try it against **Smart Water Bottle**, the standing
  out-of-stock product); `?sort=price_asc`/`price_desc` actually reorders
  by `priceAfterSar ?? priceBeforeSar`; `?category=<id>` matches
  `/api/products` results against `/category/[id]`'s rendered product list.
- **`dbUnavailable`**: `true` in the normal zero-setup state (the DB read
  failed/wasn't attempted successfully, so the response falls back to the
  static catalog only); flips to `false` once a live database is connected
  and merged in. Same "limited mode" signal the storefront banner shows,
  now as a machine-readable boolean instead of a visual banner.
- **`Content-Type: application/json`** on every response, including error
  responses.
- **Combining API and UI checks**: seed state or verify results via the API
  (fast, no rendering) while still driving the actual purchase flow through
  `page` — e.g. `GET /api/products/default-notepad` to confirm
  `demoFlaky: true` before exercising its Add to Cart button through the UI.

**Where**: `src/app/api/products/route.ts`, `src/app/api/products/[id]/route.ts`,
`src/app/api/categories/route.ts`, `src/app/api/categories/[id]/route.ts`.

### Controlled flakiness (optional — off by default)

Two independent, deliberately isolated pieces so learners can practice
robust waiting instead of `page.waitForTimeout()`:

1. **Site-wide toggle**: a "Demo: simulate flaky network" checkbox in the
   footer (`[data-testid="flaky-mode-toggle"]`), unchecked by default and
   persisted to `localStorage` only (never affects other visitors, never
   affects your own demo screenshots unless you turn it on). When on, it
   replaces this app's existing fixed artificial delays — Add to Cart/Remove
   (400ms), search debounce (300ms), Load More (500ms) — with a random
   200–3000ms delay instead. `src/lib/demo-delay.ts`.
2. **One standing flaky product, no toggle needed**: **Blank Desk Notepad**
   (`default-notepad`) always uses the randomized 200–3000ms delay on Add to
   Cart, regardless of the toggle above — a stable, repeatable target,
   documented the same way this catalog already documents its
   always-declines-payment and always-out-of-stock products (see
   "Deterministic payment outcomes" above and the README's "Trying the
   payment simulation" section). `src/data/default-products.ts`
   (`demoFlaky: true`).

---

## Requires live-DB mode (Postgres + admin dashboard)

Everything in this section lives under `/admin`, which has **no static
fallback at all** — signing in already requires a live database, so nothing
here can be faked with static data. See the
[README](../README.md#running-a-live-database-locally) for `npm run db:local`.

**File upload** (pre-existing, worth knowing about) — product images
(multi-file), category banner image, and landing-page promotional banner
image all use real `<input type="file">` with client-side fast validation
and server-side magic-byte re-validation. All three now carry
`[data-testid="image-upload-input"]`.
- **Where**: `src/components/admin/product-form.tsx`,
  `category-form.tsx`, `banner-form.tsx`.

**Drag-and-drop** — `/admin/landing`'s category/product/banner pickers
now use real native HTML5 drag-and-drop (`draggable`, `dragstart`/
`dragover`/`drop` — no library) to reorder the *checked* items; the
resulting position is written into the same hidden form fields the old
number-input version used, so the server action needed zero changes. Rows
are `[data-testid="draggable-order-item"]`. Use Playwright's
`dragTo()` or manual `dispatchEvent` drag simulation here.
- **Where**: `src/components/admin/draggable-order-list.tsx`, used from
  `src/app/admin/(dashboard)/landing/page.tsx`.

**Checkboxes / multi-select** (pre-existing) — the landing-page item
pickers' "include this item" checkboxes, and the "Visible on homepage"
checkbox per section.

**Native `<select>`** (pre-existing) — unlike the storefront's fully custom
`Dropdown`, admin forms use plain native `<select>` for stock status,
payment outcome, and category (`product-form.tsx`'s `SelectField`) — useful
contrast: `getByRole("combobox")` + `selectOption()` here vs. the storefront's
listbox pattern above.

**Toasts on save** — saving Settings or Currency Rates now also shows a
toast (in addition to the existing inline success text), using the same
shared `Toast` component as the storefront.
- **Where**: `src/components/admin/settings-form.tsx`,
  `currency-rates-form.tsx`.

**Client + server validation, native confirm-replacement dialogs**
(pre-existing) — every admin write re-validates server-side
(`requireAdminSession()` re-checked independently per action, not just at
the layout level); destructive actions (delete product/category/banner) use
the same shared `ConfirmDialog` as the storefront's remove-from-cart flow,
now with the real focus trap described above too.
