"use client";

import { useSyncExternalStore } from "react";

/**
 * False during server render + first client paint, true after hydration.
 * Used to gate persisted-store UI (badge counts, totals) so React never
 * hydrates server HTML with different numbers than the client produces.
 * Implemented with useSyncExternalStore — the React-endorsed way to read
 * "are we on the client yet?" without setState-in-effect lint noise.
 */
const subscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export function useMounted(): boolean {
  return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
}
