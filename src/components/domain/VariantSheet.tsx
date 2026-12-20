"use client";

import { useState } from "react";
import { formatINR } from "@/lib/money";
import type { Product } from "@/types";
import { Sheet } from "../ui/Sheet";
import { ProductArt } from "./ProductArt";

/**
 * Variant picker — bottom sheet on mobile, centred panel on desktop.
 * Out-of-stock variants are disabled AND labelled (never colour-only).
 * Remounted per product via `key` from the parent, so selection resets cleanly.
 */
export function VariantSheet({
  product,
  mode,
  currentVariantId,
  onClose,
  onConfirm,
}: {
  product: Product;
  mode: "add" | "change";
  currentVariantId?: string;
  onClose: () => void;
  onConfirm: (variantId: string) => void;
}) {
  const initial =
    product.variants.find((v) => v.id === currentVariantId && v.inStock) ??
    product.variants.find((v) => v.inStock) ??
    product.variants[0];
  const [selectedId, setSelectedId] = useState(initial.id);
  const selected = product.variants.find((v) => v.id === selectedId) ?? initial;

  return (
    <Sheet open onClose={onClose} title={`${product.brand} — choose ${product.variantType.toLowerCase()}`}>
      <div className="variant-sheet-body">
        <div className="variant-sheet-art">
          <ProductArt motif={product.motif} palette={product.palette} />
        </div>
        <div className="variant-sheet-main">
          <p className="mono-label">{product.sku} · {product.variantType.toUpperCase()}</p>
          <h3 className="variant-sheet-name">{product.name}</h3>
          <p className="variant-sheet-price">
            {formatINR(product.price)}{" "}
            <s className="was">{formatINR(product.mrp)}</s>
          </p>

          <div className="variant-list" role="radiogroup" aria-label={`Choose ${product.variantType}`}>
            {product.variants.map((variant) => {
              const isSelected = variant.id === selectedId;
              return (
                <button
                  key={variant.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={!variant.inStock}
                  className={`variant-option${isSelected ? " is-selected" : ""}`}
                  onClick={() => setSelectedId(variant.id)}
                >
                  <span className="variant-option-label">
                    {variant.swatch ? (
                      <span className="swatch" style={{ background: variant.swatch }} aria-hidden="true" />
                    ) : null}
                    {variant.label}
                  </span>
                  {variant.inStock ? (
                    <span className="variant-check" aria-hidden="true">{isSelected ? "●" : "○"}</span>
                  ) : (
                    <span className="variant-oos">Sold out in this orbit</span>
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="btn btn-primary btn-block"
            disabled={!selected.inStock}
            onClick={() => onConfirm(selected.id)}
          >
            {mode === "add" ? `Add to bag · ${formatINR(product.price)}` : `Change to ${selected.label}`}
          </button>
          <p className="variant-sheet-note">
            {mode === "add"
              ? "Adding the same variant again tops up its quantity (max 10)."
              : "If that variant is already in your bag, the quantities merge."}
          </p>
        </div>
      </div>
    </Sheet>
  );
}
