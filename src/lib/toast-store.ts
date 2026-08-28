"use client";

import { create } from "zustand";

export type ToastVariant = "success" | "error";

export interface ToastMessage {
  id: number;
  message: string;
  variant: ToastVariant;
}

interface ToastState {
  toasts: ToastMessage[];
  show: (message: string, variant?: ToastVariant) => void;
  dismiss: (id: number) => void;
}

const AUTO_DISMISS_MS = 3000;
let nextId = 1;

/** Tiny non-persisted toast/snackbar queue — same shape as cart-onboarding-store.ts. */
export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  show: (message, variant = "success") => {
    const id = nextId++;
    set((state) => ({ toasts: [...state.toasts, { id, message, variant }] }));
    setTimeout(() => get().dismiss(id), AUTO_DISMISS_MS);
  },
  dismiss: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));
