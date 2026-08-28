import { FALLBACK_CURRENCY_RATES, type CurrencyRates } from "./currency";
import { prisma } from "./prisma";
import { withTimeout } from "./with-timeout";

export interface CurrencyRatesResult {
  rates: CurrencyRates;
  dbUnavailable: boolean;
}

/** Reads the admin-configured SAR->EGP / SAR->QAR rates, falling back if the database is unreachable. */
export async function getCurrencyRates(): Promise<CurrencyRatesResult> {
  try {
    const row = await withTimeout(() => prisma.currencyRate.findUnique({ where: { id: "singleton" } }));
    if (!row) return { rates: FALLBACK_CURRENCY_RATES, dbUnavailable: false };
    return {
      rates: { sarToEgp: Number(row.sarToEgp), sarToQar: Number(row.sarToQar) },
      dbUnavailable: false,
    };
  } catch {
    return { rates: FALLBACK_CURRENCY_RATES, dbUnavailable: true };
  }
}
