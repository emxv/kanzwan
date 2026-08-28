import type { OrderReceiptData } from "./order-receipt";

/**
 * Client-only stash for an order receipt that wasn't written to the
 * database (the database was unreachable at checkout time). sessionStorage, not
 * localStorage: this is meant to survive exactly the redirect from checkout
 * to the confirmation page, not to persist across visits — there's no
 * backend record to keep it in sync with. Callers must only invoke these
 * from client components; guarded with a `typeof window` check so an
 * accidental server-side call is a no-op instead of a crash.
 */

function storageKey(reference: string): string {
  return `kanzwan-order-${reference}`;
}

export function saveEphemeralOrder(receipt: OrderReceiptData): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(storageKey(receipt.reference), JSON.stringify(receipt));
  } catch {
    // sessionStorage can throw in private-browsing/storage-restricted contexts — the
    // confirmation page just falls back to its "not found" state, which is acceptable.
  }
}

export function readEphemeralOrder(reference: string): OrderReceiptData | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(storageKey(reference));
    return raw ? (JSON.parse(raw) as OrderReceiptData) : null;
  } catch {
    return null;
  }
}
