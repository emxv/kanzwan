import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { withTimeout } from "@/lib/with-timeout";
import { getAllCategories, getAllProducts } from "@/lib/catalog";
import { deleteBanner, updateSectionItems, updateSectionMeta } from "@/lib/admin-landing-actions";
import { DeleteButton } from "@/components/admin/delete-button";
import { BannerForm } from "@/components/admin/banner-form";
import { DraggableOrderList } from "@/components/admin/draggable-order-list";

export const metadata: Metadata = { title: "Landing Page" };

const SECTION_LABELS: Record<string, string> = {
  HERO: "Hero banner",
  CATEGORIES: "Shop by category",
  FEATURED_PRODUCTS: "Featured products",
  BANNERS: "Promotional banners",
};

export default async function AdminLandingPage() {
  const [sections, { items: categories }, { items: products }, banners] = await Promise.all([
    withTimeout(() =>
      prisma.landingSection.findMany({ orderBy: { order: "asc" }, include: { items: true } }),
    ).catch(() => []),
    getAllCategories(),
    getAllProducts(),
    withTimeout(() => prisma.banner.findMany({ orderBy: { createdAt: "desc" } })).catch(() => []),
  ]);

  const missingTypes = (["HERO", "CATEGORIES", "FEATURED_PRODUCTS", "BANNERS"] as const).filter(
    (t) => !sections.some((s) => s.type === t),
  );

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="mb-2 text-2xl font-semibold">Landing Page</h1>
        <p className="max-w-2xl text-sm text-muted">
          Toggle which sections appear on the storefront homepage, reorder them, and choose which
          products, categories, or banners each section shows.
        </p>
      </div>

      {missingTypes.length > 0 && (
        <p className="rounded-md border border-amber-200 bg-amber-100 px-4 py-3 text-sm text-amber-900">
          Missing default landing sections ({missingTypes.join(", ")}). Run{" "}
          <code className="rounded bg-black/10 px-1">npm run db:seed</code> to create them, or the
          homepage will fall back to showing everything by default.
        </p>
      )}

      {sections.map((section) => {
        const label = SECTION_LABELS[section.type] ?? section.type;

        return (
          <section key={section.id} className="rounded-lg border border-border bg-surface p-4">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">{label}</h2>
            </div>

            <form
              action={updateSectionMeta.bind(null, section.id)}
              className="mb-4 flex flex-wrap items-end gap-4 border-b border-border pb-4"
            >
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="visible" defaultChecked={section.visible} />
                Visible on homepage
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="font-medium">Order</span>
                <input
                  type="number"
                  name="order"
                  defaultValue={section.order}
                  className="w-20 rounded border border-border px-2 py-1"
                />
              </label>
              <button
                type="submit"
                className="rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
              >
                Save
              </button>
            </form>

            {section.type === "CATEGORIES" && (
              <DraggableOrderList
                action={updateSectionItems.bind(null, section.id, "CATEGORY")}
                items={categories.map((c) => ({ id: c.id, label: `${c.nameEn} (${c.nameAr})` }))}
                selected={new Map(section.items.filter((i) => i.refType === "CATEGORY").map((i) => [i.refId, i.order]))}
                emptyHint="No categories exist yet — showing all categories by default."
              />
            )}

            {section.type === "FEATURED_PRODUCTS" && (
              <DraggableOrderList
                action={updateSectionItems.bind(null, section.id, "PRODUCT")}
                items={products.map((p) => ({ id: p.id, label: `${p.nameEn} (${p.nameAr})` }))}
                selected={new Map(section.items.filter((i) => i.refType === "PRODUCT").map((i) => [i.refId, i.order]))}
                emptyHint="No products exist yet."
              />
            )}

            {section.type === "BANNERS" && (
              <DraggableOrderList
                action={updateSectionItems.bind(null, section.id, "BANNER")}
                items={banners.map((b) => ({ id: b.id, label: b.altEn }))}
                selected={new Map(section.items.filter((i) => i.refType === "BANNER").map((i) => [i.refId, i.order]))}
                emptyHint="No banners created yet — add one below."
              />
            )}
          </section>
        );
      })}

      <section className="rounded-lg border border-border bg-surface p-4">
        <h2 className="mb-4 text-lg font-semibold">Banners</h2>

        <BannerForm />

        <ul className="flex flex-col gap-2">
          {banners.map((b) => (
            <li key={b.id} className="flex items-center gap-3 text-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={b.imageUrl} alt="" className="h-10 w-16 rounded object-cover" />
              <span className="flex-1">{b.altEn}</span>
              <DeleteButton action={deleteBanner.bind(null, b.id)} confirmMessage={`Delete banner "${b.altEn}"?`} />
            </li>
          ))}
          {banners.length === 0 && <li className="text-sm text-muted">No banners yet.</li>}
        </ul>
      </section>
    </div>
  );
}
