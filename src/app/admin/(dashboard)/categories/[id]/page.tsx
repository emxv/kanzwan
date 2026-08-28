import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { withTimeout } from "@/lib/with-timeout";
import { isStaticId } from "@/lib/catalog-types";
import { CategoryForm } from "@/components/admin/category-form";
import { updateCategory } from "@/lib/admin-category-actions";

export const metadata: Metadata = { title: "Edit Category" };

export default async function EditCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (isStaticId(id)) notFound();

  const category = await withTimeout(() => prisma.category.findUnique({ where: { id } }));
  if (!category) notFound();

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Edit category</h1>
      <CategoryForm
        action={updateCategory.bind(null, id)}
        initial={category}
        redirectTo="/admin/categories"
      />
    </div>
  );
}
