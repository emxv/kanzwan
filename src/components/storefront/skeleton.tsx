/** Pulsing placeholder block for a real (small) loading delay — pairs with an auto-retrying assertion, not a fixed wait. */
export function Skeleton({ className = "h-4 w-full" }: { className?: string }) {
  return <div role="status" aria-busy="true" aria-label="Loading" className={`animate-pulse rounded bg-border ${className}`} />;
}
