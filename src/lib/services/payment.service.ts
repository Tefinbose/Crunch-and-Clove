import {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Prisma,
  ReservationStatus,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api/response";
import { verifyOrderReceiptToken } from "@/lib/auth/receipt-token";
import {
  createRazorpayGatewayOrder,
  refundRazorpayPayment,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "@/lib/payments/razorpay";
import { logAdminActivity } from "@/lib/services/activity.service";
import { getStoreCheckoutConfig } from "@/lib/services/checkout.service";

export async function initiateRazorpayForOrder(params: {
  orderId: string;
  userId?: string | null;
  receiptToken?: string | null;
}) {
  const config = await getStoreCheckoutConfig();
  if (!config.onlinePaymentsEnabled) {
    throw new AppError(
      "RAZORPAY_DISABLED",
      "Online payments via Razorpay are disabled until valid gateway credentials are configured.",
      503,
    );
  }

  const order = await prisma.order.findUnique({
    where: { id: params.orderId },
    include: {
      payments: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!order) {
    throw new AppError("NOT_FOUND", "Order not found", 404);
  }

  const owns = Boolean(params.userId && order.userId === params.userId);
  const validTok = Boolean(
    params.receiptToken &&
      verifyOrderReceiptToken(order.orderNumber, params.receiptToken),
  );
  if (!owns && !validTok) {
    throw new AppError("FORBIDDEN", "Not authorized for this order", 403);
  }

  if (order.status === OrderStatus.CANCELLED) {
    throw new AppError("ORDER_CANCELLED", "Cannot pay for a cancelled order", 422);
  }

  const payment = order.payments[0];
  if (!payment || payment.provider !== PaymentMethod.RAZORPAY) {
    throw new AppError("INVALID_PAYMENT_METHOD", "Order is not configured for Razorpay", 422);
  }
  if (payment.status === PaymentStatus.PAID) {
    throw new AppError("ALREADY_PAID", "Order is already paid", 409);
  }

  const payableAmount = Number(order.total);
  const { order: rzpOrder, keyId } = await createRazorpayGatewayOrder({
    amountInRupees: payableAmount,
    currency: "INR",
    receipt: order.orderNumber,
    notes: {
      appOrderId: order.id,
      orderNumber: order.orderNumber,
    },
  });

  await prisma.payment.update({
    where: { id: payment.id },
    data: { providerOrderId: rzpOrder.id },
  });

  return {
    razorpayOrderId: rzpOrder.id,
    amount: rzpOrder.amount,
    currency: rzpOrder.currency,
    keyId,
    orderNumber: order.orderNumber,
  };
}

async function finalizeVerifiedRazorpayPayment(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  source: "verify" | "webhook";
  rawPayload?: string;
}) {
  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findFirst({
      where: {
        OR: [
          { providerOrderId: params.razorpayOrderId },
          { providerPaymentId: params.razorpayPaymentId },
        ],
      },
      include: { order: true },
    });

    if (!payment || !payment.order) {
      throw new AppError("NOT_FOUND", "Matching payment record not found", 404);
    }

    // Strict idempotency: already settled -> return cleanly with zero duplicate side effects
    if (payment.status === PaymentStatus.PAID) {
      return {
        alreadyProcessed: true,
        orderNumber: payment.order.orderNumber,
        orderStatus: payment.order.status,
      };
    }

    // Guard against duplicate providerPaymentId replay across requests
    const updatedPayment = await tx.payment.updateMany({
      where: {
        id: payment.id,
        status: { in: [PaymentStatus.PENDING, PaymentStatus.AUTHORIZED, PaymentStatus.FAILED] },
      },
      data: {
        status: PaymentStatus.PAID,
        providerOrderId: params.razorpayOrderId,
        providerPaymentId: params.razorpayPaymentId,
        transactionReference: params.razorpayPaymentId,
        failureReason: null,
        metadata: params.rawPayload ?? payment.metadata,
      },
    });

    if (updatedPayment.count !== 1) {
      return {
        alreadyProcessed: true,
        orderNumber: payment.order.orderNumber,
        orderStatus: payment.order.status,
      };
    }

    // Confirm active reservations
    await tx.stockReservation.updateMany({
      where: { orderId: payment.orderId, status: ReservationStatus.ACTIVE },
      data: { status: ReservationStatus.CONFIRMED },
    });

    let nextOrderStatus = payment.order.status;
    if (payment.order.status === OrderStatus.PENDING) {
      await tx.order.update({
        where: { id: payment.orderId },
        data: { status: OrderStatus.CONFIRMED },
      });
      nextOrderStatus = OrderStatus.CONFIRMED;
      await tx.orderStatusHistory.create({
        data: {
          orderId: payment.orderId,
          fromStatus: OrderStatus.PENDING,
          toStatus: OrderStatus.CONFIRMED,
          note: `Payment captured via Razorpay (${params.source}: ${params.razorpayPaymentId})`,
        },
      });
    }

    if (payment.order.userId) {
      const cart = await tx.cart.findFirst({
        where: { userId: payment.order.userId },
        select: { id: true },
      });
      if (cart) {
        await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      }
    }

    return {
      alreadyProcessed: false,
      orderNumber: payment.order.orderNumber,
      orderStatus: nextOrderStatus,
    };
  });
}

export async function verifyAndCaptureRazorpayPayment(params: {
  orderId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  userId?: string | null;
  receiptToken?: string | null;
}) {
  const valid = verifyRazorpayPaymentSignature({
    razorpayOrderId: params.razorpayOrderId,
    razorpayPaymentId: params.razorpayPaymentId,
    razorpaySignature: params.razorpaySignature,
  });

  if (!valid) {
    throw new AppError(
      "INVALID_PAYMENT_SIGNATURE",
      "Payment signature verification failed.",
      400,
    );
  }

  const order = await prisma.order.findUnique({
    where: { id: params.orderId },
    select: { id: true, userId: true, orderNumber: true },
  });
  if (!order) {
    throw new AppError("NOT_FOUND", "Order not found", 404);
  }

  const owns = Boolean(params.userId && order.userId === params.userId);
  const validTok = Boolean(
    params.receiptToken &&
      verifyOrderReceiptToken(order.orderNumber, params.receiptToken),
  );
  if (!owns && !validTok) {
    throw new AppError("FORBIDDEN", "Not authorized for this order", 403);
  }

  return finalizeVerifiedRazorpayPayment({
    razorpayOrderId: params.razorpayOrderId,
    razorpayPaymentId: params.razorpayPaymentId,
    source: "verify",
  });
}

export async function handleRazorpayWebhook(
  rawBody: string,
  signatureHeader: string | null,
) {
  const valid = verifyRazorpayWebhookSignature(rawBody, signatureHeader);
  if (!valid) {
    throw new AppError(
      "INVALID_WEBHOOK_SIGNATURE",
      "Webhook signature verification failed.",
      401,
    );
  }

  const event = JSON.parse(rawBody) as {
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          order_id?: string;
          error_description?: string;
        };
      };
      order?: {
        entity?: {
          id?: string;
        };
      };
    };
  };

  const eventName = event.event ?? "";
  const paymentEntity = event.payload?.payment?.entity;
  const rzpPaymentId = paymentEntity?.id;
  const rzpOrderId =
    paymentEntity?.order_id ?? event.payload?.order?.entity?.id;

  if (
    (eventName === "payment.captured" || eventName === "order.paid") &&
    rzpOrderId &&
    rzpPaymentId
  ) {
    const result = await finalizeVerifiedRazorpayPayment({
      razorpayOrderId: rzpOrderId,
      razorpayPaymentId: rzpPaymentId,
      source: "webhook",
      rawPayload: rawBody,
    });
    return { handled: true, event: eventName, ...result };
  }

  if (eventName === "payment.failed" && rzpOrderId) {
    const existing = await prisma.payment.findFirst({
      where: { providerOrderId: rzpOrderId },
      select: { id: true, status: true },
    });
    if (existing && existing.status === PaymentStatus.PENDING) {
      await prisma.payment.update({
        where: { id: existing.id },
        data: {
          status: PaymentStatus.FAILED,
          failureReason:
            paymentEntity?.error_description ?? "Payment failed at gateway",
          metadata: rawBody,
        },
      });
    }
    return { handled: true, event: eventName };
  }

  return { handled: false, event: eventName };
}

export async function listAdminPayments(params: {
  page?: number;
  limit?: number;
  status?: PaymentStatus | "";
  provider?: PaymentMethod | "";
  search?: string;
}) {
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(50, Math.max(1, params.limit ?? 20));
  const search = params.search?.trim();

  const where: Prisma.PaymentWhereInput = {
    ...(params.status ? { status: params.status } : {}),
    ...(params.provider ? { provider: params.provider } : {}),
    ...(search
      ? {
          OR: [
            { transactionReference: { contains: search } },
            { providerOrderId: { contains: search } },
            { providerPaymentId: { contains: search } },
            { order: { orderNumber: { contains: search } } },
            { order: { customerName: { contains: search } } },
          ],
        }
      : {}),
  };

  const [total, payments, allTotals] = await Promise.all([
    prisma.payment.count({ where }),
    prisma.payment.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            customerName: true,
            customerEmail: true,
            status: true,
          },
        },
      },
    }),
    prisma.payment.findMany({
      select: { status: true, amount: true, refundedAmount: true },
    }),
  ]);

  const summary = {
    paidAmount: allTotals
      .filter(
        (p) =>
          p.status === PaymentStatus.PAID ||
          p.status === PaymentStatus.PARTIALLY_REFUNDED,
      )
      .reduce((s, p) => s + Number(p.amount) - Number(p.refundedAmount ?? 0), 0),
    pendingAmount: allTotals
      .filter((p) => p.status === PaymentStatus.PENDING)
      .reduce((s, p) => s + Number(p.amount), 0),
    refundedAmount: allTotals.reduce(
      (s, p) => s + Number(p.refundedAmount ?? 0),
      0,
    ),
    failedCount: allTotals.filter((p) => p.status === PaymentStatus.FAILED)
      .length,
  };

  return {
    items: payments.map((p) => ({
      id: p.id,
      orderId: p.orderId,
      orderNumber: p.order.orderNumber,
      orderStatus: p.order.status,
      customerName: p.order.customerName,
      customerEmail: p.order.customerEmail,
      provider: p.provider,
      status: p.status,
      amount: Number(p.amount),
      refundedAmount: Number(p.refundedAmount ?? 0),
      providerOrderId: p.providerOrderId,
      providerPaymentId: p.providerPaymentId,
      transactionReference: p.transactionReference,
      refundReference: p.refundReference,
      refundedAt: p.refundedAt ? p.refundedAt.toISOString() : null,
      failureReason: p.failureReason,
      createdAt: p.createdAt.toISOString(),
    })),
    summary,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function adminPaymentAction(
  paymentId: string,
  input: { action: "mark_cod_paid" | "refund"; note?: string | null; amount?: number },
  actor: { adminId: string; ipAddress?: string | null },
) {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { order: { select: { id: true, orderNumber: true, status: true } } },
  });
  if (!payment) {
    throw new AppError("NOT_FOUND", "Payment record not found", 404);
  }

  if (input.action === "mark_cod_paid") {
    if (payment.provider !== PaymentMethod.COD) {
      throw new AppError(
        "INVALID_ACTION",
        "Only Cash on Delivery payments can be marked collected manually.",
        422,
      );
    }
    if (payment.status === PaymentStatus.PAID) {
      throw new AppError("ALREADY_PAID", "Payment is already marked as paid.", 409);
    }
    if (payment.order.status === OrderStatus.CANCELLED) {
      throw new AppError(
        "ORDER_CANCELLED",
        "Cannot collect payment for a cancelled order.",
        422,
      );
    }

    const updated = await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: PaymentStatus.PAID,
        transactionReference:
          input.note ?? `COD collected (${payment.order.orderNumber})`,
      },
    });

    await logAdminActivity({
      adminId: actor.adminId,
      action: "COD_PAYMENT_COLLECTED",
      resource: "Payment",
      resourceId: payment.id,
      metadata: {
        orderNumber: payment.order.orderNumber,
        amount: Number(payment.amount),
      },
      ipAddress: actor.ipAddress,
    });

    return {
      ...updated,
      amount: Number(updated.amount),
      refundedAmount: Number(updated.refundedAmount ?? 0),
    };
  }

  // Gateway refund for Razorpay payments
  if (payment.provider !== PaymentMethod.RAZORPAY || !payment.providerPaymentId) {
    throw new AppError(
      "REFUND_UNSUPPORTED",
      "Gateway refunds require a paid Razorpay payment reference.",
      422,
    );
  }

  const maxRefundable =
    Number(payment.amount) - Number(payment.refundedAmount ?? 0);
  const refundAmount = input.amount ?? maxRefundable;
  if (refundAmount <= 0 || refundAmount > maxRefundable) {
    throw new AppError(
      "INVALID_REFUND_AMOUNT",
      `Refund amount must be between ₹0.01 and ₹${maxRefundable}.`,
      422,
    );
  }

  const rzpRefund = await refundRazorpayPayment({
    paymentId: payment.providerPaymentId,
    amountInRupees: refundAmount,
    notes: {
      orderNumber: payment.order.orderNumber,
      reason: input.note ?? "Admin initiated refund",
    },
  });

  const newRefundedTotal = Number(payment.refundedAmount ?? 0) + refundAmount;
  const isFullRefund = newRefundedTotal >= Number(payment.amount);

  const updated = await prisma.payment.update({
    where: { id: payment.id },
    data: {
      refundedAmount: new Prisma.Decimal(newRefundedTotal),
      refundReference: rzpRefund.id,
      refundedAt: new Date(),
      status: isFullRefund
        ? PaymentStatus.REFUNDED
        : PaymentStatus.PARTIALLY_REFUNDED,
    },
  });

  await logAdminActivity({
    adminId: actor.adminId,
    action: "PAYMENT_REFUNDED",
    resource: "Payment",
    resourceId: payment.id,
    metadata: {
      orderNumber: payment.order.orderNumber,
      refundAmount,
      refundReference: rzpRefund.id,
    },
    ipAddress: actor.ipAddress,
  });

  return {
    ...updated,
    amount: Number(updated.amount),
    refundedAmount: Number(updated.refundedAmount),
  };
}

