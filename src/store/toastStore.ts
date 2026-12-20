import { create } from "zustand";

/**
 * Transient toast messages (memory only — never persisted).
 * Stores push here directly (e.g. coupon auto-removal), components push
 * for their own confirmations. ToastViewport renders + announces them.
 */
export type ToastKind = "success" | "notice" | "error";
export type ToastMessage = { id: number; text: string; kind: ToastKind };

type ToastState = {
  messages: ToastMessage[];
  pushToast: (text: string, kind?: ToastKind) => void;
  dismissToast: (id: number) => void;
};

let nextId = 1;

export const useToastStore = create<ToastState>((set, get) => ({
  messages: [],
  pushToast: (text, kind = "success") => {
    const id = nextId++;
    set((s) => ({ messages: [...s.messages.slice(-2), { id, text, kind }] }));
    setTimeout(() => get().dismissToast(id), 4600);
  },
  dismissToast: (id) =>
    set((s) => ({ messages: s.messages.filter((m) => m.id !== id) })),
}));

/** Convenience for non-React code (stores). */
export function toast(text: string, kind: ToastKind = "success") {
  useToastStore.getState().pushToast(text, kind);
}
