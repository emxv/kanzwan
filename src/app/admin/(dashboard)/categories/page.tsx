import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { withTimeout } from "@/lib/with-timeout";
import { DEFAULT_CATEGORIES } from "@/data/default-categories";
import { deleteCategory } from "@/lib/admin-category-actions";
import { DeleteButton } from "@/components/admin/delete-button";

export const metadata: Metadata = { title: "Categories" };

export default async function AdminCategoriesPage() {
  let dbCategories: Awaited<ReturnType<typeof prisma.category.findMany>> = [];
  let dbUnavailable = false;
  try {
    dbCategories = await withTimeout(() => prisma.category.findMany({ orderBy: { createdAt: "desc" } }));
  } catch {
    dbUnavailable = true;
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Categories</h1>
        <Link
          href="/admin/categories/new"
          className="rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
        >
          Add category
        </Link>
      </div>

      {dbUnavailable && (
        <p className="mb-4 rounded-md border border-amber-200 bg-amber-100 px-4 py-3 text-sm text-amber-900">
          Could not reach the database — showing default categories only.
        </p>
      )}

      <div className="overflow-x-auto rounded-lg border border-border bg-surface">
        <table className="w-full text-start text-sm">
          <thead className="border-b border-border bg-background text-xs uppercase text-muted">
            <tr>
              <th className="px-4 py-3 text-start">Banner</th>
              <th className="px-4 py-3 text-start">Arabic name</th>
              <th className="px-4 py-3 text-start">English name</th>
              <th className="px-4 py-3 text-start">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {DEFAULT_CATEGORIES.map((c) => (
              <tr key={c.id} className="opacity-60">
                <td className="px-4 py-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.bannerImageUrl} alt="" className="h-10 w-16 rounded object-cover" />
                </td>
                <td className="px-4 py-3" dir="rtl">
                  {c.nameAr}
                </td>
                <td className="px-4 py-3">{c.nameEn}</td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-border px-2 py-0.5 text-xs font-medium">Default</span>
                </td>
              </tr>
            ))}
            {dbCategories.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.bannerImageUrl} alt="" className="h-10 w-16 rounded object-cover" />
                </td>
                <td className="px-4 py-3" dir="rtl">
                  {c.nameAr}
                </td>
                <td className="px-4 py-3">{c.nameEn}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Link href={`/admin/categories/${c.id}`} className="text-brand hover:underline">
                      Edit
                    </Link>
                    <DeleteButton
                      action={deleteCategory.bind(null, c.id)}
                      confirmMessage={`Delete category "${c.nameEn}"? Products in it will become uncategorized.`}
                    />
                  </div>
                </td>
              </tr>
            ))}
            {dbCategories.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-muted">
                  No admin-added categories yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
