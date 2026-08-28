import { beforeEach, describe, expect, it } from "vitest";
import { hasSeenCartOnboarding, markCartOnboardingSeen } from "./cart-onboarding";
import { useCartOnboardingStore } from "./cart-onboarding-store";

beforeEach(() => {
  window.localStorage.clear();
  useCartOnboardingStore.setState({ open: false });
});

describe("cart onboarding storage", () => {
  it("has not been seen before anything is marked", () => {
    expect(hasSeenCartOnboarding()).toBe(false);
  });

  it("is seen after being marked", () => {
    markCartOnboardingSeen();
    expect(hasSeenCartOnboarding()).toBe(true);
  });
});

describe("cart onboarding store", () => {
  it("opens the first time maybeOpen is called", () => {
    useCartOnboardingStore.getState().maybeOpen();
    expect(useCartOnboardingStore.getState().open).toBe(true);
  });

  it("does not reopen once dismissed", () => {
    useCartOnboardingStore.getState().maybeOpen();
    useCartOnboardingStore.getState().dismiss();
    expect(useCartOnboardingStore.getState().open).toBe(false);

    useCartOnboardingStore.getState().maybeOpen();
    expect(useCartOnboardingStore.getState().open).toBe(false);
  });

  it("dismiss marks onboarding as seen in storage", () => {
    useCartOnboardingStore.getState().dismiss();
    expect(hasSeenCartOnboarding()).toBe(true);
  });
});
