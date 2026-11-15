const STORAGE_KEY = "kanzwan-flaky-mode";
const MIN_FLAKY_MS = 200;
const MAX_FLAKY_MS = 3000;

/** True once the user has switched on the footer's "simulate flaky network" toggle, or false if storage can't be read (fail closed — default to the normal, predictable delay). */
export function isFlakyModeEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setFlakyModeEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, enabled ? "1" : "0");
  } catch {
    // Storage disabled (private browsing, etc.) — nothing to persist to.
  }
}

function randomDelayMs(): number {
  return Math.floor(MIN_FLAKY_MS + Math.random() * (MAX_FLAKY_MS - MIN_FLAKY_MS));
}

/**
 * Returns `baseMs` unless flaky mode is on or `forceRandom` is set (for the
 * one product that's always flaky regardless of the global toggle — see
 * default-notepad in src/data/default-products.ts), in which case it
 * returns a random 200-3000ms delay instead. See docs/PLAYWRIGHT_TESTING_GUIDE.md's
 * "Controlled flakiness" section.
 */
export function getDemoDelayMs(baseMs: number, options?: { forceRandom?: boolean }): number {
  if (options?.forceRandom || isFlakyModeEnabled()) {
    return randomDelayMs();
  }
  return baseMs;
}
