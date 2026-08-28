import { DEFAULT_CATEGORIES } from "@/data/default-categories";
import { DEFAULT_PRODUCTS } from "@/data/default-products";
import { getAllCategories, getAllProducts, getProductsByIds } from "./catalog";
import type { CatalogCategory, CatalogProduct } from "./catalog-types";
import { prisma } from "./prisma";
import { withTimeout } from "./with-timeout";

export interface LandingBanner {
  id: string;
  imageUrl: string;
  altAr: string;
  altEn: string;
  linkUrl: string | null;
}

export interface AssembledLandingSection {
  id: string;
  type: "HERO" | "CATEGORIES" | "FEATURED_PRODUCTS" | "BANNERS";
  categories?: CatalogCategory[];
  products?: CatalogProduct[];
  banners?: LandingBanner[];
}

/** Sensible default when no admin-configured sections exist yet, or the DB is unreachable. */
async function fallbackSections(dbUnavailable: boolean): Promise<AssembledLandingSection[]> {
  const categories = dbUnavailable ? DEFAULT_CATEGORIES : (await getAllCategories()).items;
  const products = dbUnavailable ? DEFAULT_PRODUCTS.slice(0, 8) : (await getAllProducts()).items.slice(0, 8);
  return [
    { id: "fallback-hero", type: "HERO" },
    { id: "fallback-categories", type: "CATEGORIES", categories },
    { id: "fallback-featured", type: "FEATURED_PRODUCTS", products },
  ];
}

export async function getLandingSections(): Promise<{
  sections: AssembledLandingSection[];
  dbUnavailable: boolean;
}> {
  try {
    const sections = await withTimeout(() =>
      prisma.landingSection.findMany({
        where: { visible: true },
        orderBy: { order: "asc" },
        include: { items: { orderBy: { order: "asc" } } },
      }),
    );

    if (sections.length === 0) {
      return { sections: await fallbackSections(false), dbUnavailable: false };
    }

    const assembled: AssembledLandingSection[] = [];
    for (const section of sections) {
      if (section.type === "CATEGORIES") {
        const { items } = await getAllCategories();
        const ids = section.items.map((i) => i.refId);
        assembled.push({
          id: section.id,
          type: "CATEGORIES",
          categories: ids.length > 0 ? items.filter((c) => ids.includes(c.id)) : items,
        });
      } else if (section.type === "FEATURED_PRODUCTS") {
        const products = await getProductsByIds(section.items.map((i) => i.refId));
        assembled.push({ id: section.id, type: "FEATURED_PRODUCTS", products });
      } else if (section.type === "BANNERS") {
        const bannerIds = section.items
          .filter((i) => i.refType === "BANNER")
          .map((i) => i.refId);
        const banners =
          bannerIds.length > 0
            ? await withTimeout(() => prisma.banner.findMany({ where: { id: { in: bannerIds } } }))
            : [];
        assembled.push({ id: section.id, type: "BANNERS", banners });
      } else {
        assembled.push({ id: section.id, type: "HERO" });
      }
    }
    return { sections: assembled, dbUnavailable: false };
  } catch {
    return { sections: await fallbackSections(true), dbUnavailable: true };
  }
}
