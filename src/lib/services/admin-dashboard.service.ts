import {
  InquiryStatus,
  OrderStatus,
  PaymentStatus,
  UserRole,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type DashboardRange =
  | "today"
  | "7d"
  | "30d"
  | "month"
  | "year"
  | "custom";

export function resolveDateRange(
  range: DashboardRange,
  startParam?: string | null,
  endParam?: string | null,
): { start: Date; end: Date } {
  const now = new Date();
  const end = endParam ? new Date(endParam) : now;
  const safeEnd = Number.isNaN(end.getTime()) ? now : end;
  if (endParam && /^\d{4}-\d{2}-\d{2}$/.test(endParam.trim())) {
    safeEnd.setHours(23, 59, 59, 999);
  }

  let start = new Date(safeEnd);

  switch (range) {
    case "today": {
      start = new Date(safeEnd);
      start.setHours(0, 0, 0, 0);
      break;
    }
    case "7d": {
      start = new Date(safeEnd.getTime() - 7 * 24 * 60 * 60 * 1000);
      start.setHours(0, 0, 0, 0);
      break;
    }
    case "30d": {
      start = new Date(safeEnd.getTime() - 30 * 24 * 60 * 60 * 1000);
      start.setHours(0, 0, 0, 0);
      break;
    }
    case "month": {
      start = new Date(safeEnd.getFullYear(), safeEnd.getMonth(), 1);
      break;
    }
    case "year": {
      start = new Date(safeEnd.getFullYear(), 0, 1);
      break;
    }
    case "custom": {
      const parsedStart = startParam ? new Date(startParam) : null;
      if (parsedStart && !Number.isNaN(parsedStart.getTime())) {
        start = parsedStart;
        if (startParam && /^\d{4}-\d{2}-\d{2}$/.test(startParam.trim())) {
          start.setHours(0, 0, 0, 0);
        }
      } else {
        start = new Date(safeEnd.getTime() - 30 * 24 * 60 * 60 * 1000);
      }
      break;
    }
  }

  return { start, end: safeEnd };
}

function toDayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export async function getAdminDashboardMetrics(
  range: DashboardRange = "30d",
  startParam?: string | null,
  endParam?: string | null,
) {
  const { start, end } = resolveDateRange(range, startParam, endParam);
  const dateWhere = { createdAt: { gte: start, lte: end } };

  const [
    paymentsInRange,
    ordersInRange,
    orderItemsInRange,
    pendingOrders,
    awaitingShipment,
    totalCustomers,
    totalProducts,
    allVariants,
    orderStatuses,
    paymentMethods,
    recentOrders,
    recentCustomers,
    pendingReviews,
    recentInquiries,
    recentActivity,
    newInquiriesCount,
    pendingReviewsCount,
  ] = await Promise.all([
    prisma.payment.findMany({
      where: dateWhere,
      select: {
        amount: true,
        refundedAmount: true,
        status: true,
        provider: true,
        createdAt: true,
      },
    }),
    prisma.order.findMany({
      where: dateWhere,
      select: {
        id: true,
        status: true,
        total: true,
        createdAt: true,
      },
    }),
    prisma.orderItem.findMany({
      where: {
        order: {
          ...dateWhere,
          status: { notIn: [OrderStatus.CANCELLED, OrderStatus.RETURNED] },
        },
      },
      select: {
        orderId: true,
        productName: true,
        quantity: true,
        totalPrice: true,
        variant: {
          select: {
            product: { select: { id: true, slug: true } },
          },
        },
      },
    }),
    prisma.order.count({ where: { status: OrderStatus.PENDING } }),
    prisma.order.count({
      where: {
        status: {
          in: [OrderStatus.CONFIRMED, OrderStatus.PROCESSING, OrderStatus.PACKED],
        },
      },
    }),
    prisma.user.count({ where: { role: UserRole.CUSTOMER } }),
    prisma.product.count(),
    prisma.productVariant.findMany({
      select: {
        id: true,
        productId: true,
        sku: true,
        weightGrams: true,
        stock: true,
        lowStockLimit: true,
        isActive: true,
        product: {
          select: { id: true, name: true, slug: true, status: true },
        },
      },
    }),
    prisma.order.groupBy({
      by: ["status"],
      where: dateWhere,
      _count: { _all: true },
    }),
    prisma.payment.groupBy({
      by: ["provider"],
      where: dateWhere,
      _count: { _all: true },
    }),
    prisma.order.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        orderNumber: true,
        customerName: true,
        status: true,
        total: true,
        createdAt: true,
        payments: {
          take: 1,
          orderBy: { createdAt: "desc" },
          select: { status: true, provider: true },
        },
      },
    }),
    prisma.user.findMany({
      where: { role: UserRole.CUSTOMER },
      take: 5,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
        createdAt: true,
      },
    }),
    prisma.review.findMany({
      where: { isApproved: false },
      take: 5,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        rating: true,
        title: true,
        createdAt: true,
        product: { select: { name: true } },
        user: { select: { name: true, email: true } },
      },
    }),
    prisma.contactInquiry.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        subject: true,
        status: true,
        createdAt: true,
      },
    }),
    prisma.adminActivityLog.findMany({
      take: 8,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        action: true,
        resource: true,
        resourceId: true,
        createdAt: true,
        admin: { select: { name: true, email: true } },
      },
    }),
    prisma.contactInquiry.count({ where: { status: InquiryStatus.NEW } }),
    prisma.review.count({ where: { isApproved: false } }),
  ]);

    let collectedRevenue = 0;
    let pendingPaymentsAmount = 0;
    let refundedAmount = 0;
    let failedPaymentsCount = 0;

    for (const p of paymentsInRange) {
      const gross = Number(p.amount);
  const ref = Number(p.refundedAmount ?? 0);
  if (
    p.status === PaymentStatus.PAID ||
    p.status === PaymentStatus.PARTIALLY_REFUNDED ||
    p.status === PaymentStatus.REFUNDED
  ) {
    collectedRevenue += Math.max(0, gross - ref);
    refundedAmount += ref;
  } else if (
    p.status === PaymentStatus.PENDING ||
    p.status === PaymentStatus.AUTHORIZED
  ) {
    pendingPaymentsAmount += gross;
  } else if (p.status === PaymentStatus.FAILED) {
    failedPaymentsCount += 1;
  }
}

const totalOrders = ordersInRange.length;
const nonCancelledOrders = ordersInRange.filter(
  (o) => o.status !== OrderStatus.CANCELLED && o.status !== OrderStatus.RETURNED,
);
const grossOrderValue = nonCancelledOrders.reduce(
  (sum, o) => sum + Number(o.total),
  0,
);
const averageOrderValue =
  nonCancelledOrders.length > 0
    ? roundMoney(grossOrderValue / nonCancelledOrders.length)
    : 0;

// Build continuous daily revenue & order buckets (capped at 90 days for chart legibility)
const dayBuckets = new Map<
  string,
  {
    date: string;
    label: string;
    orders: number;
    grossOrderValue: number;
    collectedRevenue: number;
  }
>();

const cursor = new Date(start);
cursor.setHours(0, 0, 0, 0);
const endDay = new Date(end);
endDay.setHours(23, 59, 59, 999);
const spanDays = Math.ceil(
  (endDay.getTime() - cursor.getTime()) / (24 * 60 * 60 * 1000),
);
if (spanDays <= 90) {
  const iter = new Date(cursor);
  while (iter <= endDay) {
    const key = toDayKey(iter);
    dayBuckets.set(key, {
      date: key,
      label: iter.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      }),
      orders: 0,
      grossOrderValue: 0,
      collectedRevenue: 0,
    });
    iter.setDate(iter.getDate() + 1);
  }
}

const ensureBucket = (date: Date) => {
  const key = toDayKey(date);
  let b = dayBuckets.get(key);
  if (!b) {
    b = {
      date: key,
      label: date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      }),
      orders: 0,
      grossOrderValue: 0,
      collectedRevenue: 0,
    };
    dayBuckets.set(key, b);
  }
  return b;
};

for (const o of ordersInRange) {
  const b = ensureBucket(o.createdAt);
  b.orders += 1;
  if (
    o.status !== OrderStatus.CANCELLED &&
    o.status !== OrderStatus.RETURNED
  ) {
    b.grossOrderValue = roundMoney(b.grossOrderValue + Number(o.total));
  }
}

for (const p of paymentsInRange) {
  if (
    p.status === PaymentStatus.PAID ||
    p.status === PaymentStatus.PARTIALLY_REFUNDED ||
    p.status === PaymentStatus.REFUNDED
  ) {
    const b = ensureBucket(p.createdAt);
    const net = Math.max(0, Number(p.amount) - Number(p.refundedAmount ?? 0));
    b.collectedRevenue = roundMoney(b.collectedRevenue + net);
  }
}

const revenueSeries = Array.from(dayBuckets.values()).sort((a, b) =>
  a.date.localeCompare(b.date),
);

// Best-selling products in range
const productAgg = new Map<
  string,
  {
    productId: string | null;
    productName: string;
    slug: string | null;
    unitsSold: number;
    revenue: number;
    orderIds: Set<string>;
  }
>();

for (const item of orderItemsInRange) {
  const key = item.variant?.product?.id ?? item.productName;
  const existing = productAgg.get(key) ?? {
    productId: item.variant?.product?.id ?? null,
    productName: item.productName,
    slug: item.variant?.product?.slug ?? null,
    unitsSold: 0,
    revenue: 0,
    orderIds: new Set<string>(),
  };
  existing.unitsSold += item.quantity;
  existing.revenue = roundMoney(existing.revenue + Number(item.totalPrice));
  existing.orderIds.add(item.orderId);
  productAgg.set(key, existing);
}

const bestSellingProducts = Array.from(productAgg.values())
  .sort((a, b) => b.unitsSold - a.unitsSold || b.revenue - a.revenue)
  .slice(0, 6)
  .map((entry) => ({
    productId: entry.productId,
    productName: entry.productName,
    slug: entry.slug,
    unitsSold: entry.unitsSold,
    revenue: entry.revenue,
    orderCount: entry.orderIds.size,
  }));

const lowStockVariants = allVariants.filter(
  (v) => v.stock > 0 && v.stock <= v.lowStockLimit,
);
const outOfStockVariants = allVariants.filter((v) => v.stock <= 0);

// Aggregate distinct product-level stock states (never conflate variants with products)
const variantsByProduct = new Map<string, typeof allVariants>();
for (const variant of allVariants) {
  const existing = variantsByProduct.get(variant.productId) ?? [];
  existing.push(variant);
  variantsByProduct.set(variant.productId, existing);
}

let lowStockProductsCount = 0;
let outOfStockProductsCount = 0;
for (const variants of variantsByProduct.values()) {
  const hasLowStock = variants.some(
    (v) => v.stock > 0 && v.stock <= v.lowStockLimit,
  );
  const hasInStock = variants.some((v) => v.stock > 0);
  if (!hasInStock) {
    outOfStockProductsCount += 1;
  } else if (hasLowStock) {
    lowStockProductsCount += 1;
  }
}

return {
  range: {
    key: range,
    start: start.toISOString(),
    end: end.toISOString(),
  },
  kpis: {
    totalRevenue: roundMoney(collectedRevenue),
    collectedRevenue: roundMoney(collectedRevenue),
    pendingPaymentsAmount: roundMoney(pendingPaymentsAmount),
    refundedAmount: roundMoney(refundedAmount),
    failedPaymentsCount,
    grossOrderValue: roundMoney(grossOrderValue),
    averageOrderValue,
    totalOrders,
    totalCustomers,
    totalProducts,
    totalVariants: allVariants.length,
    pendingOrders,
    awaitingShipment,
    lowStockProducts: lowStockProductsCount,
    outOfStockProducts: outOfStockProductsCount,
    lowStockVariants: lowStockVariants.length,
    outOfStockVariants: outOfStockVariants.length,
  },
  alerts: {
    lowStockCount: lowStockVariants.length,
    outOfStockCount: outOfStockVariants.length,
    pendingOrdersCount: pendingOrders,
    newInquiriesCount,
    pendingReviewsCount,
  },
  charts: {
    revenueSeries,
    bestSellingProducts,
    orderStatusDistribution: orderStatuses.map((s) => ({
      status: s.status,
      count: s._count._all,
    })),
    paymentMethodDistribution: paymentMethods.map((m) => ({
      method: m.provider,
      count: m._count._all,
    })),
  },
  operational: {
    recentOrders: recentOrders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      customerName: o.customerName,
      status: o.status,
      total: Number(o.total),
      paymentMethod: o.payments[0]?.provider ?? "—",
      paymentStatus: o.payments[0]?.status ?? "PENDING",
      createdAt: o.createdAt.toISOString(),
    })),
    recentCustomers,
    lowStockVariants: lowStockVariants.slice(0, 6),
    outOfStockVariants: outOfStockVariants.slice(0, 6),
    pendingReviews,
    recentInquiries,
    recentActivity,
  },
};
}
