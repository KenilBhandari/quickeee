# AGENTS.md — Build Spec for the Quickeee Shopping Flow

> You are a coding agent building a **five-screen shopping flow** (Listing → Bag → Coupons → Checkout → Success) for a software-engineering-intern assignment. The human owner will be graded on this and must be able to explain every line. Build it **correct first, beautiful second, extras last**.
>
> **Scoring weights:** UI & visual craft 30% · Functionality & edge cases 25% · Code quality 20% · Thought process/README/Git history 15% · Responsiveness & a11y 10%.
> A smaller, polished, correct build beats a big, broken one. **Finish every MUST HAVE before any NICE TO HAVE.**

---

## 0. How you must work

1. **Read this entire file before writing any code.** Then plan, then build in the phases of §14.
2. **Work phase by phase.** At the end of each phase run `npm run typecheck && npm run lint && npm run test && npm run build`. All must pass before you commit and move on.
3. **Commit after every meaningful unit of work** (see §15). The reviewer reads the Git history. Never make one giant commit.
4. **No backend. No real payments. No real card data stored, logged, or persisted. Ever.**
5. **Do not ask the user questions you can answer with a sensible decision.** Make the decision, record it in `docs/DECISIONS.md` with a one-line reason.
6. **Keep the code explainable.** Prefer plain, small, well-named functions over clever abstractions. Add a short comment on every non-obvious rule (pricing, coupon eligibility, rounding, card detection). No dead code, no unused deps, no `any`, no `// TODO` left behind.
7. **Never fabricate** that something works. If you cannot verify (e.g. video recording, deployment), list it under "Manual steps for the owner" in the final report (§17).
8. If something in this spec is ambiguous, follow the **Decisions Already Made** in §3.

---

## 1. Hard requirements (summary of the brief)

- 5 screens: **Product listing → Bag → Coupons → Checkout & payment → Success**.
- Platform: **responsive web, working from 360px to 1440px**.
- Stack: my choice (see §2). **Backend: none. Mock everything.**
- Money in **Indian format everywhere**: `₹1,299`, `₹12,499`, `₹1,23,456` (lakh grouping).
- **Footer on every screen, always visible:** `Made with ❤️ by {OWNER_NAME}`. The owner is a human candidate, so include it. Put the name in one constant (`src/config.ts → OWNER_NAME`) and ask the owner to fill it in at the end. Do not leave the literal `{Your Name}` in the shipped build; if the name is unknown, use the constant's placeholder and flag it in the final report.
- Accessible basics: labels, visible focus, ≥44px tap targets, sufficient contrast.
- Totals must be **identical on every screen** at all times.
- Bag, coupon, wishlist survive **refresh / restart**.
- Must feel **original and bold**, not a template, not a generic AI dashboard (see §11).

---

## 2. Tech stack (fixed — do not deviate)

| Concern | Choice | Why |
|---|---|---|
| Build | **Vite + React 18 + TypeScript (strict)** | Fast, simple to explain, easy deploy |
| Routing | **React Router v6** (`BrowserRouter`) + `vercel.json` SPA rewrite | Real URLs per screen |
| State | **Zustand** with `persist` middleware | Small, readable, persistence built in |
| Styling | **Plain CSS with design tokens (CSS variables) + CSS Modules** | Full visual originality, no utility-class look |
| Motion | **CSS animations / transitions only**; respect `prefers-reduced-motion` | No heavy deps |
| Tests | **Vitest + React Testing Library** | Pricing/coupon/payment logic must be unit-tested |
| Lint/format | **ESLint + Prettier** | Consistent code |
| Icons | Hand-written inline SVG components (small set) | Avoids the stock-icon-pack look |
| Fonts | Self-host or Google Fonts, 2 families max (see §11) | |
| Deploy | **Vercel** (or Netlify) | Required live link |

Do **not** add: a UI kit (MUI, Chakra, shadcn, Bootstrap), Redux, a CSS framework, a real backend, or any payments SDK.

Scripts required in `package.json`: `dev`, `build`, `preview`, `typecheck`, `lint`, `test`.

---

## 3. Decisions already made (ambiguities resolved)

Apply these exactly and document them in `docs/DECISIONS.md`.

1. **Currency unit:** store all money as **integer rupees**. Never use floats for money. Display via one function `formatINR(n)` using `Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 })` → prefixed with `₹`.
2. **Rounding:** percentage coupon discount = `Math.floor(subtotal * pct / 100)`, then capped. Discount % on cards = `Math.round((mrp - price) / mrp * 100)`.
3. **"Selling subtotal"** = Σ(price × qty). Both **coupon minimum-order checks** and **free-delivery check** use this value (the after-product-discount, **before-coupon** amount). Reason: a coupon must not be able to knock the order back under the free-delivery threshold and make the totals feel unfair.
4. **Free delivery:** if `sellingSubtotal > 999` → ₹0, else ₹49. Strictly greater than 999. Empty bag → delivery ₹0 (nothing to deliver). Show `Add ₹X more for free delivery` where `X = 1000 - sellingSubtotal` (i.e. the amount needed to be strictly above ₹999).
5. **Amount payable** = `sellingSubtotal − couponDiscount + deliveryFee`.
6. **You're saving** = `(totalMRP − sellingSubtotal) + couponDiscount`. (Free delivery is **not** counted as savings.)
7. **One coupon at a time.** Applying a new one replaces the old one.
8. **Coupon auto-revalidation:** whenever the bag changes (qty, remove, variant), re-check the applied coupon. If it is no longer eligible, **remove it automatically and show a clear toast/notice** ("SAVE200 removed — add ₹X more to use it").
9. **COD** is available only when `amountPayable < 5000`. If the bag changes so COD becomes invalid while selected, deselect it and explain why.
10. **Max quantity per line:** 10. **Min:** 1 (use the remove button to go to 0).
11. **Bag line identity:** `productId + variantId`. Changing a variant to one already in the bag **merges** the quantities (capped at 10).
12. **The bag is cleared only when the user presses "Continue shopping" on the success screen** (per brief). The placed order is stored separately so a refresh on `/success` still shows it.
13. **Dates:** show in `en-IN` locale, 12-hour time, e.g. `20 Dec 2026, 4:32 pm`. Estimated delivery = today + 3 days (or + 2 for orders > ₹999), formatted as `Wed, 23 Dec`.
14. **Route guards:** `/checkout` with an empty bag → redirect to `/bag`. `/success` with no stored order → redirect to `/`.

---

## 4. Project structure

```
quickeee-store/
├─ AGENTS.md                  # this file
├─ README.md                  # final deliverable README (see §16)
├─ docs/
│  ├─ DECISIONS.md            # every decision + one-line reason
│  ├─ THOUGHT_PROCESS.md      # design direction, trade-offs, what I'd improve (§16)
│  ├─ WALKTHROUGH.md          # file-by-file explanation so the owner can explain every line
│  └─ screenshots/            # 5 screens × mobile + desktop
├─ vercel.json
├─ src/
│  ├─ main.tsx
│  ├─ App.tsx                 # routes + layout + route guards
│  ├─ config.ts               # OWNER_NAME, STORE_NAME, thresholds (999, 49, 5000, 10)
│  ├─ styles/                 # tokens.css, reset.css, global.css, motion.css
│  ├─ data/
│  │  ├─ products.ts          # ≥ 16 products (typed)
│  │  ├─ coupons.ts           # ≥ 7 coupons (typed)
│  │  └─ banks.ts             # popular + full bank list
│  ├─ types/                  # Product, Variant, BagLine, Coupon, Order, PaymentMethod…
│  ├─ lib/
│  │  ├─ money.ts             # formatINR
│  │  ├─ pricing.ts           # computeTotals(bag, coupon) — the ONE source of truth
│  │  ├─ coupons.ts           # evaluateCoupon, bestCoupon, validateManualCode
│  │  ├─ payment/
│  │  │  ├─ upi.ts            # validateUpiId
│  │  │  ├─ card.ts           # detectNetwork, formatCardNumber, luhn, validateExpiry…
│  │  │  └─ mockGateway.ts    # fake async pay() with success/failure rules
│  │  ├─ dates.ts
│  │  └─ storage.ts           # versioned persistence helpers + migration
│  ├─ store/
│  │  ├─ bagStore.ts          # lines, coupon, undo buffer
│  │  ├─ wishlistStore.ts
│  │  ├─ checkoutStore.ts     # address, last-used payment method (NO card data)
│  │  └─ orderStore.ts        # last placed order
│  ├─ hooks/                  # useTotals, useToast, useFocusTrap, useMediaQuery…
│  ├─ components/
│  │  ├─ layout/              # Header, Footer, Shell, Toast
│  │  ├─ ui/                  # Button, IconButton, Stepper, Sheet, Skeleton, EmptyState, Field, Chip…
│  │  └─ domain/              # ProductCard, VariantSheet, BagLine, PriceBreakdown, CouponCard, OrderSummary…
│  └─ pages/
│     ├─ ListingPage/
│     ├─ BagPage/
│     ├─ CouponsPage/
│     ├─ CheckoutPage/
│     └─ SuccessPage/
└─ tests/ (or co-located *.test.ts)
```

**Separation rule:** `lib/` is pure TypeScript with **no React**. Components never compute money; they call `computeTotals`. Data files contain no logic. Pages compose components; they do not contain business rules.

---

## 5. Data models

```ts
type Variant = { id: string; label: string; inStock: boolean; swatch?: string };

type Product = {
  id: string;
  brand: string;
  name: string;
  category: string;
  price: number;        // selling price, integer ₹
  mrp: number;          // always >= price
  images: string[];     // 2–3 per product (enables hover/swipe)
  variantType: 'Size' | 'Colour' | 'Flavour' | 'Edition' | string;
  variants: Variant[];  // ≥ 2 per product; at least one product has an out-of-stock variant
  rating?: number;
  tags?: string[];
};

type BagLine = { productId: string; variantId: string; qty: number }; // store ids only, never copies of price

type Coupon = {
  code: string;
  title: string;
  description: string;
  type: 'flat' | 'percent';
  value: number;          // ₹ for flat, % for percent
  maxDiscount?: number;   // percent only
  minOrder: number;
  expiresAt: string;      // ISO date
  terms: string[];
};

type Order = {
  id: string; placedAt: string; lines: SnapshotLine[]; totals: Totals;
  coupon?: string; paymentLabel: string; // e.g. "UPI · name@okaxis", "Visa •••• 4242", "Cash on delivery"
  address: Address; estimatedDelivery: string;
};
```

**Critical:** the bag stores only `{productId, variantId, qty}`. Prices are looked up from `products.ts` at render time so there is one source of truth. The `Order` stores a **snapshot** so it never changes later.

### Seed data requirements

- **≥ 16 products** across **≥ 4 categories**, with a range of prices (≈ ₹199 to ≈ ₹18,000) so that: some baskets are under ₹999, some over, some push toward ₹5,000+ (to exercise COD rule).
- Each product has realistic brand, name, price, MRP with discount between 10–70%.
- At least 3 products where `mrp === price`-ish low discount, and at least 2 with ≥ 60% discount to make sorting meaningful.
- At least one **out-of-stock variant** (disabled in the picker with a clear label).
- Images: use **verified** Unsplash/Pexels URLs (fetch each URL during development and confirm HTTP 200). Add `loading="lazy"`, explicit `width/height` or aspect-ratio box to prevent layout shift, and an `onError` fallback to a designed placeholder. If you cannot verify URLs, generate on-brand local SVG art instead. Never ship broken images.
- Coupons — **exactly these (≥ 7)**, all with code, title, description, minOrder, expiry, terms:

| Code | Type | Rule | Min order | Expiry |
|---|---|---|---|---|
| `FLAT200` | flat | ₹200 off | ₹1,499 | far future |
| `SAVE15` | percent | 15% off, up to ₹300 | ₹999 | far future |
| `MEGA500` | flat | ₹500 off | ₹3,999 | far future |
| `FIRST10` | percent | 10% off, up to ₹150 | ₹499 | far future |
| `BIGBAG25` | percent | 25% off, up to ₹1,000 | ₹6,000 | far future |
| `WEEKEND100` | flat | ₹100 off | ₹799 | expires within ~2 days of build (to demo "expiring soon") |
| `OLDIE50` | flat | ₹50 off | ₹299 | **already expired** (to demo "Expired" unavailable reason) |

"Far future" = a date in 2027. Evaluate expiry against the **current time** at runtime.

---

## 6. The pricing engine (`lib/pricing.ts`) — most important file

One pure function, fully unit-tested:

```ts
computeTotals(lines: BagLine[], coupon: Coupon | null, now = new Date()): {
  itemCount: number;          // Σ qty
  totalMRP: number;           // Σ mrp × qty
  sellingSubtotal: number;    // Σ price × qty
  productDiscount: number;    // totalMRP − sellingSubtotal
  couponDiscount: number;     // 0 if no/ineligible coupon
  deliveryFee: number;        // 0 | 49 per §3
  amountPayable: number;
  totalSavings: number;       // productDiscount + couponDiscount
  freeDeliveryGap: number;    // 0 if already free, else 1000 − sellingSubtotal
}
```

Rules:
- Ineligible/expired coupon → `couponDiscount = 0` (the store separately removes it with a notice).
- Flat discount: `min(value, sellingSubtotal)`.
- Percent: `min(floor(sellingSubtotal × value / 100), maxDiscount ?? Infinity)`.
- `amountPayable` can never be negative.
- **Invariant tested:** `totalMRP − productDiscount − couponDiscount + deliveryFee === amountPayable`.

Every screen that shows numbers reads from `useTotals()` (a hook wrapping `computeTotals` on store state). The header badge, bag, coupons screen, checkout summary, pay button, and success page must all agree. Add a test that renders each summary component with the same store and asserts identical payable text.

### Coupon engine (`lib/coupons.ts`)

- `evaluateCoupon(coupon, sellingSubtotal, now)` → `{ eligible: true, discount } | { eligible: false, reason }`.
  Reasons: `Expired on 12 Dec 2026` · `Add ₹240 more to unlock` (use `minOrder − sellingSubtotal`) · `Empty bag`.
- `bestCoupon(coupons, sellingSubtotal, now)` → eligible coupon with the **highest actual discount** (tie → lower minOrder). Mark it **"Best offer"** and show the exact saving: `Save ₹300 with this`.
- `validateManualCode(input, …)`:
  - trim + uppercase before matching; strip internal spaces.
  - empty → `Enter a coupon code`
  - unknown → `That code isn't valid. Check the spelling and try again.`
  - expired → `This coupon expired on {date}.`
  - below minimum → `Add ₹X more to use {CODE}.`
  - success → apply, navigate back to `/bag`, show toast `{CODE} applied — you saved ₹X`.

---

## 7. Screen specs

Every screen: header (logo, bag icon with **live count badge**, nav), the persistent footer, a skip-link, and a single `<h1>`.

### 7.1 Product Listing (`/`)

**MUST**
- ≥ 12 products (seed 16+). **Card:** image, brand, name, price, MRP struck-through (`<s>` / `<del>`), discount % (`62% OFF`).
- **Sort:** Price low→high, Price high→low, Discount high→low (and a default "Featured").
- **Filter:** at least category **and** a price range (implement category chips + a price-range control; variant filter optional). Show active filters and a **Clear all**. Show result count.
- **Add to bag with variant choice:** a bottom **sheet** on mobile / popover or modal on desktop. Out-of-stock variants disabled with label. Confirm with a toast and bump the header badge (small animation). If the same product+variant is added again, increment quantity.
- **Header bag icon** with live count (use `aria-label="Bag, 3 items"`).
- **Loading state:** simulate a ~600–900 ms fetch of products.
- **Empty state:** when filters yield zero results → friendly message + "Clear filters" button.
- **Error state:** if the (mock) load fails, show a retry. Provide a dev toggle (`?fail=1`) to demo it.

**NICE (only after all MUST items pass)**
- **Skeleton loaders** matching card layout (use these for the loading state).
- **Search** (debounced, matches brand + name + category, highlights match, works together with filters/sort).
- **Wishlist** heart on cards, persisted, with a count in the header and a wishlist view (a filter toggle "Saved" is enough).
- **Image hover (desktop) / swipe (mobile)** to cycle images; use scroll-snap for swipe.

### 7.2 Bag (`/bag`)

**MUST**
- Each line: image, name, brand, **variant** (tap to change in a sheet; respects out-of-stock), unit price (+ MRP struck), line total, **quantity stepper** (− / +, min 1, max 10, disabled states, `aria-live` announce), **remove**.
- **Price breakdown:** Total MRP · Discount on MRP (green, with minus) · Coupon discount (only when applied) · Delivery fee (`FREE` or `₹49`) · **Amount payable** (emphasised).
- **Free delivery nudge:** under ₹1,000 selling subtotal show `Add ₹X more for free delivery` with a progress bar. At/above threshold show `You've unlocked free delivery`.
- **Coupon row:** "Apply coupon" link → `/coupons`. When applied: show code, saving amount, and a **Remove** control.
- **Empty bag:** illustration (custom SVG), copy in the brand voice, primary button back to `/`.
- Primary CTA: `Proceed to checkout · ₹{amountPayable}` (sticky on mobile).

**NICE**
- **Undo after remove** (toast with Undo for ~6 s; restores line at same index).
- **Move to wishlist.**
- **"You're saving ₹X" highlight** banner.

### 7.3 Coupons (`/coupons`)

**MUST**
- ≥ 5 coupons (seed has 7). Each card: **code, title, description, minimum order, expiry**.
- Two sections: **Available** and **Unavailable**. Unavailable cards are visually muted, Apply is disabled, and show the **reason** (`Add ₹240 more to unlock`, `Expired on …`).
- Both **flat** and **percentage (with cap)** types present and correctly computed.
- **Only one coupon at a time.** Tapping Apply → apply → navigate to `/bag` with updated totals + toast. The currently applied coupon shows as `Applied` with a Remove option.
- **Manual code entry:** labelled input + Apply button, Enter key submits, inline error message below the field (`role="alert"` / `aria-describedby`), error clears as the user types.

**NICE**
- **"Best offer"** badge on the highest-saving eligible coupon (computed, not hard-coded).
- **Expand/collapse terms** (`<details>`-style disclosure with proper `aria-expanded`).
- **Copy code** button (use `navigator.clipboard` with graceful fallback and a "Copied" confirmation).
- Sort Available by actual saving descending.

### 7.4 Checkout & payment (`/checkout`)

Tone: **calm, secure, professional** — noticeably quieter than the listing page (less decoration, more whitespace, clear hierarchy). Show a small "Secure checkout · mock payment" line.

**MUST**
- **Delivery address:** show a saved address (mocked), **Change** (pick from 2–3 saved) and **Add new** (form: name, phone 10-digit starting 6–9, pincode 6-digit, address, city, state; validate; mocked save).
- **Order summary always in view:** a **side panel on desktop**, **sticky bottom bar on mobile** (shows `Pay ₹X`/total, expandable to the full breakdown).
- **Payment methods** (tabs or radio list, keyboard accessible):
  - **UPI:** app options **Google Pay, PhonePe, Paytm** (selectable tiles) **and** UPI ID entry. Validate with `^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$`. Inline errors. Selecting an app tile counts as valid.
  - **Card:** number grouped in fours (`4111 1111 1111 1111`), `MM/YY` auto-formatting expiry (reject past dates and months > 12), CVV (3 digits, masked input), name on card. **Detect network:** Visa (starts `4`), Mastercard (`51–55`, `2221–2720`), **RuPay** (`60`, `65`, `81`, `82`, `508`) and show the logo/label. Validate with **Luhn**. Show errors only after blur/submit attempt, not on first keystroke. Use `autocomplete="cc-number"` etc. **Never persist or log card details.**
  - **Net banking:** 6 popular banks as quick-pick tiles (HDFC, ICICI, SBI, Axis, Kotak, Yes Bank), plus a **searchable full list** (≥ 20 banks).
  - **Cash on delivery:** only when `amountPayable < 5000`. Otherwise show it **disabled with the reason** ("COD is available for orders under ₹5,000").
- **Pay button:** label `Pay ₹{exact amountPayable}` (for COD `Place order · ₹X`). **Disabled until the chosen method is fully valid** (and an address is selected).
- **Processing state:** after click, button shows spinner + `Processing…`, the whole form becomes inert (`aria-busy`), **double taps are blocked** (guard with a ref/flag, not only `disabled`), Back navigation within the app is not able to cause a second submit. Duration ≈ 2–3 s.
- **Mock failure path:** UPI ID `fail@upi` fails. Also card `4000 0000 0000 0002` fails and COD never fails. On failure show a clear, non-blaming message ("Your bank declined this payment. You haven't been charged."), keep all entered data (except CVV), keep the bag, and offer **Retry** and **Choose another method**. Success must route to `/success`. Failure routes nowhere; stay on checkout.
- All mocked: `mockGateway.pay()` returns a Promise that resolves/rejects after a delay.

**NICE**
- **Saved cards (masked):** 1–2 mocked saved cards (`Visa •••• 4242`) selectable with CVV re-entry. These are static mock objects, not user-entered data.
- **Delivery slot picker** (e.g. next 3 days × 3 windows).
- **Remember last used method** (store only the method type / UPI app / bank — never numbers).
- **Keyboard-friendly flow:** logical tab order, Enter advances, arrow keys move within radio groups, focus moves to first error on failed submit.

### 7.5 Success (`/success`)

**MUST**
- Clear success state with a **tasteful animation** (animated checkmark drawing via SVG stroke, subtle confetti-like burst or ink-stamp; disabled under `prefers-reduced-motion`).
- **Order ID** (e.g. `QK-20261220-4F7A2`), **amount paid**, **payment method label** (masked), **date & time**.
- **Items summary** (thumbs, name, variant, qty) and **estimated delivery date**, plus the final price breakdown from the order snapshot (it must match what the user saw at checkout).
- **"Continue shopping"** → **clears bag and applied coupon**, then navigates to `/`.
- For COD, label amount as `To pay on delivery`.
- Announce success to screen readers (`role="status"`), move focus to the heading.

**NICE**
- **Download / share receipt:** generate a simple printable receipt (`window.print()` with a print stylesheet, or `navigator.share` with fallback copy-to-clipboard).

---

## 8. State & persistence

- **Persisted (localStorage, versioned key e.g. `quickeee:v1`):** bag lines, applied coupon code, wishlist, saved-address selection, last-used payment method type, last order.
- **Never persisted:** any card number, CVV, expiry, name-on-card, UPI ID typed value (optional to persist UPI ID? **No**), form errors, processing flags.
- On hydrate: **sanitise** — drop lines whose product/variant no longer exists, clamp qty to 1–10, drop unknown/expired coupon (with a notice), then recompute. Wrap `JSON.parse` in try/catch; corrupt storage must reset gracefully, never crash.
- Cross-tab sync via the `storage` event is a bonus.
- Undo buffer lives in memory only.

---

## 9. Error, empty, and edge-case matrix (must all be handled and tested)

| Situation | Expected behaviour |
|---|---|
| Empty bag on `/bag` | Empty state with button to shop |
| Direct visit `/checkout` with empty bag | Redirect to `/bag` with notice |
| Direct visit `/success` with no order | Redirect to `/` |
| Coupon applied then qty reduced below min | Coupon auto-removed + visible notice; totals recalculated |
| Coupon expired while on page | Evaluated against `now` at render/apply time |
| Bag exactly ₹999 | Delivery ₹49, nudge says add ₹1 |
| Bag ₹1,000 | Free delivery |
| Payable exactly ₹5,000 | COD disabled |
| Payable ₹4,999 | COD enabled |
| Percent coupon cap reached | Discount equals the cap; shows "Max ₹300" |
| Flat coupon > subtotal | Discount capped at subtotal; payable ≥ delivery only |
| Change variant to an existing line | Lines merge; qty capped at 10 |
| Out-of-stock variant | Not selectable; labelled |
| Double-click Pay | Exactly one gateway call |
| Refresh mid-checkout | Bag, coupon, selected address restored; card fields empty |
| Corrupted localStorage | App loads with empty state |
| Image load failure | Designed fallback tile |
| Invalid UPI / card / pincode / phone | Inline, specific, human error text |
| Very long product name | Clamped to 2 lines, no overflow |
| 360px width, 200% zoom | No horizontal scroll, nothing clipped |
| Mock failure | Retry path works, bag intact, no double charge message |

---

## 10. Copywriting rules (error messages are graded)

- Errors say **what happened and what to do**, in plain language, never raw codes. ✅ `Enter a valid UPI ID, like name@okaxis` ❌ `Invalid input`.
- No blaming. ✅ `You haven't been charged.`
- Keep a **consistent brand voice** (see §11) across empty states, toasts and buttons, but never at the cost of clarity on checkout (checkout copy is straightforward).
- Button labels are verbs with outcomes (`Pay ₹1,899`, `Apply SAVE15`, `Continue shopping`).

---

## 11. Design direction (originality is 30% of the grade)

**Do not** produce: purple/blue gradient hero, glassmorphism cards, generic rounded-2xl white card grid with a shadow, Inter/Roboto + stock icon set, or a layout that looks like a SaaS dashboard.

**Do** commit to one strong concept and carry it through every screen. **Default concept (use unless the owner has chosen another): _"Orbital Salvage Co."_ — a store selling refurbished space junk and cosmic curios** (mission patches, satellite-dish speakers, flight-suit jackets, meteorite desk weights, star-map prints, freeze-dried "astronaut" snacks, retro control-panel lamps, etc.).

- **Look:** neo-brutalist poster energy meets mission-control labelling. Thick outlines, hard offset shadows, oversized type, stamp/label motifs, tape corners, serial-number microcopy, a warm off-white "paper" base with one loud accent (e.g. signal orange `#FF4A1C`) and a deep ink colour, plus one secondary accent (acid lime or sky). Prices set in a monospace.
- **Type:** one expressive display face (e.g. *Bricolage Grotesque*, *Unbounded*, *Anton*, or *Syne*) + one mono (*JetBrains Mono* / *IBM Plex Mono*). Avoid Inter, Roboto, Space Grotesk as the display face. Define a fluid type scale with `clamp()`.
- **Tokens first:** colours, spacing (4px scale), radii, borders, shadows, z-index, durations and easings as CSS variables in `tokens.css`. No magic numbers in components.
- **Motion:** purposeful — card hover lift/tilt, badge bump on add, sheet slide, checkmark stroke draw, number count tweens for totals (≤ 300 ms). Always wrap in `@media (prefers-reduced-motion: no-preference)`.
- **Checkout is calmer:** same tokens but reduced decoration — lighter borders, softer shadow, more whitespace, trust cues (lock icon, "Mock payment – no real charge"). This contrast is intentional and should be explained in the write-up.
- **Details that signal craft:** custom empty-bag illustration, custom 404-ish states, styled focus ring (visible, 3:1+ contrast, offset), selection colour, custom scrollbars (non-essential), nice favicon, `<title>` per route, meta theme-color.
- **Layout:** mobile-first. Listing: 2-col grid on phone → 3 → 4 on desktop, with a filter drawer on mobile and a left rail on desktop. Bag/Checkout: single column on mobile, two-column (content + sticky summary) from ~960px.
- **Footer:** `Made with ❤️ by {OWNER_NAME}` fixed/sticky, always visible on every screen, and it must **not cover** the sticky pay/summary bars (stack them: summary bar above the footer, and add bottom padding to page content equal to combined heights).

---

## 12. Accessibility checklist (all must pass)

- Semantic landmarks: `header`, `nav`, `main`, `footer`; one `h1` per page; logical heading order.
- Skip-to-content link.
- Every input has a visible `<label>`; errors linked with `aria-describedby`; invalid fields `aria-invalid`.
- Icon-only buttons have `aria-label`s. Decorative SVGs `aria-hidden`.
- Visible `:focus-visible` on **everything** interactive; sheets/modals **trap focus**, close on `Esc`, **restore focus** to the trigger.
- Tap targets ≥ 44×44 px on mobile.
- Contrast ≥ 4.5:1 for text, 3:1 for UI elements (check accent-on-paper and muted text).
- Live regions: bag count updates, coupon applied/removed, quantity changes, processing state, payment result.
- Don't rely on colour alone (e.g. out-of-stock has text, errors have an icon + text).
- Full keyboard path from listing → success without a mouse.
- Respect `prefers-reduced-motion`.
- Run an automated check (axe via `@axe-core/react` in dev, or `vitest-axe`) on each page and fix every violation.

---

## 13. Testing (mandatory, not optional)

Unit tests (Vitest) — required:
- `formatINR`: `0`, `999`, `1299`, `12499`, `123456` → `₹1,23,456`, `1000000` → `₹10,00,000`.
- `computeTotals`: empty bag; under/at/over ₹999 (999 vs 1000); with flat coupon; with percent coupon (below cap, at cap); flat coupon larger than subtotal; invariant formula on randomised bags (property-style loop with seeded values).
- `evaluateCoupon`: eligible, below minimum (exact "Add ₹X more"), expired, boundary equality (`minOrder` exactly met → eligible).
- `bestCoupon`: picks highest real saving; handles none eligible.
- `validateManualCode`: lowercase/whitespace input, empty, unknown, expired, below min, success.
- Card: network detection for Visa/MC (51–55 and 2221–2720)/RuPay prefixes, Luhn pass/fail, formatting in fours, expiry validation (past, month 13, current month ok).
- UPI: valid/invalid samples; `fail@upi` flagged by the gateway not by the validator.
- Gateway: double-call guard, failure rules.
- Store: add same product+variant increments; variant change merges; qty clamps; coupon auto-removal on bag change; hydrate sanitisation of corrupt data.

Component/integration tests (RTL) — required:
- Listing: sort order correct for each sort; filter reduces results; empty state shows and clears.
- Add to bag flow through the variant sheet updates header count.
- Bag: stepper, remove, undo (if built), breakdown numbers.
- Full happy path: add items → bag → apply coupon → checkout → pay by UPI → success shows matching amount → Continue shopping clears bag.
- Failure path: `fail@upi` → error → retry works.
- Pay button disabled until valid, and a double click calls the gateway once.

Manual QA pass at widths **360, 390, 768, 1024, 1440** and with 200% browser zoom. Record results in `docs/QA.md`.

---

## 14. Build phases (follow in order; commit at the end of each)

**Phase 0 — Scaffold.** Vite + React + TS strict, ESLint/Prettier, Vitest, folder structure, `tokens.css`, `config.ts`, Shell (Header/Footer/skip-link), routes with placeholder pages, `vercel.json`. *Commit: `chore: scaffold vite react ts with tooling and design tokens`.*

**Phase 1 — Domain core (no UI).** Types, `money.ts`, `products.ts`, `coupons.ts` data, `pricing.ts`, `lib/coupons.ts`, `dates.ts`, plus **all their unit tests passing**. *Commits per module.*

**Phase 2 — Stores & persistence.** `bagStore`, `wishlistStore`, `checkoutStore`, `orderStore` with persistence + sanitisation + tests. `useTotals` hook.

**Phase 3 — Listing (MUST).** Grid, cards, sort, filters, variant sheet, header badge, loading + empty + error states. Then Responsive polish.

**Phase 4 — Bag (MUST).** Lines, stepper, variant change, breakdown, free-delivery progress, coupon row, empty state, sticky CTA.

**Phase 5 — Coupons (MUST).** Available/Unavailable, reasons, apply → return to bag, manual entry with validation.

**Phase 6 — Checkout (MUST).** Address, summary panel/bar, UPI, card, net banking, COD, validation, Pay button rules, processing state, failure path with retry.

**Phase 7 — Success (MUST).** Animation, order details, snapshot, Continue shopping clears bag, route guards.

**Phase 8 — GATE: Must-have audit.** Walk §9 matrix and §12 checklist. Fix everything. Run all tests. Do **not** start NICE items until this passes.

**Phase 9 — NICE items,** in this priority: skeleton loaders → undo after remove → "You're saving" banner → Best offer badge → copy code → expand terms → move to wishlist + wishlist → search → image swipe/hover → saved cards → delivery slot → remember last method → receipt → keyboard polish. Commit each separately and keep the build green.

**Phase 10 — Polish.** Visual consistency pass across screens, motion tuning, copy pass, a11y/axe pass, performance (Lighthouse ≥ 90 on Performance/Accessibility/Best Practices for mobile on the listing page; compress/size images; lazy-load).

**Phase 11 — Docs & ship.** README, THOUGHT_PROCESS, DECISIONS, WALKTHROUGH, QA, screenshots (if you can run a headless browser, e.g. Playwright, capture all 5 screens at 390px and 1440px into `docs/screenshots/`), deployment config.

---

## 15. Git rules

- Initialise a repo immediately; **commit as you go**, small and atomic.
- **Conventional Commits:** `feat:`, `fix:`, `test:`, `refactor:`, `style:`, `docs:`, `chore:`.
- Message says *what and why* in the imperative, e.g. `feat(bag): auto-remove coupon when subtotal drops below minimum`.
- Never commit `node_modules`, `.env`, build output, or secrets. Add a correct `.gitignore`.
- No force-pushes or history rewriting. Tests and typecheck should pass at every commit where reasonable.
- Target 40+ meaningful commits across the phases above.
- Do not push or create a remote unless the owner provides one; leave the repo ready for `git push`.

---

## 16. Documentation deliverables

**`README.md` (project root)** must include: project name + one-line pitch, screenshot strip, live URL placeholder, feature list (MUST vs NICE and what's done), **tech stack and why**, **setup steps** (`npm install`, `npm run dev`, `npm test`, `npm run build`), project structure overview, how pricing & coupons work (link to `lib/pricing.ts`), test credentials/magic values (`fail@upi`, failing card, passing test card `4111 1111 1111 1111`), accessibility notes, known limitations.

**`docs/THOUGHT_PROCESS.md`** (short, honest, first-person-friendly): design direction and why; key decisions (integer money, bag stores ids only, single pricing function, coupon-before-delivery rule, state library choice); trade-offs made; what was cut; what I'd improve with more time (e.g. real stock/prices from an API, e2e tests with Playwright, i18n, server-side order persistence, A/B on coupon placement).

**`docs/DECISIONS.md`:** table of decisions from §3 plus any new ones.

**`docs/WALKTHROUGH.md`:** for each file in `src/lib`, `src/store`, and each page: purpose, key functions, and the "why" in plain English. The owner has to **explain every line** in the review call, so write for a learner. Include a "Likely review questions" list with short answers (e.g. *Why integers for money? Why does the coupon check use the pre-coupon subtotal? How do you prevent double-submit? What happens on a corrupted localStorage?*).

---

## 17. Final report (print this when done)

Output a concise report containing:
1. ✅/❌ checklist of every MUST HAVE (listing, bag, coupons, checkout, success, across-the-app).
2. ✅/❌ list of NICE items completed.
3. Results of `typecheck`, `lint`, `test` (counts), `build`, and the Lighthouse/axe summary if run.
4. Any deviations from this spec and why.
5. **Manual steps for the owner** (things an agent cannot do):
   - Fill in `OWNER_NAME` in `src/config.ts` (footer: `Made with ❤️ by <Name>`).
   - Create the public GitHub repo, push, and verify the commit history.
   - Deploy to Vercel/Netlify and paste the live URL into README.
   - Record the **1–2 minute screen recording** (listing → bag → coupon → checkout → success, ideally also showing one failure + retry).
   - Capture/verify the screenshots (all five screens, mobile + desktop).
   - Skim `docs/WALKTHROUGH.md` so they can explain every line in the review call.
   - Reply to the original assignment message **within 5 days** with: repo link, live link, video, screenshots, write-up.

---

## 18. Definition of Done

The build is done only when **all** are true:

- [ ] All five screens work end to end on 360px → 1440px with no horizontal scroll.
- [ ] Totals identical on header/bag/coupons/checkout/pay button/success at all times (tested).
- [ ] Free delivery, coupon rules, COD rule, and all §9 edge cases behave as specified.
- [ ] Payment validation works for UPI, card (with network detection + Luhn), net banking, COD; Pay disabled until valid; processing state; double-tap blocked; `fail@upi` retry path works.
- [ ] Bag, coupon, wishlist survive refresh; corrupt storage cannot crash the app.
- [ ] No real card data is stored or logged anywhere (grep for it before finishing).
- [ ] Money formatted in Indian grouping everywhere, via `formatINR` only (grep for stray `toFixed`/`toLocaleString`).
- [ ] Footer visible on every screen and never overlaps sticky bars.
- [ ] Accessibility checklist passes; axe reports zero serious/critical issues.
- [ ] Design is distinctive, consistent, and clearly not a template.
- [ ] `typecheck`, `lint`, `test`, `build` all green; no console errors or warnings in the browser.
- [ ] Docs in §16 written; Git history is clean and tells the story.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
