import { cardDigits } from "./card";

/**
 * Fake async gateway — no network, no real money, ever.
 * Failure rules from the brief:
 *  - UPI id `fail@upi` declines (case-insensitive).
 *  - Card number 4000 0000 0000 0002 declines (the classic test-bank decline).
 *  - Everything else succeeds; COD never touches this gateway path for failure.
 * The caller (checkout) owns the double-submit guard; this stays a pure promise.
 */

export type GatewayPayload =
  | { method: "upi"; upiId?: string; upiApp?: string }
  | { method: "card"; cardNumber?: string; savedCardLast4?: string }
  | { method: "netbanking"; bank: string }
  | { method: "cod" };

export type GatewayResult = { status: "success" };

export class GatewayDeclinedError extends Error {
  constructor() {
    super("Your bank declined this payment. You haven't been charged.");
    this.name = "GatewayDeclinedError";
  }
}

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function pay(payload: GatewayPayload, delayMs = 2400): Promise<GatewayResult> {
  await delay(delayMs);

  if (payload.method === "upi" && payload.upiId && payload.upiId.trim().toLowerCase() === "fail@upi") {
    throw new GatewayDeclinedError();
  }
  if (payload.method === "card" && payload.cardNumber) {
    if (cardDigits(payload.cardNumber) === "4000000000000002") {
      throw new GatewayDeclinedError();
    }
  }
  return { status: "success" };
}
{}