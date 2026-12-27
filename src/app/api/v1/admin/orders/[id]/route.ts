import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin, getClientIp } from "@/lib/auth/csrf";
import { requireAdmin } from "@/lib/auth/session";
import {
  getAdminOrderById,
  updateAdminOrderInternalNotes,
} from "@/lib/services/order.service";
import { adminOrderInternalNoteSchema } from "@/lib/validations/checkout";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const order = await getAdminOrderById(id);
    return apiSuccess({ order }, "Order loaded");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = adminOrderInternalNoteSchema.parse(body);

    const order = await updateAdminOrderInternalNotes(
      id,
      parsed.internalNotes,
      {
        adminId: admin.id,
        ipAddress: getClientIp(request),
      },
    );
    return apiSuccess({ order }, "Internal notes updated");
  } catch (error) {
    return handleApiError(error);
  }
}

