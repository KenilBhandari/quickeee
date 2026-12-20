import { describe, expect, it } from "vitest";
import {
  detectNetwork, formatCardNumber, formatExpiry, luhnValid, validateCvv, validateExpiry,
} from "./card";
import { validateUpiId } from "./upi";
import { GatewayDeclinedError, pay } from "./mockGateway";

const NOW = new Date("2026-12-20T12:00:00+05:30");

describe("card network detection", () => {
  it("Visa starts with 4", () => {
    expect(detectNetwork("4111 1111")).toBe("Visa");
  });
  it("Mastercard 51–55", () => {
    expect(detectNetwork("5100 0000")).toBe("Mastercard");
    expect(detectNetwork("5500 0000")).toBe("Mastercard");
  });
  it("Mastercard 2221–2720 range, incl. edges", () => {
    expect(detectNetwork("2221 0000")).toBe("Mastercard");
    expect(detectNetwork("2720 0000")).toBe("Mastercard");
    expect(detectNetwork("2220 0000")).not.toBe("Mastercard");
  });
  it("RuPay prefixes 60 / 65 / 81 / 82 / 508", () => {
    expect(detectNetwork("6521 0000")).toBe("RuPay");
    expect(detectNetwork("8100 0000")).toBe("RuPay");
    expect(detectNetwork("8200 0000")).toBe("RuPay");
    expect(detectNetwork("5080 0000")).toBe("RuPay");
  });
  it("unknown while too short", () => {
    expect(detectNetwork("")).toBe("Unknown");
    expect(detectNetwork("9")).toBe("Unknown");
  });
});

describe("luhn + formatting + expiry", () => {
  it("accepts the classic test Visa, rejects a mistyped digit", () => {
    expect(luhnValid("4111 1111 1111 1111")).toBe(true);
    expect(luhnValid("4111 1111 1111 1112")).toBe(false);
    expect(luhnValid("4000 0000 0000 0002")).toBe(true); // Luhn-valid, gateway declines it
  });
  it("groups in fours", () => {
    expect(formatCardNumber("4111111111111111")).toBe("4111 1111 1111 1111");
    expect(formatCardNumber("41111")).toBe("4111 1");
  });
  it("expiry auto-formats to MM/YY", () => {
    expect(formatExpiry("1228")).toBe("12/28");
    expect(formatExpiry("1")).toBe("1");
  });
  it("expiry validation: past rejected, month 13 rejected, current month ok", () => {
    expect(validateExpiry("12/25", NOW)).toContain("expired");
    expect(validateExpiry("13/28", NOW)).toContain("month");
    expect(validateExpiry("12/26", NOW)).toBeNull(); // current month (Dec 2026)
    expect(validateExpiry("01/27", NOW)).toBeNull();
    expect(validateExpiry("1228", NOW)).toContain("MM/YY");
  });
  it("cvv must be exactly 3 digits", () => {
    expect(validateCvv("123")).toBeNull();
    expect(validateCvv("12")).not.toBeNull();
    expect(validateCvv("12a")).not.toBeNull();
  });
});

describe("upi validation", () => {
  it("accepts well-formed ids", () => {
    expect(validateUpiId("name@okaxis")).toBeNull();
    expect(validateUpiId("kenil.bhandari@okhdfcbank")).toBeNull();
  });
  it("rejects malformed ids with a helpful message", () => {
    expect(validateUpiId("")).toContain("Enter your UPI ID");
    expect(validateUpiId("no-at-sign")).toContain("name@bank");
    expect(validateUpiId("a@b")).not.toBeNull();
  });
  it("fail@upi passes the validator — the gateway declines it (like a real bank)", () => {
    expect(validateUpiId("fail@upi")).toBeNull();
  });
});

describe("mock gateway", () => {
  it("succeeds for a normal UPI payment", async () => {
    await expect(pay({ method: "upi", upiId: "name@okaxis" }, 0)).resolves.toEqual({ status: "success" });
  });
  it("declines fail@upi", async () => {
    await expect(pay({ method: "upi", upiId: "fail@upi" }, 0)).rejects.toBeInstanceOf(GatewayDeclinedError);
  });
  it("declines the test-bank card 4000 0000 0000 0002, accepts 4111…", async () => {
    await expect(pay({ method: "card", cardNumber: "4000 0000 0000 0002" }, 0)).rejects.toBeInstanceOf(GatewayDeclinedError);
    await expect(pay({ method: "card", cardNumber: "4111 1111 1111 1111" }, 0)).resolves.toEqual({ status: "success" });
  });
  it("COD and net banking succeed", async () => {
    await expect(pay({ method: "cod" }, 0)).resolves.toEqual({ status: "success" });
    await expect(pay({ method: "netbanking", bank: "HDFC Bank" }, 0)).resolves.toEqual({ status: "success" });
  });
});
