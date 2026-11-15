import { NextResponse } from "next/server";
import { deleteExpiredOrders } from "@/lib/order-retention";

/**
 * Hosting-agnostic endpoint for the 7-day order retention job. Trigger it
 * from any scheduler (Netlify Scheduled Function, an external cron pinger,
 * GitHub Actions, ...) with:
 *   Authorization: Bearer <CRON_SECRET>
 * A native Netlify Scheduled Function equivalent also lives at
 * netlify/functions/cleanup-orders.ts and needs no separate scheduling setup
 * on Netlify — see docs/DEPLOYMENT.md.
 */
export async function POST(request: Request) {
  const expected = process.env.CRON_SECRET;
  const provided = request.headers.get("authorization");

  if (!expected || provided !== `Bearer ${expected}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const deleted = await deleteExpiredOrders();
  return NextResponse.json({ deleted });
}
