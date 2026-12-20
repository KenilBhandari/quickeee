import { formatINR } from "@/lib/money";
import type { Totals } from "@/types";

/**
 * The price breakdown shown (identically) on bag, checkout and success.
 * Numbers come from the order snapshot's Totals on success, and from
 * useTotals() elsewhere — components never recompute money themselves.
 */
export function PriceBreakdown({
  totals,
  couponCode,
  showSavings = false,
}: {
  totals: Totals;
  couponCode?: string | null;
  showSavings?: boolean;
}) {
  return (
    <div className="breakdown">
      <dl className="breakdown-rows">
        <div className="breakdown-row">
          <dt>Total MRP</dt>
          <dd>{formatINR(totals.totalMRP)}</dd>
        </div>
        <div className="breakdown-row is-good">
          <dt>Discount on MRP</dt>
          <dd>−{formatINR(totals.productDiscount)}</dd>
        </div>
        {totals.couponDiscount > 0 ? (
          <div className="breakdown-row is-good">
            <dt>Coupon{couponCode ? ` (${couponCode})` : ""}</dt>
            <dd>−{formatINR(totals.couponDiscount)}</dd>
          </div>
        ) : null}
        <div className="breakdown-row">
          <dt>Delivery</dt>
          <dd>
            {totals.deliveryFee === 0 ? (
              <span className="free-text">FREE</span>
            ) : (
              formatINR(totals.deliveryFee)
            )}
          </dd>
        </div>
      </dl>
      <div className="breakdown-total">
        <span>Amount payable</span>
        <span className="breakdown-total-value">{formatINR(totals.amountPayable)}</span>
      </div>
      {showSavings && totals.totalSavings > 0 ? (
        <p className="savings-banner">
          You&apos;re saving {formatINR(totals.totalSavings)} on this order
        </p>
      ) : null}
    </div>
  );
}
