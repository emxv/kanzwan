import type { Metadata } from "next";
import type { ReactNode } from "react";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { ibmPlexSansArabic, ibmPlexSansLatin } from "@/lib/fonts";
import { getCheckoutGateStatus } from "@/lib/checkout-gate";
import { getAllCategories } from "@/lib/catalog";
import { DbStatusProvider } from "@/components/storefront/db-status-provider";
import { LimitedModeBanner } from "@/components/storefront/limited-mode-banner";
import { Header } from "@/components/storefront/header";
import { Footer } from "@/components/storefront/footer";
import { FloatingCartButton } from "@/components/storefront/floating-cart-button";
import { CartOnboardingPopup } from "@/components/storefront/cart-onboarding-popup";
import { Toast } from "@/components/toast";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const metadata: Metadata = {
  title: { default: "Kanzwan", template: "%s | Kanzwan" },
  description:
    "Kanzwan is a demo e-commerce platform, part of a portfolio project for testers to practice and demonstrate their testing and automation skills.",
};

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as AppLocale)) {
    notFound();
  }
  setRequestLocale(locale);

  const [messages, checkoutStatus, tCommon, { items: categories }] = await Promise.all([
    getMessages(),
    getCheckoutGateStatus(),
    getTranslations("common"),
    getAllCategories(),
  ]);
  const dir = locale === "ar" ? "rtl" : "ltr";

  return (
    <html
      lang={locale}
      dir={dir}
      className={`${ibmPlexSansArabic.variable} ${ibmPlexSansLatin.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          {tCommon("skipToContent")}
        </a>
        <NextIntlClientProvider messages={messages}>
          <DbStatusProvider status={checkoutStatus}>
            <LimitedModeBanner />
            <Header categories={categories} />
            {/* tabIndex={-1}: a plain <main> isn't natively focusable, so the
                browser's built-in "focus the fragment target" behavior on
                clicking the skip link above would otherwise just scroll
                without ever moving keyboard focus. */}
            <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
              {children}
            </main>
            <Footer />
            <FloatingCartButton />
            <CartOnboardingPopup />
            <Toast />
          </DbStatusProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
