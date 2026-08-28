import type { CardNetwork, Currency } from "@prisma/client";

/**
 * Everything the order confirmation page needs to render, independent of
 * whether the order actually made it into the database. When the database is
 * unreachable at checkout, the order still "succeeds" from the customer's
 * point of view (see checkout-actions.ts) — nothing gets written, so this
 * data travels to the confirmation page via sessionStorage instead of a DB
 * lookup. See src/lib/ephemeral-order.ts and order-confirmation-view.tsx.
 */
export interface OrderReceiptItem {
  nameAr: string;
  nameEn: string;
  quantity: number;
  unitPriceSar: number;
}

export interface OrderReceiptData {
  reference: string;
  currency: Currency;
  items: OrderReceiptItem[];
  subtotalSar: number;
  deliveryFeeSar: number;
  cardNetwork: CardNetwork;
  feePercent: number;
  feeAmountSar: number;
  totalInCurrency: number;
  exchangeRate: number | null;
}
