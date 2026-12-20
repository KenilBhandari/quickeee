"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getProduct, getVariant } from "@/data/products";
import { formatINR } from "@/lib/money";
import { useBagStore } from "@/store/bagStore";
import { useTotals } from "@/hooks/useTotals";
import { useMounted } from "@/hooks/useMounted";
import { useWishlistStore } from "@/store/wishlistStore";
import { toast } from "@/store/toastStore";
import type { BagLine, Product } from "@/types";
import { PriceBreakdown } from "@/components/domain/PriceBreakdown";
import { ProductArt } from "@/components/domain/ProductArt";
import { VariantSheet } from "@/components/domain/VariantSheet";
import { Stepper } from "@/components/ui/Stepper";
import { ArrowRightIcon, TruckIcon } from "@/components/ui/icons";

type ChangingLine = { product: Product; line: BagLine } | null;

/** Custom empty-bag illustration: an open salvage crate adrift in its own orbit. */
function EmptyBagArt() {
  return (
    <svg className="empty-bag-art" viewBox="0 0 420 260" aria-hidden="true" focusable="false">
      <ellipse cx="210" cy="140" rx="176" ry="62" fill="none" stroke="#1A1712" strokeWidth="3" strokeDasharray="3 10" transform="rotate(-8 210 140)" />
      <circle cx="352" cy="96" r="9" fill="#FF4A1C" stroke="#1A1712" strokeWidth="3" />
      <circle cx="66" cy="84" r="5" fill="#1A1712" />
      <path d="M60 60 l0 14 M53 67 h14" stroke="#1A1712" strokeWidth="3" strokeLinecap="round" />
      {/* crate */}
      <g stroke="#1A1712" strokeWidth="6" strokeLinejoin="round">
        <path d="M140 118 L280 118 L292 216 L128 216 Z" fill="#C8E64A" />
        <path d="M140 118 L122 92 M280 118 L298 92" fill="none" />
        <rect x="112" y="78" width="84" height="30" rx="6" fill="#FFF6E9" transform="rotate(-8 154 93)" />
        <rect x="232" y="70" width="70" height="30" rx="6" fill="#FFC53D" transform="rotate(9 267 85)" />
        <path d="M128 216 L140 118 M292 216 L280 118" strokeWidth="4" />
        <path d="M134 160 H286" strokeWidth="4" />
      </g>
      <path d="M186 138 q24 -22 48 0" fill="none" stroke="#1A1712" strokeWidth="5" strokeLinecap="round" />
      <circle cx="210" cy="186" r="7" fill="#1A1712" />
      <text x="210" y="252" textAnchor="middle" fontFamily="var(--font-mono)" fontSize="13" letterSpacing="3" fill="#1A1712">
        CARGO BAY: EMPTY
      </text>
    </svg>
  );
}

export function BagClient() {
  const mounted = useMounted();
  const lines = useBagStore((s) => s.lines);
  const couponCode = useBagStore((s) => s.couponCode);
  const setQty = useBagStore((s) => s.setQty);
  const removeLine = useBagStore((s) => s.removeLine);
  const undoRemove = useBagStore((s) => s.undoRemove);
  const clearUndo = useBagStore((s) => s.clearUndo);
  const lastRemoved = useBagStore((s) => s.lastRemoved);
  const changeVariant = useBagStore((s) => s.changeVariant);
  const removeCoupon = useBagStore((s) => s.removeCoupon);
  const wishlistIds = useWishlistStore((s) => s.ids);
  const toggleWishlist = useWishlistStore((s) => s.toggle);
  const { totals, coupon } = useTotals();
  const [changing, setChanging] = useState<ChangingLine>(null);

  // Undo window: ~6 seconds, then the buffer clears itself.
  useEffect(() => {
    if (!lastRemoved) return;
    const t = setTimeout(() => clearUndo(), 6000);
    return () => clearTimeout(t);
  }, [lastRemoved, clearUndo]);

  if (!mounted) {
    return (
      <div aria-busy="true" className="page-loading">
        <p className="mono-label">OPENING YOUR CARGO BAY…</p>
      </div>
    );
  }

  const resolved = lines
    .map((line) => ({ line, product: getProduct(line.productId) }))
    .filter((r): r is { line: BagLine; product: Product } => Boolean(r.product));

  const removedProduct = lastRemoved ? getProduct(lastRemoved.line.productId) : undefined;
  const undoBanner = lastRemoved && removedProduct ? (
    <div className="undo-banner" role="status">
      <p>
        Removed <strong>{removedProduct.name}</strong>.
      </p>
      <button type="button" className="btn btn-ink btn-sm" onClick={() => undoRemove()}>
        Undo
      </button>
      <button type="button" className="link-btn" onClick={clearUndo}>
        Dismiss
      </button>
    </div>
  ) : null;

  if (resolved.length === 0) {
    return (
      <>
        {undoBanner}
        <div className="empty-state empty-bag">
        <EmptyBagArt />
        <h1 className="empty-title">Your crate is floating empty.</h1>
        <p className="empty-copy">
          No salvage aboard yet. The bay is full of flight jackets, dish speakers and other
          gloriously unnecessary space junk — go claim some before it re-enters.
        </p>
          <Link href="/" className="btn btn-primary">
            Browse the salvage bay <ArrowRightIcon size={16} />
          </Link>
        </div>
      </>
    );
  }

  const freePct = Math.min(100, (totals.sellingSubtotal / 1000) * 100);

  return (
    <>
      <p className="mono-label">CARGO MANIFEST · {totals.itemCount} {totals.itemCount === 1 ? "ITEM" : "ITEMS"}</p>
      <h1 className="page-title">Your bag</h1>

      {undoBanner}

      <div className="bag-layout">
        <section aria-label="Bag items" className="bag-lines">
          {resolved.map(({ line, product }) => {
            const variant = getVariant(product, line.variantId);
            const lineTotal = product.price * line.qty;
            const inWishlist = wishlistIds.includes(product.id);
            return (
              <article key={`${line.productId}:${line.variantId}`} className="bag-line">
                <div className="bag-line-art">
                  <ProductArt motif={product.motif} palette={product.palette} />
                </div>
                <div className="bag-line-main">
                  <p className="product-brand">{product.brand}</p>
                  <h2 className="bag-line-name">{product.name}</h2>
                  <button
                    type="button"
                    className="variant-pill"
                    onClick={() => setChanging({ product, line })}
                    aria-label={`Change variant, currently ${variant?.label ?? line.variantId}`}
                  >
                    {product.variantType}: <strong>{variant?.label ?? "—"}</strong>
                    <span aria-hidden="true"> ⇅</span>
                  </button>
                  <p className="bag-line-unit">
                    {formatINR(product.price)}{" "}
                    <s className="was">{formatINR(product.mrp)}</s> each
                  </p>
                  <div className="bag-line-controls">
                    <Stepper
                      qty={line.qty}
                      label={product.name}
                      onChange={(qty) => setQty(line.productId, line.variantId, qty)}
                    />
                    <p className="bag-line-total" aria-label={`Line total ${formatINR(lineTotal)}`}>
                      {formatINR(lineTotal)}
                    </p>
                  </div>
                  <div className="bag-line-actions">
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => {
                        removeLine(line.productId, line.variantId);
                        toast(`${product.name} removed from your bag.`, "notice");
                      }}
                    >
                      Remove
                    </button>
                    <span aria-hidden="true" className="action-sep">·</span>
                    <button
                      type="button"
                      className="link-btn"
                      onClick={() => {
                        if (!inWishlist) toggleWishlist(product.id);
                        toast(
                          inWishlist
                            ? `${product.name} is already in your wishlist.`
                            : `${product.name} moved to your wishlist — it stays in your bag too.`,
                          "notice",
                        );
                      }}
                    >
                      {inWishlist ? "In wishlist" : "Move to wishlist"}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}

          {/* free-delivery progress */}
          <div className="delivery-nudge">
            <p className="delivery-nudge-text">
              <TruckIcon size={18} />{" "}
              {totals.freeDeliveryGap > 0 ? (
                <>
                  Add <strong>{formatINR(totals.freeDeliveryGap)} more</strong> for free delivery
                </>
              ) : (
                <strong>You&apos;ve unlocked free delivery</strong>
              )}
            </p>
            <div
              className="progress-track"
              role="progressbar"
              aria-valuenow={Math.round(freePct)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progress to free delivery"
            >
              <div className="progress-fill" style={{ width: `${freePct}%` }} />
            </div>
            <p className="delivery-nudge-sub">
              {totals.sellingSubtotal > 999
                ? "Over ₹999, everything ships free. Nice haul."
                : "Free delivery starts once your subtotal crosses ₹999."}
            </p>
          </div>
        </section>

        {/* summary column */}
        <aside className="summary-panel" aria-label="Price summary">
          {couponCode && coupon ? (
            <div className="applied-coupon">
              <div>
                <p className="mono-label">COUPON APPLIED</p>
                <p className="applied-coupon-code">
                  {couponCode} <span className="is-good">−{formatINR(totals.couponDiscount)}</span>
                </p>
              </div>
              <button
                type="button"
                className="link-btn"
                onClick={() => {
                  removeCoupon();
                  toast(`${couponCode} removed.`, "notice");
                }}
              >
                Remove
              </button>
            </div>
          ) : (
            <Link href="/coupons" className="coupon-row-link">
              <span>
                <strong>Apply a coupon</strong>
                <span className="coupon-row-sub">45 seconds in Coupons — best offer is marked</span>
              </span>
              <ArrowRightIcon size={18} />
            </Link>
          )}

          <PriceBreakdown totals={totals} couponCode={couponCode} showSavings />
          <Link href="/checkout" className="btn btn-primary btn-block summary-cta">
            Proceed to checkout · {formatINR(totals.amountPayable)}
          </Link>
          <p className="summary-note">Taxes included. Mock store — nothing is really charged.</p>
        </aside>
      </div>

      {/* sticky mobile CTA (sits above the footer via CSS) */}
      <div className="sticky-bar">
        <div className="sticky-bar-text">
          <span className="mono-label">PAYABLE</span>
          <span className="sticky-bar-value">{formatINR(totals.amountPayable)}</span>
        </div>
        <Link href="/checkout" className="btn btn-primary sticky-bar-btn">
          Proceed to checkout <ArrowRightIcon size={16} />
        </Link>
      </div>

      {changing ? (
        <VariantSheet
          key={`${changing.product.id}:${changing.line.variantId}`}
          product={changing.product}
          mode="change"
          currentVariantId={changing.line.variantId}
          onClose={() => setChanging(null)}
          onConfirm={(variantId) => {
            changeVariant(changing.product.id, changing.line.variantId, variantId);
            const label = changing.product.variants.find((v) => v.id === variantId)?.label ?? "";
            toast(`Variant changed to ${label}.`, "success");
            setChanging(null);
          }}
        />
      ) : null}
    </>
  );
}
