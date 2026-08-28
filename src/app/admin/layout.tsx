import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ibmPlexSansLatin } from "@/lib/fonts";
import "../globals.css";

/**
 * A separate root layout from the storefront's (see src/app/[locale]/layout.tsx)
 * — Next.js supports multiple root layouts as long as there's no shared
 * layout.tsx at src/app/ itself. The admin UI is intentionally English-only
 * and LTR: it's an internal tool, not a translated customer-facing surface.
 */

export const metadata: Metadata = {
  title: { default: "Kanzwan Admin", template: "%s | Kanzwan Admin" },
  description: "Kanzwan admin dashboard",
};

export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" dir="ltr" className={`${ibmPlexSansLatin.variable} h-full antialiased`}>
      <body
        className="min-h-full bg-background text-foreground"
        style={{ fontFamily: "var(--font-latin), ui-sans-serif, system-ui, sans-serif" }}
      >
        {children}
      </body>
    </html>
  );
}
