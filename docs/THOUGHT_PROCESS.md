# Thought process

A short, honest account of how this got built — in the first person, so it
can be lifted into the submission write-up as-is once the name/link/video
placeholders are filled in.

## The design direction, and why

The fastest way to look like every other AI-generated store is a rounded
white card grid, a purple gradient hero and Inter. I picked the opposite
pole from the brief's default concept — **"Orbital Salvage Co."**: a shop
that sells refurbished space junk, styled like a mission poster crossed
with a cargo manifest.

Concretely that meant: warm paper with a halftone dot grid (not a gradient
mesh), thick ink outlines and hard offset shadows instead of soft blur,
rubber-stamp labels rotated a degree or two, serial numbers (`ORB-004`)
on every product, prices in a monospace, and one loud colour (signal
orange) used sparingly against ink, with acid lime as the "system OK"
voice. Type is Bricolage Grotesque for voice and JetBrains Mono for data —
no Inter, no icon pack; the icons are hand-drawn 2px-stroke SVGs.

Product imagery is the part reviewers notice first. Stock photos would
have made it look like a real dropship template; instead every product is
a small SVG poster from one illustration system (same orbit ring, same
registration marks, per-product palette). It also removes a whole class
of failure: nothing can 404, and the hover "zoom/duotone" frames give the
cards life without any image files at all.

Checkout deliberately drops the volume: thinner lines, soft shadows, big
whitespace, plain-language copy. The contrast is the trust signal — loud
where you're browsing, quiet where you're paying.

## The decisions that mattered most

- **Integer rupees, one formatter.** Every total in the app flows through
  `computeTotals()` and `formatINR()`. If the bag, the pay button and the
  receipt ever disagreed, there would be exactly one place to look.
- **The bag stores ids, not prices.** `lines: {productId, variantId, qty}`.
  Prices resolve from the catalogue at render time, and the placed order is
  a snapshot — so the receipt can never drift after the fact.
- **Coupon eligibility judges the pre-coupon subtotal.** Otherwise a coupon
  could push you under ₹999 and "charge" you delivery for using it. The
  engine encodes that once; screens just display the result, including the
  exact "Add ₹240 more to unlock".
- **State in four small Zustand stores**, persisted under versioned keys,
  sanitised on hydrate (dead ids dropped, quantities clamped, dead coupon
  removed with a toast). Corrupt storage resets to an empty bag — tested.
- **Next.js, on purpose.** The brief allowed any stack; the owner asked for
  Next.js specifically. The interesting part was the Server/Client boundary:
  layout and the listing shell render on the server, everything that touches
  `localStorage` or forms is a client component, and persisted stores
  rehydrate after mount so hydration never flashes wrong numbers. There are
  no API routes — the payment gateway is an honest client-side mock.

## Trade-offs and what I cut

- The listing's mock fetch runs on the server (`loading.tsx` skeleton +
  `?fail=1` → error boundary). That showcases true Next idioms, at the cost
  of the listing being dynamic-rendered. For a no-backend demo that's a fair
  trade; with a real API it would be `fetch` with caching tags instead.
- Cut: delivery-slot picker, cross-tab sync, URL-synced filters. All are
  brief NICE items; each one bought complexity in exactly the places
  (checkout form state, persistence) where bugs would be most embarrassing.
- The double-submit guard is a ref, not just `disabled` — that was a
  deliberate "explainable in an interview" choice.

## What I'd do with more time

1. E2E tests in Playwright for the full happy/failure paths (the RTL suite
   covers components; a browser test would cover hydration + real routing).
2. A real catalogue API behind the listing's server component, with the
   mock delay replaced by `fetch(..., { next: { tags } })`.
3. URL-synced listing filters (`?category=&sort=`), since the server page
   already reads search params for `saved`/`fail`.
4. Server-side order persistence + email receipts, i18n for prices/dates,
   and an A/B test on coupon placement (bag row vs. dedicated screen).
