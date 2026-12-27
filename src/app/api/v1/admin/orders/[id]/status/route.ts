import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin, getClientIp } from "@/lib/auth/csrf";
import { requireAdmin } from "@/lib/auth/session";
import { updateAdminOrderStatus } from "@/lib/services/order.service";
import { adminOrderStatusSchema } from "@/lib/validations/checkout";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = adminOrderStatusSchema.parse(body);

    const order = await updateAdminOrderStatus(id, parsed, {
      adminId: admin.id,
      ipAddress: getClientIp(request),
    });

    return apiSuccess({ order }, "Order status updated");
  } catch (error) {
    return handleApiError(error);
  }
}

