import { prisma } from "./prisma";
import { withTimeout } from "./with-timeout";

export async function getOrderByReference(reference: string) {
  return withTimeout(() =>
    prisma.order.findUnique({
      where: { reference },
      include: { items: true },
    }),
  );
}
