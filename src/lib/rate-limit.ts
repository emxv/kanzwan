interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

function pruneExpired(now: number) {
  if (buckets.size < 10_000) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

/**
 * Best-effort, in-memory, per-process sliding-window rate limiter. Resets on
 * cold start and isn't shared across serverless instances, so it's a speed
 * bump against casual scripted abuse rather than a hard guarantee — good
 * enough for a demo; a real production deployment under sustained abuse
 * would want a shared store (e.g. Redis/Upstash) instead.
 */
export function isRateLimited(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  pruneExpired(now);

  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }

  bucket.count += 1;
  return bucket.count > maxRequests;
}
