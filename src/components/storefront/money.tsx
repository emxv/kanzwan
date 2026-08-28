"use client";

import { useLocale } from "next-intl";
import { useCartStore } from "@/lib/cart-store";
import { convertFromSar, formatAmount, type CurrencyRates } from "@/lib/currency";
import { CurrencyMark } from "./currency-mark";

/**
 * The one place in the UI that turns a SAR amount into displayed text.
 * Reads the customer's chosen currency from the cart store and goes through
 * the shared currency utility, so every page stays in sync automatically
 * when the currency switcher changes.
 */
export function Money({ amountSar, rates }: { amountSar: number; rates: CurrencyRates }) {
  const currency = useCartStore((s) => s.currency);
  const locale = useLocale();
  const amount = convertFromSar(amountSar, currency, rates);
  return (
    <span className="whitespace-nowrap">
      {formatAmount(amount, locale)} <CurrencyMark currency={currency} />
    </span>
  );
}
