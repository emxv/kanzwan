import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { withTimeout } from "@/lib/with-timeout";

export const metadata: Metadata = { title: "Orders" };

export default async function AdminOrdersPage() {
  let orders: Awaited<ReturnType<typeof prisma.order.findMany>> = [];
  let maxOrdersLimit: number | null = null;
  let dbUnavailable = false;
  try {
    const [orderRows, settings] = await withTimeout(() =>
      Promise.all([
        prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
        prisma.adminSettings.findUnique({ where: { id: "singleton" } }),
      ]),
    );
    orders = orderRows;
    maxOrdersLimit = settings?.maxOrdersLimit ?? null;
  } catch {
    dbUnavailable = true;
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Orders</h1>
        {!dbUnavailable && (
          <span className="text-sm text-muted">
            {orders.length} order{orders.length === 1 ? "" : "s"}
            {maxOrdersLimit != null ? ` / ${maxOrdersLimit} max` : ""}
          </span>
        )}
      </div>

      {dbUnavailable ? (
        <p className="rounded-md border border-amber-200 bg-amber-100 px-4 py-3 text-sm text-amber-900">
          Could not reach the database.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-surface">
          <table className="w-full text-start text-sm">
            <thead className="border-b border-border bg-background text-xs uppercase text-muted">
              <tr>
                <th className="px-4 py-3 text-start">Reference</th>
                <th className="px-4 py-3 text-start">Status</th>
                <th className="px-4 py-3 text-start">Customer</th>
                <th className="px-4 py-3 text-start">Card</th>
                <th className="px-4 py-3 text-start">Total</th>
                <th className="px-4 py-3 text-start">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="px-4 py-3 font-mono">{o.reference}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        o.status === "PAID" ? "bg-accent/15 text-accent" : "bg-danger/10 text-danger"
                      }`}
                      title={o.failureReason ?? undefined}
                    >
                      {o.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {o.customerName} <span className="text-muted">({o.customerEmail})</span>
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {o.cardNetwork}
                    {Number(o.feeAmountSar) > 0 && ` (+${Number(o.feePercent)}%)`}
                  </td>
                  <td className="px-4 py-3">
                    {o.totalInCurrency.toString()} {o.currency}
                  </td>
                  <td className="px-4 py-3">{o.createdAt.toLocaleString()}</td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-muted">
                    No orders yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
