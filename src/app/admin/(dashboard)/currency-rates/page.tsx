import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { withTimeout } from "@/lib/with-timeout";
import { FALLBACK_CURRENCY_RATES } from "@/lib/currency";
import { CurrencyRatesForm } from "@/components/admin/currency-rates-form";

export const metadata: Metadata = { title: "Currency Rates" };

export default async function AdminCurrencyRatesPage() {
  const row = await withTimeout(() => prisma.currencyRate.findUnique({ where: { id: "singleton" } })).catch(
    () => null,
  );
  const initial = {
    sarToEgp: (row ? Number(row.sarToEgp) : FALLBACK_CURRENCY_RATES.sarToEgp).toString(),
    sarToQar: (row ? Number(row.sarToQar) : FALLBACK_CURRENCY_RATES.sarToQar).toString(),
  };

  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold">Currency Rates</h1>
      <p className="mb-6 max-w-md text-sm text-muted">
        SAR is the fixed base currency — every product price is entered in SAR. Set the conversion
        rate from SAR to each of the other two currencies; changes apply everywhere immediately.
      </p>
      <CurrencyRatesForm initial={initial} />
    </div>
  );
}
