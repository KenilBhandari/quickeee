# Quickeee — Complete Next.js Plan

> Adapted from `README.md` (the original Vite + React Router build spec).
> **One deliberate deviation:** the stack (§2 of the spec) becomes Next.js, per the owner's request.
> Everything else — screens, pricing rules, coupons, payments, edge cases, a11y, testing, design
> direction — carries over unchanged. All deviations get logged in `docs/DECISIONS.md`.

## 1. What we're building

A five-screen shopping flow for **"Orbital Salvage Co."** — the spec's default concept (§11):
a store selling refurbished space junk and cosmic curios (mission patches, satellite-dish
speakers, flight-suit jackets, meteorite desk weights, star-map prints…). Neo-brutalist poster
energy × mission-control labelling: warm off-white paper, deep ink, signal orange `#FF4A1C`,
an acid-lime secondary accent, thick outlines, hard offset shadows, stamp/serial-number
microcopy, oversized type, monospace prices.

Screens: **Listing `/` → Bag `/bag` → Coupons `/coupons` → Checkout `/checkout` → Success `/success`**

Hard rules that survive the rewrite untouched: no backend, no real payments/card data ever,
money as integer ₹ formatted Indian-style (`₹1,23,456`), totals identical on every screen,
bag/coupon/wishlist survive refresh, 360px→1440px responsive, footer
`Made with ❤️ by {OWNER_NAME}` (single constant in `src/config.ts`, owner fills it in last)
always visible on every screen.

## 2. Stack — Next.js mapping of spec §2

| Concern | Original (Vite) | **Next.js plan** | Why |
|---|---|---|---|
| Framework | Vite + React 18 | **Next.js (App Router) + React, TypeScript strict, `src/` dir** via `create-next-app@latest` | Owner request; real value = file-based routing, `next/font`, `next/image`, per-route metadata, server components |
| Routing | React Router `BrowserRouter` + `vercel.json` SPA rewrite | **App Router: `src/app/{page,bag/page,coupons/page,checkout/page,success/page}.tsx`** | URLs per screen for free; no SPA rewrite needed on Vercel |
| State | Zustand + `persist` | **Zustand + `persist`** (same stores, same logic) | Small, readable, explainable — the Next.js part is only the hydration handling (§5) |
| Styling | Plain CSS tokens + CSS Modules | **Unchanged:** `tokens.css` CSS variables + global CSS (+ CSS Modules where handy) | Full visual originality, no utility-class look |
| Motion | CSS transitions/animations only | **Unchanged**, gated behind `prefers-reduced-motion` | No heavy deps |
| Fonts | Google Fonts | **`next/font/google`**: Bricolage Grotesque (display) + JetBrains Mono (prices/labels) | Self-hosted, zero layout shift, CSS-package variables |
| Images | `<img>` + `onError` fallback | **`next/image`** with `remotePatterns` (verified Unsplash/Pexels) + designed fallback tile | Optimization + no CLS; fallback needs a small client wrapper |
| Mock data load | Client `setTimeout` fetch | **Async Server Component** awaiting a mock delay, wrapped in `<Suspense>` | `loading.tsx`/skeleton becomes idiomatic Next instead of hand-rolled |
| Tests | Vitest + RTL | **Vitest + RTL + jsdom** (unchanged; `@vitejs/plugin-react` only for the test transform) | Pricing/coupon/payment logic is framework-free, tests port 1:1 |
| Lint/format | ESLint + Prettier | **ESLint flat config + `eslint-config-next`**, Prettier | `next lint` is deprecated in recent Next — plain `eslint .` |
| Icons | Hand-written inline SVGs | **Unchanged** | Avoids the stock-icon-pack look |
| Deploy | Vercel/Netlify + rewrites | **Vercel, zero config** (nav/list `vercel.json` away) | Next's home turf |

Still banned: UI kits (MUI/Chakra/shadcn/Bootstrap), Redux, Tailwind/CSS frameworks, real
backend, payments SDKs, **and fake API Route Handlers** — see the decision in §5.

Scripts in `package.json`: `dev` (`next dev`), `build` (`next build`), `start`, `typecheck`
(`tsc --noEmit`), `lint` (`eslint .`), `test` (`vitest run`).

## 3. Architecture — the Server/Client boundary (the one Next-specific idea to master)

```text
SERVER (no hooks, no localStorage — renders/sends HTML)
  app/layout.tsx ........ metadata, fonts, <Header/> <Footer/> <Toast/> shell, skip-link
  app/page.tsx .......... async: mock-loads products → passes serialisable props to ListingClient
  app/loading.tsx ....... skeleton while the listing "fetches"
  app/error.tsx ......... error boundary (incl. the ?fail=1 demo) with Retry via reset()
  app/not-found.tsx ..... custom 404 in brand voice
        │
        ▼  props / children
CLIENT ('use client' — stores, interactivity, live totals)
  components/layout/Header.tsx ..... live bag-count badge (Zustand subscription)
  components/providers/StoreHydration.tsx  rehydrates persisted stores on mount (see §5)
  pages-as-client-components ....... BagClient, CouponsClient, CheckoutClient, SuccessClient
  ListingClient .................... sort/filter/search/wishlist + variant sheet (in-client state)
```

Rule of thumb the owner must be able to say out loud: **static content and layout are Server
Components; anything touching Zustand, `localStorage`, forms, or timers is a Client Component.**
`src/lib/*` (pricing, coupons, payment validation) stays pure TS with no React and no Next
imports — that's what keeps every unit test from the spec valid unmodified.

## 4. Project structure

```text
quickeee-next/
├─ AGENTS.md                 # copy of today's README.md spec (preserve it before overwriting README)
├─ README.md                 # final deliverable README (spec §16) — written in Phase 11
├─ NEXTJS_PLAN.md            # this file
├─ docs/  DECISIONS.md · THOUGHT_PROCESS.md · WALKTHROUGH.md · QA.md · screenshots/
├─ next.config.ts            # images.remotePatterns, reactStrictMode
├─ vitest.config.ts          # jsdom + alias @/ → src/
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx          # root layout: fonts, metadata, Header/Footer/Toast, skip-link
│  │  ├─ page.tsx            # Listing (Server) + Suspense skeleton + ?fail=1 → error boundary
│  │  ├─ loading.tsx  error.tsx  not-found.tsx  globals.css
│  │  ├─ bag/page.tsx  coupons/page.tsx  checkout/page.tsx  success/page.tsx   (thin wrappers → client)
│  │  └─ favicon.ico / icon.svg
│  ├─ config.ts              # OWNER_NAME, STORE_NAME, thresholds (999 / 49 / 5000 / 10)
│  ├─ styles/                # tokens.css, reset.css, global.css, motion.css (spec §11)
│  ├─ data/                  # products.ts (≥16), coupons.ts (exact 7), banks.ts (≥20)
│  ├─ types/                 # Product, Variant, BagLine, Coupon, Order, Totals…
│  ├─ lib/                   # money.ts, pricing.ts, coupons.ts, dates.ts, storage.ts,
│  │                         # payment/{upi,card,mockGateway}.ts  — pure TS, fully unit-tested
│  ├─ store/                 # bagStore, wishlistStore, checkoutStore, orderStore (Zustand persist)
│  ├─ hooks/                 # useTotals, useToast, useFocusTrap, useMounted…
│  ├─ components/
│  │  ├─ layout/             # Header, Footer, Toast
│  │  ├─ ui/                 # Button, Stepper, Sheet (focus trap), Skeleton, EmptyState, Field, Chip…
│  │  └─ domain/             # ProductCard, VariantSheet, BagLineRow, PriceBreakdown, CouponCard, OrderSummary
│  └─ views/                 # ListingClient, BagClient, CouponsClient, CheckoutClient, SuccessClient
└─ tests/ (or co-located *.test.ts(x))
```

URL state for listing filters (`?category=…&sort=…` via `useSearchParams` + `<Suspense>`) is a
Phase-9 nice-to-have, not a MUST — local client state first, keep the build explainable.

## 5. State, persistence, hydration — the only genuinely tricky Next.js part

- **Same four Zustand stores, same persisted shape** (`quickeee:v1`): bag lines
  (`{productId, variantId, qty}` ids only — never prices), applied coupon code, wishlist,
  selected address, last-used payment *type* only, last placed order (snapshot).
- **Never persisted:** card number/CVV/expiry/name, typed UPI ID, form errors, processing flags.
- **Hydration strategy:** stores created with `persist(…, { skipHydration: true })`; a tiny
  client `StoreHydration` component mounted in `layout.tsx` calls `rehydrate()` in `useEffect`
  on mount. Header badge / totals render a stable placeholder until mounted (`useMounted` hook)
  so server HTML and first client paint never disagree — no hydration warnings, no flash of
  wrong counts. This is *the* review-question answer for "why Next.js didn't fight the cart".
- **Sanitise on hydrate** (unchanged from spec §8): drop lines with dead product/variant ids,
  clamp qty 1–10, drop unknown/expired coupon with a notice, `try/catch` around `JSON.parse`
  so corrupt storage resets gracefully instead of crashing.
- **Payment stays a client-side mock** (`mockGateway.pay()`): no Route Handler, no fake backend.
  Simpler, keeps the failure rules (`fail@upi`, card `4000 0000 0000 0002`) unit-testable, and
  honest — the README states plainly that no server is involved.
- **Route guards are client-side** (the bag lives in `localStorage`, invisible to the server):
  a `useEffect` + `router.replace()` in checkout/success wrappers —
  empty bag on `/checkout` → `/bag`; no stored order on `/success` → `/`.

## 6. Domain core (`src/lib`) — ported verbatim from spec §3/§5/§6

- `formatINR(n)` — the *only* money formatter, `Intl.NumberFormat('en-IN')`, integer rupees.
- `computeTotals(lines, coupon, now)` — the single source of truth; invariant
  `totalMRP − productDiscount − couponDiscount + deliveryFee === amountPayable` test-verified.
  Free delivery when `sellingSubtotal > 999` (else ₹49, empty bag ₹0, nudge `1000 − subtotal`);
  coupon min-order & delivery checks use the pre-coupon selling subtotal.
- Coupons (exact 7 from spec): `FLAT200`, `SAVE15` (15% ≤ ₹300), `MEGA500`, `FIRST10`,
  `BIGBAG25`, `WEEKEND100` (expires soon), `OLDIE50` (already expired). `evaluateCoupon` /
  `bestCoupon` / `validateManualCode` with the spec's exact human error strings.
- Payment: UPI regex, card network detection (Visa / MC `51–55`+`2221–2720` / RuPay
  `60,65,81,82,508`) + Luhn + `MM/YY` formatting, COD only when `amountPayable < 5000`,
  mock gateway with double-submit guard.
- Seed data: ≥16 products, ≥4 categories, ≈₹199–₹18,000, 10–70% discounts, ≥2 variants each,
  ≥1 out-of-stock variant, 2–3 *verified* images per product.

## 7. Screen-by-screen (MUST first, NICE only after the Phase-8 gate)

| Screen | Route | Next.js shape | MUST highlights (from spec §7) |
|---|---|---|---|
| Listing | `/` | Server page → `ListingClient` | Card (img, brand, name, price, `<del>` MRP, % OFF); sort (price ↑↓, discount, featured); category chips + price range + result count + clear-all; variant **sheet** (mobile) / popover-modal (desktop) with OOS disabled; badge bump + toast; skeleton loading; empty state; `?fail=1` error+retry (`error.tsx`) |
| Bag | `/bag` | Client | Lines (variant-change sheet, stepper 1–10, remove), full price breakdown, free-delivery progress bar, coupon row → `/coupons`, empty state (custom SVG), sticky CTA `Proceed to checkout · ₹X` |
| Coupons | `/coupons` | Client | Available/Unavailable with reasons, flat+percent correct, one-at-a-time, apply → back to `/bag` + toast, manual entry (trim/uppercase, inline `role="alert"` errors that clear on typing) |
| Checkout | `/checkout` | Client, calmer tone | Saved address + add-new form (10-digit phone 6–9…, 6-digit pincode); desktop side summary / mobile sticky expandable bar; UPI (app tiles GPay/PhonePe/Paytm + ID), Card (grouped, network logo, errors after blur), Net banking (6 tiles + searchable ≥20 list), COD rule; Pay disabled until valid; 2–3 s processing, form inert, double-tap blocked by ref; failure copy "You haven't been charged." + Retry |
| Success | `/success` | Client, reads `orderStore` snapshot | SVG checkmark draw (reduced-motion safe), order id `QK-…`, masked payment label, `en-IN` date, items + estimated delivery (+3d, or +2d over ₹999), snapshot breakdown matches checkout, **Continue shopping clears bag+coupon** |

NICE list (spec §7/§14 Phase 9, in priority order): skeleton polish → undo-after-remove →
"You're saving ₹X" banner → Best-offer badge → copy-code → expandable terms → wishlist
(move-to + Saved filter) → debounced search w/ highlight → image hover/swipe → saved masked
cards → delivery-slot picker → remember last method → printable/shareable receipt → URL-synced
filters. Each is its own commit; none before the MUST gate passes.

## 8. Cross-cutting

- **Layout every screen:** skip-link → `<header>` (logo, live bag badge `aria-label="Bag, 3 items"`)
  → `<main>` (single `<h1>`) → `<footer>` sticky-bottom *without* covering sticky bars
  (page bottom-padding = footer + summary-bar heights).
- **Metadata:** per-route `export const metadata` (title per screen) + `themeColor`, OG basics.
- **A11y (spec §12):** labels/`aria-describedby`/`aria-invalid`, focus-trap + Esc + focus-restore
  on sheets, ≥44px targets, `:focus-visible` rings, live regions for badge/coupon/qty/payment,
  contrast ≥4.5:1, full keyboard path listing→success, `prefers-reduced-motion`, axe via
  `vitest-axe` in tests. Checkout copy stays plain; listing copy carries the brand voice.
- **Design tokens first** (`tokens.css`): colour/space(4px)/radius/border/shadow/z/duration
  variables, fluid `clamp()` type scale. Checkout reuses tokens at lower decoration contrast —
  intentional, explained in `THOUGHT_PROCESS.md`.

## 9. Testing (spec §13, unchanged — plus two Next-specific additions)

Unit: `formatINR` (incl. `₹1,23,456`), `computeTotals` (999-vs-1000 boundary, caps, flat>subtotal,
seeded property loop on the invariant), `evaluateCoupon`/`bestCoupon`/`validateManualCode`,
card (network ranges, Luhn, expiry), UPI, gateway (failure rules + double-call guard), stores
(merge/clamp/auto-remove-coupon-on-shrink, corrupt-storage hydrate).
Integration (RTL): sort/filter/empty states, add-via-sheet updates badge, bag stepper/remove,
full happy path to success with matching payable, `fail@upi` → retry, Pay disabled-until-valid.
**New for Next:** hydration test (persisted bag renders same count after rehydrate, zero React
hydration warnings) and metadata smoke test. Manual QA at 360/390/768/1024/1440 + 200% zoom →
`docs/QA.md`.

## 10. Build phases (spec §14, Next-flavoured — gate after every phase)

`typecheck && lint && test && build` green before each commit (`next build` included — it
type-checks and prerenders, so it's the real gate).

- **P0 Scaffold** — `create-next-app`, tokens, `config.ts`, root layout shell (Header/Footer/
  skip-link), 5 placeholder routes, loading/error/not-found, Vitest, ESLint/Prettier, `.gitignore`.
- **P1 Domain core** — types, data, `lib/*` + all unit tests. *(no UI)*
- **P2 Stores** — 4 Zustand stores + persist/hydration provider + sanitisation + tests, `useTotals`.
- **P3 Listing** — server page + Suspense skeleton, grid/cards/sort/filter, variant sheet, badge.
- **P4 Bag** — lines/stepper/variant-change, breakdown, free-delivery bar, empty state, sticky CTA.
- **P5 Coupons** — available/unavailable, reasons, manual entry, apply→bag+toast.
- **P6 Checkout** — address, summary panel/bar, 4 payment methods, processing/failure/retry.
- **P7 Success** — animation, snapshot, clear-on-continue, client route guards.
- **P8 GATE** — walk the §9 edge-case matrix + §12 a11y checklist; axe zero serious/critical.
- **P9 NICE items** — one commit each, priority order in §7.
- **P10 Polish** — cross-screen consistency, motion/copy pass, Lighthouse ≥90 (mobile, listing).
- **P11 Docs & ship** — README, `THOUGHT_PROCESS`, `DECISIONS`, `WALKTHROUGH` (+ likely-review-Q&A),
  Playwright screenshots (5 screens × 390/1440) into `docs/screenshots/`, Vercel deploy.

Git: conventional commits, small/atomic, no giant commits, target 40+.
**First action in P0:** copy today's `README.md` → `AGENTS.md` (the spec), then author the new
deliverable `README.md` at the end. Init the repo immediately — folder is not a git repo yet.

## 11. Definition of Done (spec §18, Next deltas only)

Everything in spec §18, plus: `next build` prerenders all 5 routes cleanly; zero hydration
mismatch warnings in console; grep finds no card data stored/logged and no stray
`toFixed`/`toLocaleString` money formatting outside `formatINR`; no `vercel.json` rewrites.

## 12. Manual steps for the owner (agent cannot do these)

1. Fill `OWNER_NAME` in `src/config.ts` (footer: `Made with ❤️ by <Name>`).
2. Create the public GitHub repo; push; eyeball the commit history.
3. Deploy to Vercel; paste live URL into README.
4. Record the 1–2 min screen recording (listing→bag→coupon→checkout→success + one failure/retry).
5. Verify screenshots; skim `docs/WALKTHROUGH.md` to own every line in the review call.
6. Submit within 5 days: repo + live link + video + screenshots + write-up.

**Trade-off, stated honestly:** Next.js is heavier than the spec's Vite setup and this app has
no SEO/server-data story, so SSR buys little beyond fonts/images/metadata. We accept that cost
for the owner's request; the Server/Client split in §3 keeps it from buying us hydration pain.
