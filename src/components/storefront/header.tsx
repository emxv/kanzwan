"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { CatalogCategory } from "@/lib/catalog-types";
import { Logo } from "./logo";
import { LanguageSwitcher } from "./language-switcher";
import { CurrencySwitcher } from "./currency-switcher";
import { CartBadge } from "./cart-badge";
import { ThemeToggle } from "./theme-toggle";
import { CategoriesFlyout } from "./categories-flyout";
import { SearchBox } from "./search-box";

export function Header({ categories }: { categories: CatalogCategory[] }) {
  const t = useTranslations("nav");
  const [menuOpen, setMenuOpen] = useState(false);

  // Same order on both desktop and mobile: Home, Categories, About, Contact.
  // Desktop renders Categories as the hover flyout instead of a plain link,
  // so it's spelled out explicitly below rather than mapped.
  const mobileNavLinks = [
    { href: "/" as const, label: t("home") },
    { href: "/category" as const, label: t("categories") },
    { href: "/about" as const, label: t("about") },
    { href: "/contact" as const, label: t("contact") },
  ];

  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Logo />

        <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
          <Link href="/" className="hover:text-brand">
            {t("home")}
          </Link>
          <CategoriesFlyout categories={categories} />
          <Link href="/about" className="hover:text-brand">
            {t("about")}
          </Link>
          <Link href="/contact" className="hover:text-brand">
            {t("contact")}
          </Link>
        </nav>

        <div className="hidden items-center gap-4 md:flex">
          <SearchBox />
          <ThemeToggle />
          <LanguageSwitcher />
          <CurrencySwitcher />
          <CartBadge id="cart-onboarding-target-desktop" />
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            id="cart-onboarding-target-mobile"
            aria-expanded={menuOpen}
            aria-label="Menu"
            onClick={() => setMenuOpen((v) => !v)}
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.75">
              <path strokeLinecap="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t border-border px-4 py-4 md:hidden">
          <div className="mb-3">
            <SearchBox className="max-w-full" />
          </div>
          <nav className="flex flex-col divide-y divide-border overflow-hidden rounded-xl border border-border">
            {mobileNavLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="px-4 py-4 text-center text-base font-medium tracking-wide transition-colors hover:bg-background hover:text-brand active:bg-background"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex items-center justify-center gap-4">
            <LanguageSwitcher />
            <CurrencySwitcher />
            <CartBadge />
          </div>
        </div>
      )}
    </header>
  );
}
