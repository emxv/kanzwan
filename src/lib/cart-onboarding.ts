const STORAGE_KEY = "kanzwan-cart-onboarding-seen";

/** True once the user has ever dismissed the cart onboarding popup, or if storage can't be read (fail closed — never show a popup that can't remember being dismissed). */
export function hasSeenCartOnboarding(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return true;
  }
}

export function markCartOnboardingSeen(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, "1");
  } catch {
    // Storage disabled (private browsing, etc.) — nothing to persist to.
  }
}
