import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { getProductById } from "@/lib/catalog";
import { getCurrencyRates } from "@/lib/currency-rates";
import { getDiscountPercent } from "@/lib/currency";
import { deriveRating } from "@/lib/rating";
import { ProductGallery } from "@/components/storefront/product-gallery";
import { AddToCartButton } from "@/components/storefront/add-to-cart-button";
import { Money } from "@/components/storefront/money";
import { RatingWidget } from "@/components/storefront/rating-widget";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale, id } = await params;
  const product = await getProductById(id);
  if (!product) return {};
  const name = locale === "ar" ? product.nameAr : product.nameEn;
  return { title: name };
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [product, { rates }, locale, t] = await Promise.all([
    getProductById(id),
    getCurrencyRates(),
    getLocale(),
    getTranslations("product"),
  ]);

  if (!product) notFound();

  const name = locale === "ar" ? product.nameAr : product.nameEn;
  const description = locale === "ar" ? product.descriptionAr : product.descriptionEn;
  const discount = getDiscountPercent(product.priceBeforeSar, product.priceAfterSar);
  const inStock = product.stockStatus === "IN_STOCK";
  const lowStock = inStock && product.quantity > 0 && product.quantity <= 5;
  const { rating, count: reviewCount } = deriveRating(product.id);
  const ratingLabel = t("ratingLabel", { rating: rating.toFixed(1), count: reviewCount });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        <ProductGallery images={product.images} alt={name} />

        <div className="flex flex-col gap-4">
          <h1 className="text-2xl font-semibold">{name}</h1>

          <RatingWidget rating={rating} count={reviewCount} label={ratingLabel} />

          <div className="flex items-baseline gap-3">
            <span className="text-2xl font-bold text-brand-dark">
              <Money amountSar={product.priceAfterSar ?? product.priceBeforeSar} rates={rates} />
            </span>
            {product.priceAfterSar != null && (
              <>
                <span className="text-base text-muted line-through">
                  <Money amountSar={product.priceBeforeSar} rates={rates} />
                </span>
                {discount != null && (
                  <span className="rounded bg-danger px-2 py-0.5 text-xs font-semibold text-white">
                    -{discount}%
                  </span>
                )}
              </>
            )}
          </div>

          <span
            className={`inline-block w-fit rounded-full px-3 py-1 text-xs font-medium ${
              inStock ? "bg-accent/15 text-accent" : "bg-danger/10 text-danger"
            }`}
          >
            {inStock ? t("inStock") : t("outOfStock")}
          </span>

          {lowStock && <p className="text-sm font-medium text-danger">{t("lowStock", { quantity: product.quantity })}</p>}

          <AddToCartButton product={product} />

          <div>
            <h2 className="mb-1 text-sm font-semibold">{t("description")}</h2>
            <p className="whitespace-pre-line text-sm text-muted">{description}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
