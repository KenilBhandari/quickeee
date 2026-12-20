"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ALL_BANKS, POPULAR_BANKS } from "@/data/banks";
import { getProduct, getVariant } from "@/data/products";
import { COD_LIMIT } from "@/config";
import { formatINR } from "@/lib/money";
import {
  detectNetwork, formatCardNumber, formatExpiry, validateCardName, validateCardNumber, validateCvv, validateExpiry,
} from "@/lib/payment/card";
import { pay, GatewayDeclinedError } from "@/lib/payment/mockGateway";
import { UPI_APPS, validateUpiId, type UpiApp } from "@/lib/payment/upi";
import { useBagStore } from "@/store/bagStore";
import { useCheckoutStore } from "@/store/checkoutStore";
import { useOrderStore } from "@/store/orderStore";
import { useTotals } from "@/hooks/useTotals";
import { useMounted } from "@/hooks/useMounted";
import { toast } from "@/store/toastStore";
import { formatWeekdayDate, makeOrderId, estimatedDeliveryDate } from "@/lib/dates";
import type { Address, Order, PaymentMethodType, SnapshotLine } from "@/types";
import { PriceBreakdown } from "@/components/domain/PriceBreakdown";
import { ProductArt } from "@/components/domain/ProductArt";
import { AlertIcon, CheckIcon, LockIcon, ShieldIcon } from "@/components/ui/icons";

const METHODS: { type: PaymentMethodType; title: string; blurb: string }[] = [
  { type: "upi", title: "UPI", blurb: "GPay, PhonePe, Paytm or any UPI ID" },
  { type: "card", title: "Card", blurb: "Visa, Mastercard, RuPay — credit or debit" },
  { type: "netbanking", title: "Net banking", blurb: "Pay straight from your bank" },
  { type: "cod", title: "Cash on delivery", blurb: "Pay at your door, orders under ₹5,000" },
];

/** Mock saved cards — static objects with masked numbers, never user-entered data. */
const SAVED_CARDS = [
  { id: "saved-visa", network: "Visa", label: "Visa •••• 4242", last4: "4242" },
  { id: "saved-rupay", network: "RuPay", label: "RuPay •••• 6071", last4: "6071" },
] as const;

type CardFields = { number: string; name: string; expiry: string; cvv: string };
type AddressForm = Omit<Address, "id">;

const EMPTY_CARD: CardFields = { number: "", name: "", expiry: "", cvv: "" };
const EMPTY_ADDRESS: AddressForm = { name: "", phone: "", pincode: "", line: "", city: "", state: "" };

function validateAddress(values: AddressForm): Partial<Record<keyof AddressForm, string>> {
  const errors: Partial<Record<keyof AddressForm, string>> = {};
  if (!values.name.trim()) errors.name = "Tell us whose name the parcel should carry";
  const phone = values.phone.replace(/\D/g, "");
  if (!/^[6-9]\d{9}$/.test(phone)) errors.phone = "Enter a 10-digit mobile number starting with 6, 7, 8 or 9";
  if (!/^\d{6}$/.test(values.pincode.trim())) errors.pincode = "Pincode is 6 digits — check for a missing or extra digit";
  if (!values.line.trim()) errors.line = "Add the house/flat and street so the courier can find you";
  if (!values.city.trim()) errors.city = "Add your city";
  if (!values.state.trim()) errors.state = "Add your state";
  return errors;
}

export function CheckoutClient() {
  const mounted = useMounted();
  const router = useRouter();
  const { totals } = useTotals();
  const lines = useBagStore((s) => s.lines);
  const couponCode = useBagStore((s) => s.couponCode);

  const addresses = useCheckoutStore((s) => s.addresses);
  const selectedAddressId = useCheckoutStore((s) => s.selectedAddressId);
  const selectAddress = useCheckoutStore((s) => s.selectAddress);
  const addAddress = useCheckoutStore((s) => s.addAddress);
  const rememberPayment = useCheckoutStore((s) => s.rememberPayment);
  const lastPayment = useCheckoutStore((s) => s.lastPayment);
  const setOrder = useOrderStore((s) => s.setOrder);

  const selectedAddress = useMemo(
    () => addresses.find((a) => a.id === selectedAddressId) ?? addresses[0],
    [addresses, selectedAddressId],
  );

  /* ---------- payment state (session only — never persisted) ---------- */
  const [method, setMethod] = useState<PaymentMethodType>(lastPayment?.type ?? "upi");
  const [upiApp, setUpiApp] = useState<UpiApp | null>(
    lastPayment?.type === "upi" && lastPayment.upiApp ? (lastPayment.upiApp as UpiApp) : null,
  );
  const [upiId, setUpiId] = useState("");
  const [upiTouched, setUpiTouched] = useState(false);

  const [cardSource, setCardSource] = useState<"saved" | "new">("new");
  const [savedCardId, setSavedCardId] = useState<string>(SAVED_CARDS[0].id);
  const [savedCvv, setSavedCvv] = useState("");
  const [savedCvvTouched, setSavedCvvTouched] = useState(false);
  const [card, setCard] = useState<CardFields>(EMPTY_CARD);
  const [cardTouched, setCardTouched] = useState<Partial<Record<keyof CardFields, boolean>>>({});

  const [bank, setBank] = useState<string>(lastPayment?.type === "netbanking" ? (lastPayment.bank ?? "") : "");
  const [bankQuery, setBankQuery] = useState("");

  /* ---------- address form state ---------- */
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addressForm, setAddressForm] = useState<AddressForm>(EMPTY_ADDRESS);
  const [addressErrors, setAddressErrors] = useState<Partial<Record<keyof AddressForm, string>>>({});

  /* ---------- submission state ---------- */
  const [processing, setProcessing] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [gatewayError, setGatewayError] = useState<string | null>(null);
  const [codNotice, setCodNotice] = useState<string | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const submittingRef = useRef(false);
  const codChosenByUserRef = useRef(false);
  const prefsAppliedRef = useRef(false);

  /*
   * "Remember last method": the persisted preference only exists after
   * StoreHydration rehydrates the checkout store (post-mount), so apply it
   * exactly once when it lands — never overriding a choice the user has
   * already made in this session, and never resurrecting COD over the limit.
   */
  useEffect(() => {
    if (prefsAppliedRef.current || !mounted || !lastPayment) return;
    prefsAppliedRef.current = true;
    if (lastPayment.type === "cod" && totals.amountPayable >= COD_LIMIT) return;
    /* eslint-disable react-hooks/set-state-in-effect -- one-time sync from the rehydrated external store */
    setMethod(lastPayment.type);
    if (lastPayment.type === "upi") setUpiApp((lastPayment.upiApp as UpiApp) ?? null);
    if (lastPayment.type === "netbanking" && lastPayment.bank) setBank(lastPayment.bank);
    /* eslint-enable react-hooks/set-state-in-effect */
    // eslint-disable-next-line react-hooks/exhaustive-deps -- apply-once by design (totals read at apply time)
  }, [mounted, lastPayment]);

  const codAllowed = totals.amountPayable > 0 && totals.amountPayable < COD_LIMIT;

  /* Route guard: empty bag never reaches checkout (bag lives client-side, so this is a client redirect). */
  useEffect(() => {
    if (mounted && lines.length === 0) {
      toast("Your bag is empty — add some salvage first, then checkout is all yours.", "notice");
      router.replace("/bag");
    }
  }, [mounted, lines.length, router]);

  /* If the bag grows past ₹5,000 while COD is selected, deselect it and explain why. */
  useEffect(() => {
    if (method === "cod" && !codAllowed && codChosenByUserRef.current) {
      setMethod("upi");
      const note = `Cash on delivery stepped away — it's only available on orders under ${formatINR(COD_LIMIT)}. Your total is ${formatINR(totals.amountPayable)} now, so pick another way to pay.`;
      setCodNotice(note);
      toast(note, "notice");
      codChosenByUserRef.current = false;
    }
  }, [method, codAllowed, totals.amountPayable]);

  const chooseMethod = (next: PaymentMethodType) => {
    if (next === "cod" && !codAllowed) return;
    codChosenByUserRef.current = next === "cod";
    setMethod(next);
    setCodNotice(null);
    setGatewayError(null);
  };

  /* ---------- validation (silent validity for the Pay button; shown errors wait for blur/submit) ---------- */
  const upiIdError = upiId.trim() ? validateUpiId(upiId) : null;
  const upiValid = upiId.trim() ? upiIdError === null : upiApp !== null;
  const upiErrorShown = (upiTouched || submitAttempted) && upiId.trim() ? upiIdError : null;

  const savedCard = SAVED_CARDS.find((c) => c.id === savedCardId) ?? SAVED_CARDS[0];
  const savedCvvError = validateCvv(savedCvv);
  const cardErrors = {
    number: validateCardNumber(card.number),
    name: validateCardName(card.name),
    expiry: validateExpiry(card.expiry),
    cvv: validateCvv(card.cvv),
  };
  const cardValid =
    cardSource === "saved"
      ? savedCvvError === null
      : !cardErrors.number && !cardErrors.name && !cardErrors.expiry && !cardErrors.cvv;
  const network = detectNetwork(card.number);

  const methodValid =
    method === "upi" ? upiValid : method === "card" ? cardValid : method === "netbanking" ? bank !== "" : codAllowed;
  const canPay = Boolean(selectedAddress) && methodValid && totals.amountPayable > 0;

  const filteredBanks = useMemo(() => {
    const q = bankQuery.trim().toLowerCase();
    if (!q) return ALL_BANKS;
    return ALL_BANKS.filter((b) => b.toLowerCase().includes(q));
  }, [bankQuery]);

  const resolvedItems = useMemo(
    () =>
      lines.flatMap((line) => {
        const product = getProduct(line.productId);
        const variant = product ? getVariant(product, line.variantId) : undefined;
        return product && variant ? [{ line, product, variant }] : [];
      }),
    [lines],
  );

  const deliveryDate = useMemo(
    () => estimatedDeliveryDate(totals.sellingSubtotal),
    [totals.sellingSubtotal],
  );

  /* ---------- address actions ---------- */
  const saveNewAddress = (e: FormEvent) => {
    e.preventDefault();
    const errors = validateAddress(addressForm);
    setAddressErrors(errors);
    const firstBad = (Object.keys(errors) as (keyof AddressForm)[])[0];
    if (firstBad) {
      document.getElementById(`addr-${firstBad}`)?.focus();
      return;
    }
    addAddress({ ...addressForm, phone: addressForm.phone.replace(/\D/g, "") });
    toast("Address saved — we'll land your parcel there.", "success");
    setAddressForm(EMPTY_ADDRESS);
    setShowAddressForm(false);
  };

  /* ---------- payment submission ---------- */
  const focusFirstInvalid = () => {
    const ids =
      method === "upi"
        ? ["upi-id"]
        : method === "card"
          ? cardSource === "saved"
            ? ["saved-card-cvv"]
            : ["card-number", "card-name", "card-expiry", "card-cvv"]
          : [];
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el?.getAttribute("aria-invalid") === "true") {
        el.focus();
        return;
      }
    }
    if (ids[0]) document.getElementById(ids[0])?.focus();
  };

  const handlePay = async (e?: FormEvent) => {
    e?.preventDefault();
    if (submittingRef.current) return; // double-tap guard: ref, not just `disabled`
    setSubmitAttempted(true);
    if (!canPay) {
      focusFirstInvalid();
      return;
    }

    const snapshotTotals = totals;
    const snapshotCoupon = couponCode;
    const snapshotLines: SnapshotLine[] = resolvedItems.map(({ line, product, variant }) => ({
      productId: product.id,
      variantId: variant.id,
      name: product.name,
      brand: product.brand,
      variantLabel: variant.label,
      motif: product.motif,
      palette: product.palette,
      price: product.price,
      mrp: product.mrp,
      qty: line.qty,
    }));
    const addressSnapshot: Address = { ...(selectedAddress as Address) };

    let payload: Parameters<typeof pay>[0];
    let paymentLabel: string;
    if (method === "upi") {
      payload = { method: "upi", upiId: upiId.trim() || undefined, upiApp: upiApp ?? undefined };
      // Label never includes the typed UPI id — typed ids are never persisted (spec §8).
      paymentLabel = upiApp ? `UPI · ${upiApp}` : "UPI";
    } else if (method === "card") {
      if (cardSource === "saved") {
        payload = { method: "card", savedCardLast4: savedCard.last4 };
        paymentLabel = savedCard.label;
      } else {
        payload = { method: "card", cardNumber: card.number };
        paymentLabel = `${network === "Unknown" ? "Card" : network} •••• ${card.number.replace(/\D/g, "").slice(-4)}`;
      }
    } else if (method === "netbanking") {
      payload = { method: "netbanking", bank };
      paymentLabel = `Net banking · ${bank}`;
    } else {
      payload = { method: "cod" };
      paymentLabel = "Cash on delivery";
    }

    submittingRef.current = true;
    setProcessing(true);
    setGatewayError(null);
    try {
      await pay(payload, 2400);
      const order: Order = {
        id: makeOrderId(),
        placedAt: new Date().toISOString(),
        lines: snapshotLines,
        totals: snapshotTotals,
        coupon: snapshotCoupon ?? undefined,
        paymentType: method,
        paymentLabel,
        address: addressSnapshot,
        estimatedDelivery: deliveryDate.toISOString(),
      };
      setOrder(order);
      rememberPayment({
        type: method,
        upiApp: method === "upi" ? (upiApp ?? undefined) : undefined,
        bank: method === "netbanking" ? bank : undefined,
      });
      router.push("/success");
    } catch (err) {
      // Keep everything the user typed — except CVV, which is always cleared after an attempt.
      setCard((c) => ({ ...c, cvv: "" }));
      setSavedCvv("");
      setGatewayError(
        err instanceof GatewayDeclinedError ? err.message : "Something went wrong taking that payment. You haven't been charged — please try again.",
      );
    } finally {
      submittingRef.current = false;
      setProcessing(false);
    }
  };

  if (!mounted || lines.length === 0) {
    return (
      <div aria-busy="true" className="page-loading">
        <p className="mono-label">{mounted ? "YOUR BAG IS EMPTY — HEADING BACK TO THE BAY…" : "PREPARING A CALM CHECKOUT…"}</p>
      </div>
    );
  }

  const payLabel = processing
    ? "Processing…"
    : method === "cod"
      ? `Place order · ${formatINR(totals.amountPayable)}`
      : `Pay ${formatINR(totals.amountPayable)}`;

  const payButton = (compact = false) => (
    <button
      type="submit"
      className={`btn btn-primary ${compact ? "btn-sm" : "btn-block"} pay-btn`}
      disabled={!canPay || processing}
      aria-disabled={!canPay || processing}
      aria-busy={processing}
    >
      {processing ? <span className="spinner" aria-hidden="true" /> : method === "cod" ? null : <LockIcon size={15} />}
      {payLabel}
    </button>
  );

  const onTabKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const enabled = METHODS.filter((m) => m.type !== "cod" || codAllowed).map((m) => m.type);
    const idx = enabled.indexOf(method);
    const next = enabled[(idx + (e.key === "ArrowRight" ? 1 : -1) + enabled.length) % enabled.length];
    chooseMethod(next);
    document.getElementById(`pay-tab-${next}`)?.focus();
  };

  return (
    <>
      <p className="mono-label">
        <LockIcon size={13} /> Secure checkout · Mock payment — no real card is charged or saved
      </p>
      <h1 className="page-title">Checkout</h1>
      <p className="page-intro checkout-intro">
        Calm screen, careful money. Your totals here are the same numbers from your bag — check
        them on the right before you pay.
      </p>

      {codNotice ? (
        <p className="notice-banner" role="status">
          <AlertIcon size={16} /> {codNotice}
        </p>
      ) : null}

      <form onSubmit={handlePay} aria-busy={processing} noValidate>
        <div className="checkout-layout">
          <fieldset className="checkout-fields" disabled={processing}>
            {/* ---------------- address ---------------- */}
            <section className="checkout-panel" aria-labelledby="address-heading">
              <h2 id="address-heading" className="checkout-panel-title">
                <span className="step-number" aria-hidden="true">1</span> Delivery address
              </h2>
              <p className="checkout-panel-note">
                Estimated delivery <strong>{formatWeekdayDate(deliveryDate)}</strong>
                {totals.sellingSubtotal > 999 ? " — orders over ₹999 fly in a day sooner" : ""}.
              </p>
              <div className="address-list" role="radiogroup" aria-label="Saved addresses">
                {addresses.map((addr) => {
                  const selected = addr.id === selectedAddressId;
                  return (
                    <label key={addr.id} className={`address-card${selected ? " is-selected" : ""}`}>
                      <input
                        type="radio"
                        name="delivery-address"
                        value={addr.id}
                        checked={selected}
                        onChange={() => selectAddress(addr.id)}
                      />
                      <span className="address-card-body">
                        <strong>{addr.name}</strong> · {addr.phone}
                        <span className="address-line">
                          {addr.line}, {addr.city}, {addr.state} — {addr.pincode}
                        </span>
                      </span>
                      {selected ? <span className="address-check" aria-hidden="true"><CheckIcon size={16} /></span> : null}
                    </label>
                  );
                })}
              </div>

              {showAddressForm ? (
                <div className="address-form">
                  <h3 className="address-form-title">Add a new address</h3>
                  <div className="form-grid">
                    <div className="field">
                      <label htmlFor="addr-name" className="field-label">Full name</label>
                      <input
                        id="addr-name" className="text-input" autoComplete="name"
                        value={addressForm.name}
                        aria-invalid={addressErrors.name ? true : undefined}
                        aria-describedby={addressErrors.name ? "addr-name-error" : undefined}
                        onChange={(e) => setAddressForm((f) => ({ ...f, name: e.target.value }))}
                      />
                      {addressErrors.name ? <p id="addr-name-error" className="field-error" role="alert">⚠ {addressErrors.name}</p> : null}
                    </div>
                    <div className="field">
                      <label htmlFor="addr-phone" className="field-label">Phone</label>
                      <input
                        id="addr-phone" className="text-input" autoComplete="tel" inputMode="tel" placeholder="98XXXXXXXX"
                        value={addressForm.phone}
                        aria-invalid={addressErrors.phone ? true : undefined}
                        aria-describedby={addressErrors.phone ? "addr-phone-error" : "addr-phone-hint"}
                        onChange={(e) => {
                          setAddressForm((f) => ({ ...f, phone: e.target.value }));
                          setAddressErrors((er) => ({ ...er, phone: undefined }));
                        }}
                      />
                      <p id="addr-phone-hint" className="field-hint">10 digits, starting 6–9. For delivery updates only.</p>
                      {addressErrors.phone ? <p id="addr-phone-error" className="field-error" role="alert">⚠ {addressErrors.phone}</p> : null}
                    </div>
                    <div className="field">
                      <label htmlFor="addr-pincode" className="field-label">Pincode</label>
                      <input
                        id="addr-pincode" className="text-input" autoComplete="postal-code" inputMode="numeric" placeholder="380001" maxLength={6}
                        value={addressForm.pincode}
                        aria-invalid={addressErrors.pincode ? true : undefined}
                        aria-describedby={addressErrors.pincode ? "addr-pincode-error" : undefined}
                        onChange={(e) => setAddressForm((f) => ({ ...f, pincode: e.target.value.replace(/\D/g, "") }))}
                      />
                      {addressErrors.pincode ? <p id="addr-pincode-error" className="field-error" role="alert">⚠ {addressErrors.pincode}</p> : null}
                    </div>
                    <div className="field field-span2">
                      <label htmlFor="addr-line" className="field-label">Address</label>
                      <input
                        id="addr-line" className="text-input" autoComplete="street-address" placeholder="House / flat, street, landmark"
                        value={addressForm.line}
                        aria-invalid={addressErrors.line ? true : undefined}
                        aria-describedby={addressErrors.line ? "addr-line-error" : undefined}
                        onChange={(e) => setAddressForm((f) => ({ ...f, line: e.target.value }))}
                      />
                      {addressErrors.line ? <p id="addr-line-error" className="field-error" role="alert">⚠ {addressErrors.line}</p> : null}
                    </div>
                    <div className="field">
                      <label htmlFor="addr-city" className="field-label">City</label>
                      <input
                        id="addr-city" className="text-input" autoComplete="address-level2"
                        value={addressForm.city}
                        aria-invalid={addressErrors.city ? true : undefined}
                        aria-describedby={addressErrors.city ? "addr-city-error" : undefined}
                        onChange={(e) => setAddressForm((f) => ({ ...f, city: e.target.value }))}
                      />
                      {addressErrors.city ? <p id="addr-city-error" className="field-error" role="alert">⚠ {addressErrors.city}</p> : null}
                    </div>
                    <div className="field">
                      <label htmlFor="addr-state" className="field-label">State</label>
                      <input
                        id="addr-state" className="text-input" autoComplete="address-level1" placeholder="Gujarat"
                        value={addressForm.state}
                        aria-invalid={addressErrors.state ? true : undefined}
                        aria-describedby={addressErrors.state ? "addr-state-error" : undefined}
                        onChange={(e) => setAddressForm((f) => ({ ...f, state: e.target.value }))}
                      />
                      {addressErrors.state ? <p id="addr-state-error" className="field-error" role="alert">⚠ {addressErrors.state}</p> : null}
                    </div>
                  </div>
                  <div className="address-form-actions">
                    <button type="button" className="btn btn-ghost" onClick={() => setShowAddressForm(false)}>Cancel</button>
                    <button type="button" className="btn btn-ink" onClick={saveNewAddress}>Save address</button>
                  </div>
                </div>
              ) : (
                <button type="button" className="link-btn add-address-btn" onClick={() => setShowAddressForm(true)}>
                  + Add a new address
                </button>
              )}
            </section>

            {/* ---------------- payment ---------------- */}
            <section className="checkout-panel" aria-labelledby="payment-heading">
              <h2 id="payment-heading" className="checkout-panel-title" tabIndex={-1}>
                <span className="step-number" aria-hidden="true">2</span> Payment method
              </h2>

              {gatewayError ? (
                <div className="gateway-error" role="alert">
                  <AlertIcon size={20} />
                  <div>
                    <p><strong>{gatewayError}</strong></p>
                    <p>Your bag and address are untouched. Try again, or pick another method above.</p>
                    <div className="gateway-error-actions">
                      <button type="submit" className="btn btn-primary btn-sm" disabled={processing}>
                        Retry payment
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          setGatewayError(null);
                          document.getElementById("payment-heading")?.focus();
                          document.getElementById("pay-tab-upi")?.focus();
                        }}
                      >
                        Choose another method
                      </button>
                    </div>
                  </div>
                </div>
              ) : null}

              <div className="pay-tabs" role="tablist" aria-label="Payment methods" onKeyDown={onTabKeyDown}>
                {METHODS.map((m) => {
                  const disabled = m.type === "cod" && !codAllowed;
                  return (
                    <button
                      key={m.type}
                      id={`pay-tab-${m.type}`}
                      type="button"
                      role="tab"
                      aria-selected={method === m.type}
                      aria-controls={`pay-panel-${m.type}`}
                      disabled={disabled}
                      className={`pay-tab${method === m.type ? " is-active" : ""}`}
                      onClick={() => chooseMethod(m.type)}
                      title={disabled ? `COD is available for orders under ${formatINR(COD_LIMIT)}` : undefined}
                    >
                      <span className="pay-tab-title">{m.title}</span>
                      <span className="pay-tab-blurb">{m.blurb}</span>
                      {disabled ? <span className="pay-tab-note">Under {formatINR(COD_LIMIT)} only</span> : null}
                    </button>
                  );
                })}
              </div>

              {/* UPI */}
              {method === "upi" ? (
                <div role="tabpanel" id="pay-panel-upi" aria-labelledby="pay-tab-upi" className="pay-panel">
                  <p className="pay-panel-note">Pick an app, or type a UPI ID — either one is enough.</p>
                  <div className="upi-apps" role="radiogroup" aria-label="UPI apps">
                    {UPI_APPS.map((app) => (
                      <button
                        key={app}
                        type="button"
                        role="radio"
                        aria-checked={upiApp === app}
                        className={`upi-app${upiApp === app ? " is-selected" : ""}`}
                        onClick={() => {
                          setUpiApp(app);
                          setUpiId("");
                          setUpiTouched(false);
                        }}
                      >
                        <span className="upi-app-mark" aria-hidden="true">{app.slice(0, 1)}</span>
                        {app}
                      </button>
                    ))}
                  </div>
                  <div className="field">
                    <label htmlFor="upi-id" className="field-label">
                      Or pay with a UPI ID <span className="field-optional">(optional if you picked an app)</span>
                    </label>
                    <input
                      id="upi-id" className="text-input" placeholder="name@okaxis" autoComplete="off" autoCapitalize="none" spellCheck={false}
                      value={upiId}
                      aria-invalid={upiErrorShown ? true : undefined}
                      aria-describedby={upiErrorShown ? "upi-id-error" : upiValid ? "upi-id-ok" : "upi-id-hint"}
                      onChange={(e) => {
                        setUpiId(e.target.value);
                        if (e.target.value.trim()) setUpiApp(null);
                      }}
                      onBlur={() => setUpiTouched(true)}
                    />
                    {upiValid ? (
                      <p id="upi-id-ok" className="field-ok" role="status"><CheckIcon size={14} /> {upiApp ? `${upiApp} selected — you're good to pay.` : "That UPI ID looks good."}</p>
                    ) : (
                      <p id="upi-id-hint" className="field-hint">Format is name@bank, like name@okaxis. We never save this.</p>
                    )}
                    {upiErrorShown ? (
                      <p id="upi-id-error" className="field-error" role="alert">⚠ {upiErrorShown}</p>
                    ) : null}
                  </div>
                  <p className="demo-hint">
                    Demo: <code>fail@upi</code> is declined by the (mock) bank so you can see the retry path. Any other valid ID succeeds.
                  </p>
                </div>
              ) : null}

              {/* Card */}
              {method === "card" ? (
                <div role="tabpanel" id="pay-panel-card" aria-labelledby="pay-tab-card" className="pay-panel">
                  <div className="card-source" role="radiogroup" aria-label="Card source">
                    <label className={`card-source-opt${cardSource === "saved" ? " is-on" : ""}`}>
                      <input type="radio" name="card-source" checked={cardSource === "saved"} onChange={() => setCardSource("saved")} />
                      Saved card
                    </label>
                    <label className={`card-source-opt${cardSource === "new" ? " is-on" : ""}`}>
                      <input type="radio" name="card-source" checked={cardSource === "new"} onChange={() => setCardSource("new")} />
                      New card
                    </label>
                  </div>

                  {cardSource === "saved" ? (
                    <div>
                      <div className="saved-cards" role="radiogroup" aria-label="Saved cards">
                        {SAVED_CARDS.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            role="radio"
                            aria-checked={savedCardId === c.id}
                            className={`saved-card${savedCardId === c.id ? " is-selected" : ""}`}
                            onClick={() => setSavedCardId(c.id)}
                          >
                            <span className="saved-card-network">{c.network}</span>
                            <span>{c.label}</span>
                          </button>
                        ))}
                      </div>
                      <div className="field field-narrow">
                        <label htmlFor="saved-card-cvv" className="field-label">CVV for {savedCard.label}</label>
                        <input
                          id="saved-card-cvv" type="password" className="text-input" inputMode="numeric" autoComplete="cc-csc" maxLength={3}
                          value={savedCvv}
                          aria-invalid={(savedCvvTouched || submitAttempted) && savedCvvError ? true : undefined}
                          aria-describedby={(savedCvvTouched || submitAttempted) && savedCvvError ? "saved-card-cvv-error" : "saved-card-cvv-hint"}
                          onChange={(e) => setSavedCvv(e.target.value.replace(/\D/g, "").slice(0, 3))}
                          onBlur={() => setSavedCvvTouched(true)}
                        />
                        <p id="saved-card-cvv-hint" className="field-hint">The 3 digits on the back. Never stored.</p>
                        {(savedCvvTouched || submitAttempted) && savedCvvError ? (
                          <p id="saved-card-cvv-error" className="field-error" role="alert">⚠ {savedCvvError}</p>
                        ) : null}
                      </div>
                    </div>
                  ) : (
                    <div className="form-grid">
                      <div className="field field-span2">
                        <label htmlFor="card-number" className="field-label">
                          Card number{" "}
                          {network !== "Unknown" ? (
                            <span className="network-badge" role="status">{network}</span>
                          ) : null}
                        </label>
                        <input
                          id="card-number" className="text-input mono-input" inputMode="numeric" autoComplete="cc-number" placeholder="4111 1111 1111 1111"
                          value={card.number}
                          aria-invalid={(cardTouched.number || submitAttempted) && cardErrors.number ? true : undefined}
                          aria-describedby={(cardTouched.number || submitAttempted) && cardErrors.number ? "card-number-error" : "card-number-hint"}
                          onChange={(e) => setCard((c) => ({ ...c, number: formatCardNumber(e.target.value) }))}
                          onBlur={() => setCardTouched((t) => ({ ...t, number: true }))}
                        />
                        <p id="card-number-hint" className="field-hint">Visa, Mastercard or RuPay. Checked with Luhn as you type — errors wait until you leave the field.</p>
                        {(cardTouched.number || submitAttempted) && cardErrors.number ? (
                          <p id="card-number-error" className="field-error" role="alert">⚠ {cardErrors.number}</p>
                        ) : null}
                      </div>
                      <div className="field field-span2">
                        <label htmlFor="card-name" className="field-label">Name on card</label>
                        <input
                          id="card-name" className="text-input" autoComplete="cc-name" placeholder="As printed on the card"
                          value={card.name}
                          aria-invalid={(cardTouched.name || submitAttempted) && cardErrors.name ? true : undefined}
                          aria-describedby={(cardTouched.name || submitAttempted) && cardErrors.name ? "card-name-error" : undefined}
                          onChange={(e) => setCard((c) => ({ ...c, name: e.target.value }))}
                          onBlur={() => setCardTouched((t) => ({ ...t, name: true }))}
                        />
                        {(cardTouched.name || submitAttempted) && cardErrors.name ? (
                          <p id="card-name-error" className="field-error" role="alert">⚠ {cardErrors.name}</p>
                        ) : null}
                      </div>
                      <div className="field">
                        <label htmlFor="card-expiry" className="field-label">Expiry</label>
                        <input
                          id="card-expiry" className="text-input mono-input" inputMode="numeric" autoComplete="cc-exp" placeholder="MM/YY"
                          value={card.expiry}
                          aria-invalid={(cardTouched.expiry || submitAttempted) && cardErrors.expiry ? true : undefined}
                          aria-describedby={(cardTouched.expiry || submitAttempted) && cardErrors.expiry ? "card-expiry-error" : undefined}
                          onChange={(e) => setCard((c) => ({ ...c, expiry: formatExpiry(e.target.value) }))}
                          onBlur={() => setCardTouched((t) => ({ ...t, expiry: true }))}
                        />
                        {(cardTouched.expiry || submitAttempted) && cardErrors.expiry ? (
                          <p id="card-expiry-error" className="field-error" role="alert">⚠ {cardErrors.expiry}</p>
                        ) : null}
                      </div>
                      <div className="field">
                        <label htmlFor="card-cvv" className="field-label">CVV</label>
                        <input
                          id="card-cvv" type="password" className="text-input mono-input" inputMode="numeric" autoComplete="cc-csc" maxLength={3} placeholder="•••"
                          value={card.cvv}
                          aria-invalid={(cardTouched.cvv || submitAttempted) && cardErrors.cvv ? true : undefined}
                          aria-describedby={(cardTouched.cvv || submitAttempted) && cardErrors.cvv ? "card-cvv-error" : "card-cvv-hint"}
                          onChange={(e) => setCard((c) => ({ ...c, cvv: e.target.value.replace(/\D/g, "").slice(0, 3) }))}
                          onBlur={() => setCardTouched((t) => ({ ...t, cvv: true }))}
                        />
                        <p id="card-cvv-hint" className="field-hint">3 digits on the back. Never saved, cleared after payment.</p>
                        {(cardTouched.cvv || submitAttempted) && cardErrors.cvv ? (
                          <p id="card-cvv-error" className="field-error" role="alert">⚠ {cardErrors.cvv}</p>
                        ) : null}
                      </div>
                      <p className="demo-hint field-span2">
                        Demo cards: <code>4111 1111 1111 1111</code> succeeds · <code>4000 0000 0000 0002</code> is declined.
                      </p>
                    </div>
                  )}
                </div>
              ) : null}

              {/* Net banking */}
              {method === "netbanking" ? (
                <div role="tabpanel" id="pay-panel-netbanking" aria-labelledby="pay-tab-netbanking" className="pay-panel">
                  <p className="pay-panel-note">Quick picks first — or search every bank we pretend to support.</p>
                  <div className="bank-tiles" role="radiogroup" aria-label="Popular banks">
                    {POPULAR_BANKS.map((b) => (
                      <button
                        key={b}
                        type="button"
                        role="radio"
                        aria-checked={bank === b}
                        className={`bank-tile${bank === b ? " is-selected" : ""}`}
                        onClick={() => setBank(b)}
                      >
                        <span className="bank-tile-mark" aria-hidden="true">{b.replace(/[^A-Z]/g, "").slice(0, 2) || b.slice(0, 2)}</span>
                        {b}
                      </button>
                    ))}
                  </div>
                  <div className="field">
                    <label htmlFor="bank-search" className="field-label">Search all banks</label>
                    <input
                      id="bank-search" className="text-input" placeholder="Type a bank name…" autoComplete="off"
                      value={bankQuery}
                      onChange={(e) => setBankQuery(e.target.value)}
                    />
                  </div>
                  <div className="bank-list" role="radiogroup" aria-label="All banks">
                    {filteredBanks.length === 0 ? (
                      <p className="field-hint">No bank matches “{bankQuery}”. Try fewer letters.</p>
                    ) : (
                      filteredBanks.map((b) => (
                        <label key={b} className={`bank-row${bank === b ? " is-selected" : ""}`}>
                          <input type="radio" name="bank-choice" checked={bank === b} onChange={() => setBank(b)} />
                          {b}
                        </label>
                      ))
                    )}
                  </div>
                  {bank ? (
                    <p className="field-ok" role="status"><CheckIcon size={14} /> You&apos;ll pay via {bank}.</p>
                  ) : (
                    <p className="field-hint">Pick a bank to enable payment.</p>
                  )}
                </div>
              ) : null}

              {/* COD */}
              {method === "cod" ? (
                <div role="tabpanel" id="pay-panel-cod" aria-labelledby="pay-tab-cod" className="pay-panel">
                  <h3 className="cod-title">Cash on delivery</h3>
                  <p className="pay-panel-note">
                    Keep <strong>{formatINR(totals.amountPayable)}</strong> handy — you&apos;ll pay when
                    the parcel lands, expected <strong>{formatWeekdayDate(deliveryDate)}</strong>. No card details needed.
                  </p>
                  <p className="field-hint">Available only on orders under {formatINR(COD_LIMIT)}.</p>
                </div>
              ) : null}
              {!codAllowed ? (
                <p className="cod-unavailable" role="status">
                  <AlertIcon size={16} /> Cash on delivery is available for orders under {formatINR(COD_LIMIT)} — this one is {formatINR(totals.amountPayable)}.
                </p>
              ) : null}
            </section>
          </fieldset>

          {/* ---------------- summary (desktop side panel) ---------------- */}
          <aside className="checkout-summary" aria-label="Order summary">
            <h2 className="checkout-panel-title">Order summary</h2>
            <ul className="summary-items">
              {resolvedItems.map(({ line, product, variant }) => (
                <li key={`${line.productId}:${line.variantId}`} className="summary-item">
                  <span className="summary-item-art" aria-hidden="true">
                    <ProductArt motif={product.motif} palette={product.palette} />
                  </span>
                  <span className="summary-item-main">
                    <span className="summary-item-name">{product.name}</span>
                    <span className="summary-item-meta">
                      {variant.label} × {line.qty}
                    </span>
                  </span>
                  <span className="summary-item-price">{formatINR(product.price * line.qty)}</span>
                </li>
              ))}
            </ul>
            <PriceBreakdown totals={totals} couponCode={couponCode} showSavings={false} />
            <p className="summary-row-note">
              Estimated delivery <strong>{formatWeekdayDate(deliveryDate)}</strong>
            </p>
            {payButton()}
            <p className="trust-note">
              <ShieldIcon size={15} /> Mock payment — no real charge, nothing stored.{" "}
              <Link href="/bag" className="inline-link">Back to bag</Link>
            </p>
          </aside>
        </div>

        {/* ---------------- mobile sticky summary bar ---------------- */}
        <div className="checkout-bar">
          {summaryOpen ? (
            <div className="checkout-bar-breakdown">
              <PriceBreakdown totals={totals} couponCode={couponCode} />
            </div>
          ) : null}
          <div className="checkout-bar-row">
            <button
              type="button"
              className="checkout-bar-toggle"
              aria-expanded={summaryOpen}
              onClick={() => setSummaryOpen((v) => !v)}
            >
              <span className="mono-label">TOTAL</span>
              <span className="checkout-bar-value">{formatINR(totals.amountPayable)}</span>
              <span className="checkout-bar-hint">{summaryOpen ? "Hide details" : "See details"}</span>
            </button>
            {payButton(true)}
          </div>
        </div>
      </form>

      {processing ? (
        <p role="status" aria-live="polite" className="processing-note">
          Talking to your (mock) bank… hang tight, don&apos;t go back.
        </p>
      ) : null}
    </>
  );
}
