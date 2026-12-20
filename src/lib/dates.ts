/**
 * All dates render in en-IN, 12-hour time (spec §3.13).
 * Order placed:  "20 Dec 2026, 4:32 pm"
 * Estimated:     "Wed, 23 Dec"  (+3 days, or +2 when selling subtotal > ₹999)
 */

export function formatDateTime(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  const day = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(date);
  const time = new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
  return `${day}, ${time.toLowerCase()}`;
}

export function formatShortDate(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(date);
}

export function formatWeekdayDate(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  return new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short" }).format(date);
}

export function estimatedDeliveryDate(sellingSubtotal: number, from: Date = new Date()): Date {
  const days = sellingSubtotal > 999 ? 2 : 3;
  const date = new Date(from);
  date.setDate(date.getDate() + days);
  return date;
}

export function isExpired(expiresAtIso: string, now: Date = new Date()): boolean {
  return new Date(expiresAtIso).getTime() < now.getTime();
}

/** "Expiring soon" = expires within 3 days (and hasn't yet). */
export function isExpiringSoon(expiresAtIso: string, now: Date = new Date()): boolean {
  const ms = new Date(expiresAtIso).getTime() - now.getTime();
  return ms >= 0 && ms <= 3 * 24 * 60 * 60 * 1000;
}

export function makeOrderId(now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const ymd = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase().replace(/[^A-Z0-9]/g, "X").padEnd(4, "X");
  return `QK-${ymd}-${suffix}`;
}
