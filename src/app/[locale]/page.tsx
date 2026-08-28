import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { getLandingSections } from "@/lib/landing";
import { getCurrencyRates } from "@/lib/currency-rates";
import { CategoryCard } from "@/components/storefront/category-card";
import { ProductCard } from "@/components/storefront/product-card";
import { ScrollToTopButton } from "@/components/storefront/scroll-to-top-button";

export default async function HomePage() {
  const t = await getTranslations("home");
  const [{ sections }, { rates }] = await Promise.all([getLandingSections(), getCurrencyRates()]);

  return (
    <div className="flex flex-col">
      <ScrollToTopButton />
      {sections.map((section) => {
        if (section.type === "HERO") {
          return (
            <section key={section.id} className="relative">
              <div className="relative h-64 w-full overflow-hidden sm:h-80">
                <Image
                  src="/placeholders/hero-banner.svg"
                  alt=""
                  fill
                  priority
                  className="object-cover"
                  sizes="100vw"
                />
              </div>
              <a href="#featured-products" className="absolute inset-0" aria-label={t("heroCtaDefault")} />
            </section>
          );
        }

        if (section.type === "CATEGORIES" && section.categories?.length) {
          return (
            <section key={section.id} className="mx-auto w-full max-w-6xl px-4 py-10">
              <h2 className="mb-4 text-xl font-semibold">{t("shopByCategory")}</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {section.categories.map((category) => (
                  <CategoryCard key={category.id} category={category} />
                ))}
              </div>
            </section>
          );
        }

        if (section.type === "FEATURED_PRODUCTS" && section.products?.length) {
          return (
            <section id="featured-products" key={section.id} className="mx-auto w-full max-w-6xl px-4 py-10">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-xl font-semibold">{t("featuredProducts")}</h2>
              </div>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                {section.products.map((product) => (
                  <ProductCard key={product.id} product={product} rates={rates} />
                ))}
              </div>
            </section>
          );
        }

        if (section.type === "BANNERS" && section.banners?.length) {
          return (
            <section key={section.id} className="mx-auto w-full max-w-6xl px-4 py-10">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {section.banners.map((banner) => {
                  const content = (
                    <div className="relative aspect-[3/1] w-full overflow-hidden rounded-lg">
                      <Image src={banner.imageUrl} alt="" fill className="object-cover" sizes="50vw" />
                    </div>
                  );
                  return banner.linkUrl ? (
                    <a key={banner.id} href={banner.linkUrl}>
                      {content}
                    </a>
                  ) : (
                    <div key={banner.id}>{content}</div>
                  );
                })}
              </div>
            </section>
          );
        }

        return null;
      })}
    </div>
  );
}
