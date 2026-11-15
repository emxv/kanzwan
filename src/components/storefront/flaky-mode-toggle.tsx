"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { isFlakyModeEnabled, setFlakyModeEnabled } from "@/lib/demo-delay";
import { useMounted } from "@/lib/use-mounted";

/**
 * Default-OFF, localStorage-persisted toggle that randomizes the app's
 * existing artificial delays (add-to-cart, search, load-more) instead of
 * using their fixed constants — see src/lib/demo-delay.ts and
 * docs/PLAYWRIGHT_TESTING_GUIDE.md's "Controlled flakiness" section. Local state
 * is synced from localStorage once, adjusted during render the first render
 * after mount (same pattern as checkout-form.tsx's prevCurrency) rather than
 * in a useEffect, to avoid both a hydration mismatch and an extra paint.
 */
export function FlakyModeToggle() {
  const t = useTranslations("footer");
  const mounted = useMounted();
  const [enabled, setEnabled] = useState(false);
  const [synced, setSynced] = useState(false);

  if (mounted && !synced) {
    setSynced(true);
    setEnabled(isFlakyModeEnabled());
  }

  function toggle() {
    const next = !enabled;
    setEnabled(next);
    setFlakyModeEnabled(next);
  }

  return (
    <label className="inline-flex items-center gap-2 text-xs text-muted">
      <input type="checkbox" data-testid="flaky-mode-toggle" checked={mounted && enabled} onChange={toggle} />
      {t("flakyModeToggle")}
    </label>
  );
}
