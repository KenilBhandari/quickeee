import { beforeEach, describe, expect, it } from "vitest";
import { useBagStore } from "./bagStore";
import { useToastStore } from "./toastStore";
import { sanitiseBagLines } from "@/lib/storage";

const reset = () => {
  localStorage.clear();
  useBagStore.setState({ lines: [], couponCode: null, lastRemoved: null });
  useToastStore.setState({ messages: [] });
};

const PROD = "meteorite-weight"; // ₹2,499
const VARIANTS = ["mw-lunar", "mw-mars"];

beforeEach(reset);

describe("bag store lines", () => {
  it("adding the same product+variant increments; qty clamps at 10", () => {
    const s = useBagStore.getState();
    s.addLine(PROD, VARIANTS[0]);
    s.addLine(PROD, VARIANTS[0]);
    s.addLine(PROD, VARIANTS[0], 20);
    const lines = useBagStore.getState().lines;
    expect(lines).toHaveLength(1);
    expect(lines[0].qty).toBe(10);
  });

  it("different variants are separate lines", () => {
    const s = useBagStore.getState();
    s.addLine(PROD, VARIANTS[0]);
    s.addLine(PROD, VARIANTS[1]);
    expect(useBagStore.getState().lines).toHaveLength(2);
  });

  it("changeVariant merges into an existing line, capped at 10", () => {
    const s = useBagStore.getState();
    s.addLine(PROD, VARIANTS[0], 7);
    s.addLine(PROD, VARIANTS[1], 6);
    s.changeVariant(PROD, VARIANTS[0], VARIANTS[1]);
    const lines = useBagStore.getState().lines;
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ variantId: VARIANTS[1], qty: 10 });
  });

  it("setQty clamps to 1..10", () => {
    const s = useBagStore.getState();
    s.addLine(PROD, VARIANTS[0], 3);
    s.setQty(PROD, VARIANTS[0], 99);
    expect(useBagStore.getState().lines[0].qty).toBe(10);
    s.setQty(PROD, VARIANTS[0], 0);
    expect(useBagStore.getState().lines[0].qty).toBe(1);
  });

  it("remove + undo restores the line at its original index", () => {
    const s = useBagStore.getState();
    s.addLine(PROD, VARIANTS[0], 2);
    s.addLine("cosmic-chai", "cc-masala", 1);
    s.removeLine(PROD, VARIANTS[0]);
    expect(useBagStore.getState().lines.map((l) => l.productId)).toEqual(["cosmic-chai"]);
    s.undoRemove();
    expect(useBagStore.getState().lines.map((l) => l.productId)).toEqual([PROD, "cosmic-chai"]);
  });
});

describe("coupon auto-revalidation", () => {
  it("removing quantity below the coupon minimum removes the coupon + toasts", () => {
    const s = useBagStore.getState();
    s.addLine(PROD, VARIANTS[0], 1); // ₹2,499 — FLAT200 needs ₹1,499
    s.applyCoupon("FLAT200");
    expect(useBagStore.getState().couponCode).toBe("FLAT200");

    s.removeLine(PROD, VARIANTS[0]); // bag empty -> coupon must go
    expect(useBagStore.getState().couponCode).toBeNull();
    const texts = useToastStore.getState().messages.map((m) => m.text).join(" ");
    expect(texts).toContain("FLAT200 removed");
  });

  it("a still-eligible coupon survives a quantity change", () => {
    const s = useBagStore.getState();
    s.addLine("dish-speaker", "ds-brushed", 1); // ₹12,499
    s.applyCoupon("MEGA500");
    s.addLine("cosmic-chai", "cc-masala", 1);
    expect(useBagStore.getState().couponCode).toBe("MEGA500");
  });

  it("clearBag empties lines and coupon (used by Continue shopping)", () => {
    const s = useBagStore.getState();
    s.addLine(PROD, VARIANTS[0]);
    s.applyCoupon("FIRST10");
    s.clearBag();
    expect(useBagStore.getState().lines).toEqual([]);
    expect(useBagStore.getState().couponCode).toBeNull();
  });
});

describe("storage sanitisation", () => {
  it("drops unknown products/variants and clamps quantities", () => {
    const clean = sanitiseBagLines([
      { productId: PROD, variantId: VARIANTS[0], qty: 42 },
      { productId: "does-not-exist", variantId: "x", qty: 1 },
      { productId: PROD, variantId: "nope", qty: 1 },
      { productId: PROD, variantId: VARIANTS[0], qty: 3 }, // duplicate merges, clamps at 10
      "garbage",
      null,
    ]);
    expect(clean).toEqual([{ productId: PROD, variantId: VARIANTS[0], qty: 10 }]);
  });

  it("non-array persisted data resets to an empty bag, never throws", () => {
    expect(sanitiseBagLines("corrupt")).toEqual([]);
    expect(sanitiseBagLines(undefined)).toEqual([]);
    expect(sanitiseBagLines({ lines: [] })).toEqual([]);
  });

  it("hydrating corrupt localStorage leaves a usable empty store", () => {
    localStorage.setItem("quickeee:v1", "{not json!!!");
    useBagStore.setState({ lines: [{ productId: "ghost", variantId: "x", qty: 1 }], couponCode: "OLDIE50" });
    useBagStore.getState().sanitisePersisted();
    const s = useBagStore.getState();
    expect(s.lines).toEqual([]);
    expect(s.couponCode).toBeNull();
  });
});
