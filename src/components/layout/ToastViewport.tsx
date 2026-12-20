"use client";

import { useToastStore, type ToastKind } from "@/store/toastStore";
import { CloseIcon } from "../ui/icons";

const KIND_MARK: Record<ToastKind, string> = {
  success: "✓",
  notice: "!",
  error: "×",
};

/**
 * Fixed toast stack (above the footer, clear of sticky summary bars).
 * `role="status"` announces bag/coupon/payment outcomes to screen readers.
 */
export function ToastViewport() {
  const messages = useToastStore((s) => s.messages);
  const dismiss = useToastStore((s) => s.dismissToast);

  return (
    <div className="toast-stack" role="status" aria-live="polite" aria-atomic="false">
      {messages.map((m) => (
        <div key={m.id} className={`toast toast-${m.kind}`}>
          <span className="toast-mark" aria-hidden="true">{KIND_MARK[m.kind]}</span>
          <p className="toast-text">{m.text}</p>
          <button
            type="button"
            className="toast-close"
            onClick={() => dismiss(m.id)}
            aria-label={`Dismiss: ${m.text}`}
          >
            <CloseIcon />
          </button>
        </div>
      ))}
    </div>
  );
}
