# Walkthrough — explain every file in the review call

Written for the owner: what each part does, the key functions, and the
"why" in plain English. Read this top to bottom once and you can defend
the whole codebase.

## The shape of the app (30 seconds)

Next.js App Router. The layout (header, footer, toasts) wraps five routes:
`/` listing, `/bag`, `/coupons`, `/checkout`, `/success`. Static shell is
rendered on the server; anything interactive — cart, coupons, forms,
payments — is a client component reading from Zustand stores. All money
math lives in one pure function, `computeTotals()`, that every screen
calls, which is why totals can never disagree between screens.

## `src/lib/` — pure TypeScript, no React, fully unit-tested

- **`money.ts`** — `formatINR(n)` (the only money formatter in the app;
  `Intl.NumberFormat('en-IN')` gives ₹1,23,456 grouping) and
  `discountPercent(price, mrp)` for the "% OFF" stamps.
- **`pricing.ts`** — `computeTotals(lines, coupon, catalogue?, now?)`, the
  single source of truth. Selling subtotal = Σ price×qty. Free delivery
  only when subtotal **> 999** (empty bag ₹0). Percent coupons:
  `floor(subtotal × pct/100)` then cap. Flat: `min(value, subtotal)`.
  Invariant (tested): `MRP − productDiscount − couponDiscount + delivery = payable`.
- **`coupons.ts`** — `evaluateCoupon()` returns either the exact discount
  or a human reason ("Add ₹240 more to unlock", "Expired on 15 Jan 2026",
  "Empty bag"), judged against the **pre-coupon** subtotal and the current
  time. `bestCoupon()` picks the highest *actual* saving (ties → lower
  minimum). `validateManualCode()` trims/uppercases/strips spaces, then
  returns the brief's exact error strings.
- **`dates.ts`** — en-IN rendering ("20 Dec 2026, 4:32 pm"), estimated
  delivery (+2 days over ₹999 subtotal, else +3, shown as "Wed, 23 Dec"),
  expiry helpers, and `makeOrderId()` → `QK-20261220-XXXX`.
- **`storage.ts`** — hydration cleanup. `sanitiseBagLines()` drops lines
  whose product/variant no longer exists and clamps quantities to 1–10;
  `sanitiseCouponCode()` drops a dead coupon with a reason for a toast.
  Corrupt/non-array data → empty bag, never a crash.
- **`payment/upi.ts`** — the brief's regex; deliberately accepts
  `fail@upi` (the *gateway* declines it, like a real bank).
- **`payment/card.ts`** — `detectNetwork` (Visa `4…`; Mastercard `51–55`
  and `2221–2720`; RuPay `60/65/81/82/508`), `formatCardNumber` (fours),
  `luhnValid`, `formatExpiry` + expiry rules (current month still valid),
  CVV/name checks. Nothing here persists or logs.
- **`payment/mockGateway.ts`** — fake async `pay()`: declines `fail@upi`
  and card `4000 0000 0000 0002`, succeeds everything else, COD never
  fails. The caller owns the double-submit guard.

## `src/store/` — Zustand, persisted, hydration-safe

- **`bagStore.ts`** — the important one. State: `lines` (ids only!),
  `couponCode`, and a memory-only `lastRemoved` undo buffer. Every mutation
  goes through an internal `commit()` that re-validates the coupon against
  the new subtotal — shrink below the minimum and the coupon is removed
  with a toast ("FLAT200 removed — add ₹499 more to use it"). Variant
  changes merge into an existing line (cap 10). Persistence is
  `partialize`d to lines + coupon, with a custom storage adapter that
  pre-validates JSON so corrupt `localStorage` becomes "start empty"
  instead of a thrown parse.
- **`wishlistStore.ts`**, **`checkoutStore.ts`** (addresses + selected +
  last payment *type/app/bank* only — never numbers), **`orderStore.ts`**
  (the frozen order snapshot for `/success`), **`toastStore.ts`**
  (transient messages, auto-dismiss ~4.6s).
- All stores use `skipHydration: true`. `StoreHydration` (mounted in the
  root layout) calls `rehydrate()` once on the client after mount, then
  `sanitisePersisted()`. Until mounted, UI that shows counts/totals renders
  a neutral placeholder via `useMounted()` (`useSyncExternalStore`) — so
  server HTML and first paint never disagree.

## `src/hooks/`

- **`useTotals()`** — subscribes to bag lines + coupon, runs
  `computeTotals()`. The *only* way components read money.
- **`useMounted()`** — see above.

## `src/app/` — routes (Server Components unless noted)

- **`layout.tsx`** — fonts (`next/font`: Bricolage Grotesque + JetBrains
  Mono), metadata + viewport theme colour, skip-link, shell with
  `<Header/>`, `<main>`, the always-visible footer (`Made with ❤️ by …`
  from `src/config.ts`), `ToastViewport`, `StoreHydration`.
- **`page.tsx`** (listing) — async Server Component: awaits the mock
  catalogue delay (this is what lets `loading.tsx` show the skeleton),
  throws on `?fail=1` (lands in `error.tsx`), passes `?saved=1` through.
  `searchParams` is a Promise in Next 16 — it's awaited.
- **`loading.tsx`** — skeleton cards matching the real card layout (no shift).
- **`error.tsx`** — client boundary: "Something broke in cargo… nothing was
  charged", Retry (`reset()`) + way home.
- **`bag/coupons/checkout/success/page.tsx`** — thin wrappers importing the
  client views + per-route metadata titles.
- **`not-found.tsx`**, **`icon.svg`** — custom 404 and favicon.

## `src/views/` — the five screens (Client Components)

- **`ListingClient`** — hero, ticker, search (debounced 200ms, match
  highlighting in cards), sort (featured/price↑↓/discount), category +
  price-band filters, saved-only toggle, result count, empty state with
  clear-filters, and the variant sheet wiring (add → toast + badge bump).
- **`BagClient`** — lines with variant-change sheet, steppers (1–10),
  remove with a 6-second Undo banner (visible even when the bag empties),
  free-delivery progress bar, applied-coupon row with Remove,
  `PriceBreakdown`, sticky mobile CTA above the fixed footer, and the
  custom empty-crate illustration.
- **`CouponsClient`** — live Available/Unavailable split sorted by real
  saving, computed "Best offer" badge, manual entry (errors clear on
  typing, `role="alert"`), apply → toast with exact saving → `/bag`.
- **`CheckoutClient`** — the big one. Address radio list + validated
  add-new form (phone 6–9…, 6-digit pincode). Four payment tabs
  (UPI apps *or* ID; saved/new card with network badge + Luhn, errors only
  after blur; popular banks + searchable list; COD with the <₹5,000 rule
  enforced live). Pay button (desktop summary *and* mobile sticky bar)
  shows the exact payable and stays disabled until valid. Submit is
  guarded by a **ref** (not just `disabled`) so double-taps call the
  gateway once; the form fieldset disables + `aria-busy` while processing
  (~2.4s). Failure keeps everything except CVV, says "You haven't been
  charged", offers Retry / Choose another method. Success freezes a
  snapshot order and routes to `/success`. Route guard: empty bag →
  `/bag`.
- **`SuccessClient`** — animated SVG stamp-check (stroke draw, disabled
  under reduced motion), order id/amount/masked payment label/date,
  snapshot items + breakdown, delivery estimate, focus moves to the
  heading (`role="status"`), Print (print stylesheet) + Share/copy
  receipt, and **Continue shopping clears the bag + coupon** — the only
  place that happens. No stored order → redirect `/`.

## Components worth naming

- **`ProductArt`** — per-product SVG poster system (motif + palette, three
  frames: main/zoom/duotone). Local art instead of stock photos: nothing
  can 404, and it looks like *this* store, not a template.
- **`VariantSheet` / `Sheet`** — focus-trapped dialog: focus in on open,
  Tab cycles, Esc closes, focus returns to the trigger; out-of-stock
  variants disabled **and** labelled.
- **`PriceBreakdown`** — the one breakdown renderer (bag, checkout,
  success snapshot). It never computes; it formats a `Totals` it is given.
- **`CouponCard`** — ticket with exact saving or exact reason, copy-code
  (clipboard with fallback), native `<details>` terms.
- **`Header`** — live bag badge with bump animation, `aria-label="Bag, N items"`.
- Hand-drawn **`icons.tsx`** — no icon pack.

## Likely review questions, short answers

- **Why integers for money?** Floats accumulate error (0.1 + 0.2 problems);
  integer rupees + `Math.floor` on percents make every total exact and
  reproducible in tests.
- **Why does the coupon check use the pre-coupon subtotal?** So a coupon
  can't push you under ₹999 and trigger a delivery fee as a "reward".
- **Why does the bag store ids only?** One source of truth for prices (the
  catalogue). The order snapshot copies prices at pay time so receipts
  never change. Storing prices in the bag would let them drift.
- **How do you prevent double-submit?** A `submittingRef` boolean checked
  before anything else, *plus* `disabled`/`aria-busy`/fieldset-disable
  during processing. One of the tests double-clicks Pay and asserts the
  gateway was called once.
- **What happens on corrupted localStorage?** The storage adapter
  pre-validates JSON (corrupt → start empty); on hydrate, lines are
  sanitised (unknown ids dropped, qty clamped) and a dead coupon is
  removed with a toast. Tested.
- **Why Next.js here — isn't this just a SPA?** The owner asked for Next.js.
  The split is the point: layout/listing shell server-rendered with
  `loading.tsx`/`error.tsx` conventions and per-route metadata, while
  cart/checkout stay client-side where `localStorage` lives. No API routes
  were added because there's deliberately no backend.
- **How do totals stay identical everywhere?** Every screen reads
  `useTotals()` → the one `computeTotals()`; success reads the snapshot
  taken at pay time. The happy-path test asserts bag → pay button →
  receipt all show ₹2,199.
- **Where's the card data?** Nowhere beyond form state in the checkout
  component. It is never persisted, logged, or included in the order —
  only `Visa •••• 4242`-style labels are. CVV is cleared after every
  attempt. (Grep the repo for `localStorage` calls to verify.)
- **Why local SVG art instead of photos?** The brief bans broken images
  and template looks. Illustrations can't 404, are instant, and the
  shared orbit-ring system makes 18 products feel like one store.
