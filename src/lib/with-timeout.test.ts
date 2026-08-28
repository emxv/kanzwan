import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { withTimeout } from "./with-timeout";

// The circuit breaker's failure timestamp is module-level state that
// persists across tests in this file, so every test jumps the (faked)
// clock far forward first — enough that any circuit left open by a
// previous test has already cooled down before assertions run. Advancing
// from a running total (not from a freshly re-read real "now" each time)
// guarantees strictly-increasing time even across fast, sub-millisecond
// test runs — re-basing from real time per test can leave two tests closer
// together than the cooldown window, since real wall-clock time barely
// moves between them.
let virtualNow = Date.now();

beforeEach(() => {
  virtualNow += 1_000_000;
  vi.useFakeTimers();
  vi.setSystemTime(virtualNow);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("withTimeout", () => {
  it("resolves when the underlying call succeeds", async () => {
    await expect(withTimeout(() => Promise.resolve("ok"))).resolves.toBe("ok");
  });

  it("rejects if the call takes longer than the timeout", async () => {
    const slow = () => new Promise((resolve) => setTimeout(() => resolve("late"), 5000));
    const promise = withTimeout(slow, 10);
    const assertion = expect(promise).rejects.toThrow();
    await vi.advanceTimersByTimeAsync(10);
    await assertion;
  });

  it("opens the circuit after a failure, skipping the very next call entirely", async () => {
    const failing = vi.fn(() => Promise.reject(new Error("down")));
    await expect(withTimeout(failing, 10)).rejects.toThrow();
    expect(failing).toHaveBeenCalledTimes(1);

    const shouldBeSkipped = vi.fn(() => Promise.resolve("should not run"));
    await expect(withTimeout(shouldBeSkipped, 10)).rejects.toThrow();
    expect(shouldBeSkipped).not.toHaveBeenCalled();
  });

  it("closes again once the cooldown window elapses", async () => {
    await expect(withTimeout(() => Promise.reject(new Error("down")), 10)).rejects.toThrow();

    vi.setSystemTime(Date.now() + 130_000); // well past the cooldown
    const ok = vi.fn(() => Promise.resolve("recovered"));
    await expect(withTimeout(ok)).resolves.toBe("recovered");
    expect(ok).toHaveBeenCalledTimes(1);
  });
});
