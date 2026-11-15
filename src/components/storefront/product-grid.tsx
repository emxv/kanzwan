"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import type { CatalogProduct } from "@/lib/catalog-types";
import type { CurrencyRates } from "@/lib/currency";
import { getDemoDelayMs } from "@/lib/demo-delay";
import { ProductCard } from "./product-card";
import { Skeleton } from "./skeleton";

const PAGE_SIZE = 4;
const LOAD_MORE_DELAY_MS = 500;
const SORT_OPTIONS = ["featured", "priceAsc", "priceDesc"] as const;
type SortOption = (typeof SORT_OPTIONS)[number];

/**
 * Filter (checkbox) + sort (radio group) + "Load More" (button, simulated
 * delay) wrapper around a product grid. Page size is deliberately small so
 * "Load More" is actually exercised even against this demo's small static
 * catalog — see docs/PLAYWRIGHT_TESTING_GUIDE.md.
 */
export function ProductGrid({ products, rates }: { products: CatalogProduct[]; rates: CurrencyRates }) {
  const t = useTranslations("category");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState<SortOption>("featured");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [loadingMore, setLoadingMore] = useState(false);

  const filtered = useMemo(() => {
    const base = inStockOnly ? products.filter((p) => p.stockStatus === "IN_STOCK") : products;
    if (sort === "featured") return base;
    const sorted = [...base].sort((a, b) => {
      const priceA = a.priceAfterSar ?? a.priceBeforeSar;
      const priceB = b.priceAfterSar ?? b.priceBeforeSar;
      return sort === "priceAsc" ? priceA - priceB : priceB - priceA;
    });
    return sorted;
  }, [products, inStockOnly, sort]);

  const visible = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  function resetPaging() {
    setVisibleCount(PAGE_SIZE);
  }

  function handleLoadMore() {
    setLoadingMore(true);
    setTimeout(() => {
      setVisibleCount((c) => c + PAGE_SIZE);
      setLoadingMore(false);
    }, getDemoDelayMs(LOAD_MORE_DELAY_MS));
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center gap-6 border-b border-border pb-4 text-sm">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => {
              setInStockOnly(e.target.checked);
              resetPaging();
            }}
          />
          {t("inStockOnly")}
        </label>

        <fieldset className="flex flex-wrap items-center gap-4">
          <legend className="sr-only">{t("sortBy")}</legend>
          {SORT_OPTIONS.map((option) => (
            <label key={option} className="flex items-center gap-1.5">
              <input
                type="radio"
                name="product-sort"
                value={option}
                checked={sort === option}
                onChange={() => {
                  setSort(option);
                  resetPaging();
                }}
              />
              {t(`sort.${option}`)}
            </label>
          ))}
        </fieldset>
      </div>

      {filtered.length === 0 ? (
        <p className="text-muted">{t("noMatches")}</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {visible.map((product) => (
              <ProductCard key={product.id} product={product} rates={rates} />
            ))}
          </div>

          {loadingMore && (
            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
              {Array.from({ length: Math.min(PAGE_SIZE, filtered.length - visibleCount) }).map((_, i) => (
                <Skeleton key={i} className="aspect-square w-full" />
              ))}
            </div>
          )}

          {hasMore && !loadingMore && (
            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={handleLoadMore}
                className="rounded-md border border-border px-6 py-2.5 text-sm font-medium transition-colors hover:bg-background"
              >
                {t("loadMore")}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
