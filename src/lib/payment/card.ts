/**
 * Card helpers: network detection, grouping, in-fours formatting, Luhn, expiry.
 * These functions only ever *judge* what the user typed in the current form session.
 * Nothing here is persisted or logged anywhere (spec §0.4 / §8).
 */

export type CardNetwork = "Visa" | "Mastercard" | "RuPay" | "Unknown";

export function cardDigits(raw: string): string {
  return raw.replace(/\D/g, "");
}

/**
 * Detect from the leading digits typed so far:
 *  - Visa: starts with 4
 *  - Mastercard: 51–55, or the 2221–2720 range
 *  - RuPay: 60, 65, 81, 82, 508
 * Returns "Unknown" while there's too little input to tell — the UI updates live.
 */
export function detectNetwork(raw: string): CardNetwork {
  const d = cardDigits(raw);
  if (!d) return "Unknown";
  if (d.startsWith("4")) return "Visa";
  if (d.startsWith("508")) return "RuPay";
  const two = d.slice(0, 2);
  if (["60", "65", "81", "82"].includes(two)) return "RuPay";
  const firstTwo = Number(d.slice(0, 2));
  if (firstTwo >= 51 && firstTwo <= 55) return "Mastercard";
  if (d.length >= 4) {
    const firstFour = Number(d.slice(0, 4));
    if (firstFour >= 2221 && firstFour <= 2720) return "Mastercard";
  }
  return "Unknown";
}

/** "4111111111111111" -> "4111 1111 1111 1111" (chunks of four, max 19 digits). */
export function formatCardNumber(raw: string): string {
  const d = cardDigits(raw).slice(0, 19);
  return (d.match(/.{1,4}/g) ?? []).join(" ");
}

/**
 * Luhn checksum: from the right, double every second digit (subtracting 9 when
 * the doubling exceeds 9); the total must be a multiple of 10.
 */
export function luhnValid(raw: string): boolean {
  const d = cardDigits(raw);
  if (d.length < 13 || d.length > 19) return false;
  let sum = 0;
  let double = false;
  for (let i = d.length - 1; i >= 0; i--) {
    let digit = Number(d[i]);
    if (double) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    double = !double;
  }
  return sum % 10 === 0;
}

/** Auto-format a typed expiry: digits -> "MM/YY". Partial input like "1" stays "1". */
export function formatExpiry(raw: string): string {
  const d = cardDigits(raw).slice(0, 4);
  if (d.length <= 2) return d;
  return `${d.slice(0, 2)}/${d.slice(2)}`;
}

/**
 * Expiry rules: must look like MM/YY, month 01–12, and not be in the past.
 * The current month is still valid (cards expire at end of that month).
 */
export function validateExpiry(value: string, now: Date = new Date()): string | null {
  const match = /^(\d{2})\/(\d{2})$/.exec(value.trim());
  if (!match) return "Enter the expiry as MM/YY, like 09/28";
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return "That month doesn't exist. Expiry months run 01 to 12.";
  if (year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1)) {
    return "This card has expired. Check the date on the card, or use another one.";
  }
  return null;
}

export function validateCardNumber(raw: string): string | null {
  const d = cardDigits(raw);
  if (!d) return "Enter the card number";
  if (d.length < 16) return "That card number looks short. It should be 16 digits — check for missing digits.";
  if (!luhnValid(d)) return "That card number doesn't check out. Please retype it carefully.";
  return null;
}

export function validateCvv(raw: string): string | null {
  const d = raw.trim();
  if (!d) return "Enter the 3-digit CVV on the back of the card";
  if (!/^\d{3}$/.test(d)) return "The CVV is the 3 digits on the back of your card.";
  return null;
}

export function validateCardName(raw: string): string | null {
  if (!raw.trim()) return "Enter the name printed on the card";
  return null;
}
