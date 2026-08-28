import type { CatalogCategory } from "@/lib/catalog-types";

/**
 * The 3 hardcoded default categories, shipped as plain TypeScript data
 * rather than database rows so a fresh clone has a populated catalog with
 * zero database setup. Ids are namespaced "default-*" (vs. plain cuids for
 * DB rows) so any code holding an id can tell which source to query without
 * a lookup. Always shown on the storefront, merged with whatever categories
 * the admin has added in the database.
 */
export const DEFAULT_CATEGORIES: CatalogCategory[] = [
  {
    id: "default-cat-desk",
    nameAr: "المكتب",
    nameEn: "Desk",
    bannerImageUrl: "/categories/category_desk.jpg",
    isStatic: true,
  },
  {
    id: "default-cat-smart-home",
    nameAr: "المنزل الذكي",
    nameEn: "Smart Home",
    bannerImageUrl: "/categories/category_smart_home.jpg",
    isStatic: true,
  },
  {
    id: "default-cat-decorative",
    nameAr: "الديكور",
    nameEn: "Decorative",
    bannerImageUrl: "/categories/category_decorative.jpg",
    isStatic: true,
  },
];
