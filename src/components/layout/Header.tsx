"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { STORE_NAME } from "@/config";
import { useBagCount } from "@/hooks/useTotals";
import { useMounted } from "@/hooks/useMounted";
import { useWishlistStore } from "@/store/wishlistStore";
import { BagIcon, HeartIcon } from "../ui/icons";

/**
 * Site header: stamp logo, primary nav, live bag badge + wishlist count.
 * Counts come from the persisted stores, so they render a neutral placeholder
 * until mount (see useMounted) — never a wrong number.
 */
export function Header() {
  const pathname = usePathname();
  const mounted = useMounted();
  const bagCount = useBagCount();
  const wishlistCount = useWishlistStore((s) => s.ids.length);

  const navLink = (href: string, label: string) => (
    <Link
      href={href}
      className={pathname === href ? "nav-link is-active" : "nav-link"}
      aria-current={pathname === href ? "page" : undefined}
    >
      {label}
    </Link>
  );

  return (
    <header className="site-header">
      <Link href="/" className="brand" aria-label={`${STORE_NAME} — home`}>
        <span className="brand-stamp" aria-hidden="true">OSC</span>
        <span className="brand-name">
          {STORE_NAME}
          <span className="brand-sub">EST. IN ORBIT · SHIPS FROM EARTH</span>
        </span>
      </Link>

      <nav aria-label="Primary" className="site-nav">
        {navLink("/", "Salvage bay")}
        {navLink("/coupons", "Coupons")}
        {navLink("/bag", "Bag")}
      </nav>

      <div className="header-actions">
        <Link
          href="/?saved=1"
          className="icon-action"
          aria-label={mounted ? `Wishlist, ${wishlistCount} saved items` : "Wishlist"}
        >
          <HeartIcon />
          {mounted && wishlistCount > 0 ? (
            <span className="count-badge" key={wishlistCount}>{wishlistCount}</span>
          ) : null}
        </Link>
        <Link
          href="/bag"
          className="icon-action bag-action"
          aria-label={mounted ? `Bag, ${bagCount} ${bagCount === 1 ? "item" : "items"}` : "Bag"}
        >
          <BagIcon />
          <span className="bag-action-label">BAG</span>
          {mounted ? (
            <span className="count-badge" key={bagCount} aria-hidden="true">{bagCount}</span>
          ) : (
            <span className="count-badge is-placeholder" aria-hidden="true">–</span>
          )}
        </Link>
      </div>
    </header>
  );
}
