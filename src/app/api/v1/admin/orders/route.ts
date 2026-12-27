import { NextRequest } from "next/server";
import { FulfillmentStatus, OrderStatus } from "@prisma/client";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { requireAdmin } from "@/lib/auth/session";
import { listAdminOrders } from "@/lib/services/order.service";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const sp = request.nextUrl.searchParams;
    const page = Number(sp.get("page") ?? "1") || 1;
    const limit = Number(sp.get("limit") ?? "20") || 20;
    const search = sp.get("q") ?? undefined;

    const rawStatus = sp.get("status") ?? "";
    const status = Object.values(OrderStatus).includes(rawStatus as OrderStatus)
      ? (rawStatus as OrderStatus)
      : "";

    const rawFulfillment = sp.get("fulfillmentStatus") ?? "";
    const fulfillmentStatus = Object.values(FulfillmentStatus).includes(
      rawFulfillment as FulfillmentStatus,
    )
      ? (rawFulfillment as FulfillmentStatus)
      : "";

    const paymentStatus = sp.get("paymentStatus") ?? undefined;

    const res = await listAdminOrders({
      page,
      limit,
      search,
      status,
      fulfillmentStatus,
      paymentStatus,
    });

    return apiSuccess({ items: res.items }, "Orders loaded", 200, res.meta);
  } catch (error) {
    return handleApiError(error);
  }
}

