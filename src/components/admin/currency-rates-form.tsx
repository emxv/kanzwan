"use client";

import { useState, useTransition } from "react";
import { updateCurrencyRates } from "@/lib/admin-currency-actions";
import { useToastStore } from "@/lib/toast-store";

export function CurrencyRatesForm({ initial }: { initial: { sarToEgp: string; sarToQar: string } }) {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const result = await updateCurrencyRates(formData);
      if (result.success) {
        setSuccess(true);
        useToastStore.getState().show("Rates updated.");
      } else {
        setError(result.error ?? "Something went wrong.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-sm flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">1 SAR = ? EGP</span>
        <input
          name="sarToEgp"
          type="number"
          step="0.0001"
          min="0.0001"
          defaultValue={initial.sarToEgp}
          required
          className="rounded border border-border px-3 py-2"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">1 SAR = ? QAR</span>
        <input
          name="sarToQar"
          type="number"
          step="0.0001"
          min="0.0001"
          defaultValue={initial.sarToQar}
          required
          className="rounded border border-border px-3 py-2"
        />
      </label>
      {error && <p className="text-sm text-danger">{error}</p>}
      {success && <p className="text-sm text-accent">Rates updated.</p>}
      <button
        type="submit"
        disabled={pending}
        className="w-fit rounded-md bg-brand px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark disabled:opacity-50"
      >
        {pending ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
