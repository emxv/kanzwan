import { NextResponse } from "next/server";
import { getAllProducts, getProductsByCategory } from "@/lib/catalog";
import type { CatalogProduct } from "@/lib/catalog-types";

/**
 * Read-only JSON view of the same catalog the storefront renders — see
 * src/lib/catalog.ts for the static/DB merge this delegates to.
 */

const SORT_VALUES = ["default", "price_asc", "price_desc"] as const;
type Sort = (typeof SORT_VALUES)[number];

function isSort(value: string): value is Sort {
  return (SORT_VALUES as readonly string[]).includes(value);
}

function sortProducts(products: CatalogProduct[], sort: Sort): CatalogProduct[] {
  if (sort === "default") return products;
  const price = (p: CatalogProduct) => p.priceAfterSar ?? p.priceBeforeSar;
  return [...products].sort((a, b) =>
    sort === "price_asc" ? price(a) - price(b) : price(b) - price(a),
  );
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  const inStockOnly = searchParams.get("inStock") === "true";
  const sortParam = searchParams.get("sort") ?? "default";

  if (!isSort(sortParam)) {
    return NextResponse.json(
      { error: `Invalid sort "${sortParam}". Expected one of: ${SORT_VALUES.join(", ")}` },
      { status: 400 },
    );
  }

  const { items, dbUnavailable } = category
    ? await getProductsByCategory(category)
    : await getAllProducts();

  const filtered = inStockOnly ? items.filter((p) => p.stockStatus === "IN_STOCK") : items;
  const products = sortProducts(filtered, sortParam);

  return NextResponse.json({ products, count: products.length, dbUnavailable });
}
