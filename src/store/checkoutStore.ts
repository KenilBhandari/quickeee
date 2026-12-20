import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { STORAGE_KEY } from "@/config";
import type { Address, LastPayment } from "@/types";

/**
 * Checkout preferences: saved addresses, the selected one, and the last-used
 * payment *kind* (type / UPI app / bank). Card numbers, CVVs, expiries and
 * typed UPI ids are NEVER stored here — they live only in checkout form state.
 */
const SEED_ADDRESSES: Address[] = [
  {
    id: "addr-home",
    name: "Kenil Bhandari",
    phone: "9876543210",
    pincode: "380001",
    line: "14, Satellite Orbit Society, Jodhpur Tekra",
    city: "Ahmedabad",
    state: "Gujarat",
  },
  {
    id: "addr-studio",
    name: "Kenil Bhandari (Studio)",
    phone: "9876543210",
    pincode: "380054",
    line: "2nd Floor, Dock 9 Creative Yard, Bodakdev",
    city: "Ahmedabad",
    state: "Gujarat",
  },
];

type CheckoutState = {
  addresses: Address[];
  selectedAddressId: string;
  lastPayment: LastPayment | null;
  selectAddress: (id: string) => void;
  addAddress: (address: Omit<Address, "id">) => string;
  rememberPayment: (last: LastPayment) => void;
};

export const useCheckoutStore = create<CheckoutState>()(
  persist(
    (set, get) => ({
      addresses: SEED_ADDRESSES,
      selectedAddressId: SEED_ADDRESSES[0].id,
      lastPayment: null,
      selectAddress: (id) => {
        if (get().addresses.some((a) => a.id === id)) set({ selectedAddressId: id });
      },
      addAddress: (address) => {
        const id = `addr-${Date.now().toString(36)}`;
        set((s) => ({ addresses: [...s.addresses, { ...address, id }], selectedAddressId: id }));
        return id;
      },
      rememberPayment: (last) => set({ lastPayment: last }),
    }),
    {
      name: `${STORAGE_KEY}:checkout`,
      storage: createJSONStorage(() => window.localStorage),
      skipHydration: true,
      partialize: (s) =>
        ({
          addresses: s.addresses,
          selectedAddressId: s.selectedAddressId,
          lastPayment: s.lastPayment,
        }) as CheckoutState,
    },
  ),
);
{}