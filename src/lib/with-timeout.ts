/**
 * Races a promise-returning function against a timeout, AND short-circuits
 * entirely (skipping the call before it's even made) for a cooldown window
 * after a recent failure. Without this, every single page load pays the
 * full timeout on every database call once the database is unreachable — with
 * ~5 DB touchpoints across a typical page, that's a multi-second tax on
 * every navigation for as long as the outage lasts. The cooldown expires
 * on its own so a real recovery is picked back up automatically.
 *
 * Cooldown is 2 minutes, not seconds: a real person reading a page before
 * clicking again easily leaves 15-30s between navigations, which was
 * closing the circuit almost every click and reintroducing the multi-second
 * stall it exists to prevent. Two minutes comfortably outlasts normal
 * browsing gaps while still recovering from a real outage within a
 * reasonable window.
 *
 * Takes a thunk (not a bare promise) specifically so the circuit breaker
 * can avoid *starting* the call at all while open, not just avoid waiting
 * for one already in flight.
 */
const CIRCUIT_COOLDOWN_MS = 120_000;
let lastFailureAt: number | null = null;

function circuitOpen(): boolean {
  return lastFailureAt != null && Date.now() - lastFailureAt < CIRCUIT_COOLDOWN_MS;
}

export function withTimeout<T>(fn: () => Promise<T>, ms = 3000): Promise<T> {
  if (circuitOpen()) {
    return Promise.reject(new Error("Database appears unreachable — skipping retry until cooldown elapses"));
  }

  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("Database request timed out")), ms);
  });

  return Promise.race([fn(), timeout])
    .then((result) => {
      lastFailureAt = null;
      return result;
    })
    .catch((err) => {
      lastFailureAt = Date.now();
      throw err;
    })
    .finally(() => clearTimeout(timer));
}
