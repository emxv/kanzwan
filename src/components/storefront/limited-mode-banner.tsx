"use client";

import { useTranslations } from "next-intl";
import { useCheckoutStatus } from "./db-status-provider";

export function LimitedModeBanner() {
  const { dbUnavailable, orderLimitReached } = useCheckoutStatus();
  const t = useTranslations("common");

  if (!dbUnavailable && !orderLimitReached) return null;

  return (
    <div
      role="status"
      className="border-b border-amber-200 bg-amber-100 px-4 py-2 text-center text-sm text-amber-900"
    >
      {dbUnavailable ? t("limitedModeBanner") : t("orderLimitBanner")}
    </div>
  );
}
