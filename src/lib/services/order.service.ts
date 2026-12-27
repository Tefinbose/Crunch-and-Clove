import {
  FulfillmentStatus,
  InventoryMovementType,
  OrderStatus,
  Prisma,
  ReservationStatus,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/response";
import { verifyOrderReceiptToken } from "@/lib/auth/receipt-token";
import { invalidateCatalogCache } from "@/lib/cache/catalog-cache";
import { logAdminActivity } from "@/lib/services/activity.service";

export const VALID_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: [OrderStatus.CONFIRMED, OrderStatus.PROCESSING, OrderStatus.CANCELLED],
  CONFIRMED: [OrderStatus.PROCESSING, OrderStatus.PACKED, OrderStatus.CANCELLED],
  PROCESSING: [OrderStatus.PACKED, OrderStatus.SHIPPED, OrderStatus.CANCELLED],
  PACKED: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
  SHIPPED: [OrderStatus.DELIVERED, OrderStatus.RETURN_REQUESTED],
  DELIVERED: [OrderStatus.RETURN_REQUESTED],
  RETURN_REQUESTED: [OrderStatus.RETURNED, OrderStatus.DELIVERED],
  CANCELLED: [],
  RETURNED: [],
};

const CUSTOMER_CANCELLABLE_STATUSES: OrderStatus[] = [
  OrderStatus.PENDING,
  OrderStatus.CONFIRMED,
  OrderStatus.PROCESSING,
  OrderStatus.PACKED,
];

function inferFulfillmentForOrderStatus(
  status: OrderStatus,
  current: FulfillmentStatus,
): FulfillmentStatus {
  switch (status) {
    case OrderStatus.PACKED:
      return FulfillmentStatus.PACKED;
    case OrderStatus.SHIPPED:
      return FulfillmentStatus.SHIPPED;
    case OrderStatus.DELIVERED:
      return FulfillmentStatus.DELIVERED;
    case OrderStatus.CANCELLED:
      return FulfillmentStatus.CANCELLED;
    case OrderStatus.RETURN_REQUESTED:
      return FulfillmentStatus.RETURN_REQUESTED;
    case OrderStatus.RETURNED:
      return FulfillmentStatus.RETURNED;
    default:
      return current;
  }
}

function serializeOrderDetail(o: {
  id: string;
  orderNumber: string;
  userId: string | null;
  status: OrderStatus;
  fulfillmentStatus: FulfillmentStatus;
  subtotal: unknown;
  shippingAmount: unknown;
  discountAmount: unknown;
  taxAmount: unknown;
  total: unknown;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  courierName: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  notes: string | null;
  internalNotes: string | null;
  createdAt: Date;
  updatedAt: Date;
  items: {
    id: string;
    variantId: string | null;
    productName: string;
    sku: string;
    weightGrams: number;
    quantity: number;
    unitPrice: unknown;
    totalPrice: unknown;
  }[];
  payments: {
    id: string;
    provider: string;
    status: string;
    amount: unknown;
    refundedAmount: unknown;
    providerOrderId: string | null;
    providerPaymentId: string | null;
    transactionReference: string | null;
    refundReference: string | null;
    failureReason: string | null;
    createdAt: Date;
  }[];
  statusHistory: {
    id: string;
    fromStatus: OrderStatus | null;
    toStatus: OrderStatus;
    note: string | null;
    changedById: string | null;
    createdAt: Date;
  }[];
  redemption?: {
    discount: unknown;
    coupon: { code: string; type: string; value: unknown };
  } | null;
}) {
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    userId: o.userId,
    status: o.status,
    fulfillmentStatus: o.fulfillmentStatus,
    subtotal: Number(o.subtotal),
    shippingAmount: Number(o.shippingAmount),
    discountAmount: Number(o.discountAmount),
    taxAmount: Number(o.taxAmount),
    total: Number(o.total),
    customerName: o.customerName,
    customerEmail: o.customerEmail,
    customerPhone: o.customerPhone,
    addressLine1: o.addressLine1,
    addressLine2: o.addressLine2,
    city: o.city,
    state: o.state,
    postalCode: o.postalCode,
    country: o.country,
    courierName: o.courierName,
    trackingNumber: o.trackingNumber,
    trackingUrl: o.trackingUrl,
    notes: o.notes,
    internalNotes: o.internalNotes,
    canCustomerCancel: CUSTOMER_CANCELLABLE_STATUSES.includes(o.status),
    createdAt: o.createdAt.toISOString(),
    updatedAt: o.updatedAt.toISOString(),
    items: o.items.map((item) => ({
      ...item,
      unitPrice: Number(item.unitPrice),
      totalPrice: Number(item.totalPrice),
    })),
    payments: o.payments.map((p) => ({
      ...p,
      amount: Number(p.amount),
      refundedAmount: Number(p.refundedAmount ?? 0),
      createdAt: p.createdAt.toISOString(),
    })),
    statusHistory: o.statusHistory.map((h) => ({
      ...h,
      createdAt: h.createdAt.toISOString(),
    })),
    coupon: o.redemption
      ? {
        code: o.redemption.coupon.code,
        type: o.redemption.coupon.type,
        value: Number(o.redemption.coupon.value),
        discount: Number(o.redemption.discount),
      }
      : null,
  };
}

/**
 * Restores stock + reverses coupon redemption atomically inside a transaction
 * when an active/non-cancelled order enters CANCELLED or RETURNED state.
 */
async function restoreInventoryAndCouponForCancelledOrder(
  tx: Prisma.TransactionClient,
  orderId: string,
  orderNumber: string,
  changedById: string | null,
  noteLabel: string,
) {
  const items = await tx.orderItem.findMany({
    where: { orderId },
    select: { variantId: true, quantity: true },
  });

  // Mark any ACTIVE reservations RELEASED cleanly (avoid duplicate release)
  await tx.stockReservation.updateMany({
    where: { orderId, status: ReservationStatus.ACTIVE },
    data: { status: ReservationStatus.RELEASED },
  });

  for (const item of items) {
    if (!item.variantId) continue;
    const variant = await tx.productVariant.findUnique({
      where: { id: item.variantId },
      select: { id: true, stock: true },
    });
    if (!variant) continue;

    await tx.productVariant.update({
      where: { id: variant.id },
      data: { stock: { increment: item.quantity } },
    });

    await tx.inventoryMovement.create({
      data: {
        variantId: variant.id,
        type: InventoryMovementType.RETURN,
        quantity: item.quantity,
        previousStock: variant.stock,
        newStock: variant.stock + item.quantity,
        note: `${noteLabel} (${orderNumber})`,
        createdById: changedById,
      },
    });
  }

  const redemption = await tx.couponRedemption.findUnique({
    where: { orderId },
    select: { id: true, couponId: true },
  });

  if (redemption) {
    await tx.couponRedemption.delete({ where: { id: redemption.id } });
    await tx.coupon.updateMany({
      where: { id: redemption.couponId, usedCount: { gt: 0 } },
      data: { usedCount: { decrement: 1 } },
    });
  }
}

export async function getCheckoutReceiptOrder(params: {
  orderNumber: string;
  userId?: string | null;
  token?: string | null;
}) {
  const order = await prisma.order.findUnique({
    where: { orderNumber: params.orderNumber },
    include: {
      items: true,
      payments: { orderBy: { createdAt: "desc" } },
      statusHistory: { orderBy: { createdAt: "asc" } },
      redemption: { include: { coupon: { select: { code: true, type: true, value: true } } } },
    },
  });

  if (!order) {
    throw new AppError("NOT_FOUND", "Order not found", 404);
  }

  const ownsOrder = Boolean(params.userId && order.userId === params.userId);
  const validToken = Boolean(
    params.token && verifyOrderReceiptToken(order.orderNumber, params.token),
  );

  if (!ownsOrder && !validToken) {
    throw new AppError(
      "FORBIDDEN",
      "You are not authorized to view this order receipt",
      403,
    );
  }

  const serialized = serializeOrderDetail(order);
  // Strip admin-only internalNotes from customer/receipt response
  return {
    ...serialized,
    internalNotes: undefined,
  };
}

export async function getCustomerOrderById(userId: string, orderId: string) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
    include: {
      items: true,
      payments: { orderBy: { createdAt: "desc" } },
      statusHistory: { orderBy: { createdAt: "asc" } },
      redemption: { include: { coupon: { select: { code: true, type: true, value: true } } } },
    },
  });

  if (!order) {
    throw new AppError("NOT_FOUND", "Order not found", 404);
  }

  const serialized = serializeOrderDetail(order);
  return {
    ...serialized,
    internalNotes: undefined,
  };
}

export async function cancelCustomerOrder(
  userId: string,
  orderId: string,
  reason?: string,
) {
  const cancelSettings = await prisma.storeSetting.findMany({
    where: {
      key: {
        in: ["order_cancellation_enabled", "order_cancellation_window_hours"],
      },
    },
  });
  const settingMap = Object.fromEntries(
    cancelSettings.map((s) => [s.key, s.value]),
  );
  if (settingMap["order_cancellation_enabled"] === "false") {
    throw new AppError(
      "CANCELLATION_DISABLED",
      "Online order cancellations are currently disabled by the store.",
      422,
    );
  }
  const windowHours = Number(
    settingMap["order_cancellation_window_hours"] ?? "0",
  );

  const result = await prisma.$transaction(async (tx) => {
    const existing = await tx.order.findFirst({
      where: { id: orderId, userId },
      select: { id: true, orderNumber: true, status: true, createdAt: true },
    });

    if (!existing) {
      throw new AppError("NOT_FOUND", "Order not found", 404);
    }

    if (
      Number.isFinite(windowHours) &&
      windowHours > 0 &&
      Date.now() - existing.createdAt.getTime() > windowHours * 3600 * 1000
    ) {
      throw new AppError(
        "CANCELLATION_WINDOW_EXPIRED",
        `Orders can only be cancelled within ${windowHours} hour(s) of placement.`,
        422,
      );
    }

    if (!CUSTOMER_CANCELLABLE_STATUSES.includes(existing.status)) {
      throw new AppError(
        "CANNOT_CANCEL_ORDER",
        `Order in ${existing.status} status can no longer be cancelled online.`,
        422,
      );
    }

    const guarded = await tx.order.updateMany({
      where: {
        id: existing.id,
        userId,
        status: { in: CUSTOMER_CANCELLABLE_STATUSES },
      },
      data: {
        status: OrderStatus.CANCELLED,
        fulfillmentStatus: FulfillmentStatus.CANCELLED,
      },
    });

    if (guarded.count !== 1) {
      throw new AppError(
        "CONCURRENT_UPDATE",
        "Order status changed concurrently. Please refresh.",
        409,
      );
    }

    await restoreInventoryAndCouponForCancelledOrder(
      tx,
      existing.id,
      existing.orderNumber,
      userId,
      "Customer cancelled order",
    );

    await tx.orderStatusHistory.create({
      data: {
        orderId: existing.id,
        fromStatus: existing.status,
        toStatus: OrderStatus.CANCELLED,
        note: reason ?? "Cancelled by customer",
        changedById: userId,
      },
    });

    return existing.id;
  });

  invalidateCatalogCache();
  return getCustomerOrderById(userId, result);
}

export async function listAdminOrders(params: {
  page?: number;
  limit?: number;
  search?: string;
  status?: OrderStatus | "";
  fulfillmentStatus?: FulfillmentStatus | "";
  paymentStatus?: string;
}) {
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(50, Math.max(1, params.limit ?? 20));
  const search = params.search?.trim();

  const where: Prisma.OrderWhereInput = {
    ...(params.status ? { status: params.status } : {}),
    ...(params.fulfillmentStatus
      ? { fulfillmentStatus: params.fulfillmentStatus }
      : {}),
    ...(params.paymentStatus
      ? {
        payments: {
          some: { status: params.paymentStatus as never },
        },
      }
      : {}),
    ...(search
      ? {
        OR: [
          { orderNumber: { contains: search } },
          { customerName: { contains: search } },
          { customerEmail: { contains: search } },
          { customerPhone: { contains: search } },
        ],
      }
      : {}),
  };

  const [total, orders] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        payments: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { provider: true, status: true, amount: true },
        },
        _count: { select: { items: true } },
      },
    }),
  ]);

  return {
    items: orders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      customerName: o.customerName,
      customerEmail: o.customerEmail,
      customerPhone: o.customerPhone,
      status: o.status,
      fulfillmentStatus: o.fulfillmentStatus,
      paymentMethod: o.payments[0]?.provider ?? "COD",
      paymentStatus: o.payments[0]?.status ?? "PENDING",
      total: Number(o.total),
      itemCount: o._count.items,
      createdAt: o.createdAt.toISOString(),
    })),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getAdminOrderById(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: true,
      payments: { orderBy: { createdAt: "desc" } },
      statusHistory: { orderBy: { createdAt: "desc" } },
      redemption: { include: { coupon: { select: { code: true, type: true, value: true } } } },
    },
  });

  if (!order) {
    throw new AppError("NOT_FOUND", "Order not found", 404);
  }

  return {
    ...serializeOrderDetail(order),
    allowedNextStatuses: VALID_ORDER_TRANSITIONS[order.status],
  };
}

export async function updateAdminOrderStatus(
  orderId: string,
  input: {
    status: OrderStatus;
    fulfillmentStatus?: FulfillmentStatus;
    note?: string | null;
  },
  actor: { adminId: string; ipAddress?: string | null },
) {
  await prisma.$transaction(async (tx) => {
    const existing = await tx.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        fulfillmentStatus: true,
      },
    });

    if (!existing) {
      throw new AppError("NOT_FOUND", "Order not found", 404);
    }

    if (existing.status === input.status) {
      throw new AppError(
        "NO_STATUS_CHANGE",
        `Order is already in ${input.status} status.`,
        422,
      );
    }

    const allowed = VALID_ORDER_TRANSITIONS[existing.status];
    if (!allowed.includes(input.status)) {
      throw new AppError(
        "INVALID_STATUS_TRANSITION",
        `Cannot transition order from ${existing.status} to ${input.status}.`,
        422,
      );
    }

    const nextFulfillment =
      input.fulfillmentStatus ??
      inferFulfillmentForOrderStatus(input.status, existing.fulfillmentStatus);

    const updated = await tx.order.updateMany({
      where: { id: existing.id, status: existing.status },
      data: {
        status: input.status,
        fulfillmentStatus: nextFulfillment,
      },
    });

    if (updated.count !== 1) {
      throw new AppError(
        "CONCURRENT_UPDATE",
        "Order changed concurrently. Please refresh.",
        409,
      );
    }

    if (
      input.status === OrderStatus.CANCELLED ||
      input.status === OrderStatus.RETURNED
    ) {
      await restoreInventoryAndCouponForCancelledOrder(
        tx,
        existing.id,
        existing.orderNumber,
        actor.adminId,
        input.status === OrderStatus.CANCELLED
          ? "Admin cancelled order"
          : "Order returned",
      );
    }

    await tx.orderStatusHistory.create({
      data: {
        orderId: existing.id,
        fromStatus: existing.status,
        toStatus: input.status,
        note: input.note ?? null,
        changedById: actor.adminId,
      },
    });
  });

  await logAdminActivity({
    adminId: actor.adminId,
    action: "ORDER_STATUS_UPDATED",
    resource: "Order",
    resourceId: orderId,
    metadata: { status: input.status, note: input.note ?? null },
    ipAddress: actor.ipAddress,
  });

  invalidateCatalogCache();
  return getAdminOrderById(orderId);
}

export async function updateAdminOrderShipment(
  orderId: string,
  input: {
    courierName: string;
    trackingNumber: string;
    trackingUrl?: string | null;
    note?: string | null;
  },
  actor: { adminId: string; ipAddress?: string | null },
) {
  const existing = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, status: true, fulfillmentStatus: true },
  });
  if (!existing) {
    throw new AppError("NOT_FOUND", "Order not found", 404);
  }
  if (
    existing.status === OrderStatus.CANCELLED ||
    existing.status === OrderStatus.RETURNED
  ) {
    throw new AppError(
      "ORDER_CLOSED",
      "Cannot update shipment details on a cancelled or returned order.",
      422,
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: orderId },
      data: {
        courierName: input.courierName,
        trackingNumber: input.trackingNumber,
        trackingUrl: input.trackingUrl || null,
      },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId,
        fromStatus: existing.status,
        toStatus: existing.status,
        note:
          input.note ??
          `Shipment updated: ${input.courierName} (${input.trackingNumber})`,
        changedById: actor.adminId,
      },
    });
  });

  await logAdminActivity({
    adminId: actor.adminId,
    action: "ORDER_SHIPMENT_UPDATED",
    resource: "Order",
    resourceId: orderId,
    metadata: {
      courierName: input.courierName,
      trackingNumber: input.trackingNumber,
    },
    ipAddress: actor.ipAddress,
  });

  return getAdminOrderById(orderId);
}

export async function updateAdminOrderInternalNotes(
  orderId: string,
  internalNotes: string,
  actor: { adminId: string; ipAddress?: string | null },
) {
  const updated = await prisma.order.update({
    where: { id: orderId },
    data: { internalNotes },
    select: { id: true },
  });

  await logAdminActivity({
    adminId: actor.adminId,
    action: "ORDER_NOTES_UPDATED",
    resource: "Order",
    resourceId: updated.id,
    ipAddress: actor.ipAddress,
  });

  return getAdminOrderById(orderId);
}

