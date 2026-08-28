import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { convertFromSar, formatAmount, type CurrencyRates } from "@/lib/currency";
import type { OrderReceiptData } from "@/lib/order-receipt";
import { CurrencyMark } from "./currency-mark";

/** Shared by the DB-backed and ephemeral (no-database) order confirmation paths — see order-confirmation-view.tsx. */
export function OrderReceipt({ data }: { data: OrderReceiptData }) {
  const t = useTranslations("order");
  const locale = useLocale();

  const rate = data.exchangeRate ?? 1;
  const rates: CurrencyRates = {
    sarToEgp: data.currency === "EGP" ? rate : 1,
    sarToQar: data.currency === "QAR" ? rate : 1,
  };
  function amount(amountSar: number) {
    return (
      <span className="whitespace-nowrap">
        {formatAmount(convertFromSar(amountSar, data.currency, rates), locale)} <CurrencyMark currency={data.currency} />
      </span>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-accent/15 text-accent">
        <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <h1 className="text-2xl font-semibold">{t("successTitle")}</h1>
      <p className="mt-2 text-muted">{t("successMessage")}</p>
      <p className="mt-4 text-sm text-muted">{t("reference")}</p>
      <p className="font-mono text-lg font-semibold">{data.reference}</p>

      <div className="mt-8 rounded-lg border border-border bg-surface p-4 text-start">
        <ul className="divide-y divide-border text-sm">
          {data.items.map((item, i) => (
            <li key={`${item.nameEn}-${i}`} className="flex justify-between py-2">
              <span>
                {locale === "ar" ? item.nameAr : item.nameEn} × {item.quantity}
              </span>
              <span>{amount(item.unitPriceSar * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-2 flex flex-col gap-1 border-t border-border pt-2 text-sm">
          <div className="flex justify-between text-muted">
            <span>{t("subtotal")}</span>
            <span>{amount(data.subtotalSar)}</span>
          </div>
          <div className="flex justify-between text-muted">
            <span>{t("deliveryFee")}</span>
            <span>{amount(data.deliveryFeeSar)}</span>
          </div>
          {data.feeAmountSar > 0 && (
            <div className="flex justify-between text-muted">
              <span>{t("cardFee", { network: data.cardNetwork, percent: data.feePercent })}</span>
              <span>{amount(data.feeAmountSar)}</span>
            </div>
          )}
          <div className="flex justify-between font-semibold">
            <span>{t("total")}</span>
            <span className="whitespace-nowrap">
              {formatAmount(data.totalInCurrency, locale)} <CurrencyMark currency={data.currency} />
            </span>
          </div>
        </div>
      </div>

      <Link
        href="/"
        className="mt-4 block rounded-md bg-brand py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-dark"
      >
        {t("backToHome")}
      </Link>
    </div>
  );
}
