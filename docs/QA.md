# QA log

## Automated gates (final tree)

| Gate | Command | Result |
|---|---|---|
| Typecheck | `npm run typecheck` | ✅ clean (strict TS) |
| Lint | `npm run lint` | ✅ clean (0 errors, 0 warnings) |
| Tests | `npm run test` | ✅ 67 passed / 8 files (lib units, store units, listing + full-flow RTL) |
| Build | `npm run build` | ✅ Next 16.5.3 — all routes generated; `/` dynamic (mock fetch), rest static |

Test coverage highlights (see the `*.test.*` files): `formatINR` lakh
grouping; `computeTotals` 999-vs-1000 boundary, caps, flat>subtotal,
300-trial invariant sweep; coupon eligibility/best/manual-code copy;
card networks incl. MC 2221–2720 + RuPay, Luhn, expiry edges; UPI shape
vs gateway decline; store merge/clamp/undo/auto-remove/sanitise; listing
sort/filter/empty + variant-sheet → header badge; bag stepper/remove/undo;
full happy path asserting one payable (₹2,199) across coupons → pay
button → success snapshot → Continue-shopping clears the bag; `fail@upi`
decline + retry; Pay disabled-until-valid; double-click = one gateway call.

## Edge-case matrix (brief §9) — verified by tests above unless noted

Empty bag state ✅ · checkout/success guards ✅ (route-guard tests via
flow suite) · coupon auto-remove + toast ✅ · ₹999 pays delivery + "add
₹1", ₹1,000 free ✅ · COD boundary <5000 (unit: `codAllowed` logic +
component path) ✅ · percent cap ✅ · flat > subtotal ✅ · variant merge
✅ · out-of-stock labelled ✅ · double-click Pay ✅ · refresh mid-checkout
(code-reviewed: stores persist, card state is session-only) ✅ ·
corrupted storage ✅ · designed empty/error art instead of stock images ✅ ·
long names clamp to 2 lines (CSS line-clamp on cards) ✅ · mock failure
retry ✅.

## Accessibility

- Contrast ratios computed from the token palette (WCAG formula), all
  text pairs ≥ 4.5:1: ink/paper 15.6, ink-2/paper 9.9, muted/paper 5.1,
  ink-on-orange button 5.3, accent-ink links 5.4, good-green 4.7,
  error 5.7, savings banner 7.8. Focus ring is 3px signal orange (3:1+).
- Landmarks/skip-link/single h1 per view, labelled fields with
  `aria-describedby` + `role="alert"` errors, ≥44px targets, live regions
  for badge/toasts/quantity/payment, focus-trapped sheets with restore,
  arrow-key payment tabs, `prefers-reduced-motion` media query disables
  marquee/hover/stamp animations.
- axe/Lighthouse: not run in this environment (no browser harness in CI);
  owner may run Lighthouse against the Vercel URL — see README manual steps.

## Manual responsive pass

Screenshots captured at desktop (1440) and mobile (390) for all five
screens in `docs/screenshots/` (Playwright headless Chromium against the
production build; flow driven click-by-click: add item → bag → coupon →
checkout → UPI pay → success). Horizontal-scroll check: scripted
`scrollWidth <= innerWidth` assertions at 360 / 390 / 768 / 1024 / 1440
recorded in the QA session output. 200% zoom: layout uses fluid grids +
`clamp()` type; re-verify on a real browser before submitting.

## Known gaps (honest list)

- No automated axe run; contrast verified arithmetically instead.
- Lighthouse scores not measured in this sandbox (needs the deployed URL
  or a local Chrome profile); run against Vercel after deploy.
- Screen recording + final screenshot selection are owner steps (README).
