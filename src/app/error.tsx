"use client";

import Link from "next/link";

/**
 * Route error boundary (Listing `?fail=1` lands here).
 * Copy follows the brief: say what happened, say nothing was charged, offer a way back.
 */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="error-page" role="alert">
      <p className="mono-label">TELEMETRY GAP · CARGO BAY UNREACHABLE</p>
      <h1 className="page-title">Something broke in cargo.</h1>
      <p className="page-intro">
        The catalogue didn&apos;t load this time — even mission control has rough re-entries.
        Nothing was charged and your bag is exactly as you left it.
      </p>
      <div className="error-actions">
        <button type="button" className="btn btn-primary" onClick={reset}>
          Try again
        </button>
        <Link href="/" className="btn btn-ghost">
          Back to the salvage bay
        </Link>
      </div>
      <p className="field-hint">
        Demo tip: this state is triggered on purpose with <code>?fail=1</code> in the address bar.
      </p>
    </div>
  );
}
