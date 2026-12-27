import { OrderStatus, PaymentStatus, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  resolveDateRange,
  type DashboardRange,
} from "@/lib/services/admin-dashboard.service";
import { buildCsvDocument } from "@/lib/utils/csv";

export type ReportType =
  | "sales"
  | "products"
  | "inventory"
  | "customers"
  | "payments"
  | "coupons";

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export async function generateAdminReport(params: {
  type: ReportType;
  range?: DashboardRange;
  start?: string | null;
  end?: string | null;
}) {
  const rangeKey = params.range ?? "30d";
  const { start, end } = resolveDateRange(rangeKey, params.start, params.end);
  const dateWhere = { createdAt: { gte: start, lte: end } };

  switch (params.type) {
    case "sales": {
      const [orders, payments] = await Promise.all([
        prisma.order.findMany({
          where: dateWhere,
          orderBy: { createdAt: "desc" },
          include: {
            payments: {
              take: 1,
              orderBy: { createdAt: "desc" },
              select: { status: true, provider: true, refundedAmount: true },
            },
          },
        }),
        prisma.payment.findMany({
          where: dateWhere,
          select: { amount: true, refundedAmount: true, status: true },
        }),
      ]);

      let collectedRevenue = 0;
      let pendingPayments = 0;
      let refundedAmount = 0;
      for (const p of payments) {
        const amt = Number(p.amount);
        const ref = Number(p.refundedAmount ?? 0);
        if (
          p.status === PaymentStatus.PAID ||
          p.status === PaymentStatus.PARTIALLY_REFUNDED ||
          p.status === PaymentStatus.REFUNDED
        ) {
          collectedRevenue += Math.max(0, amt - ref);
          refundedAmount += ref;
        } else if (
          p.status === PaymentStatus.PENDING ||
          p.status === PaymentStatus.AUTHORIZED
        ) {
          pendingPayments += amt;
        }
      }

      const activeOrders = orders.filter(
        (o) =>
          o.status !== OrderStatus.CANCELLED &&
          o.status !== OrderStatus.RETURNED,
      );
      const grossOrderTotal = activeOrders.reduce(
        (sum, o) => sum + Number(o.total),
        0,
      );
      const discountTotal = activeOrders.reduce(
        (sum, o) => sum + Number(o.discountAmount),
        0,
      );
      const shippingTotal = activeOrders.reduce(
        (sum, o) => sum + Number(o.shippingAmount),
        0,
      );
      const taxTotal = activeOrders.reduce(
        (sum, o) => sum + Number(o.taxAmount),
        0,
      );

      return {
        type: "sales" as const,
        range: {
          key: rangeKey,
          start: start.toISOString(),
          end: end.toISOString(),
        },
        summary: {
          orderCount: orders.length,
          activeOrderCount: activeOrders.length,
          grossOrderTotal: roundMoney(grossOrderTotal),
          collectedRevenue: roundMoney(collectedRevenue),
          pendingPayments: roundMoney(pendingPayments),
          refundedAmount: roundMoney(refundedAmount),
          discountTotal: roundMoney(discountTotal),
          shippingTotal: roundMoney(shippingTotal),
          taxTotal: roundMoney(taxTotal),
          averageOrderValue:
            activeOrders.length > 0
              ? roundMoney(grossOrderTotal / activeOrders.length)
              : 0,
        },
        rows: orders.map((o) => ({
          orderId: o.id,
          orderNumber: o.orderNumber,
          customerName: o.customerName,
          status: o.status,
          paymentMethod: o.payments[0]?.provider ?? "—",
          paymentStatus: o.payments[0]?.status ?? "PENDING",
          subtotal: Number(o.subtotal),
          discountAmount: Number(o.discountAmount),
          shippingAmount: Number(o.shippingAmount),
          taxAmount: Number(o.taxAmount),
          total: Number(o.total),
          createdAt: o.createdAt.toISOString(),
        })),
      };
    }

    case "products": {
      const [variants, soldItems] = await Promise.all([
        prisma.productVariant.findMany({
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                status: true,
                category: { select: { name: true } },
              },
            },
          },
          orderBy: [{ product: { name: "asc" } }, { weightGrams: "asc" }],
        }),
        prisma.orderItem.findMany({
          where: {
            order: {
              ...dateWhere,
              status: { notIn: [OrderStatus.CANCELLED, OrderStatus.RETURNED] },
            },
          },
          select: {
            variantId: true,
            orderId: true,
            sku: true,
            productName: true,
            quantity: true,
            totalPrice: true,
          },
        }),
      ]);

      const aggByVariant = new Map<
        string,
        { unitsSold: number; revenue: number; orders: Set<string> }
      >();
      for (const item of soldItems) {
        const key = item.variantId ?? item.sku;
        const curr = aggByVariant.get(key) ?? {
          unitsSold: 0,
          revenue: 0,
          orders: new Set<string>(),
        };
        curr.unitsSold += item.quantity;
        curr.revenue = roundMoney(curr.revenue + Number(item.totalPrice));
        curr.orders.add(item.orderId);
        aggByVariant.set(key, curr);
      }

      const rows = variants.map((v) => {
        const stats = aggByVariant.get(v.id) ??
          aggByVariant.get(v.sku) ?? {
            unitsSold: 0,
            revenue: 0,
            orders: new Set<string>(),
          };
        return {
          variantId: v.id,
          sku: v.sku,
          productName: v.product.name,
          categoryName: v.product.category.name,
          weightGrams: v.weightGrams,
          productStatus: v.product.status,
          price: v.price !== null ? Number(v.price) : null,
          currentStock: v.stock,
          unitsSold: stats.unitsSold,
          orderCount: stats.orders.size,
          revenue: stats.revenue,
        };
      });

      rows.sort((a, b) => b.unitsSold - a.unitsSold || b.revenue - a.revenue);

      return {
        type: "products" as const,
        range: {
          key: rangeKey,
          start: start.toISOString(),
          end: end.toISOString(),
        },
        summary: {
          trackedVariants: rows.length,
          totalUnitsSold: rows.reduce((s, r) => s + r.unitsSold, 0),
          totalProductRevenue: roundMoney(
            rows.reduce((s, r) => s + r.revenue, 0),
          ),
        },
        rows,
      };
    }

    case "inventory": {
      const variants = await prisma.productVariant.findMany({
        include: {
          product: {
            select: {
              name: true,
              status: true,
              category: { select: { name: true } },
            },
          },
        },
        orderBy: [{ stock: "asc" }, { product: { name: "asc" } }],
      });

      let totalUnits = 0;
      let totalValuation = 0;
      let lowCount = 0;
      let outCount = 0;
      let healthyCount = 0;

      const rows = variants.map((v) => {
        const unitPrice = v.price !== null ? Number(v.price) : 0;
        const stockValue = roundMoney(unitPrice * v.stock);
        const state =
          v.stock <= 0
            ? "OUT_OF_STOCK"
            : v.stock <= v.lowStockLimit
              ? "LOW_STOCK"
              : "HEALTHY";

        totalUnits += v.stock;
        totalValuation += stockValue;
        if (state === "OUT_OF_STOCK") outCount += 1;
        else if (state === "LOW_STOCK") lowCount += 1;
        else healthyCount += 1;

        return {
          variantId: v.id,
          sku: v.sku,
          productName: v.product.name,
          categoryName: v.product.category.name,
          weightGrams: v.weightGrams,
          productStatus: v.product.status,
          unitPrice: v.price !== null ? Number(v.price) : null,
          stock: v.stock,
          lowStockLimit: v.lowStockLimit,
          stockValue,
          stockState: state,
        };
      });

      return {
        type: "inventory" as const,
        range: {
          key: rangeKey,
          start: start.toISOString(),
          end: end.toISOString(),
        },
        summary: {
          totalVariants: rows.length,
          totalUnits,
          totalValuation: roundMoney(totalValuation),
          healthyCount,
          lowCount,
          outCount,
        },
        rows,
      };
    }

    case "customers": {
      const customers = await prisma.user.findMany({
        where: { role: UserRole.CUSTOMER },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          isActive: true,
          createdAt: true,
          orders: {
            select: {
              id: true,
              status: true,
              total: true,
              createdAt: true,
            },
            orderBy: { createdAt: "desc" },
          },
        },
      });

      const rows = customers.map((c) => {
        const validOrders = c.orders.filter(
          (o) =>
            o.status !== OrderStatus.CANCELLED &&
            o.status !== OrderStatus.RETURNED,
        );
        const rangeOrders = validOrders.filter(
          (o) => o.createdAt >= start && o.createdAt <= end,
        );
        const lifetimeSpent = roundMoney(
          validOrders.reduce((s, o) => s + Number(o.total), 0),
        );
        const rangeSpent = roundMoney(
          rangeOrders.reduce((s, o) => s + Number(o.total), 0),
        );
        return {
          customerId: c.id,
          name: c.name ?? "Customer",
          email: c.email ?? "—",
          phone: c.phone ?? "—",
          isActive: c.isActive,
          totalOrders: validOrders.length,
          rangeOrders: rangeOrders.length,
          lifetimeSpent,
          rangeSpent,
          lastOrderAt: validOrders[0]?.createdAt.toISOString() ?? null,
          createdAt: c.createdAt.toISOString(),
        };
      });

      rows.sort((a, b) => b.lifetimeSpent - a.lifetimeSpent);

      const newCustomersInRange = customers.filter(
        (c) => c.createdAt >= start && c.createdAt <= end,
      ).length;
      const repeatBuyers = rows.filter((r) => r.totalOrders >= 2).length;

      return {
        type: "customers" as const,
        range: {
          key: rangeKey,
          start: start.toISOString(),
          end: end.toISOString(),
        },
        summary: {
          totalCustomers: rows.length,
          newCustomersInRange,
          repeatBuyers,
          totalLifetimeSpent: roundMoney(
            rows.reduce((s, r) => s + r.lifetimeSpent, 0),
          ),
        },
        rows,
      };
    }

    case "payments": {
      const payments = await prisma.payment.findMany({
        where: dateWhere,
        orderBy: { createdAt: "desc" },
        include: {
          order: { select: { orderNumber: true, customerName: true } },
        },
      });

      let collectedTotal = 0;
      let pendingTotal = 0;
      let refundedTotal = 0;
      let failedCount = 0;

      const rows = payments.map((p) => {
        const amount = Number(p.amount);
        const refunded = Number(p.refundedAmount ?? 0);
        const net =
          p.status === PaymentStatus.PAID ||
          p.status === PaymentStatus.PARTIALLY_REFUNDED ||
          p.status === PaymentStatus.REFUNDED
            ? roundMoney(Math.max(0, amount - refunded))
            : 0;

        if (
          p.status === PaymentStatus.PAID ||
          p.status === PaymentStatus.PARTIALLY_REFUNDED ||
          p.status === PaymentStatus.REFUNDED
        ) {
          collectedTotal += net;
          refundedTotal += refunded;
        } else if (
          p.status === PaymentStatus.PENDING ||
          p.status === PaymentStatus.AUTHORIZED
        ) {
          pendingTotal += amount;
        } else if (p.status === PaymentStatus.FAILED) {
          failedCount += 1;
        }

        return {
          paymentId: p.id,
          orderNumber: p.order.orderNumber,
          customerName: p.order.customerName,
          provider: p.provider,
          status: p.status,
          amount,
          refundedAmount: refunded,
          netCollected: net,
          providerPaymentId: p.providerPaymentId ?? "—",
          createdAt: p.createdAt.toISOString(),
        };
      });

      return {
        type: "payments" as const,
        range: {
          key: rangeKey,
          start: start.toISOString(),
          end: end.toISOString(),
        },
        summary: {
          transactionCount: rows.length,
          collectedTotal: roundMoney(collectedTotal),
          pendingTotal: roundMoney(pendingTotal),
          refundedTotal: roundMoney(refundedTotal),
          failedCount,
        },
        rows,
      };
    }

    case "coupons": {
      const coupons = await prisma.coupon.findMany({
        orderBy: [{ usedCount: "desc" }, { createdAt: "desc" }],
        include: {
          redemptions: {
            where: dateWhere,
            include: {
              order: { select: { total: true, status: true } },
            },
          },
        },
      });

      const rows = coupons.map((c) => {
        const rangeRedemptions = c.redemptions.filter(
          (r) =>
            r.order.status !== OrderStatus.CANCELLED &&
            r.order.status !== OrderStatus.RETURNED,
        );
        const rangeDiscountGiven = roundMoney(
          rangeRedemptions.reduce((s, r) => s + Number(r.discount), 0),
        );
        const rangeRevenueGenerated = roundMoney(
          rangeRedemptions.reduce((s, r) => s + Number(r.order.total), 0),
        );

        return {
          couponId: c.id,
          code: c.code,
          type: c.type,
          value: Number(c.value),
          isActive: c.isActive,
          totalUsedCount: c.usedCount,
          usageLimit: c.usageLimit,
          rangeRedemptions: rangeRedemptions.length,
          rangeDiscountGiven,
          rangeRevenueGenerated,
        };
      });

      return {
        type: "coupons" as const,
        range: {
          key: rangeKey,
          start: start.toISOString(),
          end: end.toISOString(),
        },
        summary: {
          totalCoupons: rows.length,
          activeCoupons: rows.filter((r) => r.isActive).length,
          rangeRedemptionsTotal: rows.reduce(
            (s, r) => s + r.rangeRedemptions,
            0,
          ),
          rangeDiscountTotal: roundMoney(
            rows.reduce((s, r) => s + r.rangeDiscountGiven, 0),
          ),
        },
        rows,
      };
    }
  }
}

export function reportToCsv(
  report: Awaited<ReturnType<typeof generateAdminReport>>,
): string {
  switch (report.type) {
    case "sales":
      return buildCsvDocument(
        [
          "Order Number",
          "Customer",
          "Order Status",
          "Payment Method",
          "Payment Status",
          "Subtotal",
          "Discount",
          "Shipping",
          "Tax",
          "Total",
          "Created At",
        ],
        report.rows.map((r) => [
          r.orderNumber,
          r.customerName,
          r.status,
          r.paymentMethod,
          r.paymentStatus,
          r.subtotal,
          r.discountAmount,
          r.shippingAmount,
          r.taxAmount,
          r.total,
          r.createdAt,
        ]),
      );

    case "products":
      return buildCsvDocument(
        [
          "SKU",
          "Product",
          "Category",
          "Weight (g)",
          "Status",
          "Unit Price",
          "Current Stock",
          "Units Sold",
          "Orders",
          "Revenue",
        ],
        report.rows.map((r) => [
          r.sku,
          r.productName,
          r.categoryName,
          r.weightGrams,
          r.productStatus,
          r.price ?? "",
          r.currentStock,
          r.unitsSold,
          r.orderCount,
          r.revenue,
        ]),
      );

    case "inventory":
      return buildCsvDocument(
        [
          "SKU",
          "Product",
          "Category",
          "Weight (g)",
          "Product Status",
          "Unit Price",
          "Stock",
          "Low Stock Threshold",
          "Stock Valuation",
          "Availability",
        ],
        report.rows.map((r) => [
          r.sku,
          r.productName,
          r.categoryName,
          r.weightGrams,
          r.productStatus,
          r.unitPrice ?? "",
          r.stock,
          r.lowStockLimit,
          r.stockValue,
          r.stockState,
        ]),
      );

    case "customers":
      return buildCsvDocument(
        [
          "Customer Name",
          "Email",
          "Phone",
          "Active",
          "Total Orders",
          "Orders In Range",
          "Lifetime Spent",
          "Spent In Range",
          "Last Order At",
          "Registered At",
        ],
        report.rows.map((r) => [
          r.name,
          r.email,
          r.phone,
          r.isActive ? "Yes" : "No",
          r.totalOrders,
          r.rangeOrders,
          r.lifetimeSpent,
          r.rangeSpent,
          r.lastOrderAt ?? "",
          r.createdAt,
        ]),
      );

    case "payments":
      return buildCsvDocument(
        [
          "Order Number",
          "Customer",
          "Provider",
          "Status",
          "Amount",
          "Refunded",
          "Net Collected",
          "Gateway Reference",
          "Created At",
        ],
        report.rows.map((r) => [
          r.orderNumber,
          r.customerName,
          r.provider,
          r.status,
          r.amount,
          r.refundedAmount,
          r.netCollected,
          r.providerPaymentId,
          r.createdAt,
        ]),
      );

    case "coupons":
      return buildCsvDocument(
        [
          "Code",
          "Type",
          "Value",
          "Active",
          "Lifetime Redemptions",
          "Usage Limit",
          "Redemptions In Range",
          "Discount In Range",
          "Order Revenue In Range",
        ],
        report.rows.map((r) => [
          r.code,
          r.type,
          r.value,
          r.isActive ? "Yes" : "No",
          r.totalUsedCount,
          r.usageLimit ?? "",
          r.rangeRedemptions,
          r.rangeDiscountGiven,
          r.rangeRevenueGenerated,
        ]),
      );
  }
}

