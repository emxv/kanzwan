"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { cartTotalQuantity, useCartStore } from "@/lib/cart-store";
import { useCartOnboardingStore } from "@/lib/cart-onboarding-store";
import { useToastStore } from "@/lib/toast-store";
import { MAX_CART_ITEMS } from "@/lib/cart-limits";
import type { CatalogProduct } from "@/lib/catalog-types";
import { useMounted } from "@/lib/use-mounted";
import { getDemoDelayMs } from "@/lib/demo-delay";
import { Dropdown } from "./dropdown";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Spinner } from "./spinner";

/** Purely a perceived-feedback delay — the cart update itself is local/instant. */
const PENDING_DELAY_MS = 400;

export function AddToCartButton({ product }: { product: CatalogProduct }) {
  const t = useTranslations("product");
  const tCommon = useTranslations("common");
  const items = useCartStore((s) => s.items);
  const addItem = useCartStore((s) => s.addItem);
  const removeItem = useCartStore((s) => s.removeItem);
  const [qty, setQty] = useState(1);
  const [pending, setPending] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Cart contents only exist client-side (localStorage) — before hydration,
  // treat the cart as empty rather than briefly showing an incorrect cap.
  const mounted = useMounted();

  const outOfStock = product.stockStatus === "OUT_OF_STOCK";

  if (outOfStock) {
    return (
      <button
        type="button"
        disabled
        className="w-full cursor-not-allowed rounded-md bg-border py-3 text-sm font-semibold text-muted"
      >
        {t("outOfStock")}
      </button>
    );
  }

  const currentInCart = mounted ? (items.find((i) => i.refId === product.id)?.quantity ?? 0) : 0;
  const inCart = currentInCart > 0;
  const otherItemsTotal = mounted ? cartTotalQuantity(items) - currentInCart : 0;
  const roomLeft = Math.max(0, MAX_CART_ITEMS - otherItemsTotal);
  const cartFull = mounted && !inCart && roomLeft <= 0;
  const maxSelectable = Math.max(1, Math.min(product.quantity, 10, roomLeft));

  if (cartFull) {
    return (
      <p className="rounded-md bg-border px-3 py-3 text-center text-sm text-muted">
        {t("cartFull", { max: MAX_CART_ITEMS })}
      </p>
    );
  }

  function handleAdd() {
    setPending(true);
    setTimeout(
      () => {
        addItem(
          {
            refId: product.id,
            nameAr: product.nameAr,
            nameEn: product.nameEn,
            image: product.images[0] ?? null,
            unitPriceSar: product.priceAfterSar ?? product.priceBeforeSar,
            stockQuantity: product.quantity,
          },
          Math.min(qty, maxSelectable),
        );
        setPending(false);
        useToastStore.getState().show(t("addedToCartToast", { name: product.nameEn }));
        useCartOnboardingStore.getState().maybeOpen();
      },
      getDemoDelayMs(PENDING_DELAY_MS, { forceRandom: product.demoFlaky }),
    );
  }

  function handleConfirmRemove() {
    setConfirmOpen(false);
    setPending(true);
    setTimeout(
      () => {
        removeItem(product.id);
        setPending(false);
        useToastStore.getState().show(t("removedFromCartToast", { name: product.nameEn }));
      },
      getDemoDelayMs(PENDING_DELAY_MS, { forceRandom: product.demoFlaky }),
    );
  }

  const name = product.nameEn; // dialog copy only — page-level name display is handled elsewhere

  if (inCart) {
    return (
      <>
        <div className="flex items-center gap-3">
          <span className="text-sm text-accent">{t("inCartLabel", { count: currentInCart })}</span>
          <button
            type="button"
            data-testid="add-to-cart-button"
            onClick={() => setConfirmOpen(true)}
            disabled={pending}
            className="flex flex-1 items-center justify-center gap-2 rounded-md border border-danger/30 bg-danger/10 py-3 text-sm font-semibold text-danger transition-colors hover:bg-danger/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending && <Spinner className="h-4 w-4" />}
            {t("removeFromCart")}
          </button>
        </div>
        <ConfirmDialog
          open={confirmOpen}
          title={t("removeConfirmTitle")}
          message={t("removeConfirmMessage", { name })}
          confirmLabel={tCommon("delete")}
          cancelLabel={tCommon("cancel")}
          onConfirm={handleConfirmRemove}
          onCancel={() => setConfirmOpen(false)}
          danger
        />
      </>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <Dropdown
        value={Math.min(qty, maxSelectable)}
        onChange={setQty}
        ariaLabel={t("quantity")}
        options={Array.from({ length: maxSelectable }, (_, i) => i + 1).map((n) => ({ value: n, label: n }))}
      />
      <button
        type="button"
        data-testid="add-to-cart-button"
        onClick={handleAdd}
        disabled={pending}
        className="flex flex-1 items-center justify-center gap-2 rounded-md bg-brand py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending && <Spinner className="h-4 w-4" />}
        {t("addToCart")}
      </button>
    </div>
  );
}
