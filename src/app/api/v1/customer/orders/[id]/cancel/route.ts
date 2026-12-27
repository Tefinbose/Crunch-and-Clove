import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { requireAuth } from "@/lib/auth/session";
import { cancelCustomerOrder } from "@/lib/services/order.service";
import { customerCancelOrderSchema } from "@/lib/validations/checkout";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const user = await requireAuth();
    const { id } = await context.params;
    let reason: string | undefined;
    try {
      const body = await request.json();
      const parsed = customerCancelOrderSchema.parse(body ?? {});
      reason = parsed.reason;
    } catch {
      // Allow empty POST body with default cancellation reason
    }

    const order = await cancelCustomerOrder(user.id, id, reason);
    return apiSuccess({ order }, "Order cancelled successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

