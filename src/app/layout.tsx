import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { FOOTER_TEXT, STORE_NAME } from "@/config";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: `${STORE_NAME} — Salvaged from orbit`, template: `%s · ${STORE_NAME}` },
  description: "Refurbished space junk and cosmic curios, tested in zero-g and shipped from Ahmedabad.",
};

export const viewport: Viewport = { themeColor: "#f6efdd" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <div className="shell">
          <header className="site-header">
            <span className="brand-name">{STORE_NAME}</span>
          </header>
          <main id="main" className="main" tabIndex={-1}>
            {children}
          </main>
          <footer className="site-footer">
            <p>{FOOTER_TEXT}</p>
          </footer>
        </div>
      </body>
    </html>
  );
}
