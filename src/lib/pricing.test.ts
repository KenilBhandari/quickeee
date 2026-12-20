import { describe, expect, it } from "vitest";
import { computeTotals } from "./pricing";
import { getCoupon } from "@/data/coupons";
import type { BagLine, Coupon, Product } from "@/types";

const NOW = new Date("2026-12-20T12:00:00+05:30");

function coupon(code: string): Coupon {
  const c = getCoupon(code);
  if (!c) throw new Error(`unknown coupon ${code}`);
  return c;
}

/** Tiny synthetic catalogue so boundary prices (₹999 / ₹1,000) are exact. */
function product(id: string, price: number, mrp: number): Product {
  return {
    id, sku: id.toUpperCase(), brand: "Test", name: id, category: "Test",
    price, mrp, motif: "patch", palette: ["#fff", "#000", "#f00"],
    blurb: "", variantType: "Size",
    variants: [{ id: `${id}-std`, label: "Std", inStock: true }],
  };
}

const line = (productId: string, qty = 1): BagLine => ({ productId, variantId: `${productId}-std`, qty });

describe("computeTotals", () => {
  it("empty bag: everything zero, delivery ₹0", () => {
    const t = computeTotals([], null, [], NOW);
    expect(t).toMatchObject({ itemCount: 0, totalMRP: 0, sellingSubtotal: 0, deliveryFee: 0, amountPayable: 0 });
  });

  it("delivery boundary: exactly ₹999 still pays ₹49 and the nudge says add ₹1", () => {
    const cat = [product("a", 999, 1299)];
    const t = computeTotals([line("a")], null, cat, NOW);
    expect(t.sellingSubtotal).toBe(999);
    expect(t.deliveryFee).toBe(49);
    expect(t.freeDeliveryGap).toBe(1);
    expect(t.amountPayable).toBe(1048);
  });

  it("at ₹1,000 delivery is free", () => {
    const cat = [product("a", 1000, 1500)];
    const t = computeTotals([line("a")], null, cat, NOW);
    expect(t.deliveryFee).toBe(0);
    expect(t.freeDeliveryGap).toBe(0);
    expect(t.amountPayable).toBe(1000);
  });

  it("applies a flat coupon", () => {
    const cat = [product("a", 2000, 2500)];
    const t = computeTotals([line("a")], coupon("FLAT200"), cat, NOW);
    expect(t.couponDiscount).toBe(200);
    expect(t.amountPayable).toBe(1800);
    expect(t.totalSavings).toBe(200 + 500);
  });

  it("applies a percent coupon below the cap (floored)", () => {
    const cat = [product("a", 1500, 2000)];
    // 15% of 1500 = 225 exactly
    const t = computeTotals([line("a")], coupon("SAVE15"), cat, NOW);
    expect(t.couponDiscount).toBe(225);
  });

  it("percent coupon is capped: SAVE15 never gives more than ₹300", () => {
    const cat = [product("a", 5000, 6000)];
    // 15% of 5000 = 750 -> capped to 300
    const t = computeTotals([line("a")], coupon("SAVE15"), cat, NOW);
    expect(t.couponDiscount).toBe(300);
  });

  it("849 subtotal with SAVE15 floors the percent", () => {
    const cat = [product("a", 849, 999)];
    // 849 < 999 min for SAVE15 so ineligible -> 0. Use FIRST10 (min 499): floor(84.9)=84
    const t = computeTotals([line("a")], coupon("FIRST10"), cat, NOW);
    expect(t.couponDiscount).toBe(84);
  });

  it("flat coupon larger than subtotal is capped at the subtotal", () => {
    const cat = [product("a", 1600, 1600)];
    const big: Coupon = { ...coupon("FLAT200"), code: "MEGA2000", value: 2000, minOrder: 0 };
    const t = computeTotals([line("a")], big, cat, NOW);
    expect(t.couponDiscount).toBe(1600);
    expect(t.amountPayable).toBe(0); // free delivery (>999), payable never negative
  });

  it("ineligible coupon (below minimum) contributes ₹0, totals still right", () => {
    const cat = [product("a", 1000, 1000)];
    const t = computeTotals([line("a")], coupon("FLAT200"), cat, NOW); // min 1499
    expect(t.couponDiscount).toBe(0);
    expect(t.amountPayable).toBe(1000);
  });

  it("expired coupon contributes ₹0", () => {
    const cat = [product("a", 1000, 1000)];
    const t = computeTotals([line("a")], coupon("OLDIE50"), cat, NOW);
    expect(t.couponDiscount).toBe(0);
  });

  it("invariant holds on a seeded random sweep of bags", () => {
    // Deterministic LCG so failures reproduce exactly.
    let seed = 42;
    const rand = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    const catalogue = [
      product("p1", 199, 499),
      product("p2", 499, 999),
      product("p3", 999, 1499),
      product("p4", 2499, 3999),
      product("p5", 8999, 14999),
      product("p6", 1275, 1499),
      product("p7", 429, 499),
    ];
    const codes = [null, "FLAT200", "SAVE15", "MEGA500", "FIRST10", "BIGBAG25", "WEEKEND100", "OLDIE50"] as const;

    for (let trial = 0; trial < 300; trial++) {
      const lines: BagLine[] = catalogue
        .filter(() => rand() > 0.5)
        .map((p) => line(p.id, 1 + Math.floor(rand() * 4)));
      const code = codes[Math.floor(rand() * codes.length)];
      // WEEKEND100 is dynamic-dated; give it a coupon whose expiry is clearly future in this test
      const theCoupon: Coupon | null = code ? { ...coupon(code), expiresAt: "2027-12-31T23:59:59+05:30" } : null;
      const t = computeTotals(lines, theCoupon, catalogue, NOW);
      expect(t.totalMRP - t.productDiscount - t.couponDiscount + t.deliveryFee).toBe(t.amountPayable);
      expect(t.amountPayable).toBeGreaterThanOrEqual(0);
      expect(t.couponDiscount).toBeLessThanOrEqual(t.sellingSubtotal);
    }
  });
});
