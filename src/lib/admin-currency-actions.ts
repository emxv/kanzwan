"use server";

import { revalidatePath } from "next/cache";
import { requireAdminSession } from "./require-admin";
import { prisma } from "./prisma";

export interface CurrencyActionResult {
  success: boolean;
  error?: string;
}

export async function updateCurrencyRates(formData: FormData): Promise<CurrencyActionResult> {
  await requireAdminSession();

  const sarToEgp = Number(formData.get("sarToEgp"));
  const sarToQar = Number(formData.get("sarToQar"));
  if (!Number.isFinite(sarToEgp) || sarToEgp <= 0 || !Number.isFinite(sarToQar) || sarToQar <= 0) {
    return { success: false, error: "Both rates must be positive numbers." };
  }

  await prisma.currencyRate.upsert({
    where: { id: "singleton" },
    update: { sarToEgp, sarToQar },
    create: { id: "singleton", sarToEgp, sarToQar },
  });

  revalidatePath("/admin/currency-rates");
  revalidatePath("/[locale]", "layout");
  return { success: true };
}
