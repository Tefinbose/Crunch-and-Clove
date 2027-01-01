import { InquiryStatus, OrderStatus, PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { requireAdmin } from "@/lib/auth/session";

export async function GET() {
  try {
    await requireAdmin();
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [
      pendingOrders,
      returnRequestedOrders,
      newInquiries,
      pendingReviews,
      failedPaymentsRecent,
      variants,
    ] = await Promise.all([
      prisma.order.count({ where: { status: OrderStatus.PENDING } }),
      prisma.order.count({ where: { status: OrderStatus.RETURN_REQUESTED } }),
      prisma.contactInquiry.count({ where: { status: InquiryStatus.NEW } }),
      prisma.review.count({ where: { isApproved: false } }),
      prisma.payment.count({
        where: {
          status: PaymentStatus.FAILED,
          createdAt: { gte: sevenDaysAgo },
        },
      }),
      prisma.productVariant.findMany({
        select: { stock: true, lowStockLimit: true },
      }),
    ]);

    const lowStock = variants.filter(
      (v) => v.stock > 0 && v.stock <= v.lowStockLimit,
    ).length;
    const outOfStock = variants.filter((v) => v.stock <= 0).length;

    const notifications: Array<{
      id: string;
      title: string;
      detail: string;
      href: string;
      severity: "info" | "warning" | "critical";
    }> = [];

    if (pendingOrders > 0) {
      notifications.push({
        id: "pending-orders",
        title: `${pendingOrders} pending order(s)`,
        detail: "Orders awaiting confirmation",
        href: "/admin/orders?status=PENDING",
        severity: "info",
      });
    }

    if (returnRequestedOrders > 0) {
      notifications.push({
        id: "return-requests",
        title: `${returnRequestedOrders} return request(s)`,
        detail: "Customer return requests to review",
        href: "/admin/orders?status=RETURN_REQUESTED",
        severity: "warning",
      });
    }

    if (outOfStock > 0) {
      notifications.push({
        id: "out-of-stock",
        title: `${outOfStock} out-of-stock variant(s)`,
        detail: "Zero available stock",
        href: "/admin/inventory?stockStatus=out",
        severity: "critical",
      });
    }

    if (lowStock > 0) {
      notifications.push({
        id: "low-stock",
        title: `${lowStock} low-stock variant(s)`,
        detail: "At or below low-stock threshold",
        href: "/admin/inventory?stockStatus=low",
        severity: "warning",
      });
    }

    if (failedPaymentsRecent > 0) {
      notifications.push({
        id: "failed-payments",
        title: `${failedPaymentsRecent} failed payment(s)`,
        detail: "Recorded in the last 7 days",
        href: "/admin/payments",
        severity: "warning",
      });
    }

    if (newInquiries > 0) {
      notifications.push({
        id: "new-inquiries",
        title: `${newInquiries} new customer inquiry(s)`,
        detail: "Waiting for response",
        href: "/admin/inquiries",
        severity: "info",
      });
    }

    if (pendingReviews > 0) {
      notifications.push({
        id: "pending-reviews",
        title: `${pendingReviews} review(s) pending approval`,
        detail: "Awaiting moderation",
        href: "/admin/reviews",
        severity: "info",
      });
    }

    return apiSuccess(
      {
        count: notifications.length,
        notifications,
        counts: {
          orders: pendingOrders + returnRequestedOrders,
          inventory: lowStock + outOfStock,
          inquiries: newInquiries,
          reviews: pendingReviews,
        },
      },
      "Operational notifications retrieved",
    );
  } catch (error) {
    return handleApiError(error);
  }
}
