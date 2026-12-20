/** Skeleton shown while the (mock) catalogue loads — matches card layout to avoid shift. */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading products">
      <p className="mono-label">RECOVERING CARGO FROM ORBIT…</p>
      <div className="skeleton-hero skeleton-block" aria-hidden="true" />
      <div className="product-grid skeleton-grid" aria-hidden="true">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="skeleton-card">
            <div className="skeleton-art skeleton-block" />
            <div className="skeleton-line skeleton-block" />
            <div className="skeleton-line skeleton-block short" />
            <div className="skeleton-line skeleton-block" />
          </div>
        ))}
      </div>
      <span className="sr-only" role="status">Loading the salvage bay…</span>
    </div>
  );
}
