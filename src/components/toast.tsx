"use client";

import { useToastStore } from "@/lib/toast-store";

/**
 * Site-wide toast/snackbar stack — mounted once per root layout (storefront
 * and admin both do). Auto-dismisses after 3s (see toast-store.ts); clicking
 * a toast dismisses it early. No separate "Dismiss" button/label, since this
 * component is shared by the English-only admin dashboard and the bilingual
 * storefront and has no access to next-intl translations here.
 */
export function Toast() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  if (toasts.length === 0) return null;

  return (
    <div role="status" aria-live="polite" className="fixed bottom-6 start-6 z-50 flex flex-col gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          data-testid="toast"
          onClick={() => dismiss(toast.id)}
          className={`cursor-pointer rounded-md px-4 py-2.5 text-sm font-medium text-white shadow-lg transition-opacity ${
            toast.variant === "error" ? "bg-danger" : "bg-brand"
          }`}
        >
          {toast.message}
        </div>
      ))}
    </div>
  );
}
