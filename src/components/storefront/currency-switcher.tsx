"use client";

import { useTranslations } from "next-intl";
import { CURRENCIES, type Currency } from "@/lib/currency";
import { useCartStore } from "@/lib/cart-store";
import { CurrencyMark, currencyLabel } from "./currency-mark";
import { Dropdown } from "./dropdown";

export function CurrencySwitcher() {
  const t = useTranslations("common");
  const currency = useCartStore((s) => s.currency);
  const setCurrency = useCartStore((s) => s.setCurrency);

  return (
    <Dropdown<Currency>
      value={currency}
      onChange={setCurrency}
      ariaLabel={t("currency")}
      options={CURRENCIES.map((c) => ({
        value: c,
        label: (
          <span className="flex items-center gap-2">
            <span>{currencyLabel(t, c)}</span>
            <CurrencyMark currency={c} />
          </span>
        ),
      }))}
      renderTrigger={() => <CurrencyMark currency={currency} />}
    />
  );
}
