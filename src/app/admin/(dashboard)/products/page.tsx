import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { withTimeout } from "@/lib/with-timeout";
import { DEFAULT_PRODUCTS } from "@/data/default-products";
import { deleteProduct } from "@/lib/admin-product-actions";
import { DeleteButton } from "@/components/admin/delete-button";

export const metadata: Metadata = { title: "Products" };

export default async function AdminProductsPage() {
  let dbProducts: Awaited<ReturnType<typeof prisma.product.findMany>> = [];
  let dbUnavailable = false;
  try {
    dbProducts = await withTimeout(() => prisma.product.findMany({ orderBy: { createdAt: "desc" } }));
  } catch {
    dbUnavailable = true;
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Products</h1>
        <Link
          href="/admin/products/new"
          className="rounded-md bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
        >
          Add product
        </Link>
      </div>

      {dbUnavailable && (
        <p className="mb-4 rounded-md border border-amber-200 bg-amber-100 px-4 py-3 text-sm text-amber-900">
          Could not reach the database — showing default products only.
        </p>
      )}

      <div className="overflow-x-auto rounded-lg border border-border bg-surface">
        <table className="w-full text-start text-sm">
          <thead className="border-b border-border bg-background text-xs uppercase text-muted">
            <tr>
              <th className="px-4 py-3 text-start">Image</th>
              <th className="px-4 py-3 text-start">Name</th>
              <th className="px-4 py-3 text-start">Price (SAR)</th>
              <th className="px-4 py-3 text-start">Stock</th>
              <th className="px-4 py-3 text-start">Payment</th>
              <th className="px-4 py-3 text-start">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {DEFAULT_PRODUCTS.map((p) => (
              <tr key={p.id} className="opacity-60">
                <td className="px-4 py-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.images[0]} alt="" className="h-10 w-10 rounded object-cover" />
                </td>
                <td className="px-4 py-3">{p.nameEn}</td>
                <td className="px-4 py-3">{p.priceAfterSar ?? p.priceBeforeSar}</td>
                <td className="px-4 py-3">{p.stockStatus}</td>
                <td className="px-4 py-3">{p.paymentOutcome}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-border px-2 py-0.5 text-xs font-medium">Default</span>
                    <Link href={`/admin/products/${p.id}`} className="text-brand hover:underline">
                      View
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
            {dbProducts.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.images[0] ?? "/placeholders/product-1.svg"}
                    alt=""
                    className="h-10 w-10 rounded object-cover"
                  />
                </td>
                <td className="px-4 py-3">{p.nameEn}</td>
                <td className="px-4 py-3">{(p.priceAfterSar ?? p.priceBeforeSar).toString()}</td>
                <td className="px-4 py-3">{p.stockOverride ?? (p.quantity > 0 ? "IN_STOCK" : "OUT_OF_STOCK")}</td>
                <td className="px-4 py-3">{p.paymentOutcome}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Link href={`/admin/products/${p.id}`} className="text-brand hover:underline">
                      Edit
                    </Link>
                    <DeleteButton
                      action={deleteProduct.bind(null, p.id)}
                      confirmMessage={`Delete product "${p.nameEn}"?`}
                    />
                  </div>
                </td>
              </tr>
            ))}
            {dbProducts.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-muted">
                  No admin-added products yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
