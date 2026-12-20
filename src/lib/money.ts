/**
 * The ONE money formatter in the app. Indian digit grouping (lakh/crore):
 * 1299 -> ₹1,299 · 123456 -> ₹1,23,456 · 1000000 -> ₹10,00,000
 */
export function formatINR(amount: number): string {
  const grouped = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(Math.trunc(amount));
  return `₹${grouped}`;
}

/** Percentage off badge on product cards: Math.round((mrp-price)/mrp*100). */
export function discountPercent(price: number, mrp: number): number {
  if (mrp <= 0) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
}
