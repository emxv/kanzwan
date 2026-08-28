"use client";

import { createContext, useContext, type ReactNode } from "react";

export interface CheckoutStatus {
  dbUnavailable: boolean;
  orderLimitReached: boolean;
}

const CheckoutStatusContext = createContext<CheckoutStatus>({
  dbUnavailable: false,
  orderLimitReached: false,
});

/** Computed once per request in the locale layout (see src/lib/checkout-gate.ts) and read anywhere below it. */
export function DbStatusProvider({
  status,
  children,
}: {
  status: CheckoutStatus;
  children: ReactNode;
}) {
  return <CheckoutStatusContext.Provider value={status}>{children}</CheckoutStatusContext.Provider>;
}

export function useCheckoutStatus(): CheckoutStatus {
  return useContext(CheckoutStatusContext);
}

/** Convenience for components that only care whether checkout is blocked at all. */
export function useCheckoutDisabled(): boolean {
  const { dbUnavailable, orderLimitReached } = useCheckoutStatus();
  return dbUnavailable || orderLimitReached;
}
