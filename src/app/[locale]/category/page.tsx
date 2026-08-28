import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getAllCategories } from "@/lib/catalog";
import { CategoryCard } from "@/components/storefront/category-card";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "nav" });
  return { title: t("categories") };
}

export default async function CategoryIndexPage() {
  const t = await getTranslations("home");
  const { items } = await getAllCategories();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="mb-6 text-2xl font-semibold">{t("shopByCategory")}</h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {items.map((category) => (
          <CategoryCard key={category.id} category={category} />
        ))}
      </div>
    </div>
  );
}
