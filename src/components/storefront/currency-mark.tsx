import type { useTranslations } from "next-intl";
import type { Currency } from "@/lib/currency";
import { RiyalSymbol } from "./riyal-symbol";

const CURRENCY_TEXT_MARK: Partial<Record<Currency, string>> = {
  QAR: "ر.ق",
  EGP: "جنية",
};

/**
 * The mark shown after a formatted amount, replacing the raw 3-letter ISO
 * code: the official Saudi Riyal symbol for SAR, or the standard Arabic
 * abbreviation as plain text for EGP/QAR — neither Egypt nor Qatar has
 * released a distinct official symbol the way Saudi Arabia now has.
 */
export function CurrencyMark({ currency }: { currency: Currency }) {
  if (currency === "SAR") {
    return <RiyalSymbol className="inline-block h-[0.85em] w-[0.76em] shrink-0 align-[-0.08em]" />;
  }
  return <>{CURRENCY_TEXT_MARK[currency]}</>;
}

/** The full localized currency name, e.g. "Egyptian Pound" / "جنية مصري". */
export function currencyLabel(t: ReturnType<typeof useTranslations<"common">>, currency: Currency): string {
  if (currency === "SAR") return t("currencyNameSar");
  if (currency === "EGP") return t("currencyNameEgp");
  return t("currencyNameQar");
}
