/**
 * Single shared currency conversion + rounding utility.
 *
 * SAR is the fixed base currency: every product price is stored in SAR, and
 * every other currency is derived from it via a rate. This module is the
 * ONLY place that does the SAR -> target-currency math and rounding — every
 * page (landing, category, PDP, cart, checkout, order confirmation) must go
 * through `convertFromSar` so a price never differs between what a customer
 * saw earlier and what they're charged at checkout.
 */

export const BASE_CURRENCY = "SAR" as const;
export const CURRENCIES = ["SAR", "EGP", "QAR"] as const;
export type Currency = (typeof CURRENCIES)[number];

export interface CurrencyRates {
  /** 1 SAR = sarToEgp EGP */
  sarToEgp: number;
  /** 1 SAR = sarToQar QAR */
  sarToQar: number;
}

/**
 * Used only when the database is unreachable (see the static catalog
 * fallback in src/data). Illustrative, not live market rates — the admin
 * sets the real rates from the dashboard once a database is configured.
 */
export const FALLBACK_CURRENCY_RATES: CurrencyRates = {
  sarToEgp: 13.05,
  sarToQar: 0.97,
};

export function isCurrency(value: string): value is Currency {
  return (CURRENCIES as readonly string[]).includes(value);
}

function roundMoney(amount: number): number {
  // Avoids classic float artifacts (e.g. 1.005 -> 1.00) for 2-decimal money.
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

/** Converts a SAR amount into the target currency, rounded to 2 decimals. */
export function convertFromSar(
  amountSar: number,
  currency: Currency,
  rates: CurrencyRates,
): number {
  if (currency === "SAR") return roundMoney(amountSar);
  const rate = currency === "EGP" ? rates.sarToEgp : rates.sarToQar;
  return roundMoney(amountSar * rate);
}

const NUMBER_FORMAT_LOCALE: Record<string, string> = {
  ar: "ar-SA",
  en: "en-US",
};

/**
 * Formats just the numeric amount, no currency identifier — callers pair
 * this with a CurrencyMark (the Riyal symbol image, or a plain-text
 * abbreviation) instead of a 3-letter ISO code. See
 * src/components/storefront/currency-mark.tsx.
 */
export function formatAmount(amount: number, locale: string): string {
  return new Intl.NumberFormat(NUMBER_FORMAT_LOCALE[locale] ?? "en-US", {
    style: "decimal",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** The price actually charged: the discounted price if set, else the base price. */
export function getEffectivePriceSar(product: {
  priceBeforeSar: number;
  priceAfterSar: number | null;
}): number {
  return product.priceAfterSar ?? product.priceBeforeSar;
}

/** Whole-percent discount for a "-20%" style badge, or null if no discount. */
export function getDiscountPercent(
  priceBeforeSar: number,
  priceAfterSar: number | null,
): number | null {
  if (priceAfterSar == null || priceAfterSar >= priceBeforeSar) return null;
  return Math.round(((priceBeforeSar - priceAfterSar) / priceBeforeSar) * 100);
}
