"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useEphemeralOrder } from "@/lib/use-ephemeral-order";
import type { OrderReceiptData } from "@/lib/order-receipt";
import { OrderReceipt } from "./order-receipt";

/**
 * Renders a DB-backed order immediately (passed in from the server), or —
 * when there's no database row (the database was unreachable at checkout) —
 * checks sessionStorage for the receipt the checkout form stashed right
 * before navigating here. Only reachable within the same browser session
 * that placed the order; a stale/shared/bookmarked link with nothing in
 * either place shows "not found", same as a bad order reference would.
 */
export function OrderConfirmationView({
  reference,
  initialReceipt,
}: {
  reference: string;
  initialReceipt: OrderReceiptData | null;
}) {
  const tCommon = useTranslations("common");
  const tOrder = useTranslations("order");
  const ephemeral = useEphemeralOrder(reference);
  const receipt = initialReceipt ?? ephemeral;

  if (receipt === undefined) {
    return <div className="mx-auto max-w-2xl px-4 py-16 text-center text-muted">{tCommon("loading")}</div>;
  }

  if (!receipt) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <p className="mb-4 text-muted">{tOrder("notFound")}</p>
        <Link href="/" className="inline-block rounded-md bg-brand px-6 py-2.5 text-sm font-semibold text-white">
          {tCommon("backToHome")}
        </Link>
      </div>
    );
  }

  return <OrderReceipt data={receipt} />;
}
