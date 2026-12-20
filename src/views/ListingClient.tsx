"use client";

import { useEffect, useMemo, useState } from "react";
import { CATEGORIES, PRODUCTS } from "@/data/products";
import { discountPercent, formatINR } from "@/lib/money";
import { useBagStore } from "@/store/bagStore";
import { useWishlistStore } from "@/store/wishlistStore";
import { toast } from "@/store/toastStore";
import type { Product } from "@/types";
import { ProductCard } from "@/components/domain/ProductCard";
import { ProductArt } from "@/components/domain/ProductArt";
import { VariantSheet } from "@/components/domain/VariantSheet";
import { ChevronIcon, SearchIcon } from "@/components/ui/icons";

type SortKey = "featured" | "price-asc" | "price-desc" | "discount";
type PriceBand = "all" | "under500" | "500-1999" | "2000-5999" | "6000plus";

const PRICE_BANDS: { key: PriceBand; label: string; test: (n: number) => boolean }[] = [
  { key: "all", label: "Any price", test: () => true },
  { key: "under500", label: "Under ₹500", test: (n) => n < 500 },
  { key: "500-1999", label: "₹500 – ₹1,999", test: (n) => n >= 500 && n <= 1999 },
  { key: "2000-5999", label: "₹2,000 – ₹5,999", test: (n) => n >= 2000 && n <= 5999 },
  { key: "6000plus", label: "₹6,000 & up", test: (n) => n >= 6000 },
];

{}export function ListingClient({ initialSavedOnly = false }: { initialSavedOnly?: boolean }) {
  const [sort, setSort] = useState<SortKey>("featured");
  const [category, setCategory] = useState<string>("All");
  const [priceBand, setPriceBand] = useState<PriceBand>("all");
  const [rawQuery, setRawQuery] = useState("");
  const [query, setQuery] = useState("");
  const [savedOnly, setSavedOnly] = useState(initialSavedOnly);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [addingProduct, setAddingProduct] = useState<Product | null>(null);

  const wishlistIds = useWishlistStore((s) => s.ids);
  const addLine = useBagStore((s) => s.addLine);

  // Debounce search by 200ms so typing stays smooth with 18 cards.
  useEffect(() => {
    const t = setTimeout(() => setQuery(rawQuery.trim().toLowerCase()), 200);
    return () => clearTimeout(t);
  }, [rawQuery]);

  const visible = useMemo(() => {
    const band = PRICE_BANDS.find((b) => b.key === priceBand) ?? PRICE_BANDS[0];
    let list = PRODUCTS.filter((p) => {
      if (category !== "All" && p.category !== category) return false;
      if (!band.test(p.price)) return false;
      if (savedOnly && !wishlistIds.includes(p.id)) return false;
      if (query) {
        const hay = `${p.brand} ${p.name} ${p.category}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
    list = [...list];
    if (sort === "price-asc") list.sort((a, b) => a.price - b.price);
    if (sort === "price-desc") list.sort((a, b) => b.price - a.price);
    if (sort === "discount") list.sort((a, b) => discountPercent(b.price, b.mrp) - discountPercent(a.price, a.mrp));
    return list;
  }, [category, priceBand, savedOnly, query, sort, wishlistIds]);

  const hasActiveFilters = category !== "All" || priceBand !== "all" || savedOnly || query !== "";
  const clearFilters = () => {
    setCategory("All");
    setPriceBand("all");
    setSavedOnly(false);
    setRawQuery("");
    setQuery("");
  };

  const confirmAdd = (variantId: string) => {
    if (!addingProduct) return;
    addLine(addingProduct.id, variantId);
    const variant = addingProduct.variants.find((v) => v.id === variantId);
    toast(`Added to bag — ${addingProduct.name} (${variant?.label ?? ""})`, "success");
    setAddingProduct(null);
  };

  return (
    <>
      {/* ---------- hero ---------- */}
      <section className="listing-hero" aria-labelledby="listing-heading">
        <p className="mono-label hero-kicker">
          <span className="kicker-dot" aria-hidden="true" />
          MANIFEST Nº 047 · RECOVERED CARGO · SALVAGE BAY OPEN
        </p>
        <h1 id="listing-heading" className="hero-title">
          Salvage
          <span className="hero-title-line">from <em>orbit.</em></span>
        </h1>
        <p className="hero-copy">
          Refurbished space junk and cosmic curios — flight gear, dish speakers, meteorites —
          bench-tested in zero-g, priced in rupees, shipped from Ahmedabad.
        </p>
        <div className="hero-stamps" aria-hidden="true">
          <span className="stamp stamp-orange">Tested in zero-g</span>
          <span className="stamp stamp-lime">Free delivery over ₹999</span>
          <span className="stamp stamp-sky">No-gravity returns, 14 days</span>
        </div>
      </section>

      <div className="ticker" aria-hidden="true">
        <div className="ticker-track">
          {[0, 1].map((copy) => (
            <span key={copy} className="ticker-copy">
              {`FREE DELIVERY OVER ₹999 ✦ FLIGHT-TESTED ✦ COD UNDER ₹5,000 ✦ NEW CARGO EVERY FRIDAY ✦${"\u00A0"}`}
            </span>
          ))}
        </div>
      </div>

      {/* ---------- toolbar ---------- */}
      <div className="listing-toolbar">
        <div className="search-box">
          <label htmlFor="listing-search" className="mono-label">Search the bay</label>
          <div className="search-input-wrap">
            <SearchIcon size={18} />
            <input
              id="listing-search"
              type="search"
              className="text-input"
              placeholder="Try “dish”, “Kosmos”, “snacks”…"
              value={rawQuery}
              onChange={(e) => setRawQuery(e.target.value)}
              autoComplete="off"
            />
          </div>
        </div>

        <div className="toolbar-controls">
          <div className="sort-box">
            <label htmlFor="listing-sort" className="mono-label">Sort cargo</label>
            <select
              id="listing-sort"
              className="select-input"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
            >
              <option value="featured">Featured</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="discount">Biggest discount</option>
            </select>
          </div>
          <button
            type="button"
            className={`btn btn-toggle${savedOnly ? " is-on" : ""}`}
            aria-pressed={savedOnly}
            onClick={() => setSavedOnly((v) => !v)}
          >
            ♥ Saved only{wishlistIds.length ? ` (${wishlistIds.length})` : ""}
          </button>
          <button
            type="button"
            className="btn btn-toggle filters-toggle"
            aria-expanded={filtersOpen}
            aria-controls="listing-filters"
            onClick={() => setFiltersOpen((v) => !v)}
          >
            Filters <ChevronIcon size={15} />
          </button>
        </div>
      </div>

      <div className="listing-layout">
        {/* ---------- filters ---------- */}
        <aside id="listing-filters" className={`filters-panel${filtersOpen ? " is-open" : ""}`} aria-label="Filters">
          <div className="filters-head">
            <h2 className="filters-title">Filter the cargo</h2>
            {hasActiveFilters ? (
              <button type="button" className="link-btn" onClick={clearFilters}>
                Clear all
              </button>
            ) : null}
          </div>

          <fieldset className="filter-group">
            <legend className="mono-label">Department</legend>
            <div className="chip-row">
              {["All", ...CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`chip${category === cat ? " is-on" : ""}`}
                  aria-pressed={category === cat}
                  onClick={() => setCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="filter-group">
            <legend className="mono-label">Price</legend>
            <div className="chip-row">
              {PRICE_BANDS.map((band) => (
                <button
                  key={band.key}
                  type="button"
                  className={`chip${priceBand === band.key ? " is-on" : ""}`}
                  aria-pressed={priceBand === band.key}
                  onClick={() => setPriceBand(band.key)}
                >
                  {band.label}
                </button>
              ))}
            </div>
          </fieldset>

          <p className="filters-footnote">
            Prices in ₹. Free delivery kicks in over {formatINR(999)} — the progress bar in your
            bag does the maths.
          </p>
        </aside>

        {/* ---------- results ---------- */}
        <section aria-labelledby="results-heading" className="results-section">
          <div className="results-head">
            <h2 id="results-heading" className="results-title">
              On the shelves
            </h2>
            <p className="results-count mono-label" aria-live="polite">
              {visible.length === 1 ? "1 artifact" : `${visible.length} artifacts`} in the bay
            </p>
          </div>

          {hasActiveFilters ? (
            <p className="active-filters">
              Showing:{" "}
              {[
                category !== "All" ? category : null,
                priceBand !== "all" ? (PRICE_BANDS.find((b) => b.key === priceBand)?.label ?? null) : null,
                savedOnly ? "Saved only" : null,
                query ? `“${query}”` : null,
              ]
                .filter(Boolean)
                .join(" · ")}
              {"  "}
              <button type="button" className="link-btn" onClick={clearFilters}>Clear all</button>
            </p>
          ) : null}

          {visible.length === 0 ? (
            <div className="empty-state">
              <div className="empty-art" aria-hidden="true">
                <ProductArt motif="telescope" palette={["#efe4c8", "#8a7355", "#ff4a1c"]} />
              </div>
              <h3 className="empty-title">Nothing in orbit matches that.</h3>
              <p className="empty-copy">
                Even our salvage bots couldn&apos;t find cargo like that. Loosen a filter or two —
                the bay is fuller than it looks.
              </p>
              <button type="button" className="btn btn-primary" onClick={clearFilters}>
                Clear filters
              </button>
            </div>
          ) : (
            <div className="product-grid">
              {visible.map((product) => (
                <ProductCard key={product.id} product={product} highlightQuery={query} onAdd={setAddingProduct} />
              ))}
            </div>
          )}
        </section>
      </div>

      {addingProduct ? (
        <VariantSheet
          key={addingProduct.id}
          product={addingProduct}
          mode="add"
          onClose={() => setAddingProduct(null)}
          onConfirm={confirmAdd}
        />
      ) : null}
    </>
  );
}
{}
