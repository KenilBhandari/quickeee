"use client";

import { useState, type ReactNode } from "react";
import { discountPercent, formatINR } from "@/lib/money";
import { useWishlistStore } from "@/store/wishlistStore";
import { toast } from "@/store/toastStore";
import type { Product } from "@/types";
import { HeartIcon, StarIcon } from "../ui/icons";
import { ProductArt } from "./ProductArt";

/**
 * Listing card: poster art (hover/focus cycles the three frames, dots work
 * for touch + keyboard), brand, name, mono price block, wishlist heart,
 * and an Add button that opens the variant sheet (owned by the listing).
 */
/** Wrap case-insensitive matches of the search query in <mark>. */
function HighlightText({ text, query }: { text: string; query: string }): ReactNode {
  const q = query.trim().toLowerCase();
  if (!q) return text;
  const parts: ReactNode[] = [];
  let rest = text;
  let key = 0;
  for (;;) {
    const idx = rest.toLowerCase().indexOf(q);
    if (idx === -1) {
      parts.push(rest);
      break;
    }
    if (idx > 0) parts.push(rest.slice(0, idx));
    parts.push(
      <mark key={key++} className="search-mark">
        {rest.slice(idx, idx + q.length)}
      </mark>,
    );
    rest = rest.slice(idx + q.length);
  }
  return <>{parts}</>;
}

export function ProductCard({
  product,
  onAdd,
  highlightQuery = "",
}: {
  product: Product;
  onAdd: (p: Product) => void;
  highlightQuery?: string;
}) {
  const [frame, setFrame] = useState<0 | 1 | 2>(0);
  const saved = useWishlistStore((s) => s.ids.includes(product.id));
  const toggleWishlist = useWishlistStore((s) => s.toggle);
  const pct = discountPercent(product.price, product.mrp);

  const toggleSaved = () => {
    toggleWishlist(product.id);
    toast(
      saved ? `${product.name} removed from your wishlist.` : `${product.name} saved to your wishlist.`,
      "notice",
    );
  };

  return (
    <article
      className="product-card"
      onMouseEnter={() => setFrame(1)}
      onMouseLeave={() => setFrame(0)}
      onFocus={() => setFrame(1)}
      onBlur={() => setFrame(0)}
    >
      <div className="product-art-wrap">
        <ProductArt motif={product.motif} palette={product.palette} variant={frame} />
        <span className="discount-stamp" aria-label={`${pct} percent off`}>{pct}% OFF</span>
        {product.tag ? <span className="card-tag">{product.tag}</span> : null}
        <button
          type="button"
          className={`wishlist-btn${saved ? " is-saved" : ""}`}
          onClick={toggleSaved}
          aria-pressed={saved}
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
        >
          <HeartIcon size={19} />
        </button>
        <div className="art-dots" role="group" aria-label={`Artwork views for ${product.name}`}>
          {([0, 1, 2] as const).map((i) => (
            <button
              key={i}
              type="button"
              className={`art-dot${frame === i ? " is-active" : ""}`}
              onClick={() => setFrame(i)}
              aria-label={`View ${i + 1} of 3`}
              aria-pressed={frame === i}
            />
          ))}
        </div>
      </div>

      <div className="product-body">
        <p className="product-brand">
          <HighlightText text={product.brand} query={highlightQuery} />{" "}
          <span className="product-sku" aria-hidden="true">· {product.sku}</span>
        </p>
        <h3 className="product-name">
          <HighlightText text={product.name} query={highlightQuery} />
        </h3>
        {product.rating ? (
          <p className="product-rating">
            <StarIcon /> <span>{product.rating.toFixed(1)}</span>
            <span className="product-blurb-sep" aria-hidden="true">—</span>
            <span className="product-category">{product.category}</span>
          </p>
        ) : null}
        <p className="product-price" aria-label={`Price ${formatINR(product.price)}, was ${formatINR(product.mrp)}`}>
          <span className="price-now">{formatINR(product.price)}</span>{" "}
          <s className="was">{formatINR(product.mrp)}</s>{" "}
          <span className="price-off">{pct}% off</span>
        </p>
        <button type="button" className="btn btn-ink btn-block product-add" onClick={() => onAdd(product)}>
          Add — choose {product.variantType.toLowerCase()}
        </button>
      </div>
    </article>
  );
}
