import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { getDiscountPercent, type CurrencyRates } from "@/lib/currency";
import type { CatalogProduct } from "@/lib/catalog-types";
import { Money } from "./money";
import { SafeImage } from "./safe-image";

export function ProductCard({
  product,
  rates,
}: {
  product: CatalogProduct;
  rates: CurrencyRates;
}) {
  const locale = useLocale();
  const t = useTranslations("product");
  const name = locale === "ar" ? product.nameAr : product.nameEn;
  const discount = getDiscountPercent(product.priceBeforeSar, product.priceAfterSar);
  const outOfStock = product.stockStatus === "OUT_OF_STOCK";

  return (
    <Link
      href={`/product/${product.id}`}
      data-testid="product-card"
      className="group flex flex-col overflow-hidden rounded-lg border border-border bg-surface transition-shadow hover:shadow-md"
    >
      <div className="relative aspect-square overflow-hidden bg-background">
        <SafeImage
          src={product.images[0] ?? "/placeholders/product-1.svg"}
          alt={name}
          fill
          className="object-cover transition-transform group-hover:scale-105"
          sizes="(min-width: 768px) 25vw, 50vw"
        />
        {discount != null && (
          <span className="absolute start-2 top-2 rounded bg-danger px-2 py-0.5 text-xs font-semibold text-white">
            -{discount}%
          </span>
        )}
        {outOfStock && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-sm font-semibold text-white">
            {t("outOfStock")}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <h3 className="line-clamp-2 text-sm font-medium">{name}</h3>
        <div className="mt-auto flex items-baseline gap-2">
          <span className="font-semibold text-brand-dark">
            <Money amountSar={product.priceAfterSar ?? product.priceBeforeSar} rates={rates} />
          </span>
          {product.priceAfterSar != null && (
            <span className="text-xs text-muted line-through">
              <Money amountSar={product.priceBeforeSar} rates={rates} />
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
