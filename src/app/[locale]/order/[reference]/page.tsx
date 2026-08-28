import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getOrderByReference } from "@/lib/orders";
import type { OrderReceiptData } from "@/lib/order-receipt";
import { OrderConfirmationView } from "@/components/storefront/order-confirmation-view";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "order" });
  return { title: t("pageTitle") };
}

export default async function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const { reference } = await params;

  let receipt: OrderReceiptData | null = null;
  try {
    const order = await getOrderByReference(reference);
    if (order && order.status === "PAID") {
      receipt = {
        reference: order.reference,
        currency: order.currency,
        items: order.items.map((item) => ({
          nameAr: item.nameAr,
          nameEn: item.nameEn,
          quantity: item.quantity,
          unitPriceSar: Number(item.unitPriceSar),
        })),
        subtotalSar: Number(order.subtotalSar),
        deliveryFeeSar: Number(order.deliveryFeeSar),
        cardNetwork: order.cardNetwork,
        feePercent: Number(order.feePercent),
        feeAmountSar: Number(order.feeAmountSar),
        totalInCurrency: Number(order.totalInCurrency),
        exchangeRate: order.exchangeRate == null ? null : Number(order.exchangeRate),
      };
    }
  } catch {
    // Database unreachable — fall through and let the client check
    // sessionStorage for an unpersisted receipt from this same session.
    receipt = null;
  }

  return <OrderConfirmationView reference={reference} initialReceipt={receipt} />;
}
