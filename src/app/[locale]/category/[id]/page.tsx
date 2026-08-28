import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { getCategoryById, getProductsByCategory } from "@/lib/catalog";
import { getCurrencyRates } from "@/lib/currency-rates";
import { ProductGrid } from "@/components/storefront/product-grid";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale, id } = await params;
  const category = await getCategoryById(id);
  if (!category) return {};
  const name = locale === "ar" ? category.nameAr : category.nameEn;
  return { title: name };
}

export default async function CategoryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [category, { items: products }, { rates }, locale, t] = await Promise.all([
    getCategoryById(id),
    getProductsByCategory(id),
    getCurrencyRates(),
    getLocale(),
    getTranslations("category"),
  ]);

  if (!category) notFound();

  const name = locale === "ar" ? category.nameAr : category.nameEn;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-semibold">{t("productsIn", { name })}</h1>
      {products.length === 0 ? (
        <p className="text-muted">{t("empty")}</p>
      ) : (
        <ProductGrid products={products} rates={rates} />
      )}
    </div>
  );
}
