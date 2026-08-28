/**
 * Deterministic pseudo star-rating/review-count derived from a product id —
 * no schema or DB dependency, purely presentational (feeds the Shadow DOM
 * <kanzwan-rating> widget, an "embedded third-party review widget" demo —
 * see src/components/storefront/rating-widget.tsx).
 */
export function deriveRating(productId: string): { rating: number; count: number } {
  let hash = 0;
  for (let i = 0; i < productId.length; i++) {
    hash = (hash * 31 + productId.charCodeAt(i)) >>> 0;
  }
  const rating = Math.round((3.5 + (hash % 15) / 10) * 10) / 10; // 3.5 - 4.9
  const count = 20 + (hash % 280); // 20 - 299
  return { rating, count };
}
