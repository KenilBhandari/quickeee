import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, JetBrains_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { FOOTER_TEXT, STORE_NAME } from "@/config";
import { Header } from "@/components/layout/Header";
import { ToastViewport } from "@/components/layout/ToastViewport";
import { StoreHydration } from "@/components/layout/StoreHydration";
import "./globals.css";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-next-display",
  weight: ["400", "500", "600", "700", "800"],
});
const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-next-mono",
  weight: ["400", "500", "700", "800"],
});

export const metadata: Metadata = {
  title: { default: `${STORE_NAME} — Salvaged from orbit`, template: `%s · ${STORE_NAME}` },
  description: "Refurbished space junk and cosmic curios, tested in zero-g and shipped from Ahmedabad.",
};

export const viewport: Viewport = { themeColor: "#f6efdd" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${mono.variable}`}>
      <body>
        <a className="skip-link" href="#main">Skip to content</a>
        <div className="shell">
          <Header />
          <main id="main" className="main" tabIndex={-1}>
            {children}
          </main>
          <footer className="site-footer">
            <p>{FOOTER_TEXT}</p>
          </footer>
        </div>
        <ToastViewport />
        <StoreHydration />
      </body>
    </html>
  );
}
