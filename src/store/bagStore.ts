import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { COUPONS } from "@/data/coupons";
import { STORAGE_KEY } from "@/config";
import type { BagLine } from "@/types";
import { computeTotals } from "@/lib/pricing";
import { evaluateCoupon } from "@/lib/coupons";
import { clampQty, sanitiseBagLines, sanitiseCouponCode } from "@/lib/storage";
import { toast } from "./toastStore";

/**
 * Bag store. Persisted: lines + coupon code only. The undo buffer and any
 * notices live in memory only.
 *
 * Every mutation funnels through `commit()`, which re-validates the applied
 * coupon against the new subtotal: if the bag shrank below the coupon's
 * minimum (or the coupon expired), the coupon is removed automatically and
 * the user is told why — totals can never silently disagree.
 */
export type RemovedLine = { line: BagLine; index: number };

type BagState = {
  lines: BagLine[];
  couponCode: string | null;
  lastRemoved: RemovedLine | null;
  addLine: (productId: string, variantId: string, qty?: number) => void;
  setQty: (productId: string, variantId: string, qty: number) => void;
  removeLine: (productId: string, variantId: string) => void;
  undoRemove: () => void;
  clearUndo: () => void;
  changeVariant: (productId: string, fromVariantId: string, toVariantId: string) => void;
  applyCoupon: (code: string) => void;
  removeCoupon: () => void;
  clearBag: () => void;
  sanitisePersisted: () => void;
};

/** Re-check the coupon after a bag change. Returns the surviving code + optional notice. */
function revalidateCoupon(lines: BagLine[], couponCode: string | null): { couponCode: string | null; notice?: string } {
  if (!couponCode) return { couponCode: null };
  const coupon = COUPONS.find((c) => c.code === couponCode);
  if (!coupon) return { couponCode: null, notice: `${couponCode} was removed — that code no longer exists.` };
  const { sellingSubtotal } = computeTotals(lines, null);
  const check = evaluateCoupon(coupon, sellingSubtotal);
  if (check.eligible) return { couponCode };
  if (sellingSubtotal <= 0) {
    return { couponCode: null, notice: `${coupon.code} removed — your bag is empty.` };
  }
  const reason = check.reason.charAt(0).toLowerCase() + check.reason.slice(1);
  return { couponCode: null, notice: `${coupon.code} removed — ${reason}.` };
}

function upsertLine(lines: BagLine[], next: BagLine): BagLine[] {
  const idx = lines.findIndex((l) => l.productId === next.productId && l.variantId === next.variantId);
  if (idx === -1) return [...lines, { ...next, qty: clampQty(next.qty) }];
  const copy = [...lines];
  copy[idx] = { ...copy[idx], qty: clampQty(copy[idx].qty + next.qty) };
  return copy;
}

/**
 * Storage adapter that pre-validates JSON: a corrupt localStorage entry yields
 * null (→ initial state) instead of a thrown parse inside zustand.
 */
const safeStorage = {
  getItem: (name: string): string | null => {
    try {
      const raw = window.localStorage.getItem(name);
      if (raw) JSON.parse(raw); // throws on corrupt data — caught below
      return raw;
    } catch {
      return null;
    }
  },
  setItem: (name: string, value: string) => {
    try {
      window.localStorage.setItem(name, value);
    } catch {
      /* storage full/blocked — app keeps working in-memory */
    }
  },
  removeItem: (name: string) => {
    try {
      window.localStorage.removeItem(name);
    } catch {
      /* ignore */
    }
  },
};

export const useBagStore = create<BagState>()(
  persist(
    (set, get) => {
      const commit = (lines: BagLine[], extra: Partial<BagState> = {}) => {
        const { couponCode, notice } = revalidateCoupon(lines, get().couponCode);
        set({ lines, couponCode, ...extra });
        if (notice) toast(notice, "notice");
      };

      return {
        lines: [],
        couponCode: null,
        lastRemoved: null,

        addLine: (productId, variantId, qty = 1) => {
          commit(upsertLine(get().lines, { productId, variantId, qty }));
        },

        setQty: (productId, variantId, qty) => {
          const lines = get().lines.map((l) =>
            l.productId === productId && l.variantId === variantId ? { ...l, qty: clampQty(qty) } : l,
          );
          commit(lines);
        },

        removeLine: (productId, variantId) => {
          const lines = get().lines;
          const index = lines.findIndex((l) => l.productId === productId && l.variantId === variantId);
          if (index === -1) return;
          commit(lines.filter((_, i) => i !== index), { lastRemoved: { line: lines[index], index } });
        },

        undoRemove: () => {
          const removed = get().lastRemoved;
          if (!removed) return;
          const lines = [...get().lines];
          const existingIdx = lines.findIndex(
            (l) => l.productId === removed.line.productId && l.variantId === removed.line.variantId,
          );
          if (existingIdx >= 0) {
            lines[existingIdx] = {
              ...lines[existingIdx],
              qty: clampQty(lines[existingIdx].qty + removed.line.qty),
            };
          } else {
            lines.splice(Math.min(removed.index, lines.length), 0, removed.line);
          }
          commit(lines, { lastRemoved: null });
          toast("Item restored to your bag.");
        },

        clearUndo: () => set({ lastRemoved: null }),

        changeVariant: (productId, fromVariantId, toVariantId) => {
          if (fromVariantId === toVariantId) return;
          const lines = get().lines;
          const source = lines.find((l) => l.productId === productId && l.variantId === fromVariantId);
          if (!source) return;
          const withoutSource = lines.filter(
            (l) => !(l.productId === productId && l.variantId === fromVariantId),
          );
          // Changing onto a variant already in the bag merges quantities (capped at 10).
          commit(upsertLine(withoutSource, { productId, variantId: toVariantId, qty: source.qty }));
        },

        applyCoupon: (code) => set({ couponCode: code.toUpperCase() }),

        removeCoupon: () => set({ couponCode: null }),

        clearBag: () => set({ lines: [], couponCode: null, lastRemoved: null }),

        sanitisePersisted: () => {
          const cleanLines = sanitiseBagLines(get().lines);
          const { sellingSubtotal } = computeTotals(cleanLines, null);
          const { code, notice } = sanitiseCouponCode(get().couponCode, sellingSubtotal);
          set({ lines: cleanLines, couponCode: code, lastRemoved: null });
          if (notice) toast(notice, "notice");
        },
      };
    },
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => safeStorage),
      skipHydration: true, // Next.js: rehydrated client-side after mount (see StoreHydration)
      partialize: (s) => ({ lines: s.lines, couponCode: s.couponCode }) as BagState,
    },
  ),
);
