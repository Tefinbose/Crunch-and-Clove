import {
  InventoryMovementType,
  OrderStatus,
  PaymentStatus,
  ReservationStatus,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { invalidateCatalogCache } from "@/lib/cache/catalog-cache";

/**
 * Atomically expires overdue ACTIVE stock reservations and restores stock + coupons.
 * Safe under concurrent invocation via conditional `status === ACTIVE` updateMany.
 */
export async function releaseExpiredReservations(): Promise<{
  releasedCount: number;
  affectedOrderIds: string[];
}> {
  const now = new Date();
  const expired = await prisma.stockReservation.findMany({
    where: {
      status: ReservationStatus.ACTIVE,
      expiresAt: { lte: now },
    },
    orderBy: { expiresAt: "asc" },
    take: 100,
    select: {
      id: true,
      orderId: true,
      variantId: true,
      quantity: true,
    },
  });

  if (expired.length === 0) {
    return { releasedCount: 0, affectedOrderIds: [] };
  }

  let releasedCount = 0;
  const affectedOrders = new Set<string>();

  for (const res of expired) {
    const claimed = await prisma.$transaction(async (tx) => {
      const updated = await tx.stockReservation.updateMany({
        where: { id: res.id, status: ReservationStatus.ACTIVE },
        data: { status: ReservationStatus.EXPIRED },
      });

      if (updated.count !== 1) {
        return false;
      }

      const variant = await tx.productVariant.findUnique({
        where: { id: res.variantId },
        select: { id: true, stock: true },
      });

      if (variant) {
        await tx.productVariant.update({
          where: { id: variant.id },
          data: { stock: { increment: res.quantity } },
        });
        await tx.inventoryMovement.create({
          data: {
            variantId: variant.id,
            type: InventoryMovementType.RETURN,
            quantity: res.quantity,
            previousStock: variant.stock,
            newStock: variant.stock + res.quantity,
            note: `Expired stock reservation released (${res.orderId})`,
          },
        });
      }

      return true;
    });

    if (claimed) {
      releasedCount += 1;
      affectedOrders.add(res.orderId);
    }
  }

  // Mark affected PENDING unpaid orders as CANCELLED and release any attached coupon
  for (const orderId of affectedOrders) {
    await prisma.$transaction(async (tx) => {
      const remainingActive = await tx.stockReservation.count({
        where: { orderId, status: ReservationStatus.ACTIVE },
      });
      if (remainingActive > 0) return;

      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: {
          payments: { select: { id: true, status: true } },
          redemption: { select: { id: true, couponId: true } },
        },
      });
      if (!order || order.status !== OrderStatus.PENDING) return;

      const hasPaid = order.payments.some((p) => p.status === PaymentStatus.PAID);
      if (hasPaid) return;

      await tx.order.updateMany({
        where: { id: orderId, status: OrderStatus.PENDING },
        data: {
          status: OrderStatus.CANCELLED,
          fulfillmentStatus: "CANCELLED",
        },
      });

      await tx.payment.updateMany({
        where: { orderId, status: PaymentStatus.PENDING },
        data: {
          status: PaymentStatus.FAILED,
          failureReason: "Payment window expired before completion",
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId,
          fromStatus: OrderStatus.PENDING,
          toStatus: OrderStatus.CANCELLED,
          note: "Cancelled automatically after stock reservation expired",
        },
      });

      if (order.redemption) {
        await tx.couponRedemption.delete({
          where: { id: order.redemption.id },
        });
        await tx.coupon.updateMany({
          where: { id: order.redemption.couponId, usedCount: { gt: 0 } },
          data: { usedCount: { decrement: 1 } },
        });
      }
    });
  }

  if (releasedCount > 0) {
    try {
      invalidateCatalogCache();
    } catch {
      // Safe when executed outside Next.js request context (e.g. CLI cron script)
    }
  }

  return {
    releasedCount,
    affectedOrderIds: Array.from(affectedOrders),
  };
}

