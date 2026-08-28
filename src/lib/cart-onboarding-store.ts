"use client";

import { create } from "zustand";
import { hasSeenCartOnboarding, markCartOnboardingSeen } from "./cart-onboarding";

interface CartOnboardingState {
  open: boolean;
  /** Opens the popup only the very first time this is ever called (per browser). */
  maybeOpen: () => void;
  dismiss: () => void;
}

export const useCartOnboardingStore = create<CartOnboardingState>((set) => ({
  open: false,
  maybeOpen: () => {
    if (hasSeenCartOnboarding()) return;
    set({ open: true });
  },
  dismiss: () => {
    markCartOnboardingSeen();
    set({ open: false });
  },
}));
