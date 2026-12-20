"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatDateTime, formatWeekdayDate } from "@/lib/dates";
import { formatINR } from "@/lib/money";
import { useBagStore } from "@/store/bagStore";
import { useOrderStore } from "@/store/orderStore";
import { useMounted } from "@/hooks/useMounted";
import { toast } from "@/store/toastStore";
import { PriceBreakdown } from "@/components/domain/PriceBreakdown";
import { ProductArt } from "@/components/domain/ProductArt";
import { ArrowRightIcon } from "@/components/ui/icons";

/**
 * Success screen — reads the frozen order snapshot, so every number here is
 * exactly what the user saw at checkout, even after a refresh. The bag is
 * cleared only when "Continue shopping" is pressed (spec §3.12).
 */
export function SuccessClient() {
  const mounted = useMounted();
  const router = useRouter();
  const order = useOrderStore((s) => s.order);
  const clearBag = useBagStore((s) => s.clearBag);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [shared, setShared] = useState(false);

  /* Route guard: no stored order → nothing to celebrate, back to the bay. */
  useEffect(() => {
    if (mounted && !order) router.replace("/");
  }, [mounted, order, router]);

  /* Move focus to the heading so screen readers announce the success. */
  useEffect(() => {
    if (mounted && order) headingRef.current?.focus();
  }, [mounted, order]);

  if (!mounted || !order) {
    return (
      <div aria-busy="true" className="page-loading">
        <p className="mono-label">RECOVERING YOUR RECEIPT…</p>
      </div>
    );
  }

  const isCod = order.paymentType === "cod";
  const continueShopping = () => {
    clearBag();
    router.push("/");
  };

  const shareReceipt = async () => {
    const text = [
      `Order ${order.id} · ${order.paymentLabel} · ${formatDateTime(order.placedAt)}`,
      ...order.lines.map((l) => `${l.name} (${l.variantLabel}) × ${l.qty} — ${formatINR(l.price * l.qty)}`),
      `Amount ${isCod ? "to pay on delivery" : "paid"}: ${formatINR(order.totals.amountPayable)}`,
      `Estimated delivery: ${formatWeekdayDate(order.estimatedDelivery)}`,
    ].join("\n");
    try {
      if (navigator.share) {
        await navigator.share({ title: `Order ${order.id}`, text });
        setShared(true);
        return;
      }
      throw new Error("no-share");
    } catch {
      try {
        await navigator.clipboard.writeText(text);
        setShared(true);
        toast("Receipt copied — paste it anywhere to keep it.", "success");
      } catch {
        toast("Sharing isn't available here — use Print receipt instead.", "notice");
      }
    }
  };

  return (
    <div role="status">
      <div className="success-hero">
        {/* animated stamp check — CSS draws the strokes; reduced-motion disables it */}
        <svg className="success-check" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
          <circle className="success-ring" cx="60" cy="60" r="52" />
          <path className="success-tick" d="M38 62 L54 78 L84 44" />
        </svg>
        <span className="success-stamp" aria-hidden="true">Payment accepted</span>
        <h1 className="page-title success-title" ref={headingRef} tabIndex={-1}>
          {isCod ? "Order placed. Cash at the door." : "Order confirmed — nice haul."}
        </h1>
        <p className="success-copy">
          {isCod
            ? "We've reserved your cargo. Keep the cash handy; our courier will land around the date below."
            : "Your (mock) payment went through and the cargo bay is packing. A receipt is printed below — this page survives a refresh, too."}
        </p>
      </div>

      <div className="success-layout">
        <section className="success-receipt" aria-labelledby="receipt-heading">
          <div className="receipt-head">
            <h2 id="receipt-heading" className="section-title">Receipt</h2>
            <p className="mono-label">{order.id}</p>
          </div>
          <dl className="receipt-meta">
            <div>
              <dt>Placed</dt>
              <dd>{formatDateTime(order.placedAt)}</dd>
            </div>
            <div>
              <dt>{isCod ? "To pay on delivery" : "Amount paid"}</dt>
              <dd className="receipt-amount">{formatINR(order.totals.amountPayable)}</dd>
            </div>
            <div>
              <dt>Payment</dt>
              <dd>{order.paymentLabel}</dd>
            </div>
            <div>
              <dt>Deliver to</dt>
              <dd>
                {order.address.name}, {order.address.line}, {order.address.city}, {order.address.state} — {order.address.pincode}
              </dd>
            </div>
            <div>
              <dt>Estimated delivery</dt>
              <dd>{formatWeekdayDate(order.estimatedDelivery)}</dd>
            </div>
          </dl>

          <ul className="success-items">
            {order.lines.map((line) => (
              <li key={`${line.productId}:${line.variantId}`} className="success-item">
                <span className="success-item-art" aria-hidden="true">
                  <ProductArt motif={line.motif} palette={line.palette} />
                </span>
                <span className="success-item-main">
                  <span className="success-item-name">{line.name}</span>
                  <span className="success-item-meta">
                    {line.brand} · {line.variantLabel} × {line.qty}
                  </span>
                </span>
                <span className="success-item-price">{formatINR(line.price * line.qty)}</span>
              </li>
            ))}
          </ul>

          <PriceBreakdown totals={order.totals} couponCode={order.coupon ?? null} />
        </section>

        <aside className="success-actions" aria-label="Next steps">
          <button type="button" className="btn btn-primary btn-block" onClick={continueShopping}>
            Continue shopping <ArrowRightIcon size={16} />
          </button>
          <button type="button" className="btn btn-ink btn-block" onClick={() => window.print()}>
            Print receipt
          </button>
          <button type="button" className="btn btn-ghost btn-block" onClick={shareReceipt}>
            {shared ? "Receipt copied / shared ✓" : "Share or copy receipt"}
          </button>
          <p className="success-note">
            Pressing <strong>Continue shopping</strong> clears your bag and coupon — this receipt
            stays saved on this device either way.
          </p>
          <p className="success-note">
            Changed your mind about the address? <Link href="/" className="inline-link">The bay is still open</Link>.
          </p>
        </aside>
      </div>
    </div>
  );
}
