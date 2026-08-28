import { prisma } from "./prisma";

/** Orders (paid or failed) older than this are deleted to keep demo storage bounded. */
export const ORDER_RETENTION_DAYS = 7;

export async function deleteExpiredOrders(): Promise<number> {
  const cutoff = new Date(Date.now() - ORDER_RETENTION_DAYS * 24 * 60 * 60 * 1000);
  const result = await prisma.order.deleteMany({ where: { createdAt: { lt: cutoff } } });
  return result.count;
}
