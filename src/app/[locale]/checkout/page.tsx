import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getCurrencyRates } from "@/lib/currency-rates";
import { prisma } from "@/lib/prisma";
import { withTimeout } from "@/lib/with-timeout";
import { CheckoutForm } from "@/components/storefront/checkout-form";
import type { CardFeeConfig } from "@/lib/payment";
import type { DeliveryFeeConfig } from "@/lib/delivery";

const DEFAULT_FEE_CONFIG: CardFeeConfig = { visaFeePercent: 5, mastercardFeePercent: 3 };
const DEFAULT_DELIVERY_CONFIG: DeliveryFeeConfig = {
  egyptCairoSar: 4,
  egyptOtherSar: 5,
  saudiHaramainSar: 0,
  saudiOtherSar: 5,
  qatarSar: 5,
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "checkout" });
  return { title: t("title") };
}

export default async function CheckoutPage() {
  const [{ rates }, settings] = await Promise.all([
    getCurrencyRates(),
    withTimeout(() => prisma.adminSettings.findUnique({ where: { id: "singleton" } })).catch(() => null),
  ]);

  const feeConfig: CardFeeConfig = settings
    ? {
        visaFeePercent: Number(settings.visaFeePercent),
        mastercardFeePercent: Number(settings.mastercardFeePercent),
      }
    : DEFAULT_FEE_CONFIG;

  const deliveryConfig: DeliveryFeeConfig = settings
    ? {
        egyptCairoSar: Number(settings.deliveryFeeEgyptCairoSar),
        egyptOtherSar: Number(settings.deliveryFeeEgyptOtherSar),
        saudiHaramainSar: Number(settings.deliveryFeeSaudiHaramainSar),
        saudiOtherSar: Number(settings.deliveryFeeSaudiOtherSar),
        qatarSar: Number(settings.deliveryFeeQatarSar),
      }
    : DEFAULT_DELIVERY_CONFIG;

  return <CheckoutForm rates={rates} feeConfig={feeConfig} deliveryConfig={deliveryConfig} />;
}
