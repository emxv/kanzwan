import type { Category, Product } from "@prisma/client";
import { DEFAULT_CATEGORIES } from "@/data/default-categories";
import { DEFAULT_PRODUCTS } from "@/data/default-products";
import {
  deriveStockStatus,
  isStaticId,
  type CatalogCategory,
  type CatalogProduct,
} from "./catalog-types";
import { prisma } from "./prisma";
import { withTimeout } from "./with-timeout";

/**
 * Read-side of the "static default catalog + DB catalog" merge described in
 * the project brief: every read here is wrapped so a database outage
 * degrades to the static default products/categories instead of throwing.
 * Callers get `dbUnavailable` back so pages can show the "limited mode"
 * banner.
 */

function mapProduct(p: Product): CatalogProduct {
  return {
    id: p.id,
    nameAr: p.nameAr,
    nameEn: p.nameEn,
    descriptionAr: p.descriptionAr,
    descriptionEn: p.descriptionEn,
    images: p.images,
    priceBeforeSar: Number(p.priceBeforeSar),
    priceAfterSar: p.priceAfterSar == null ? null : Number(p.priceAfterSar),
    quantity: p.quantity,
    stockStatus: deriveStockStatus(p.quantity, p.stockOverride),
    paymentOutcome: p.paymentOutcome,
    categoryId: p.categoryId,
    isStatic: false,
  };
}

function mapCategory(c: Category): CatalogCategory {
  return {
    id: c.id,
    nameAr: c.nameAr,
    nameEn: c.nameEn,
    bannerImageUrl: c.bannerImageUrl,
    isStatic: false,
  };
}

export interface CatalogResult<T> {
  items: T[];
  dbUnavailable: boolean;
}

export async function getAllProducts(): Promise<CatalogResult<CatalogProduct>> {
  try {
    const dbProducts = await withTimeout(() =>
      prisma.product.findMany({ orderBy: { createdAt: "desc" } }),
    );
    return {
      items: [...DEFAULT_PRODUCTS, ...dbProducts.map(mapProduct)],
      dbUnavailable: false,
    };
  } catch {
    return { items: DEFAULT_PRODUCTS, dbUnavailable: true };
  }
}

export async function getAllCategories(): Promise<CatalogResult<CatalogCategory>> {
  try {
    const dbCategories = await withTimeout(() =>
      prisma.category.findMany({ orderBy: { createdAt: "desc" } }),
    );
    return {
      items: [...DEFAULT_CATEGORIES, ...dbCategories.map(mapCategory)],
      dbUnavailable: false,
    };
  } catch {
    return { items: DEFAULT_CATEGORIES, dbUnavailable: true };
  }
}

export async function getProductById(id: string): Promise<CatalogProduct | null> {
  if (isStaticId(id)) {
    return DEFAULT_PRODUCTS.find((p) => p.id === id) ?? null;
  }
  try {
    const p = await withTimeout(() => prisma.product.findUnique({ where: { id } }));
    return p ? mapProduct(p) : null;
  } catch {
    return null;
  }
}

export async function getCategoryById(id: string): Promise<CatalogCategory | null> {
  if (isStaticId(id)) {
    return DEFAULT_CATEGORIES.find((c) => c.id === id) ?? null;
  }
  try {
    const c = await withTimeout(() => prisma.category.findUnique({ where: { id } }));
    return c ? mapCategory(c) : null;
  } catch {
    return null;
  }
}

export async function getProductsByCategory(
  categoryId: string,
): Promise<CatalogResult<CatalogProduct>> {
  const { items, dbUnavailable } = await getAllProducts();
  return { items: items.filter((p) => p.categoryId === categoryId), dbUnavailable };
}

/** Batch lookup preserving the order of `ids` — used by landing sections and checkout re-validation. */
export async function getProductsByIds(ids: string[]): Promise<CatalogProduct[]> {
  const staticItems = DEFAULT_PRODUCTS.filter((p) => ids.includes(p.id));
  const dbIds = ids.filter((id) => !isStaticId(id));

  let dbItems: CatalogProduct[] = [];
  if (dbIds.length > 0) {
    try {
      const found = await withTimeout(() =>
        prisma.product.findMany({ where: { id: { in: dbIds } } }),
      );
      dbItems = found.map(mapProduct);
    } catch {
      dbItems = [];
    }
  }

  const byId = new Map([...staticItems, ...dbItems].map((p) => [p.id, p]));
  return ids.map((id) => byId.get(id)).filter((p): p is CatalogProduct => Boolean(p));
}
