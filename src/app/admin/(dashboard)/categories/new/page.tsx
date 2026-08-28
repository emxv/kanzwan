import type { Metadata } from "next";
import { CategoryForm } from "@/components/admin/category-form";
import { createCategory } from "@/lib/admin-category-actions";

export const metadata: Metadata = { title: "Add Category" };

export default function NewCategoryPage() {
  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Add category</h1>
      <CategoryForm action={createCategory} redirectTo="/admin/categories" />
    </div>
  );
}
