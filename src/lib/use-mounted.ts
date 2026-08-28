"use client";

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

/**
 * True only after the client has hydrated. Used to defer reading
 * client-only persisted state (the Zustand cart store) so the client's
 * first render matches the server's SSR output — avoiding a hydration
 * mismatch — without the "setState inside a bare effect" anti-pattern
 * (React now lints against that; useSyncExternalStore is the sanctioned
 * way to get an SSR-safe "are we on the client yet" flag).
 */
export function useMounted(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}
