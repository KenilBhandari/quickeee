import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { STORAGE_KEY } from "@/config";
import type { Order } from "@/types";

/**
 * The last placed order — a frozen snapshot (lines + totals at pay time),
 * persisted separately from the bag so refreshing /success still shows it,
 * and so clearing the bag afterwards never touches the receipt.
 */
type OrderState = {
  order: Order | null;
  setOrder: (order: Order) => void;
};

export const useOrderStore = create<OrderState>()(
  persist(
    (set) => ({
      order: null,
      setOrder: (order) => set({ order }),
    }),
    {
      name: `${STORAGE_KEY}:order`,
      storage: createJSONStorage(() => window.localStorage),
      skipHydration: true,
      partialize: (s) => ({ order: s.order }) as OrderState,
    },
  ),
);
