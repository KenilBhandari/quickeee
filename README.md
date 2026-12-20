# Orbital Salvage Co. — Quickeee's five-screen shopping flow

Refurbished space junk and cosmic curios, sold through a five-screen flow
(Listing → Bag → Coupons → Checkout → Success) built end-to-end in
**Next.js + TypeScript** — no backend, mock data and mock payments only.

![Listing](docs/screenshots/listing-desktop.png)
![Bag](docs/screenshots/bag-desktop.png)
![Checkout](docs/screenshots/checkout-desktop.png)

- **Live demo:** _TODO(owner): paste the Vercel URL after deploying_
- **Video walkthrough:** _TODO(owner): paste the 1–2 min screen recording link_
- Screenshots: [`docs/screenshots/`](docs/screenshots/) (all five screens, mobile + desktop)
- Owner name lives in one constant: `src/config.ts → OWNER_NAME` (footer: `Made with ❤️ by Kenil Bhandari` — confirm/change it there).

## Features

**MUST-haves (all done)**

- Listing: 18 products with poster art, `<del>` MRP + % OFF stamps, sort
  (price ↑↓, discount, featured), category + price-band filters with
  active-filter readout and Clear all, result count, variant sheet
  (out-of-stock disabled + labelled), skeleton loading, empty state,
  `?fail=1` error + retry.
- Bag: variant change (merging), steppers 1–10, remove, full breakdown,
  free-delivery progress (`Add ₹X more…` / "You've unlocked free
  delivery"), coupon row, empty state with custom illustration, sticky
  mobile CTA.
- Coupons: all 7 brief coupons, Available/Unavailable with exact reasons,
  flat + percent-with-cap computed live, one at a time, manual entry with
  human errors, apply → bag with `{CODE} applied — you saved ₹X` toast.
- Checkout: saved/new addresses with validation, desktop side summary +
  mobile sticky bar (expandable), UPI (app tiles or ID), Card (network
  detection Visa/MC/RuPay, Luhn, errors after blur), Net banking
  (6 quick picks + searchable full list), COD under ₹5,000 only, Pay
  disabled until valid, processing state with double-submit guard,
  `fail@upi` / `4000 0000 0000 0002` decline path with retry.
- Success: animated stamp-check, order ID, masked payment label, snapshot
  breakdown matching checkout, delivery estimate, "Continue shopping"
  clears bag + coupon, print/share receipt.
- Always-visible footer, totals identical on every screen, Indian ₹ format
  everywhere, bag/coupon/wishlist/address/order survive refresh, corrupt
  storage resets gracefully.

**NICE-haves (done)**

Skeleton loaders · debounced search with match highlighting · wishlist
(heart, header count, Saved-only filter) · hover frame-cycling artwork ·
undo-after-remove (6s) · move-to-wishlist · "You're saving ₹X" banner ·
computed Best-offer badge · copy-code · expandable terms · saved masked
cards (CVV re-entry) · remember last payment kind · printable/shareable
receipt · printable keyboard flow (tablist arrows, focus-to-first-error).

Cut deliberately: delivery-slot picker, cross-tab sync, URL-synced
filters — see `docs/THOUGHT_PROCESS.md`.

## Tech stack & why

| Concern | Choice | Why |
|---|---|---|
| Framework | **Next.js (App Router) + React + TypeScript strict** | Owner-requested; server/client split, `next/font`, metadata, conventional `loading/error/not-found` boundaries |
| Routing | File-based: `/`, `/bag`, `/coupons`, `/checkout`, `/success` | Real URLs per screen, zero rewrite config |
| State | **Zustand + persist**, hydration-safe (`skipHydration` + rehydrate-on-mount) | Tiny, readable, survives refresh; the Next.js hydration dance is documented in `docs/WALKTHROUGH.md` |
| Styling | Plain CSS: design tokens in `src/styles/tokens.css` + global stylesheet | Full visual originality (no UI kit, no utility classes), tokens keep checkout calmer than the shelves |
| Fonts/icons/images | `next/font` (Bricolage Grotesque + JetBrains Mono); hand-written SVG icons; local SVG product posters | Instant loads, no icon-pack look, images that can never break |
| Tests | Vitest + React Testing Library + jsdom (67 tests) | The pricing/coupon/payment rules are pure functions — every brief edge case is a test |
| Lint/format | ESLint flat config (`eslint-config-next`) + Prettier | Current Next convention (`next lint` is deprecated) |
| Deploy | Vercel (zero config) | Next's home turf |

Deliberately **no** backend, API routes, payments SDK, UI kit, Redux, or CSS framework.

## Setup

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck  # tsc --noEmit
npm run lint       # eslint .
npm test           # vitest run (67 tests)
npm run build      # production build — all routes prerender (home is dynamic: mock fetch)
```

Try the failure demo: open `http://localhost:3000/?fail=1` for the error state.

## How pricing & coupons work

One pure function — [`src/lib/pricing.ts`](src/lib/pricing.ts) —
`computeTotals(lines, coupon, catalogue, now)`:

- **Selling subtotal** = Σ(price × qty). Coupon minimums *and* the
  free-delivery check judge this pre-coupon value, so a coupon can never
  knock you under ₹999.
- **Free delivery** iff subtotal > 999 (₹49 otherwise; empty bag ₹0).
  Nudge = `1000 − subtotal` ("Add ₹1 more" at exactly ₹999).
- **Percent coupon** = `floor(subtotal × pct / 100)`, capped at
  `maxDiscount`. **Flat** = `min(value, subtotal)` — payable never negative.
- **Amount payable** = subtotal − coupon + delivery. **You're saving** =
  product discount + coupon discount.
- Coupon engine ([`src/lib/coupons.ts`](src/lib/coupons.ts)):
  `evaluateCoupon` returns the exact discount or a human reason;
  `bestCoupon` picks the highest *actual* saving; `validateManualCode`
  trims/uppercases and returns brief-exact error copy.
- The bag store re-validates the applied coupon on **every** mutation —
  drop below the minimum and it's removed with a toast naming the gap.

## Magic values for reviewers

| What | Value | Expected result |
|---|---|---|
| Passing card | `4111 1111 1111 1111`, any future expiry, any 3-digit CVV | Payment succeeds |
| Declining card | `4000 0000 0000 0002` | "Your bank declined… You haven't been charged." + Retry |
| Declining UPI | `fail@upi` | Same decline banner; bag intact; fix the ID and retry |
| Working UPI | `name@okaxis` (or tap Google Pay/PhonePe/Paytm) | Succeeds |
| Coupons | `SAVE15` (best at ₹2,000), `FLAT200`, `MEGA500`, `FIRST10`, `BIGBAG25`, `WEEKEND100` (expiring soon), `OLDIE50` (expired) | Exact savings/reasons on the Coupons screen |

No real card data exists anywhere in this app: card fields live in form
state only, CVV is cleared after every attempt, and nothing sensitive is
persisted or logged.

## Accessibility notes

Skip-link, landmarks, one `<h1>` per screen, labelled inputs with
`aria-describedby` errors and `aria-invalid`, icon buttons labelled,
focus-visible rings, focus-trapped sheets (Esc + focus restore), ≥44px
targets, live regions for badge/coupon/quantity/payment outcomes,
colour never alone (out-of-stock says so in words), full keyboard path
listing→success, `prefers-reduced-motion` respected. See `docs/QA.md`.

## Project structure

```
src/
  app/            routes, layout, loading/error/not-found boundaries
  views/          ListingClient, BagClient, CouponsClient, CheckoutClient, SuccessClient
  components/     layout (Header/Footer/Toasts), ui (Sheet, Stepper, Field, icons), domain (cards, breakdown, art)
  store/          bag / wishlist / checkout / order / toast (Zustand + persist)
  lib/            money, pricing, coupons, dates, storage, payment/* (pure, tested)
  data/           products (18), coupons (7), banks (32)
  types/  hooks/  styles/tokens.css  config.ts
docs/             DECISIONS · THOUGHT_PROCESS · WALKTHROUGH · QA · screenshots
```

`lib/` has no React; components never compute money; the bag stores ids
only. Start at `docs/WALKTHROUGH.md` for the file-by-file tour.

## Known limitations

- Mock catalogue/payment only — no real stock, prices, or charges.
- `WEEKEND100` expiry is computed from when the app loads (+2 days) so it
  is always "expiring soon" on demo day.
- Listing is dynamic-rendered (mock server delay drives the skeleton);
  with a real API it would become cached `fetch`.
- Screenshots/video/live URL are owner steps (see submission checklist).
