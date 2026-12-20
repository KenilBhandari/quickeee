"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { COUPONS } from "@/data/coupons";
import { bestCoupon, evaluateCoupon, validateManualCode } from "@/lib/coupons";
import { formatINR } from "@/lib/money";
import { useBagStore } from "@/store/bagStore";
import { useTotals } from "@/hooks/useTotals";
import { useMounted } from "@/hooks/useMounted";
import { toast } from "@/store/toastStore";
import type { Coupon } from "@/types";
import { CouponCard } from "@/components/domain/CouponCard";
import { ArrowRightIcon } from "@/components/ui/icons";

/**
 * Coupons screen. Availability is computed live against the current bag
 * subtotal: cards slide between Available / Not right now as the bag changes,
 * each unavailable card naming exactly what it needs ("Add ₹240 more…").
 */
export function CouponsClient() {
  const mounted = useMounted();
  const router = useRouter();
  const { totals } = useTotals();
  const couponCode = useBagStore((s) => s.couponCode);
  const applyCoupon = useBagStore((s) => s.applyCoupon);
  const removeCoupon = useBagStore((s) => s.removeCoupon);

  const [manualCode, setManualCode] = useState("");
  const [manualError, setManualError] = useState<string | null>(null);

  const subtotal = totals.sellingSubtotal;

  const { available, unavailable, bestCode } = useMemo(() => {
    const evaluated = COUPONS.map((coupon) => ({ coupon, result: evaluateCoupon(coupon, subtotal) }));
    const avail = evaluated
      .filter((e) => e.result.eligible)
      .sort((a, b) => (b.result.eligible && a.result.eligible ? b.result.discount - a.result.discount : 0));
    const best = bestCoupon(COUPONS, subtotal);
    return {
      available: avail.map((e) => e.coupon),
      unavailable: evaluated.filter((e) => !e.result.eligible).map((e) => e.coupon),
      bestCode: best?.coupon.code ?? null,
    };
  }, [subtotal]);

  const applyAndReturn = (coupon: Coupon) => {
    const check = evaluateCoupon(coupon, subtotal);
    if (!check.eligible) {
      toast(check.reason, "error");
      return;
    }
    applyCoupon(coupon.code);
    toast(`${coupon.code} applied — you saved ${formatINR(check.discount)}`, "success");
    router.push("/bag");
  };

  const removeApplied = () => {
    if (!couponCode) return;
    removeCoupon();
    toast(`${couponCode} removed.`, "notice");
  };

  const submitManual = (e: FormEvent) => {
    e.preventDefault();
    const result = validateManualCode(manualCode, subtotal);
    if (!result.ok) {
      setManualError(result.error);
      return;
    }
    setManualError(null);
    applyCoupon(result.coupon.code);
    const check = evaluateCoupon(result.coupon, subtotal);
    const saved = check.eligible ? check.discount : 0;
    toast(`${result.coupon.code} applied — you saved ${formatINR(saved)}`, "success");
    router.push("/bag");
  };

  if (!mounted) {
    return (
      <div aria-busy="true" className="page-loading">
        <p className="mono-label">CHECKING WHICH OFFERS FIT YOUR BAG…</p>
      </div>
    );
  }

  return (
    <>
      <p className="mono-label">FLIGHT DEALS · ONE COUPON PER ORDER</p>
      <h1 className="page-title">Coupons</h1>
      <p className="page-intro">
        Honest math, printed on every ticket: the exact saving, the minimum it needs, and — when
        it can&apos;t apply yet — precisely how much more your bag needs. Only one coupon rides at
        a time; applying a new one retires the old.
      </p>

      {subtotal <= 0 ? (
        <p className="notice-banner" role="status">
          Your bag is empty right now, so every offer is waiting on cargo.{" "}
          <Link href="/" className="inline-link">Browse the salvage bay</Link> — you can still copy
          a code for later.
        </p>
      ) : (
        <p className="notice-banner" role="status">
          Working on a subtotal of <strong>{formatINR(subtotal)}</strong>. Add or remove items and
          these offers re-sort themselves.
        </p>
      )}

      {/* manual entry */}
      <form className="manual-code" onSubmit={submitManual} noValidate>
        <div className="manual-code-field">
          <label htmlFor="coupon-manual" className="mono-label">Have a code?</label>
          <input
            id="coupon-manual"
            type="text"
            className="text-input code-input"
            placeholder="Type it like SAVE15"
            value={manualCode}
            onChange={(e) => {
              setManualCode(e.target.value);
              if (manualError) setManualError(null); // error clears as you type
            }}
            aria-invalid={manualError ? true : undefined}
            aria-describedby={manualError ? "coupon-manual-error" : undefined}
            autoComplete="off"
            autoCapitalize="characters"
          />
          {manualError ? (
            <p id="coupon-manual-error" className="field-error" role="alert">
              <span aria-hidden="true">⚠ </span>
              {manualError}
            </p>
          ) : (
            <p className="field-hint">Spelling, capitals and spacing don&apos;t matter — we&apos;ll tidy it.</p>
          )}
        </div>
        <button type="submit" className="btn btn-ink manual-code-btn">
          Apply code <ArrowRightIcon size={16} />
        </button>
      </form>

      <section aria-labelledby="available-heading" className="coupon-section">
        <h2 id="available-heading" className="section-title">
          Available now <span className="section-count">{available.length}</span>
        </h2>
        {available.length === 0 ? (
          <p className="coupon-empty">
            Nothing fits this bag yet. Every ticket below says exactly what it needs — add that
            much more and watch it unlock.
          </p>
        ) : (
          <div className="coupon-list">
            {available.map((coupon) => (
              <CouponCard
                key={coupon.code}
                coupon={coupon}
                sellingSubtotal={subtotal}
                applied={couponCode === coupon.code}
                isBest={bestCode === coupon.code}
                onApply={applyAndReturn}
                onRemove={removeApplied}
              />
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="unavailable-heading" className="coupon-section">
        <h2 id="unavailable-heading" className="section-title">
          Not right now <span className="section-count">{unavailable.length}</span>
        </h2>
        <div className="coupon-list">
          {unavailable.map((coupon) => (
            <CouponCard
              key={coupon.code}
              coupon={coupon}
              sellingSubtotal={subtotal}
              applied={couponCode === coupon.code}
              isBest={false}
              onApply={applyAndReturn}
              onRemove={removeApplied}
            />
          ))}
        </div>
      </section>
    </>
  );
}
