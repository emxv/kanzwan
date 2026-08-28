import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getCurrencyRates } from "@/lib/currency-rates";
import { CartView } from "@/components/storefront/cart-view";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "cart" });
  return { title: t("title") };
}

export default async function CartPage() {
  const { rates } = await getCurrencyRates();
  return <CartView rates={rates} />;
}
