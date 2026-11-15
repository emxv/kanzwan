import { PrismaClient } from "@prisma/client";

/**
 * Netlify Scheduled Function: runs daily and deletes orders older than the
 * retention window, so demo storage doesn't grow unbounded. Netlify reads
 * the `schedule` export below automatically once this file is deployed —
 * no netlify.toml entry is required for the schedule itself (see
 * docs/DEPLOYMENT.md for the one-time setup, e.g. DATABASE_URL/DIRECT_URL env vars).
 *
 * Uses its own PrismaClient (rather than importing src/lib/prisma) because
 * Netlify Functions are bundled independently from the Next.js app.
 */

const ORDER_RETENTION_DAYS = 7;

const handler = async () => {
  const prisma = new PrismaClient();
  try {
    const cutoff = new Date(Date.now() - ORDER_RETENTION_DAYS * 24 * 60 * 60 * 1000);
    const result = await prisma.order.deleteMany({ where: { createdAt: { lt: cutoff } } });
    console.log(`cleanup-orders: deleted ${result.count} order(s) older than ${ORDER_RETENTION_DAYS} days`);
  } finally {
    await prisma.$disconnect();
  }
};

export default handler;

export const config = {
  schedule: "@daily",
};
