import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin, getClientIp } from "@/lib/auth/csrf";
import { requireAdmin } from "@/lib/auth/session";
import {
  getAdminCustomerById,
  updateAdminCustomerStatus,
} from "@/lib/services/admin-customer.service";
import { adminCustomerStatusSchema } from "@/lib/validations/customer";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const customer = await getAdminCustomerById(id);
    return apiSuccess({ customer }, "Customer details loaded");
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
    const parsed = adminCustomerStatusSchema.parse(body);

    const customer = await updateAdminCustomerStatus(id, parsed.isActive, {
      adminId: admin.id,
      ipAddress: getClientIp(request),
    });

    return apiSuccess({ customer }, "Customer account status updated");
  } catch (error) {
    return handleApiError(error);
  }
}

