import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { CatalogCategory } from "@/lib/catalog-types";
import { SafeImage } from "./safe-image";

export function CategoryCard({ category }: { category: CatalogCategory }) {
  const locale = useLocale();
  const name = locale === "ar" ? category.nameAr : category.nameEn;

  return (
    <Link href={`/category/${category.id}`} className="group relative block overflow-hidden rounded-lg">
      <div className="relative aspect-[2/1] w-full overflow-hidden bg-background">
        <SafeImage
          src={category.bannerImageUrl}
          fallbackSrc="/placeholders/category-desk.svg"
          alt={name}
          fill
          className="object-cover transition-transform group-hover:scale-105"
          sizes="(min-width: 768px) 33vw, 100vw"
        />
        <div className="absolute inset-0 bg-black/30" />
      </div>
      <span className="absolute inset-0 flex items-center justify-center text-lg font-semibold text-white">
        {name}
      </span>
    </Link>
  );
}
