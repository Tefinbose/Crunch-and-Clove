import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin, getClientIp } from "@/lib/auth/csrf";
import { requireAdmin } from "@/lib/auth/session";
import { updateAdminOrderShipment } from "@/lib/services/order.service";
import { adminOrderShipmentSchema } from "@/lib/validations/checkout";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = adminOrderShipmentSchema.parse(body);

    const order = await updateAdminOrderShipment(id, parsed, {
      adminId: admin.id,
      ipAddress: getClientIp(request),
    });

    return apiSuccess({ order }, "Shipment details updated");
  } catch (error) {
    return handleApiError(error);
  }
}

