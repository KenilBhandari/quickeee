/**
 * Domain types. Money is always integer rupees. The bag stores only ids —
 * prices are looked up from the catalogue at render time (single source of truth).
 */

export type Variant = {
  id: string;
  label: string;
  inStock: boolean;
  swatch?: string; // hex used as a colour chip in the picker (Colour variants)
};

/** Illustration motif key — see components/domain/ProductArt.tsx */
export type ArtMotif =
  | "jacket"
  | "patch"
  | "dish"
  | "rock"
  | "starmap"
  | "snack"
  | "lamp"
  | "telescope"
  | "headphones"
  | "clock"
  | "boots"
  | "battery"
  | "bottle"
  | "tee"
  | "chai"
  | "hoodie"
  | "rover"
  | "blanket";

export type Product = {
  id: string;
  sku: string;
  brand: string;
  name: string;
  category: string;
  price: number; // selling price, integer ₹
  mrp: number; // always >= price
  motif: ArtMotif;
  palette: [string, string, string]; // backdrop, mid, pop — poster art colours
  blurb: string;
  variantType: string; // 'Size' | 'Colour' | 'Flavour' | 'Edition' | 'Capacity'
  variants: Variant[];
  rating?: number;
  tag?: string; // e.g. "Crew favourite" stamp on a few cards
};

export type BagLine = { productId: string; variantId: string; qty: number };

export type Coupon = {
  code: string;
  title: string;
  description: string;
  type: "flat" | "percent";
  value: number; // ₹ for flat, % for percent
  maxDiscount?: number; // percent coupons only
  minOrder: number;
  expiresAt: string; // ISO date, evaluated against now at runtime
  terms: string[];
};

export type Totals = {
  itemCount: number;
  totalMRP: number;
  sellingSubtotal: number;
  productDiscount: number;
  couponDiscount: number;
  deliveryFee: number;
  amountPayable: number;
  totalSavings: number;
  freeDeliveryGap: number;
};

export type Address = {
  id: string;
  name: string;
  phone: string;
  pincode: string;
  line: string;
  city: string;
  state: string;
};

export type PaymentMethodType = "upi" | "card" | "netbanking" | "cod";

/** Only the *kind* of last-used method is remembered — never numbers or ids typed by the user. */
export type LastPayment = {
  type: PaymentMethodType;
  upiApp?: string;
  bank?: string;
};

/** Frozen copy of a bag line at order time, so the receipt can never drift. */
export type SnapshotLine = {
  productId: string;
  variantId: string;
  name: string;
  brand: string;
  variantLabel: string;
  motif: ArtMotif;
  palette: [string, string, string];
  price: number;
  mrp: number;
  qty: number;
};

export type Order = {
  id: string;
  placedAt: string; // ISO
  lines: SnapshotLine[];
  totals: Totals;
  coupon?: string;
  paymentType: PaymentMethodType;
  paymentLabel: string; // masked/human label only: "UPI · Google Pay", "Visa •••• 4242"…
  address: Address;
  estimatedDelivery: string; // ISO date
};
