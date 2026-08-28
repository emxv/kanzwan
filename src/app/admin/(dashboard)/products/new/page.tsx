import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { withTimeout } from "@/lib/with-timeout";
import { ProductForm } from "@/components/admin/product-form";
import { createProduct } from "@/lib/admin-product-actions";

export const metadata: Metadata = { title: "Add Product" };

export default async function NewProductPage() {
  const categories = await withTimeout(() => prisma.category.findMany({ orderBy: { nameEn: "asc" } })).catch(
    () => [],
  );

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Add product</h1>
      <ProductForm action={createProduct} categories={categories} redirectTo="/admin/products" />
    </div>
  );
}
