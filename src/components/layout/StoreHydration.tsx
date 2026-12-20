"use client";

import { useEffect } from "react";
import { useBagStore } from "@/store/bagStore";
import { useCheckoutStore } from "@/store/checkoutStore";
import { useOrderStore } from "@/store/orderStore";
import { useWishlistStore } from "@/store/wishlistStore";

/**
 * Rehydrates the persisted stores exactly once, on the client after mount.
 * Stores are created with `skipHydration: true` so the server render and the
 * first client paint agree (no hydration mismatch); everything persisted —
 * bag, coupon, wishlist, address, last order — lands here, then the bag is
 * sanitised against the live catalogue (dead ids dropped, dead coupon noticed).
 *
 * Awaited: zustand's rehydrate resolves asynchronously even with sync
 * localStorage, so sanitising must wait for the merge to land.
 */
export function StoreHydration() {
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      await Promise.all([
        useBagStore.persist.rehydrate(),
        useWishlistStore.persist.rehydrate(),
        useCheckoutStore.persist.rehydrate(),
        useOrderStore.persist.rehydrate(),
      ]);
      if (!cancelled) useBagStore.getState().sanitisePersisted();
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  return null;
}
