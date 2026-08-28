"use client";

import { useSyncExternalStore } from "react";
import { readEphemeralOrder } from "./ephemeral-order";
import type { OrderReceiptData } from "./order-receipt";

const emptySubscribe = () => () => {};

// useSyncExternalStore requires a stable (cached) snapshot reference per
// key — sessionStorage never changes for a given reference within a page
// visit, so caching per-reference avoids re-parsing and satisfies that
// requirement (an uncached object literal would look "different" on every
// call and trigger React's "getSnapshot should be cached" warning).
const cache = new Map<string, OrderReceiptData | null>();

function getSnapshot(reference: string): OrderReceiptData | null {
  if (!cache.has(reference)) {
    cache.set(reference, readEphemeralOrder(reference));
  }
  return cache.get(reference) ?? null;
}

/**
 * `undefined` = not yet checked (server render / pre-hydration).
 * `null` = checked, nothing in sessionStorage for this reference.
 * Otherwise the stashed receipt. See order-confirmation-view.tsx.
 */
export function useEphemeralOrder(reference: string): OrderReceiptData | null | undefined {
  return useSyncExternalStore(
    emptySubscribe,
    () => getSnapshot(reference),
    () => undefined,
  );
}
