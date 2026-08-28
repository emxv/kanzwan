"use client";

import { useState, useTransition } from "react";
import { updateAdminSettings } from "@/lib/admin-settings-actions";
import { useToastStore } from "@/lib/toast-store";

export interface SettingsFormInitial {
  lockoutDurationMins: number;
  maxOrdersLimit: number | null;
  visaFeePercent: string;
  mastercardFeePercent: string;
  deliveryFeeEgyptCairoSar: string;
  deliveryFeeEgyptOtherSar: string;
  deliveryFeeSaudiHaramainSar: string;
  deliveryFeeSaudiOtherSar: string;
  deliveryFeeQatarSar: string;
}

export function SettingsForm({ initial }: { initial: SettingsFormInitial }) {
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const result = await updateAdminSettings(formData);
      if (result.success) {
        setSuccess(true);
        useToastStore.getState().show("Settings updated.");
      } else {
        setError(result.error ?? "Something went wrong.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-w-md flex-col gap-4">
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">Lockout cooldown (minutes)</span>
        <input
          name="lockoutDurationMins"
          type="number"
          step="1"
          min="1"
          defaultValue={initial.lockoutDurationMins}
          required
          className="rounded border border-border px-3 py-2"
        />
        <span className="text-xs text-muted">
          After 3 consecutive failed login attempts, the admin account locks for this many minutes.
        </span>
      </label>

      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">Max total orders (blank = unlimited)</span>
        <input
          name="maxOrdersLimit"
          type="number"
          step="1"
          min="1"
          defaultValue={initial.maxOrdersLimit ?? ""}
          className="rounded border border-border px-3 py-2"
        />
        <span className="text-xs text-muted">
          Once the total number of orders (paid + declined) reaches this number, checkout is disabled
          site-wide.
        </span>
      </label>

      <div className="grid grid-cols-2 gap-4">
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Visa card fee (%)</span>
          <input
            name="visaFeePercent"
            type="number"
            step="0.01"
            min="0"
            defaultValue={initial.visaFeePercent}
            required
            className="rounded border border-border px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Mastercard fee (%)</span>
          <input
            name="mastercardFeePercent"
            type="number"
            step="0.01"
            min="0"
            defaultValue={initial.mastercardFeePercent}
            required
            className="rounded border border-border px-3 py-2"
          />
        </label>
      </div>
      <span className="-mt-2 text-xs text-muted">
        Applied to the order subtotal based on the card number entered at checkout (other card types
        aren&apos;t charged). Waived automatically for Makkah, Madinah, and Qatar.
      </span>

      <fieldset className="rounded-lg border border-border p-3">
        <legend className="px-1 text-sm font-semibold">Delivery fees (SAR)</legend>
        <div className="grid grid-cols-2 gap-4">
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Egypt — Cairo</span>
            <input
              name="deliveryFeeEgyptCairoSar"
              type="number"
              step="0.01"
              min="0"
              defaultValue={initial.deliveryFeeEgyptCairoSar}
              required
              className="rounded border border-border px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Egypt — Other</span>
            <input
              name="deliveryFeeEgyptOtherSar"
              type="number"
              step="0.01"
              min="0"
              defaultValue={initial.deliveryFeeEgyptOtherSar}
              required
              className="rounded border border-border px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Saudi — Makkah/Madinah</span>
            <input
              name="deliveryFeeSaudiHaramainSar"
              type="number"
              step="0.01"
              min="0"
              defaultValue={initial.deliveryFeeSaudiHaramainSar}
              required
              className="rounded border border-border px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Saudi — Other</span>
            <input
              name="deliveryFeeSaudiOtherSar"
              type="number"
              step="0.01"
              min="0"
              defaultValue={initial.deliveryFeeSaudiOtherSar}
              required
              className="rounded border border-border px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium">Qatar</span>
            <input
              name="deliveryFeeQatarSar"
              type="number"
              step="0.01"
              min="0"
              defaultValue={initial.deliveryFeeQatarSar}
              required
              className="rounded border border-border px-3 py-2"
            />
          </label>
        </div>
        <p className="mt-2 text-xs text-muted">
          Makkah and Madinah orders also skip the card processing fee above, regardless of this
          amount. Qatar orders skip the card fee too, but the delivery fee still applies.
        </p>
      </fieldset>

      {error && <p className="text-sm text-danger">{error}</p>}
      {success && <p className="text-sm text-accent">Settings updated.</p>}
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
