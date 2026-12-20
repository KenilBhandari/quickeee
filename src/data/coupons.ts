import type { Coupon } from "@/types";

/**
 * Exactly the seven coupons from the brief.
 * WEEKEND100's expiry is computed at module load (build time + ~2 days) so it is
 * always genuinely "expiring soon" whenever the app is opened. Everything else
 * expires in 2027 except OLDIE50, which is already expired on purpose.
 */
const inDays = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(23, 59, 59, 0);
  return d.toISOString();
};

export const COUPONS: Coupon[] = [
  {
    code: "FLAT200",
    title: "₹200 off, no drama",
    description: "Flat ₹200 off your bag when it crosses ₹1,499.",
    type: "flat",
    value: 200,
    minOrder: 1499,
    expiresAt: "2027-12-31T23:59:59+05:30",
    terms: ["One coupon per order.", "Minimum order ₹1,499 on the selling subtotal.", "Cannot be combined with another coupon."],
  },
  {
    code: "SAVE15",
    title: "15% off, up to ₹300",
    description: "15% off orders over ₹999, capped at ₹300 — the cap is the whole point, check your saving.",
    type: "percent",
    value: 15,
    maxDiscount: 300,
    minOrder: 999,
    expiresAt: "2027-12-31T23:59:59+05:30",
    terms: ["Discount is 15% of the selling subtotal, floored to whole rupees.", "Maximum discount ₹300.", "Minimum order ₹999."],
  },
  {
    code: "MEGA500",
    title: "₹500 off big hauls",
    description: "Flat ₹500 off once your bag crosses ₹3,999.",
    type: "flat",
    value: 500,
    minOrder: 3999,
    expiresAt: "2027-12-31T23:59:59+05:30",
    terms: ["One coupon per order.", "Minimum order ₹3,999 on the selling subtotal."],
  },
  {
    code: "FIRST10",
    title: "First haul: 10% off",
    description: "10% off from ₹499, up to ₹150. A gentle handshake for new salvagers.",
    type: "percent",
    value: 10,
    maxDiscount: 150,
    minOrder: 499,
    expiresAt: "2027-12-31T23:59:59+05:30",
    terms: ["Discount is 10% of the selling subtotal, floored to whole rupees.", "Maximum discount ₹150.", "Minimum order ₹499."],
  },
  {
    code: "BIGBAG25",
    title: "25% off serious cargo",
    description: "25% off from ₹6,000, up to ₹1,000. For bags that need their own orbit.",
    type: "percent",
    value: 25,
    maxDiscount: 1000,
    minOrder: 6000,
    expiresAt: "2027-12-31T23:59:59+05:30",
    terms: ["Discount is 25% of the selling subtotal, floored to whole rupees.", "Maximum discount ₹1,000.", "Minimum order ₹6,000."],
  },
  {
    code: "WEEKEND100",
    title: "₹100 off — this weekend only",
    description: "Flat ₹100 off from ₹799. It really is about to expire; the clock on this card is honest.",
    type: "flat",
    value: 100,
    minOrder: 799,
    expiresAt: inDays(2),
    terms: ["One coupon per order.", "Minimum order ₹799 on the selling subtotal.", "Expires at the end of the weekend it was issued in."],
  },
  {
    code: "OLDIE50",
    title: "₹50 off (a golden oldie)",
    description: "Once upon a time this was ₹50 off from ₹299. That time has passed.",
    type: "flat",
    value: 50,
    minOrder: 299,
    expiresAt: "2026-01-15T23:59:59+05:30",
    terms: ["This coupon has expired. It remains listed so you can see exactly why it won't apply."],
  },
];

export function getCoupon(code: string): Coupon | undefined {
  const normalised = code.trim().toUpperCase().replace(/\s+/g, "");
  return COUPONS.find((c) => c.code === normalised);
}
