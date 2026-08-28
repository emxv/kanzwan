import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { withTimeout } from "@/lib/with-timeout";
import { SettingsForm, type SettingsFormInitial } from "@/components/admin/settings-form";

export const metadata: Metadata = { title: "Settings" };

const DEFAULTS: Omit<SettingsFormInitial, "maxOrdersLimit"> & { maxOrdersLimit: null } = {
  lockoutDurationMins: 15,
  maxOrdersLimit: null,
  visaFeePercent: "5",
  mastercardFeePercent: "3",
  deliveryFeeEgyptCairoSar: "4",
  deliveryFeeEgyptOtherSar: "5",
  deliveryFeeSaudiHaramainSar: "0",
  deliveryFeeSaudiOtherSar: "5",
  deliveryFeeQatarSar: "5",
};

export default async function AdminSettingsPage() {
  const row = await withTimeout(() => prisma.adminSettings.findUnique({ where: { id: "singleton" } })).catch(
    () => null,
  );

  const initial: SettingsFormInitial = row
    ? {
        lockoutDurationMins: row.lockoutDurationMins,
        maxOrdersLimit: row.maxOrdersLimit,
        visaFeePercent: Number(row.visaFeePercent).toString(),
        mastercardFeePercent: Number(row.mastercardFeePercent).toString(),
        deliveryFeeEgyptCairoSar: Number(row.deliveryFeeEgyptCairoSar).toString(),
        deliveryFeeEgyptOtherSar: Number(row.deliveryFeeEgyptOtherSar).toString(),
        deliveryFeeSaudiHaramainSar: Number(row.deliveryFeeSaudiHaramainSar).toString(),
        deliveryFeeSaudiOtherSar: Number(row.deliveryFeeSaudiOtherSar).toString(),
        deliveryFeeQatarSar: Number(row.deliveryFeeQatarSar).toString(),
      }
    : DEFAULTS;

  return (
    <div>
      <h1 className="mb-2 text-2xl font-semibold">Settings</h1>
      <p className="mb-6 max-w-md text-sm text-muted">
        The admin account locks after 3 consecutive failed login attempts (not configurable). The
        settings below are.
      </p>
      <SettingsForm initial={initial} />
    </div>
  );
}
