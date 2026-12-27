import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { assertSameOrigin, getClientIp } from "@/lib/auth/csrf";
import { requireAdmin } from "@/lib/auth/session";
import {
  deleteAdminCategory,
  updateAdminCategory,
} from "@/lib/services/category.service";
import { categoryUpdateSchema } from "@/lib/validations/catalog";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = categoryUpdateSchema.parse(body);

    const category = await updateAdminCategory(id, parsed, {
      adminId: admin.id,
      ipAddress: getClientIp(request),
    });

    return apiSuccess({ category }, "Category updated successfully");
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

    await deleteAdminCategory(id, {
      adminId: admin.id,
      ipAddress: getClientIp(request),
    });

    return apiSuccess({ deletedId: id }, "Category deleted successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

