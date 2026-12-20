import { describe, expect, it } from "vitest";
import { discountPercent, formatINR } from "./money";

describe("formatINR — Indian digit grouping", () => {
  it("formats the spec's exact cases", () => {
    expect(formatINR(0)).toBe("₹0");
    expect(formatINR(999)).toBe("₹999");
    expect(formatINR(1299)).toBe("₹1,299");
    expect(formatINR(12499)).toBe("₹12,499");
    expect(formatINR(123456)).toBe("₹1,23,456");
    expect(formatINR(1000000)).toBe("₹10,00,000");
  });

  it("truncates fractions — money is integer rupees", () => {
    expect(formatINR(1299.9)).toBe("₹1,299");
  });
});

describe("discountPercent", () => {
  it("rounds to the nearest whole percent", () => {
    expect(discountPercent(499, 999)).toBe(50);
    expect(discountPercent(899, 2499)).toBe(64);
    expect(discountPercent(2699, 2999)).toBe(10);
  });
});
