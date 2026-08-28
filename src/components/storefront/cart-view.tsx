"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cartSubtotalSar, cartTotalQuantity, useCartStore } from "@/lib/cart-store";
import { MAX_CART_ITEMS } from "@/lib/cart-limits";
import type { CurrencyRates } from "@/lib/currency";
import { Money } from "./money";
import { SafeImage } from "./safe-image";
import { Dropdown } from "./dropdown";
import { useMounted } from "@/lib/use-mounted";

export function CartView({ rates }: { rates: CurrencyRates }) {
  const t = useTranslations("cart");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const items = useCartStore((s) => s.items);
  const setQuantity = useCartStore((s) => s.setQuantity);
  const removeItem = useCartStore((s) => s.removeItem);

  // The cart is persisted client-side only — wait for hydration before
  // rendering it so we don't briefly flash an "empty cart" state.
  const mounted = useMounted();

  if (!mounted) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-muted">{tCommon("loading")}</div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="mb-4 text-muted">{t("empty")}</p>
        <Link
          href="/"
          className="inline-block rounded-md bg-brand px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark"
        >
          {t("startShopping")}
        </Link>
      </div>
    );
  }

  const subtotal = cartSubtotalSar(items);
  const totalQuantity = cartTotalQuantity(items);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="mb-6 flex items-baseline justify-between">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <span className="text-sm text-muted">{t("itemLimit", { count: totalQuantity, max: MAX_CART_ITEMS })}</span>
      </div>

      <div className="flex flex-col divide-y divide-border rounded-lg border border-border bg-surface">
        {items.map((item) => {
          const name = locale === "ar" ? item.nameAr : item.nameEn;
          const otherItemsTotal = totalQuantity - item.quantity;
          const maxForLine = Math.max(
            1,
            Math.min(item.stockQuantity, MAX_CART_ITEMS - otherItemsTotal),
          );
          return (
            <div key={item.refId} data-testid="cart-item" className="flex flex-wrap items-center gap-4 p-4">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded bg-background">
                <SafeImage
                  src={item.image ?? "/placeholders/product-1.svg"}
                  alt={name}
                  fill
                  className="object-cover"
                  sizes="64px"
                />
              </div>

              <div className="min-w-32 flex-1">
                <p className="text-sm font-medium">{name}</p>
                <p className="text-sm text-muted">
                  <Money amountSar={item.unitPriceSar} rates={rates} />
                </p>
              </div>

              <Dropdown
                value={item.quantity}
                onChange={(n) => setQuantity(item.refId, n)}
                ariaLabel={t("quantity")}
                options={Array.from({ length: maxForLine }, (_, i) => i + 1).map((n) => ({ value: n, label: n }))}
              />

              <div className="w-24 text-end font-semibold">
                <Money amountSar={item.unitPriceSar * item.quantity} rates={rates} />
              </div>

              <button
                type="button"
                data-testid="cart-item-remove"
                onClick={() => removeItem(item.refId)}
                className="text-sm text-danger hover:underline"
              >
                {t("remove")}
              </button>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex flex-col items-end gap-3">
        <div className="text-lg font-semibold">
          {t("subtotal")}: <Money amountSar={subtotal} rates={rates} />
        </div>
        <Link
          href="/checkout"
          className="rounded-md bg-brand px-8 py-3 text-sm font-semibold text-white hover:bg-brand-dark"
        >
          {t("proceedToCheckout")}
        </Link>
      </div>
    </div>
  );
}
