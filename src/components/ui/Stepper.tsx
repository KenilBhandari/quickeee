"use client";

import { MAX_QTY, MIN_QTY } from "@/config";

/**
 * Quantity stepper: min 1 (remove button handles 0), max 10.
 * Disabled states at both ends; the value is an aria-live polite region
 * so quantity changes are announced ("Quantity 3").
 */
export function Stepper({
  qty,
  onChange,
  label,
}: {
  qty: number;
  onChange: (next: number) => void;
  label: string;
}) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button
        type="button"
        className="stepper-btn"
        disabled={qty <= MIN_QTY}
        onClick={() => onChange(qty - 1)}
        aria-label={`Decrease quantity of ${label}`}
      >
        −
      </button>
      <span className="stepper-value" aria-live="polite" aria-label={`Quantity ${qty}`}>
        {qty}
      </span>
      <button
        type="button"
        className="stepper-btn"
        disabled={qty >= MAX_QTY}
        onClick={() => onChange(qty + 1)}
        aria-label={`Increase quantity of ${label}`}
      >
        +
      </button>
    </div>
  );
}
