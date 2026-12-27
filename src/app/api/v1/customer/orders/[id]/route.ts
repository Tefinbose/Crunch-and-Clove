import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { requireAuth } from "@/lib/auth/session";
import { getCustomerOrderById } from "@/lib/services/order.service";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    const order = await getCustomerOrderById(user.id, id);
    return apiSuccess({ order }, "Order details loaded");
  } catch (error) {
    return handleApiError(error);
  }
}

