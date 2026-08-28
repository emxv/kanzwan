/**
 * Source-agnostic shapes shared by static (hardcoded) and DB-backed catalog
 * items, so PDP/cart/checkout components don't need to know or care where a
 * product came from. Static ids are namespaced "default-*"; DB ids are
 * plain cuids — see src/data/README for the full explanation.
 */

export type StockStatus = "IN_STOCK" | "OUT_OF_STOCK";
export type PaymentOutcome = "SUCCEEDS" | "FAILS";

export interface CatalogCategory {
  id: string;
  nameAr: string;
  nameEn: string;
  bannerImageUrl: string;
  isStatic: boolean;
}

export interface CatalogProduct {
  id: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  images: string[];
  priceBeforeSar: number;
  priceAfterSar: number | null;
  quantity: number;
  stockStatus: StockStatus;
  paymentOutcome: PaymentOutcome;
  categoryId: string | null;
  isStatic: boolean;
  /** Demo-only: forces a randomized Add to Cart delay regardless of the flaky-mode toggle — see default-notepad in default-products.ts. Undefined/false for every DB-backed product; there's no admin control for this. */
  demoFlaky?: boolean;
}

export const STATIC_ID_PREFIX = "default-";

export function isStaticId(id: string): boolean {
  return id.startsWith(STATIC_ID_PREFIX);
}

/** quantity + optional manual override -> the status actually shown to customers. */
export function deriveStockStatus(
  quantity: number,
  override: StockStatus | null | undefined,
): StockStatus {
  return override ?? (quantity > 0 ? "IN_STOCK" : "OUT_OF_STOCK");
}
