import { COUPONS } from "@/data/coupons";
import type { Coupon } from "@/types";
import { formatINR } from "./money";
import { formatShortDate, isExpired } from "./dates";

/**
 * Coupon engine. All eligibility is judged against the *selling subtotal*
 * (pre-coupon) and against `now` at call time, so an expiring coupon flips
 * to unavailable live, with no reload tricks.
 */

export type CouponEvaluation =
  | { eligible: true; discount: number }
  | { eligible: false; reason: string };

/** Raw discount a coupon *would* give on a subtotal — floored %, capped, never > subtotal. */
export function couponDiscountFor(coupon: Coupon, sellingSubtotal: number): number {
  if (sellingSubtotal <= 0) return 0;
  if (coupon.type === "flat") {
    return Math.min(coupon.value, sellingSubtotal);
  }
  const pct = Math.floor((sellingSubtotal * coupon.value) / 100);
  return Math.min(pct, coupon.maxDiscount ?? Infinity, sellingSubtotal);
}

export function evaluateCoupon(coupon: Coupon, sellingSubtotal: number, now: Date = new Date()): CouponEvaluation {
  if (sellingSubtotal <= 0) {
    return { eligible: false, reason: "Empty bag — add something first" };
  }
  if (isExpired(coupon.expiresAt, now)) {
    return { eligible: false, reason: `Expired on ${formatShortDate(coupon.expiresAt)}` };
  }
  if (sellingSubtotal < coupon.minOrder) {
    return { eligible: false, reason: `Add ${formatINR(coupon.minOrder - sellingSubtotal)} more to unlock` };
  }
  return { eligible: true, discount: couponDiscountFor(coupon, sellingSubtotal) };
}

export function isCouponEligibleNow(coupon: Coupon, sellingSubtotal: number, now: Date = new Date()): boolean {
  return evaluateCoupon(coupon, sellingSubtotal, now).eligible;
}

/**
 * Best coupon = highest *actual* discount on this subtotal (not highest headline %).
 * Ties break to the lower minimum order. Returns null when nothing is eligible.
 */
export function bestCoupon(
  coupons: Coupon[],
  sellingSubtotal: number,
  now: Date = new Date(),
): { coupon: Coupon; discount: number } | null {
  let best: { coupon: Coupon; discount: number } | null = null;
  for (const coupon of coupons) {
    const result = evaluateCoupon(coupon, sellingSubtotal, now);
    if (!result.eligible) continue;
    if (
      !best ||
      result.discount > best.discount ||
      (result.discount === best.discount && coupon.minOrder < best.coupon.minOrder)
    ) {
      best = { coupon, discount: result.discount };
    }
  }
  return best;
}

export type ManualCodeResult =
  | { ok: true; coupon: Coupon }
  | { ok: false; error: string };

/**
 * Manual entry: trim + uppercase + strip internal spaces before matching.
 * Error copy says what happened and what to do — never raw codes (spec §10).
 */
export function validateManualCode(
  input: string,
  sellingSubtotal: number,
  now: Date = new Date(),
  coupons: Coupon[] = COUPONS,
): ManualCodeResult {
  const code = input.trim().toUpperCase().replace(/\s+/g, "");
  if (!code) return { ok: false, error: "Enter a coupon code" };

  const coupon = coupons.find((c) => c.code === code);
  if (!coupon) {
    return { ok: false, error: "That code isn't valid. Check the spelling and try again." };
  }
  if (isExpired(coupon.expiresAt, now)) {
    return { ok: false, error: `This coupon expired on ${formatShortDate(coupon.expiresAt)}.` };
  }
  if (sellingSubtotal <= 0) {
    return { ok: false, error: "Your bag is empty. Add something from the salvage bay first." };
  }
  if (sellingSubtotal < coupon.minOrder) {
    return { ok: false, error: `Add ${formatINR(coupon.minOrder - sellingSubtotal)} more to use ${coupon.code}.` };
  }
  return { ok: true, coupon };
}

/** Normalise a code the same way manual entry does (used for store lookups). */
export function normaliseCode(input: string): string {
  return input.trim().toUpperCase().replace(/\s+/g, "");
}
