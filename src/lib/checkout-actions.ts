"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { getProductsByIds } from "@/lib/catalog";
import { convertFromSar, type Currency, isCurrency } from "@/lib/currency";
import { getCurrencyRates } from "@/lib/currency-rates";
import { getCheckoutGateStatus } from "@/lib/checkout-gate";
import { MAX_CART_ITEMS } from "@/lib/cart-limits";
import type { OrderReceiptData } from "@/lib/order-receipt";
import {
  citiesForCountry,
  getDeliveryFeeSar,
  isCardFeeWaived,
  isCountry,
  resolveDeliveryZone,
  type DeliveryFeeConfig,
} from "@/lib/delivery";
import {
  calculateCardFeeSar,
  detectCardNetwork,
  evaluatePayment,
  generateOrderReference,
  getCardFeePercent,
  isCardFormValid,
  validateCardForm,
  type CardFeeConfig,
  type CardFormErrors,
  type CardFormInput,
} from "@/lib/payment";
import { prisma } from "@/lib/prisma";
import { withTimeout } from "@/lib/with-timeout";
import { validateContactFields, type ContactFieldError, type ContactFieldErrors } from "@/lib/contact-validation";
import { isRateLimited } from "@/lib/rate-limit";

export type { ContactFieldError, ContactFieldErrors };

export interface CheckoutInput {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  addressLine: string;
  city: string;
  country: string;
  currency: string;
  card: CardFormInput;
  items: { refId: string; quantity: number }[];
}

export interface CheckoutFailedItem {
  refId: string;
  nameAr: string;
  nameEn: string;
  declineCode: string;
  messageAr: string;
  messageEn: string;
}

export type CheckoutResult =
  // `persisted: false` means the database was unreachable (or the write
  // failed) and no Order row exists — the customer still sees a normal
  // success page, built entirely from `receipt`, per the "storefront works
  // identically with or without a database" requirement. See ephemeral-order.ts.
  | { success: true; reference: string; persisted: boolean; receipt: OrderReceiptData }
  | { success: false; kind: "order_limit_reached" }
  | { success: false; kind: "validation"; fieldErrors: ContactFieldErrors; cardErrors: CardFormErrors }
  | { success: false; kind: "cart_invalid"; message: string }
  | { success: false; kind: "rate_limited" }
  | { success: false; kind: "declined"; failedItems: CheckoutFailedItem[] };

const itemsShape = z
  .array(z.object({ refId: z.string().min(1), quantity: z.number().int().positive() }))
  .min(1);

const DEFAULT_FEE_CONFIG: CardFeeConfig = { visaFeePercent: 5, mastercardFeePercent: 3 };
const DEFAULT_DELIVERY_CONFIG: DeliveryFeeConfig = {
  egyptCairoSar: 4,
  egyptOtherSar: 5,
  saudiHaramainSar: 0,
  saudiOtherSar: 5,
  qatarSar: 5,
};

// 5 submissions/minute/IP — generous enough for a customer fixing a typo'd
// field and resubmitting a few times, tight enough to blunt a scripted loop.
const CHECKOUT_RATE_LIMIT = { maxRequests: 5, windowMs: 60_000 };

export async function submitOrder(input: CheckoutInput): Promise<CheckoutResult> {
  // Best-effort — see rate-limit.ts. Fails open (skips the check) if the IP
  // can't be determined, so a misconfigured proxy header never blocks real
  // customers.
  const forwardedFor = (await headers()).get("x-forwarded-for");
  const ip = forwardedFor?.split(",")[0]?.trim();
  if (ip && isRateLimited(`checkout:${ip}`, CHECKOUT_RATE_LIMIT.maxRequests, CHECKOUT_RATE_LIMIT.windowMs)) {
    return { success: false, kind: "rate_limited" };
  }

  // All pure input validation happens first — no DB touched yet — so a
  // malformed request fails fast instead of waiting on the database first.
  if (!isCurrency(input.currency) || !itemsShape.safeParse(input.items).success) {
    return {
      success: false,
      kind: "cart_invalid",
      message: "Your cart could not be read. Please refresh and try again.",
    };
  }
  const currency: Currency = input.currency;

  // Re-validated here even though the cart store already caps this
  // client-side — a tampered request must not be able to exceed it either.
  const totalQuantity = input.items.reduce((sum, i) => sum + i.quantity, 0);
  if (totalQuantity > MAX_CART_ITEMS) {
    return {
      success: false,
      kind: "cart_invalid",
      message: `Carts are limited to ${MAX_CART_ITEMS} items in total. Please reduce the quantity in your cart.`,
    };
  }

  const fieldErrors = validateContactFields(input);
  const cardErrors = validateCardForm(input.card);
  if (Object.keys(fieldErrors).length > 0 || !isCardFormValid(cardErrors)) {
    return { success: false, kind: "validation", fieldErrors, cardErrors };
  }

  // Country/city are selects constrained by the UI to delivery-eligible
  // values — a mismatch here only happens from a tampered request, so it's
  // reported as a generic cart error rather than a field-level one.
  const country = input.country.trim();
  if (!isCountry(country)) {
    return { success: false, kind: "cart_invalid", message: "Delivery is only available to Egypt, Saudi Arabia, or Qatar." };
  }
  const city = input.city.trim();
  const validCity = citiesForCountry(country).includes(city);
  if (!validCity) {
    return { success: false, kind: "cart_invalid", message: "Please select a valid city for delivery." };
  }
  const deliveryZone = resolveDeliveryZone(country, city);

  // Everything that touches the database runs together — none of these
  // three depend on each other's result — instead of sequentially, so a
  // fully unreachable database adds one timeout's worth of latency instead
  // of three. The admin-configured order cap silently doesn't apply when
  // the database can't be reached to check it (orderLimitReached comes back
  // false), consistent with "the storefront works the same either way."
  // Authoritative product data also comes from here — the client never
  // sends a price, only {refId, quantity}, so there is nothing for a
  // manipulated request to override.
  const [gate, products, { rates }] = await Promise.all([
    getCheckoutGateStatus(),
    getProductsByIds(input.items.map((i) => i.refId)),
    getCurrencyRates(),
  ]);
  if (gate.orderLimitReached) {
    return { success: false, kind: "order_limit_reached" };
  }
  if (products.length !== input.items.length) {
    return {
      success: false,
      kind: "cart_invalid",
      message: "One or more items in your cart are no longer available.",
    };
  }

  const lineItems = input.items.map((requested) => ({
    requested,
    product: products.find((p) => p.id === requested.refId)!,
  }));

  const insufficient = lineItems.find(({ requested, product }) => requested.quantity > product.quantity);
  if (insufficient) {
    return {
      success: false,
      kind: "cart_invalid",
      message: `Insufficient stock for "${insufficient.product.nameEn}". Please adjust the quantity in your cart.`,
    };
  }

  const evaluation = evaluatePayment(
    lineItems.map(({ product }) => ({
      refId: product.id,
      nameAr: product.nameAr,
      nameEn: product.nameEn,
      paymentOutcome: product.paymentOutcome,
    })),
  );

  // Reuses the settings row the gate check already fetched — one less
  // round-trip to a possibly-unreachable database.
  const settings = gate.settings;
  const resolvedFeeConfig: CardFeeConfig = {
    visaFeePercent: settings ? Number(settings.visaFeePercent) : DEFAULT_FEE_CONFIG.visaFeePercent,
    mastercardFeePercent: settings ? Number(settings.mastercardFeePercent) : DEFAULT_FEE_CONFIG.mastercardFeePercent,
  };
  const resolvedDeliveryConfig: DeliveryFeeConfig = settings
    ? {
        egyptCairoSar: Number(settings.deliveryFeeEgyptCairoSar),
        egyptOtherSar: Number(settings.deliveryFeeEgyptOtherSar),
        saudiHaramainSar: Number(settings.deliveryFeeSaudiHaramainSar),
        saudiOtherSar: Number(settings.deliveryFeeSaudiOtherSar),
        qatarSar: Number(settings.deliveryFeeQatarSar),
      }
    : DEFAULT_DELIVERY_CONFIG;

  const cardNetwork = detectCardNetwork(input.card.cardNumber);
  const cardFeeWaived = isCardFeeWaived(deliveryZone);
  const feePercent = cardFeeWaived ? 0 : getCardFeePercent(cardNetwork, resolvedFeeConfig);
  const deliveryFeeSar = getDeliveryFeeSar(deliveryZone, resolvedDeliveryConfig);

  const subtotalSar = lineItems.reduce(
    (sum, { requested, product }) => sum + (product.priceAfterSar ?? product.priceBeforeSar) * requested.quantity,
    0,
  );
  const feeAmountSar = calculateCardFeeSar(subtotalSar, feePercent);
  const totalSar = subtotalSar + feeAmountSar + deliveryFeeSar;
  const totalInCurrency = convertFromSar(totalSar, currency, rates);
  const exchangeRate = currency === "SAR" ? null : currency === "EGP" ? rates.sarToEgp : rates.sarToQar;
  const reference = generateOrderReference();

  const orderItemsData = lineItems.map(({ requested, product }) => ({
    productRefId: product.id,
    productId: product.isStatic ? null : product.id,
    nameAr: product.nameAr,
    nameEn: product.nameEn,
    quantity: requested.quantity,
    unitPriceSar: product.priceAfterSar ?? product.priceBeforeSar,
    paymentOutcome: product.paymentOutcome,
  }));

  const baseOrderData = {
    reference,
    currency,
    subtotalSar,
    totalInCurrency,
    exchangeRate,
    cardNetwork,
    feePercent,
    feeAmountSar,
    deliveryFeeSar,
    customerName: input.customerName.trim(),
    customerEmail: input.customerEmail.trim(),
    customerPhone: input.customerPhone.trim(),
    addressLine: input.addressLine.trim(),
    city,
    country,
  };

  if (!evaluation.success) {
    const failureReason = evaluation.failedItems.map((f) => `${f.nameEn} (${f.reason.code})`).join("; ");

    // Best-effort audit log for the admin dashboard — a write failure here
    // (database down) must not stop the customer from seeing the same
    // decline response they'd get with a database.
    try {
      await withTimeout(() =>
        prisma.order.create({
          data: { ...baseOrderData, status: "FAILED", failureReason, items: { create: orderItemsData } },
        }),
      );
    } catch {
      // not persisted; the decline outcome itself is unaffected
    }

    return {
      success: false,
      kind: "declined",
      failedItems: evaluation.failedItems.map((f) => ({
        refId: f.refId,
        nameAr: f.nameAr,
        nameEn: f.nameEn,
        declineCode: f.reason.code,
        messageAr: f.reason.messageAr,
        messageEn: f.reason.messageEn,
      })),
    };
  }

  let persisted = true;
  try {
    await withTimeout(() =>
      prisma.order.create({
        data: { ...baseOrderData, status: "PAID", items: { create: orderItemsData } },
      }),
    );
  } catch {
    persisted = false;
  }

  const receipt: OrderReceiptData = {
    reference,
    currency,
    items: orderItemsData.map((i) => ({
      nameAr: i.nameAr,
      nameEn: i.nameEn,
      quantity: i.quantity,
      unitPriceSar: i.unitPriceSar,
    })),
    subtotalSar,
    deliveryFeeSar,
    cardNetwork,
    feePercent,
    feeAmountSar,
    totalInCurrency,
    exchangeRate,
  };

  return { success: true, reference, persisted, receipt };
}
