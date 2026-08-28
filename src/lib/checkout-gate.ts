import type { AdminSettings } from "@prisma/client";
import { prisma } from "./prisma";
import { withTimeout } from "./with-timeout";

export interface CheckoutGateStatus {
  dbUnavailable: boolean;
  orderLimitReached: boolean;
  /** Returned so callers that also need it (checkout-actions.ts) don't re-fetch the same row. */
  settings: AdminSettings | null;
}

/**
 * One combined check for everything that can disable checkout site-wide:
 * the admin-configured total order cap being reached (a storage safeguard
 * for this demo — see AdminSettings.maxOrdersLimit). Reused by the
 * storefront layout (to show the banner) and the checkout action (as the
 * authoritative gate). The database being unreachable does NOT block checkout —
 * the storefront is required to work identically either way — it just means
 * the cap can't be checked, so `orderLimitReached` comes back false.
 */
export async function getCheckoutGateStatus(): Promise<CheckoutGateStatus> {
  try {
    const [orderCount, settings] = await withTimeout(() =>
      Promise.all([prisma.order.count(), prisma.adminSettings.findUnique({ where: { id: "singleton" } })]),
    );
    const maxOrdersLimit = settings?.maxOrdersLimit ?? null;
    const orderLimitReached = maxOrdersLimit != null && orderCount >= maxOrdersLimit;
    return { dbUnavailable: false, orderLimitReached, settings };
  } catch {
    return { dbUnavailable: true, orderLimitReached: false, settings: null };
  }
}
