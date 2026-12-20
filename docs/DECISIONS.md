# Decisions

Every ambiguous point in the brief, resolved once and applied everywhere.
The first block is the brief's §3, verbatim in effect. The second block is
what changed when the stack became Next.js (owner's request) and other
judgement calls made during the build.

## From the brief (§3)

| # | Decision | Why |
|---|---|---|
| 1 | Money is integer rupees; one `formatINR()` (`en-IN`, ₹ prefix) formats everything | Floats drift; one formatter means grouping can never disagree between screens |
| 2 | % coupon discount = `floor(subtotal × pct / 100)`, then capped; card discount % = `round((mrp−price)/mrp×100)` | Deterministic, testable rounding |
| 3 | Coupon minimums and free-delivery both judge the **selling subtotal** (pre-coupon) | A coupon must not knock an order under ₹999 and feel like a penalty |
| 4 | Free delivery iff subtotal **> 999** (else ₹49; empty bag ₹0); nudge = `1000 − subtotal` | At exactly ₹999 you still need ₹1 — the copy says so |
| 5 | Payable = subtotal − coupon + delivery | One formula, one function |
| 6 | "You're saving" = product discount + coupon discount (delivery excluded) | Free delivery isn't a saving you earned at the till |
| 7 | One coupon at a time; a new one replaces the old | Simpler math, honest UI |
| 8 | Coupon auto-revalidates on every bag change; ineligible → removed + toast naming the gap | Totals can never silently disagree |
| 9 | COD only when payable < ₹5,000; losing eligibility deselects it with an explanation | Brief's rule, enforced live |
| 10 | Qty min 1 / max 10 per line | Remove button handles zero |
| 11 | Line identity = productId + variantId; variant change onto an existing line merges (cap 10) | No duplicate rows |
| 12 | Bag clears only on "Continue shopping" from Success; order is a separate snapshot | Refreshing `/success` still shows the receipt |
| 13 | Dates en-IN 12-hour; delivery = +3 days (+2 over ₹999 subtotal) | Brief's format |
| 14 | `/checkout` empty → `/bag`; `/success` no order → `/` | Guards (client-side in Next, see below) |

## Added during the build

| Decision | Why |
|---|---|
| **Next.js App Router replaces Vite + React Router** (the brief's §2 stack, overridden by the owner) | Owner asked for a complete Next.js project; routing, `next/font`, metadata and Vercel deploys come built-in. All domain rules above ported unchanged |
| No `vercel.json` SPA rewrite | App Router owns the URLs natively on Vercel |
| **No API Route Handlers** — payment stays a client-side mock (`mockGateway.pay`) | A fake server endpoint would pretend there's a backend; the brief says mock everything, and client mock keeps failure rules unit-testable |
| Server/Client split: layout + listing shell are Server Components; bag/coupons/checkout/success and anything touching stores/forms are Client Components | Static content ships no JS; interactive state stays where `localStorage` lives |
| Stores use Zustand `persist` with `skipHydration: true`, rehydrated once in `StoreHydration` after mount; badge/totals gate on `useMounted` (`useSyncExternalStore`) | Server HTML and first paint agree — zero hydration mismatches, no flash of wrong counts |
| Route guards are client-side `router.replace` effects | The bag lives in `localStorage`, which a server/middleware cannot see |
| Product imagery is **local SVG poster art** (`ProductArt`), not stock photos | The brief allows generated art when URLs can't be verified; illustrations can never 404, load instantly, and look deliberately ours instead of like a template swap |
| UPI payment label never includes the typed UPI ID ("UPI · Google Pay" or "UPI") | §8 says never persist a typed UPI ID; that wins over the §5 example label. Card labels show network + last 4 only |
| `WEEKEND100` expiry computed as build-time + 2 days at runtime | It is genuinely "expiring soon" whenever the app is opened, not just on demo day |
| Listing filters/search are client state; only `?saved=1` and `?fail=1` are URL-driven | Shareable filter URLs are nice-to-have complexity (extra Suspense boundary); `saved`/`fail` cover the demo + header-link cases |
| ESLint flat config (`eslint .`) instead of `next lint` | Removed/deprecated in current Next; the config still extends `eslint-config-next` |
| `OWNER_NAME = "Kenil Bhandari"` in `src/config.ts`, flagged for the owner to confirm | Footer must not ship a `{Your Name}` literal; one constant to change |

## Explicitly not built (and why)

- Delivery-slot picker, cross-tab sync, URL-synced filters — listed as NICE in the brief;
  cut to protect the MUST gate and the 5-day clock. See THOUGHT_PROCESS.md.
