"use client";

import { useLayoutEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useMounted } from "@/lib/use-mounted";
import { THEME_STORAGE_KEY, type Theme } from "@/lib/theme";

function readTheme(): Theme {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

/**
 * Small icon button that toggles the manual dark theme (see globals.css).
 * Theme lives in localStorage, not a cookie (see src/lib/theme.ts). A
 * useLayoutEffect — not a blocking <script> — applies data-theme to <html>
 * on every mount, including the remount [locale]/layout.tsx undergoes on a
 * client-side locale switch: it fires before the browser's next paint, so
 * there's no visible flash, and unlike a <script> tag there's nothing for
 * React to warn about when that remount happens. `mounted` still gates the
 * very first client render's *icon* to the server's light-only assumption
 * (same pattern as cart-badge.tsx), since the effect itself runs after
 * that first render commits.
 */
export function ThemeToggle() {
  const t = useTranslations("common");
  const mounted = useMounted();
  const [theme, setTheme] = useState<Theme>(readTheme);

  useLayoutEffect(() => {
    if (theme === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
  }, [theme]);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // localStorage can throw in private-browsing/storage-restricted contexts —
      // the toggle still works for the current page view either way.
    }
  }

  const isDark = mounted && theme === "dark";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={t(isDark ? "switchToLightMode" : "switchToDarkMode")}
      aria-pressed={isDark}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border text-muted transition-colors hover:border-brand hover:text-brand"
    >
      {isDark ? (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.75">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"
          />
        </svg>
      ) : (
        <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.75">
          <circle cx="12" cy="12" r="4" />
          <path
            strokeLinecap="round"
            d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
          />
        </svg>
      )}
    </button>
  );
}
