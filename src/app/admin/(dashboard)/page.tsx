import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { withTimeout } from "@/lib/with-timeout";
import { DEFAULT_PRODUCTS } from "@/data/default-products";
import { DEFAULT_CATEGORIES } from "@/data/default-categories";

export const metadata: Metadata = { title: "Dashboard" };

export default async function AdminDashboardHome() {
  let counts: { products: number; categories: number; orders: number; paidOrders: number } | null = null;

  try {
    const [products, categories, orders, paidOrders] = await withTimeout(() =>
      Promise.all([
        prisma.product.count(),
        prisma.category.count(),
        prisma.order.count(),
        prisma.order.count({ where: { status: "PAID" } }),
      ]),
    );
    counts = { products, categories, orders, paidOrders };
  } catch {
    counts = null;
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold">Dashboard</h1>

      {!counts ? (
        <p className="rounded-md border border-amber-200 bg-amber-100 px-4 py-3 text-sm text-amber-900">
          Could not reach the database. Product/category/order management requires a database
          connection to be configured and reachable — see .env.example and docs/DEPLOYMENT.md.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Products (DB)" value={counts.products} hint={`+${DEFAULT_PRODUCTS.length} default`} />
          <StatCard
            label="Categories (DB)"
            value={counts.categories}
            hint={`+${DEFAULT_CATEGORIES.length} default`}
          />
          <StatCard label="Orders" value={counts.orders} hint={`${counts.paidOrders} paid`} />
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, hint }: { label: string; value: number; hint: string }) {
  return (
    <div className="rounded-lg border border-border bg-surface p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="text-2xl font-semibold">{value}</p>
      <p className="text-xs text-muted">{hint}</p>
    </div>
  );
}
