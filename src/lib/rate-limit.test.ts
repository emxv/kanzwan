import { describe, expect, it } from "vitest";
import { isRateLimited } from "./rate-limit";

describe("isRateLimited", () => {
  it("allows requests up to the limit", () => {
    const key = `test-${Math.random()}`;
    expect(isRateLimited(key, 3, 60_000)).toBe(false);
    expect(isRateLimited(key, 3, 60_000)).toBe(false);
    expect(isRateLimited(key, 3, 60_000)).toBe(false);
  });

  it("blocks once the limit is exceeded within the window", () => {
    const key = `test-${Math.random()}`;
    isRateLimited(key, 2, 60_000);
    isRateLimited(key, 2, 60_000);
    expect(isRateLimited(key, 2, 60_000)).toBe(true);
  });

  it("tracks separate keys independently", () => {
    const keyA = `test-a-${Math.random()}`;
    const keyB = `test-b-${Math.random()}`;
    isRateLimited(keyA, 1, 60_000);
    expect(isRateLimited(keyA, 1, 60_000)).toBe(true);
    expect(isRateLimited(keyB, 1, 60_000)).toBe(false);
  });

  it("resets once the window has elapsed", () => {
    const key = `test-${Math.random()}`;
    isRateLimited(key, 1, -1); // already-expired window
    expect(isRateLimited(key, 1, 60_000)).toBe(false);
  });
});
