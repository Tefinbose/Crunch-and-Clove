import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin, getClientIp } from "@/lib/auth/csrf";
import { requireAdmin } from "@/lib/auth/session";
import {
  deleteAdminCoupon,
  updateAdminCoupon,
} from "@/lib/services/coupon.service";
import { couponUpdateSchema } from "@/lib/validations/coupon";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = couponUpdateSchema.parse(body);

    const coupon = await updateAdminCoupon(id, parsed, {
      adminId: admin.id,
      ipAddress: getClientIp(request),
    });

    return apiSuccess({ coupon }, "Coupon updated successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;

    await deleteAdminCoupon(id, {
      adminId: admin.id,
      ipAddress: getClientIp(request),
    });

    return apiSuccess({ deletedId: id }, "Coupon deleted successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

