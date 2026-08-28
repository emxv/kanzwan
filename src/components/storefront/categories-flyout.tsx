"use client";

import { useRef, useState, type FocusEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { CatalogCategory } from "@/lib/catalog-types";

/**
 * Hover-triggered flyout under the header's "Categories" link — also opens
 * on keyboard focus (and stays open until focus truly leaves the whole
 * group) so it's not a mouse-only affordance. Desktop nav only; the mobile
 * menu lists categories inline instead, where hover doesn't apply.
 *
 * The menu sits flush against the trigger (`top-full`, no margin-top) on
 * purpose: any gap between the trigger and the menu is a dead zone the
 * mouse has to cross with nothing under the pointer, which fires
 * onMouseLeave on the wrapping group and closes the menu before the pointer
 * ever reaches it — a classic hover-dropdown bug.
 */
export function CategoriesFlyout({ categories }: { categories: CatalogCategory[] }) {
  const t = useTranslations("nav");
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const groupRef = useRef<HTMLDivElement>(null);

  function handleBlur(e: FocusEvent<HTMLDivElement>) {
    if (!groupRef.current?.contains(e.relatedTarget as Node)) {
      setOpen(false);
    }
  }

  return (
    <div
      ref={groupRef}
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={handleBlur}
    >
      <Link href="/category" className="hover:text-brand" aria-haspopup="menu" aria-expanded={open}>
        {t("categories")}
      </Link>

      {open && categories.length > 0 && (
        <div role="menu" aria-label={t("categories")} className="absolute start-0 top-full z-40 w-56 pt-2">
          <div className="rounded-lg border border-border bg-surface py-2 shadow-lg">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/category/${category.id}`}
                role="menuitem"
                className="block px-4 py-2 text-sm hover:bg-background"
              >
                {locale === "ar" ? category.nameAr : category.nameEn}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
