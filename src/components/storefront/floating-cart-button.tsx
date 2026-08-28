"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cartTotalQuantity, useCartStore } from "@/lib/cart-store";
import { useMounted } from "@/lib/use-mounted";

/** Floating action button that fades in once the cart has items, so checkout is always one tap away while shopping. Has a stable id so the onboarding popup can point an arrow at its live on-screen position. */
export function FloatingCartButton() {
  const t = useTranslations("cart");
  const items = useCartStore((s) => s.items);
  // Cart contents only exist client-side (localStorage) — before hydration, treat the cart as empty rather than briefly flashing the button.
  const mounted = useMounted();
  const count = mounted ? cartTotalQuantity(items) : 0;
  const visible = count > 0;

  return (
    <Link
      id="cart-onboarding-target-fab"
      href="/cart"
      aria-label={t("goToCartWithCount", { count })}
      tabIndex={visible ? 0 : -1}
      className={`fixed bottom-6 end-6 z-40 flex h-11 w-11 items-center justify-center rounded-full bg-brand text-white shadow-lg transition-all duration-300 hover:bg-brand-dark ${
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
      }`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="h-5 w-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M3 4h2l2.4 12.2a2 2 0 0 0 2 1.6h7.2a2 2 0 0 0 2-1.6L20 8H6"
        />
        <circle cx="9" cy="20" r="1.4" fill="currentColor" stroke="none" />
        <circle cx="17" cy="20" r="1.4" fill="currentColor" stroke="none" />
      </svg>
      <span className="absolute -end-1.5 -top-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-xs font-semibold text-brand-dark shadow">
        {count}
      </span>
    </Link>
  );
}
