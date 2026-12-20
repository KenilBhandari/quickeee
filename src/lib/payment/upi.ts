/**
 * UPI id validation — the exact regex from the brief.
 * Note: `fail@upi` is *syntactically valid*; the mock gateway is what declines it,
 * exactly like a real bank would (validator judges shape, gateway judges outcome).
 */
const UPI_RE = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/;

export function validateUpiId(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "Enter your UPI ID, like name@okaxis";
  if (!UPI_RE.test(trimmed)) {
    return "That doesn't look like a UPI ID. Use the format name@bank, like name@okaxis.";
  }
  return null;
}

export function isValidUpiId(value: string): boolean {
  return validateUpiId(value) === null;
}

export const UPI_APPS = ["Google Pay", "PhonePe", "Paytm"] as const;
export type UpiApp = (typeof UPI_APPS)[number];
