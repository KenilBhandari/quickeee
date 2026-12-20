import { describe, expect, it } from "vitest";
import { bestCoupon, evaluateCoupon, validateManualCode } from "./coupons";
import { COUPONS, getCoupon } from "@/data/coupons";
import type { Coupon } from "@/types";

const NOW = new Date("2026-12-20T12:00:00+05:30");
const c = (code: string): Coupon => {
  const found = getCoupon(code);
  if (!found) throw new Error(code);
  // Pin expiries far-future for deterministic tests (except OLDIE50, pinned past).
  return found.code === "OLDIE50" ? found : { ...found, expiresAt: "2027-12-31T23:59:59+05:30" };
};

describe("evaluateCoupon", () => {
  it("eligible at exactly the minimum order (boundary equality)", () => {
    const r = evaluateCoupon(c("FLAT200"), 1499, NOW);
    expect(r).toEqual({ eligible: true, discount: 200 });
  });

  it("below minimum names the exact gap", () => {
    const r = evaluateCoupon(c("FLAT200"), 1259, NOW);
    expect(r).toEqual({ eligible: false, reason: "Add ₹240 more to unlock" });
  });

  it("expired coupon says when it expired", () => {
    const r = evaluateCoupon(c("OLDIE50"), 5000, NOW);
    expect(r.eligible).toBe(false);
    if (!r.eligible) expect(r.reason).toContain("Expired on");
  });

  it("empty bag reason", () => {
    const r = evaluateCoupon(c("SAVE15"), 0, NOW);
    expect(r).toEqual({ eligible: false, reason: "Empty bag — add something first" });
  });

  it("percent discount is floored and capped", () => {
    expect(evaluateCoupon(c("SAVE15"), 9999, NOW)).toEqual({ eligible: true, discount: 300 });
  });
});

describe("bestCoupon", () => {
  const set = ["FLAT200", "SAVE15", "MEGA500", "FIRST10", "BIGBAG25", "OLDIE50"].map(c);

  it("picks the highest actual saving, not the loudest headline", () => {
    // subtotal 2000: FLAT200=200, SAVE15=300(cap), FIRST10=150 (2000 capped) -> SAVE15 wins at 300
    const best = bestCoupon(set, 2000, NOW);
    expect(best?.coupon.code).toBe("SAVE15");
    expect(best?.discount).toBe(300);
  });

  it("returns null when nothing is eligible", () => {
    expect(bestCoupon(set, 100, NOW)).toBeNull();
  });

  it("ignores the expired coupon even though it would 'save'", () => {
    const best = bestCoupon(COUPONS.map((x) => (x.code === "OLDIE50" ? x : { ...x, expiresAt: "2027-12-31T23:59:59+05:30" })), 10000, NOW);
    expect(best?.coupon.code).not.toBe("OLDIE50");
  });
});

describe("validateManualCode", () => {
  const set = ["FLAT200", "SAVE15", "OLDIE50"].map(c);

  it("accepts lowercase with surrounding/internal whitespace", () => {
    const r = validateManualCode("  save 15 ", 2000, NOW, set);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.coupon.code).toBe("SAVE15");
  });

  it("empty input", () => {
    expect(validateManualCode("   ", 2000, NOW, set)).toEqual({ ok: false, error: "Enter a coupon code" });
  });

  it("unknown code", () => {
    const r = validateManualCode("NOPE123", 2000, NOW, set);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain("isn't valid");
  });

  it("expired code", () => {
    const r = validateManualCode("OLDIE50", 2000, NOW, set);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toContain("expired");
  });

  it("below minimum names the exact amount to add", () => {
    const r = validateManualCode("FLAT200", 1000, NOW, set);
    expect(r).toEqual({ ok: false, error: "Add ₹499 more to use FLAT200." });
  });
});
