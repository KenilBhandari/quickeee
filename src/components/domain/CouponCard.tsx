"use client";

import { useState } from "react";
import { evaluateCoupon } from "@/lib/coupons";
import { formatShortDate, isExpiringSoon } from "@/lib/dates";
import { formatINR } from "@/lib/money";
import { toast } from "@/store/toastStore";
import type { Coupon } from "@/types";
import { CopyIcon, CheckIcon } from "../ui/icons";

/**
 * Coupon ticket. Available cards show the exact saving ("Save ₹300 with this");
 * unavailable cards are muted with the reason in words, Apply disabled.
 * Terms use a native <details> disclosure (keyboard-friendly for free).
 */
export function CouponCard({
  coupon,
  sellingSubtotal,
  applied,
  isBest,
  onApply,
  onRemove,
}: {
  coupon: Coupon;
  sellingSubtotal: number;
  applied: boolean;
  isBest: boolean;
  onApply: (coupon: Coupon) => void;
  onRemove: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const result = evaluateCoupon(coupon, sellingSubtotal);
  const eligible = result.eligible;
  const isExpired = !eligible && result.reason.startsWith("Expired");

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(coupon.code);
      setCopied(true);
      toast(`${coupon.code} copied — paste it in your bag.`, "success");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast(`Copy this code: ${coupon.code}`, "notice");
    }
  };

  return (
    <article className={`coupon-card${eligible ? "" : " is-unavailable"}${applied ? " is-applied" : ""}`}>
      <div className="coupon-main">
        <div className="coupon-code-row">
          <code className="coupon-code">{coupon.code}</code>
          {isBest && eligible && !applied ? <span className="best-badge">Best offer</span> : null}
          {applied ? <span className="applied-badge">Applied</span> : null}
          {isExpiringSoon(coupon.expiresAt) && !isExpired ? (
            <span className="expiring-badge">Expiring soon</span>
          ) : null}
        </div>
        <h3 className="coupon-title">{coupon.title}</h3>
        <p className="coupon-desc">{coupon.description}</p>
        <p className="coupon-meta">
          Min. order {formatINR(coupon.minOrder)} ·{" "}
          {isExpired ? result.reason : `Expires ${formatShortDate(coupon.expiresAt)}`}
          {coupon.type === "percent" && coupon.maxDiscount
            ? ` · Max ${formatINR(coupon.maxDiscount)}`
            : ""}
        </p>

        {eligible && result.eligible ? (
          <p className="coupon-saving">Save {formatINR(result.discount)} with this</p>
        ) : (
          <p className="coupon-reason">{result.eligible ? "" : result.reason}</p>
        )}

        <details className="coupon-terms">
          <summary>Terms &amp; conditions</summary>
          <ul>
            {coupon.terms.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </details>
      </div>

      <div className="coupon-actions">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={copyCode}
          aria-label={`Copy coupon code ${coupon.code}`}
        >
          {copied ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
          {copied ? "Copied" : "Copy"}
        </button>
        {applied ? (
          <button type="button" className="btn btn-ink btn-sm" onClick={onRemove}>
            Remove
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!eligible}
            onClick={() => onApply(coupon)}
            aria-label={!eligible ? `Apply ${coupon.code} (unavailable: ${result.eligible ? "" : result.reason})` : `Apply ${coupon.code}`}
          >
            Apply {coupon.code}
          </button>
        )}
      </div>
    </article>
  );
}
