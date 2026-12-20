import { COUPONS } from "@/data/coupons";
import { PRODUCTS, getVariant } from "@/data/products";
import { MAX_QTY, MIN_QTY } from "@/config";
import type { BagLine } from "@/types";
import { evaluateCoupon } from "./coupons";

/**
 * Hydration cleanup for persisted state (spec §8): localStorage is untrusted
 * input — it may be stale, hand-edited, or corrupt. Anything that doesn't
 * resolve against the live catalogue is dropped, quantities are clamped,
 * and a dead coupon is dropped with a human-readable reason for the notice.
 */

export function clampQty(qty: number): number {
  if (!Number.isFinite(qty)) return MIN_QTY;
  return Math.min(MAX_QTY, Math.max(MIN_QTY, Math.trunc(qty)));
}

export function sanitiseBagLines(raw: unknown): BagLine[] {
  if (!Array.isArray(raw)) return [];
  const out: BagLine[] = [];
  for (const item of raw as Array<Partial<BagLine>>) {
    if (!item || typeof item.productId !== "string" || typeof item.variantId !== "string") continue;
    const product = PRODUCTS.find((p) => p.id === item.productId);
    if (!product) continue;
    if (!getVariant(product, item.variantId)) continue;
    // Merge duplicates defensively, then clamp (same identity rule as the store).
    const existing = out.find((l) => l.productId === item.productId && l.variantId === item.variantId);
    const qty = clampQty(Number(item.qty) || 1);
    if (existing) {
      existing.qty = clampQty(existing.qty + qty);
    } else {
      out.push({ productId: item.productId, variantId: item.variantId, qty });
    }
  }
  return out;
}

/** Returns the code if still usable on this subtotal, else null + reason for a toast. */
export function sanitiseCouponCode(
  raw: unknown,
  sellingSubtotal: number,
  now: Date = new Date(),
): { code: string | null; notice?: string } {
  if (typeof raw !== "string" || !raw) return { code: null };
  const coupon = COUPONS.find((c) => c.code === raw);
  if (!coupon) return { code: null, notice: `${raw} is no longer available, so it was removed.` };
  const check = evaluateCoupon(coupon, sellingSubtotal, now);
  if (!check.eligible) {
    return { code: null, notice: `${coupon.code} removed — ${check.reason.charAt(0).toLowerCase()}${check.reason.slice(1)}.` };
  }
  return { code: coupon.code };
}
