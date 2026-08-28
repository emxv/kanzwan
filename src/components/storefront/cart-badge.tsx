"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCartStore } from "@/lib/cart-store";
import { useMounted } from "@/lib/use-mounted";

export function CartBadge({ id }: { id?: string }) {
  const t = useTranslations("nav");
  const items = useCartStore((s) => s.items);
  // Avoids a hydration flash: the persisted cart only exists client-side.
  const mounted = useMounted();
  const count = mounted ? items.reduce((sum, i) => sum + i.quantity, 0) : 0;

  return (
    <Link
      id={id}
      href="/cart"
      data-testid="cart-badge"
      className="relative flex items-center gap-1.5 text-sm font-medium"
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
      <span>{t("cart")}</span>
      {count > 0 && (
        <span className="absolute -end-3 -top-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-xs text-white">
          {count}
        </span>
      )}
    </Link>
  );
}
