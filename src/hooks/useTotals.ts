"use client";

import { useMemo } from "react";
import { getCoupon } from "@/data/coupons";
import { computeTotals } from "@/lib/pricing";
import { useBagStore } from "@/store/bagStore";
import type { Coupon, Totals } from "@/types";

/**
 * The only way components read money: subscribes to the bag lines + applied
 * coupon and runs the single pricing engine. Every screen showing numbers
 * uses this hook, which is what guarantees totals agree everywhere.
 */
export function useTotals(): { totals: Totals; coupon: Coupon | null } {
  const lines = useBagStore((s) => s.lines);
  const couponCode = useBagStore((s) => s.couponCode);
  return useMemo(() => {
    const coupon = couponCode ? (getCoupon(couponCode) ?? null) : null;
    return { totals: computeTotals(lines, coupon), coupon };
  }, [lines, couponCode]);
}

/** Bag item count (Σ qty) for the header badge — pre-hydration it renders a neutral placeholder. */
export function useBagCount(): number {
  const lines = useBagStore((s) => s.lines);
  return lines.reduce((sum, l) => sum + l.qty, 0);
}
