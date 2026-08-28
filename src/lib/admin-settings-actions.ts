"use server";

import { revalidatePath } from "next/cache";
import { requireAdminSession } from "./require-admin";
import { prisma } from "./prisma";

export interface SettingsActionResult {
  success: boolean;
  error?: string;
}

function parsePositiveOrZero(formData: FormData, key: string): number | null {
  const value = Number(formData.get(key));
  return Number.isFinite(value) && value >= 0 ? value : null;
}

export async function updateAdminSettings(formData: FormData): Promise<SettingsActionResult> {
  await requireAdminSession();

  const lockoutDurationMins = Number(formData.get("lockoutDurationMins"));
  if (!Number.isInteger(lockoutDurationMins) || lockoutDurationMins < 1) {
    return { success: false, error: "Lockout duration must be a whole number of minutes, at least 1." };
  }

  const maxOrdersLimitRaw = String(formData.get("maxOrdersLimit") ?? "").trim();
  let maxOrdersLimit: number | null = null;
  if (maxOrdersLimitRaw) {
    maxOrdersLimit = Number(maxOrdersLimitRaw);
    if (!Number.isInteger(maxOrdersLimit) || maxOrdersLimit < 1) {
      return { success: false, error: "Max orders must be a whole number of 1 or more, or left blank for unlimited." };
    }
  }

  const visaFeePercent = parsePositiveOrZero(formData, "visaFeePercent");
  const mastercardFeePercent = parsePositiveOrZero(formData, "mastercardFeePercent");
  if (visaFeePercent == null || mastercardFeePercent == null) {
    return { success: false, error: "Card fee percentages must be 0 or more." };
  }

  const deliveryFeeEgyptCairoSar = parsePositiveOrZero(formData, "deliveryFeeEgyptCairoSar");
  const deliveryFeeEgyptOtherSar = parsePositiveOrZero(formData, "deliveryFeeEgyptOtherSar");
  const deliveryFeeSaudiHaramainSar = parsePositiveOrZero(formData, "deliveryFeeSaudiHaramainSar");
  const deliveryFeeSaudiOtherSar = parsePositiveOrZero(formData, "deliveryFeeSaudiOtherSar");
  const deliveryFeeQatarSar = parsePositiveOrZero(formData, "deliveryFeeQatarSar");
  if (
    deliveryFeeEgyptCairoSar == null ||
    deliveryFeeEgyptOtherSar == null ||
    deliveryFeeSaudiHaramainSar == null ||
    deliveryFeeSaudiOtherSar == null ||
    deliveryFeeQatarSar == null
  ) {
    return { success: false, error: "Delivery fees must be 0 or more." };
  }

  const data = {
    lockoutDurationMins,
    maxOrdersLimit,
    visaFeePercent,
    mastercardFeePercent,
    deliveryFeeEgyptCairoSar,
    deliveryFeeEgyptOtherSar,
    deliveryFeeSaudiHaramainSar,
    deliveryFeeSaudiOtherSar,
    deliveryFeeQatarSar,
  };

  await prisma.adminSettings.upsert({
    where: { id: "singleton" },
    update: data,
    create: { id: "singleton", ...data },
  });

  revalidatePath("/admin/settings");
  return { success: true };
}
