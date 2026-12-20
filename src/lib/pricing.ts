import { PRODUCTS } from "@/data/products";
import { DELIVERY_FEE, FREE_DELIVERY_THRESHOLD } from "@/config";
import type { BagLine, Coupon, Product, Totals } from "@/types";
import { couponDiscountFor, isCouponEligibleNow } from "./coupons";

/**
 * computeTotals — the ONE source of truth for every number on every screen.
 * Header badge, bag, coupons, checkout summary, pay button and success all
 * read from here (via useTotals / the order snapshot), so they cannot disagree.
 *
 * Rules (spec §3):
 * - "Selling subtotal" = Σ(price × qty): after product discount, BEFORE coupon.
 *   Coupon minimums and the free-delivery check both use this value, so a coupon
 *   can never knock an order back under the free-delivery line.
 * - Free delivery only when sellingSubtotal > 999 (strictly). Empty bag: ₹0.
 * - Percent coupon: floor(subtotal × pct / 100), then capped at maxDiscount.
 * - Flat coupon: min(value, subtotal) — payable can never go negative.
 * - Invariant: totalMRP − productDiscount − couponDiscount + deliveryFee === amountPayable.
 */
export function computeTotals(
  lines: BagLine[],
  coupon: Coupon | null,
  catalogue: Product[] = PRODUCTS,
  now: Date = new Date(),
): Totals {
  const byId = new Map(catalogue.map((p) => [p.id, p]));

  let itemCount = 0;
  let totalMRP = 0;
  let sellingSubtotal = 0;

  for (const line of lines) {
    const product = byId.get(line.productId);
    if (!product || line.qty <= 0) continue; // unknown ids contribute nothing (sanitised earlier anyway)
    itemCount += line.qty;
    totalMRP += product.mrp * line.qty;
    sellingSubtotal += product.price * line.qty;
  }

  const productDiscount = totalMRP - sellingSubtotal;

  // An ineligible/expired coupon contributes ₹0 here; the bag store removes it
  // separately and tells the user why (see store/bagStore.ts).
  const couponDiscount =
    coupon && isCouponEligibleNow(coupon, sellingSubtotal, now)
      ? couponDiscountFor(coupon, sellingSubtotal)
      : 0;

  const deliveryFee =
    lines.length === 0 || itemCount === 0 ? 0 : sellingSubtotal > FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;

  const amountPayable = Math.max(0, sellingSubtotal - couponDiscount + deliveryFee);

  return {
    itemCount,
    totalMRP,
    sellingSubtotal,
    productDiscount,
    couponDiscount,
    deliveryFee,
    amountPayable,
    totalSavings: productDiscount + couponDiscount,
    // Amount needed to cross *strictly above* ₹999: at ₹999 you still need ₹1.
    freeDeliveryGap: sellingSubtotal > FREE_DELIVERY_THRESHOLD ? 0 : 1000 - sellingSubtotal,
  };
}
